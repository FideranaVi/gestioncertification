const {
  db,
  obtenirIdUtilisateur,
  reponseErreur
} = require("./utilsController");

const {
  Formation,
  Module,
  Quiz,
  TentativeQuiz,
  Evaluation,
  Certificat,
  Utilisateur
} = db;

const obtenirDashboardFormateur = async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);

    if (!idFormateur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié."
      });
    }

    const whereQuiz = { idFormateur };
    const whereFormation = { idFormateur };

    const [
      formations,
      modules,
      quizzes,
      tentatives,
      evaluations,
      certificats,
      derniersQuiz,
      dernieresTentatives
    ] = await Promise.all([
      Formation.count({
        where: whereFormation
      }),

      Module.count({
        include: [{
          model: Formation,
          as: "formation",
          where: whereFormation,
          attributes: [],
          required: true
        }]
      }),

      Quiz.count({
        where: whereQuiz
      }),

      TentativeQuiz.count({
        include: [{
          model: Quiz,
          as: "quiz",
          where: whereQuiz,
          attributes: [],
          required: true
        }]
      }),

      Evaluation.count({
        include: [{
          model: TentativeQuiz,
          as: "tentative",
          required: true,
          include: [{
            model: Quiz,
            as: "quiz",
            where: whereQuiz,
            attributes: [],
            required: true
          }]
        }]
      }),

      Certificat.count({
        where: { idFormateur }
      }),

      Quiz.findAll({
        where: whereQuiz,
        include: [{
          model: Module,
          as: "module",
          attributes: ["codeModule", "titreModule"]
        }],
        order: [["codeQuiz", "DESC"]],
        limit: 5
      }),

      TentativeQuiz.findAll({
        include: [
          {
            model: Quiz,
            as: "quiz",
            where: whereQuiz,
            attributes: ["codeQuiz", "nomQuiz"],
            required: true
          },
          {
            model: Utilisateur,
            as: "apprenant",
            attributes: [
              "idUtilisateur",
              "nom",
              "prenom",
              "email"
            ],
            required: false
          },
          {
            model: Evaluation,
            as: "evaluation",
            required: false
          }
        ],
        order: [["dateTentative", "DESC"]],
        limit: 5
      })
    ]);

    return res.status(200).json({
      statistiques: {
        formations,
        modules,
        quizzes,
        tentatives,
        evaluations,
        certificats
      },
      derniersQuiz,
      dernieresTentatives
    });
  } catch (error) {
    console.error("Erreur dashboard formateur :", error);

    return reponseErreur(
      res,
      error,
      "Impossible de charger le tableau de bord formateur."
    );
  }
};

// ===== STATS DASHBOARD : TAUX + DIAGRAMMES + DATES =====
// GET /api/formateur/dashboard/stats?periode=7_jours | 30_jours | ce_mois | aujourd_hui | toutes | personnalise&dateDebut=...&dateFin=...
const obtenirStatsDashboardFormateur = async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);
    if (!idFormateur) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }

    // --- 1. Période ---
    const periode = String(req.query.periode || "toutes");
    const dateDebutQuery = String(req.query.dateDebut || "");
    const dateFinQuery = String(req.query.dateFin || "");
    const now = new Date();
    let dateDebut = null;
    let dateFin = null;

    if (periode === "aujourd_hui") {
      dateDebut = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
      dateFin = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    } else if (periode === "7_jours") {
      dateDebut = new Date(now); dateDebut.setDate(dateDebut.getDate() - 6); dateDebut.setHours(0, 0, 0, 0);
      dateFin = new Date(now); dateFin.setHours(23, 59, 59, 999);
    } else if (periode === "30_jours") {
      dateDebut = new Date(now); dateDebut.setDate(dateDebut.getDate() - 29); dateDebut.setHours(0, 0, 0, 0);
      dateFin = new Date(now); dateFin.setHours(23, 59, 59, 999);
    } else if (periode === "ce_mois") {
      dateDebut = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0);
      dateFin = new Date(now); dateFin.setHours(23, 59, 59, 999);
    } else if (periode === "personnalise") {
      if (dateDebutQuery) dateDebut = new Date(dateDebutQuery + "T00:00:00");
      if (dateFinQuery) dateFin = new Date(dateFinQuery + "T23:59:59");
    }
    // periode === "toutes" => dateDebut / dateFin restent null

    // --- 2. On récupère les quiz du formateur ---
    const quizzes = await Quiz.findAll({
      where: { idFormateur },
      attributes: ["codeQuiz", "nomQuiz", "typeQuiz", "numFormation", "codeModule"],
      raw: true,
    });
    const codesQuiz = quizzes.map((q) => Number(q.codeQuiz)).filter((n) => Number.isInteger(n) && n > 0);
    const mapQuiz = new Map(quizzes.map((q) => [Number(q.codeQuiz), q]));

    if (!codesQuiz.length) {
      return res.status(200).json({
        periode,
        dateDebut: dateDebut ? dateDebut.toISOString() : null,
        dateFin: dateFin ? dateFin.toISOString() : null,
        total: 0, terminees: 0, reussies: 0, echouees: 0, abandonnees: 0, enCours: 0,
        tauxReussite: 0, tauxEchec: 0, tauxAbandon: 0, tauxCertification: 0,
        certificatsValides: 0, certificatsEnAttente: 0, certificatsTotal: 0,
        parPeriode: [], parFormation: [], repartition: { reussies: 0, echouees: 0, abandonnees: 0, enCours: 0 },
      });
    }

    // --- 3. Tentatives dans la période ---
    const whereTentative = { codeQuiz: { [db.Sequelize.Op.in]: codesQuiz } };
    if (dateDebut) whereTentative.dateTentative = { ...(whereTentative.dateTentative || {}), [db.Sequelize.Op.gte]: dateDebut };
    if (dateFin) whereTentative.dateTentative = { ...(whereTentative.dateTentative || {}), [db.Sequelize.Op.lte]: dateFin };

    const [tentatives, evaluations, certificats] = await Promise.all([
      TentativeQuiz.findAll({
        where: whereTentative,
        attributes: ["idTentative", "codeQuiz", "statut", "dateTentative", "score"],
        order: [["dateTentative", "ASC"]],
        raw: true,
      }),
      Evaluation.findAll({
        attributes: ["idTentative", "resultat", "score"],
        raw: true,
      }),
      Certificat.findAll({
        where: { idFormateur },
        attributes: ["idCertificat", "statutCertificat", "numFormation", "idApprenant", "dateObtention"],
        raw: true,
      }),
    ]);

    const mapEval = new Map(evaluations.map((e) => [Number(e.idTentative), e]));

    // --- 4. Formations pour le parFormation ---
    const numFormations = [...new Set(quizzes.map((q) => Number(q.numFormation)).filter((n) => Number.isInteger(n) && n > 0))];
    const formations = numFormations.length
      ? await Formation.findAll({ where: { numFormation: { [db.Sequelize.Op.in]: numFormations } }, attributes: ["numFormation", "titre"], raw: true })
      : [];
    const mapFormation = new Map(formations.map((f) => [Number(f.numFormation), f.titre || "Formation sans titre"]));

    // --- 5. Comptages globaux ---
    let terminees = 0, reussies = 0, echouees = 0, abandonnees = 0, enCours = 0;
    const idsTerminees = new Set();

    for (const t of tentatives) {
      const statut = String(t.statut || "").toLowerCase();
      if (statut === "terminee" || statut === "terminée") {
        terminees++;
        idsTerminees.add(Number(t.idTentative));
        const resEval = String(mapEval.get(Number(t.idTentative))?.resultat || "").toLowerCase();
        // On fait confiance à Evaluation.resultat, sinon au score
        if (["reussi", "réussi", "reussie", "réussie"].includes(resEval)) reussies++;
        else if (["echoue", "échoué", "echouee", "échouée"].includes(resEval)) echouees++;
        else if (Number(t.score) >= 50) reussies++;
        else echouees++;
      } else if (statut === "abandonnee" || statut === "abandonnée") {
        abandonnees++;
      } else {
        // en_cours + hors_ecran = en cours
        enCours++;
      }
    }

    const total = tentatives.length;
    const tauxReussite = terminees > 0 ? Math.round((reussies / terminees) * 100) : 0;
    const tauxEchec = terminees > 0 ? Math.round((echouees / terminees) * 100) : 0;
    const tauxAbandon = total > 0 ? Math.round((abandonnees / total) * 100) : 0;

    // --- 6. Certificats (filtrés par période si période choisie) ---
    const certificatsFiltres = certificats.filter((c) => {
      if (!dateDebut && !dateFin) return true;
      if (!c.dateObtention) return true;
      const d = new Date(c.dateObtention).getTime();
      if (dateDebut && d < dateDebut.getTime()) return false;
      if (dateFin && d > dateFin.getTime()) return false;
      return true;
    });
    const certificatsValides = certificatsFiltres.filter((c) => ["valide", "validé", "validee", "validée"].includes(String(c.statutCertificat || "").toLowerCase())).length;
    const certificatsEnAttente = certificatsFiltres.filter((c) => ["en_attente", "en attente"].includes(String(c.statutCertificat || "").toLowerCase())).length;
    // Taux certification = validés / réussis au quiz final. Si pas de final, on prend réussis tout court
    const tauxCertification = reussies > 0 ? Math.round((certificatsValides / reussies) * 100) : 0;

    // --- 7. Par période (pour le diagramme en barres / courbe) ---
    // 7 jours / aujourd'hui => par jour. 30 jours / ce mois / toutes => par semaine. Personnalisée => par jour si <= 14 jours, sinon par semaine
    const nbJours = dateDebut && dateFin ? Math.ceil((dateFin - dateDebut) / (1000 * 60 * 60 * 24)) + 1 : 999;
    const grouperParJour = ["aujourd_hui", "7_jours"].includes(periode) || (periode === "personnalise" && nbJours <= 14);

    const parPeriodeMap = new Map();
    const clePeriode = (d) => {
      const date = new Date(d);
      if (grouperParJour) {
        return date.toISOString().slice(0, 10); // 2026-12-16
      }
      // Par semaine : lundi de la semaine
      const lundi = new Date(date);
      const jour = (lundi.getDay() + 6) % 7; // lundi = 0
      lundi.setDate(lundi.getDate() - jour);
      lundi.setHours(0, 0, 0, 0);
      return lundi.toISOString().slice(0, 10);
    };
    const libellePeriode = (cle) => {
      const d = new Date(cle + "T00:00:00");
      if (grouperParJour) {
        return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" }); // 16 déc.
      }
      const fin = new Date(d); fin.setDate(fin.getDate() + 6);
      return `${d.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })} - ${fin.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" })}`;
    };

    // On pré-remplit les jours / semaines vides pour ne pas avoir de trou dans le graphique
    if (dateDebut && dateFin) {
      if (grouperParJour) {
        const curseur = new Date(dateDebut);
        while (curseur <= dateFin) {
          const cle = clePeriode(curseur);
          if (!parPeriodeMap.has(cle)) parPeriodeMap.set(cle, { cle, libelle: libellePeriode(cle), reussies: 0, echouees: 0, abandonnees: 0, enCours: 0, total: 0 });
          curseur.setDate(curseur.getDate() + 1);
        }
      } else {
        const curseur = new Date(dateDebut);
        while (curseur <= dateFin) {
          const cle = clePeriode(curseur);
          if (!parPeriodeMap.has(cle)) parPeriodeMap.set(cle, { cle, libelle: libellePeriode(cle), reussies: 0, echouees: 0, abandonnees: 0, enCours: 0, total: 0 });
          curseur.setDate(curseur.getDate() + 7);
        }
      }
    }

    for (const t of tentatives) {
      if (!t.dateTentative) continue;
      const cle = clePeriode(t.dateTentative);
      if (!parPeriodeMap.has(cle)) parPeriodeMap.set(cle, { cle, libelle: libellePeriode(cle), reussies: 0, echouees: 0, abandonnees: 0, enCours: 0, total: 0 });
      const ligne = parPeriodeMap.get(cle);
      ligne.total++;
      const statut = String(t.statut || "").toLowerCase();
      if (statut === "terminee" || statut === "terminée") {
        const resEval = String(mapEval.get(Number(t.idTentative))?.resultat || "").toLowerCase();
        if (["reussi", "réussi", "reussie", "réussie"].includes(resEval) || Number(t.score) >= 50) ligne.reussies++;
        else ligne.echouees++;
      } else if (statut === "abandonnee" || statut === "abandonnée") {
        ligne.abandonnees++;
      } else {
        ligne.enCours++;
      }
    }
    const parPeriode = [...parPeriodeMap.values()]
      .sort((a, b) => a.cle.localeCompare(b.cle))
      .map((l) => ({
        ...l,
        tauxReussite: l.reussies + l.echouees > 0 ? Math.round((l.reussies / (l.reussies + l.echouees)) * 100) : 0,
      }));

    // --- 8. Par formation (pour voir quelle formation marche / ne marche pas) ---
    const parFormationMap = new Map();
    for (const t of tentatives) {
      const quiz = mapQuiz.get(Number(t.codeQuiz));
      if (!quiz) continue;
      const numF = Number(quiz.numFormation);
      if (!Number.isInteger(numF) || numF <= 0) continue;
      if (!parFormationMap.has(numF)) {
        parFormationMap.set(numF, {
          numFormation: numF,
          titre: mapFormation.get(numF) || "Formation sans titre",
          total: 0, terminees: 0, reussies: 0, echouees: 0, abandonnees: 0, enCours: 0,
        });
      }
      const ligne = parFormationMap.get(numF);
      ligne.total++;
      const statut = String(t.statut || "").toLowerCase();
      if (statut === "terminee" || statut === "terminée") {
        ligne.terminees++;
        const resEval = String(mapEval.get(Number(t.idTentative))?.resultat || "").toLowerCase();
        if (["reussi", "réussi", "reussie", "réussie"].includes(resEval) || Number(t.score) >= 50) ligne.reussies++;
        else ligne.echouees++;
      } else if (statut === "abandonnee" || statut === "abandonnée") {
        ligne.abandonnees++;
      } else {
        ligne.enCours++;
      }
    }
    const parFormation = [...parFormationMap.values()].map((l) => ({
      ...l,
      tauxReussite: l.terminees > 0 ? Math.round((l.reussies / l.terminees) * 100) : 0,
      tauxAbandon: l.total > 0 ? Math.round((l.abandonnees / l.total) * 100) : 0,
    })).sort((a, b) => b.total - a.total);

    return res.status(200).json({
      periode,
      dateDebut: dateDebut ? dateDebut.toISOString() : null,
      dateFin: dateFin ? dateFin.toISOString() : null,
      grouperPar: grouperParJour ? "jour" : "semaine",
      total,
      terminees,
      reussies,
      echouees,
      abandonnees,
      enCours,
      tauxReussite,
      tauxEchec,
      tauxAbandon,
      tauxCertification,
      certificatsValides,
      certificatsEnAttente,
      certificatsTotal: certificatsFiltres.length,
      repartition: { reussies, echouees, abandonnees, enCours },
      parPeriode,
      parFormation,
    });
  } catch (error) {
    console.error("Erreur stats dashboard formateur :", error);
    return reponseErreur(res, error, "Impossible de charger les statistiques du tableau de bord.");
  }
};

const obtenirModulesFormateur = async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);

    if (!idFormateur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié."
      });
    }

    const modules = await Module.findAll({
      include: [{
        model: Formation,
        as: "formation",
        where: { idFormateur },
        attributes: ["numFormation", "titre"],
        required: true
      }],
      order: [
        ["numFormation", "ASC"],
        ["ordre", "ASC"]
      ]
    });

    return res.status(200).json(modules);
  } catch (error) {
    console.error("Erreur récupération modules formateur :", error);

    return reponseErreur(
      res,
      error,
      "Impossible de récupérer les modules du formateur."
    );
  }
};

const basculerPublierFormation = async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);

    if (!idFormateur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié."
      });
    }

    const formation = await Formation.findOne({
      where: {
        numFormation: req.params.id,
        idFormateur
      }
    });

    if (!formation) {
      return res.status(404).json({
        message: "Formation introuvable."
      });
    }

    
    if (!formation.publie) {
      const nbModules = await Module.count({
        where: { numFormation: formation.numFormation }
      });

      if (nbModules === 0) {
        return res.status(400).json({
          message: "Ajoute au moins 1 module avant de publier."
        });
      }
    }

    formation.publie = !formation.publie;
    await formation.save();

    return res.status(200).json({
      message: formation.publie ? "Formation publiée." : "Formation mise en brouillon.",
      formation
    });
  } catch (error) {
    console.error("Erreur publier formation :", error);

    return reponseErreur(
      res,
      error,
      "Impossible de changer le statut de publication."
    );
  }
};

module.exports = {
  obtenirDashboardFormateur,
  obtenirStatsDashboardFormateur,
  obtenirModulesFormateur,
  basculerPublierFormation
};