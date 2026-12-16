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

// ---------- Petits helpers pour les stats (ne plantent jamais) ----------
const getOp = () => {
  if (db && db.Sequelize && db.Sequelize.Op) return db.Sequelize.Op;
  return require("sequelize").Op;
};

const norm = (v) => String(v ?? "").toLowerCase().trim();
const estReussiEval = (resultat) => ["reussi", "réussi", "reussie", "réussie"].includes(norm(resultat));
const estEchoueEval = (resultat) => ["echoue", "échoué", "echouee", "échouée", "echec", "échec"].includes(norm(resultat));
const estCertificatValide = (statut) => ["valide", "validé", "validee", "validée"].includes(norm(statut));
const estCertificatEnAttente = (statut) => ["en_attente", "en attente"].includes(norm(statut));

// Tentative : on lit la colonne qui existe vraiment
const getCodeQuizTentative = (t) => Number(t.codeQuiz ?? t.idQuiz ?? t.quizId ?? t.QuizCodeQuiz);
const getIdTentative = (t) => Number(t.idTentative ?? t.id ?? t.tentativeId);
const getDateTentative = (t) => t.dateTentative || t.dateDebut || t.createdAt || t.dateCreation || null;
const getScoreTentative = (t) => t.score ?? t.note ?? t.scoreFinal ?? t.scoreObtenu ?? null;
const getIdApprenantTentative = (t) => t.idApprenant ?? t.apprenantId ?? t.idUtilisateur ?? null;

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

    const Op = getOp();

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

    const reponseVide = () => res.status(200).json({
      periode,
      dateDebut: dateDebut ? dateDebut.toISOString() : null,
      dateFin: dateFin ? dateFin.toISOString() : null,
      grouperPar: "jour",
      total: 0, terminees: 0, reussies: 0, echouees: 0, abandonnees: 0, enCours: 0,
      tauxReussite: 0, tauxEchec: 0, tauxAbandon: 0, tauxCertification: 0,
      certificatsValides: 0, certificatsEnAttente: 0, certificatsTotal: 0,
      parPeriode: [], parFormation: [],
      repartition: { reussies: 0, echouees: 0, abandonnees: 0, enCours: 0 },
    });

    // --- 2. Quiz du formateur — SANS attributes pour ne pas planter sur une colonne ---
    let quizzes = [];
    try {
      quizzes = await Quiz.findAll({ where: { idFormateur }, raw: true });
    } catch (e) {
      console.error("Stats: Quiz.findAll avec idFormateur a planté, fallback sans filtre:", e.message);
      quizzes = await Quiz.findAll({ raw: true });
    }

    const codesQuiz = quizzes
      .map((q) => Number(q.codeQuiz ?? q.idQuiz ?? q.id))
      .filter((n) => Number.isInteger(n) && n > 0);
    const mapQuiz = new Map(quizzes.map((q) => [Number(q.codeQuiz ?? q.idQuiz ?? q.id), q]));

    if (!codesQuiz.length) return reponseVide();

    // --- 3. Tentatives — on récupère tout puis on filtre en JS ---
    // On ne met PAS de where sur codeQuiz / dateTentative ici,
    // parce que les noms de colonnes varient (codeQuiz / idQuiz, dateTentative / dateDebut)
    let tentativesBrutes = [];
    try {
      tentativesBrutes = await TentativeQuiz.findAll({ raw: true });
    } catch (e) {
      console.error("Stats: TentativeQuiz.findAll a planté:", e);
      return reponseVide();
    }

    let tentatives = tentativesBrutes.filter((t) => codesQuiz.includes(getCodeQuizTentative(t)));

    if (dateDebut || dateFin) {
      tentatives = tentatives.filter((t) => {
        const d = getDateTentative(t);
        if (!d) return true;
        const time = new Date(d).getTime();
        if (Number.isNaN(time)) return true;
        if (dateDebut && time < dateDebut.getTime()) return false;
        if (dateFin && time > dateFin.getTime()) return false;
        return true;
      });
    }

    // --- 4. Evaluations + Certificats — SANS attributes ---
    let evaluations = [];
    let certificats = [];
    try { evaluations = await Evaluation.findAll({ raw: true }); }
    catch (e) { console.error("Stats Evaluation:", e.message); }
    try { certificats = await Certificat.findAll({ raw: true }); }
    catch (e) { console.error("Stats Certificat:", e.message); }

    // Certificats du formateur : par idFormateur si la colonne existe, sinon par numFormation de ses quiz
    const numFormationsQuiz = [...new Set(
      quizzes.map((q) => Number(q.numFormation)).filter((n) => Number.isInteger(n) && n > 0)
    )];
    certificats = certificats.filter((c) => {
      if (c.idFormateur != null) return Number(c.idFormateur) === Number(idFormateur);
      if (c.numFormation != null) return numFormationsQuiz.includes(Number(c.numFormation));
      return true;
    });

    const mapEval = new Map(evaluations.map((e) => [Number(e.idTentative ?? e.tentativeId ?? e.id), e]));

    // --- 5. Formations pour parFormation ---
    let formations = [];
    try {
      if (numFormationsQuiz.length) {
        formations = await Formation.findAll({
          where: { numFormation: { [Op.in]: numFormationsQuiz } },
          attributes: ["numFormation", "titre"],
          raw: true,
        });
      }
    } catch (e) { console.error("Stats Formation:", e.message); }
    const mapFormation = new Map(formations.map((f) => [Number(f.numFormation), f.titre || "Formation sans titre"]));

    // --- 6. Comptages globaux ---
    const estReussi = (t) => {
      const resEval = mapEval.get(getIdTentative(t))?.resultat;
      if (estReussiEval(resEval)) return true;
      if (estEchoueEval(resEval)) return false;
      // Sinon on se base sur le score, seuil 50
      const score = getScoreTentative(t);
      return score != null && Number(score) >= 50;
    };

    let terminees = 0, reussies = 0, echouees = 0, abandonnees = 0, enCours = 0;

    for (const t of tentatives) {
      const statut = norm(t.statut);
      if (statut === "terminee" || statut === "terminée") {
        terminees++;
        if (estReussi(t)) reussies++;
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

    // --- 7. Certificats (filtrés par période si période choisie) ---
    const certificatsFiltres = certificats.filter((c) => {
      if (!dateDebut && !dateFin) return true;
      const dRaw = c.dateObtention || c.dateCreation || c.createdAt;
      if (!dRaw) return true;
      const d = new Date(dRaw).getTime();
      if (Number.isNaN(d)) return true;
      if (dateDebut && d < dateDebut.getTime()) return false;
      if (dateFin && d > dateFin.getTime()) return false;
      return true;
    });
    const certificatsValides = certificatsFiltres.filter((c) => estCertificatValide(c.statutCertificat || c.statut)).length;
    const certificatsEnAttente = certificatsFiltres.filter((c) => estCertificatEnAttente(c.statutCertificat || c.statut)).length;
    // Taux certification = validés / réussis
    const tauxCertification = reussies > 0 ? Math.round((certificatsValides / reussies) * 100) : 0;

    // --- 8. Par période (diagramme barres / courbe) ---
    const nbJours = dateDebut && dateFin ? Math.ceil((dateFin - dateDebut) / (1000 * 60 * 60 * 24)) + 1 : 999;
    const grouperParJour = ["aujourd_hui", "7_jours"].includes(periode) || (periode === "personnalise" && nbJours <= 14);

    const clePeriode = (d) => {
      const date = new Date(d);
      if (grouperParJour) return date.toISOString().slice(0, 10); // 2026-12-16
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

    const parPeriodeMap = new Map();
    // On pré-remplit les jours / semaines vides pour ne pas avoir de trou dans le graphique
    if (dateDebut && dateFin) {
      const curseur = new Date(dateDebut);
      while (curseur <= dateFin) {
        const cle = clePeriode(curseur);
        if (!parPeriodeMap.has(cle)) parPeriodeMap.set(cle, { cle, libelle: libellePeriode(cle), reussies: 0, echouees: 0, abandonnees: 0, enCours: 0, total: 0 });
        curseur.setDate(curseur.getDate() + (grouperParJour ? 1 : 7));
      }
    }

    for (const t of tentatives) {
      const dRaw = getDateTentative(t);
      if (!dRaw) continue;
      const cle = clePeriode(dRaw);
      if (!parPeriodeMap.has(cle)) parPeriodeMap.set(cle, { cle, libelle: libellePeriode(cle), reussies: 0, echouees: 0, abandonnees: 0, enCours: 0, total: 0 });
      const ligne = parPeriodeMap.get(cle);
      ligne.total++;
      const statut = norm(t.statut);
      if (statut === "terminee" || statut === "terminée") {
        if (estReussi(t)) ligne.reussies++;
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

    // --- 9. Par formation ---
    const parFormationMap = new Map();
    for (const t of tentatives) {
      const quiz = mapQuiz.get(getCodeQuizTentative(t));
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
      const statut = norm(t.statut);
      if (statut === "terminee" || statut === "terminée") {
        ligne.terminees++;
        if (estReussi(t)) ligne.reussies++;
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