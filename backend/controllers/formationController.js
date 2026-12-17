// backend/controllers/formationController.js
const { Op } = require("sequelize");

const { db, reponseErreur } = require("./utilsController");

// ✅ JOURNAL — juste l'import, rien d'autre en haut
const { enregistrerActivite } = require("../utils/journal");

const Formation = db.Formation;
const Module = db.Module;

const ModeleInscription =
  db.SuiviFormation ||
  db.SuiviFormations ||
  db.Inscription ||
  db.Inscriptions ||
  db.Suivi ||
  db.Suivis ||
  db.InscriptionFormation ||
  null;

const obtenirIdFormateur = (req) => {
  return (
    req.utilisateur?.idUtilisateur ||
    req.user?.idUtilisateur ||
    req.utilisateur?.id ||
    req.user?.id ||
    null
  );
};

const obtenirRole = (req) => {
  return String(req.utilisateur?.role || req.user?.role || "").toLowerCase();
};

const estAdministrateur = (req) => {
  return ["admin", "administrateur"].includes(obtenirRole(req));
};

const estApprenant = (req) => {
  return ["apprenant", "apprenants", "etudiant", "student"].includes(obtenirRole(req));
};

const estDesactivee = (formation) => {
  if (!formation) return false;
  return formation.actif === false || formation.actif === 0 || formation.actif === "0" || formation.actif === "false";
};

// ===== FIX CONTENU : même normaliseur que moduleController =====
const parseContenu = (contenu) => {
  if (!contenu) return null;
  if (typeof contenu === "object") return contenu;
  if (typeof contenu === "string") {
    try { return JSON.parse(contenu); }
    catch { return { type: "texte", texte: contenu, blocs: [], contenus: [], quizFin: [] }; }
  }
  return null;
};

const normaliserContenus = (contenus) => {
  if (!Array.isArray(contenus)) return [];
  return contenus.map((c, i) => {
    if (typeof c === "string") {
      const url = c.trim();
      let type = "url";
      if (/youtube|youtu\.be|\.mp4|\.webm/i.test(url)) type = "video";
      else if (/\.pdf/i.test(url)) type = "pdf";
      return { type, titre: `Ressource ${i + 1}`, url, description: "" };
    }
    const raw = String(c?.type || "url").toLowerCase().trim();
    const type = raw === "lien" || raw === "link" ? "url" : ["texte", "video", "pdf", "url"].includes(raw) ? raw : "url";
    const url = String(c?.url || c?.lien || c?.link || c?.src || "").trim();
    if (!url) return null;
    return { type, titre: String(c?.titre || `Ressource ${i + 1}`), url, description: String(c?.description || "") };
  }).filter(Boolean);
};

const formaterModule = (m) => {
  const obj = typeof m.toJSON === "function" ? m.toJSON() : { ...m };
  const contenuBrut = parseContenu(obj.contenu);
  // FIX : bloc avec "contenu" au lieu de "texte" -> on récupère le texte
  const blocs = (contenuBrut?.blocs || []).map((b) => {
    const texte = String(b?.texte ?? b?.contenu ?? b?.description ?? "");
    return { ...b, type: String(b?.type || "texte").toLowerCase(), texte, contenu: texte };
  }).filter((b) => {
    if (b.type === "texte") return !!b.texte.trim();
    if (b.type === "code") return !!(b.code || b.texte).trim();
    if (b.type === "exercice") return !!(b.consigne || b.texte).trim();
    if (b.type === "resume") return (b.points?.length || 0) > 0 || !!b.texte.trim();
    return true;
  });
  let blocsFinaux = blocs;
  if (blocsFinaux.length === 0 && String(contenuBrut?.texte || contenuBrut?.contenu || "").trim()) {
    const txt = String(contenuBrut.texte || contenuBrut.contenu);
    blocsFinaux = [{ type: "texte", titre: "", texte: txt, contenu: txt }];
  }
  const contenus = normaliserContenus(contenuBrut?.contenus || contenuBrut?.ressources || []);
  if (contenus.length === 0 && contenuBrut?.url) {
    contenus.push(...normaliserContenus([{ type: contenuBrut.type, titre: contenuBrut.titre, url: contenuBrut.url }]));
  }
  const contenu = {
    type: "texte",
    texte: blocsFinaux.map((b) => b.texte).join("\n") || String(contenuBrut?.texte || ""),
    blocs: blocsFinaux,
    contenus,
    quizFin: contenuBrut?.quizFin || [],
    url: contenuBrut?.url || contenus[0]?.url || null,
  };
  return {
    ...obj,
    contenu,
    blocs: contenu.blocs,
    contenus: contenu.contenus,
    quizFin: contenu.quizFin,
    lecons: contenu.blocs,
    typeContenu: contenu.type,
    urlContenu: contenu.url,
  };
};

const verifierAccesFormation = async (req, numFormation) => {
  const formation = await Formation.findByPk(numFormation);
  if (!formation) {
    return { autorise: false, formation: null, statut: 404 };
  }
  if (estAdministrateur(req)) {
    return { autorise: true, formation, statut: 200 };
  }
  if (estApprenant(req)) {
    if (!formation.publie || estDesactivee(formation)) {
      return { autorise: false, formation: null, statut: 403 };
    }
    return { autorise: true, formation, statut: 200 };
  }
  const idFormateur = obtenirIdFormateur(req);
  if (!idFormateur || Number(formation.idFormateur) !== Number(idFormateur)) {
    return { autorise: false, formation: null, statut: 403 };
  }
  return { autorise: true, formation, statut: 200 };
};

async function compterInscritsParFormation(idsFormations) {
  const resultat = {};
  if (!ModeleInscription || !idsFormations || idsFormations.length === 0) return resultat;
  try {
    let lignes = [];
    try {
      // ✅ FIX DÉSINSCRIPTION : on ne compte que les inscriptions actives.
      // Un apprenant désinscrit (actif = false) n'est plus compté,
      // mais sa ligne reste en base avec sa progression.
      lignes = await ModeleInscription.findAll({
        where: { numFormation: { [Op.in]: idsFormations }, actif: true },
        attributes: ["numFormation", "idApprenant"],
        raw: true,
      });
    } catch {
      // Fallback si la colonne actif n'existe pas encore en base
      try {
        lignes = await ModeleInscription.findAll({
          where: { numFormation: { [Op.in]: idsFormations } },
          attributes: ["numFormation", "idApprenant"],
          raw: true,
        });
      } catch {
        lignes = await ModeleInscription.findAll({
          where: { formationId: { [Op.in]: idsFormations } },
          attributes: [["formationId", "numFormation"], "idApprenant"],
          raw: true,
        });
      }
    }
    // ✅ Compte les apprenants DISTINCTS, pas les lignes
    const vus = {};
    lignes.forEach((ligne) => {
      const id = Number(ligne.numFormation);
      if (Number.isNaN(id)) return;
      if (!vus[id]) vus[id] = new Set();
      vus[id].add(String(ligne.idApprenant));
    });
    Object.keys(vus).forEach((id) => { resultat[id] = vus[id].size; });
  } catch (e) {
    console.log("Erreur comptage inscrits:", e.message);
  }
  return resultat;
}

// AFFICHER LES FORMATIONS
exports.obtenirFormations = async (req, res) => {
  try {
    const { search = "", page = 1, limit = 10 } = req.query;
    const pageActuelle = Math.max(1, Number(page) || 1);
    const limite = Math.min(100, Math.max(1, Number(limit) || 10));
    const where = {};

    // FIX PUBLIER N°1 : apprenant voit les formations publiées + actives, pas ses propres formations
    if (estApprenant(req)) {
      where.publie = true;
      where.actif = true;
    } else if (!estAdministrateur(req)) {
      const idFormateur = obtenirIdFormateur(req);
      if (!idFormateur) {
        return res.status(401).json({ message: "Impossible d'identifier le formateur connecté." });
      }
      where.idFormateur = idFormateur;
    }

    if (String(search).trim()) {
      where[Op.or] = [
        { titre: { [Op.like]: `%${String(search).trim()}%` } },
        { description: { [Op.like]: `%${String(search).trim()}%` } },
      ];
    }

    const { count, rows } = await Formation.findAndCountAll({
      where,
      include: [
        {
          model: Module,
          as: "modules",
          attributes: ["codeModule", "titreModule", "descriptionModule", "ordre"],
          required: false,
        },
      ],
      order: [["numFormation", "DESC"]],
      limit: limite,
      offset: (pageActuelle - 1) * limite,
      distinct: true,
    });

    const ids = rows.map((f) => f.numFormation);
    const compteur = await compterInscritsParFormation(ids);

    const formationsAvecTotal = rows.map((f) => {
      const plain = typeof f.toJSON === "function" ? f.toJSON() : { ...f };
      const nb = compteur[Number(plain.numFormation)] || 0;
      return { ...plain, nombreApprenants: nb, nombreInscrits: nb, totalApprenants: nb };
    });

    const totalInscriptions = formationsAvecTotal.reduce((t, f) => t + f.nombreApprenants, 0);

    return res.status(200).json({
      formations: formationsAvecTotal,
      total: count,
      totalInscriptions,
      page: pageActuelle,
      totalPages: Math.ceil(count / limite),
    });
  } catch (error) {
    return reponseErreur(res, error);
  }
};

// STATISTIQUES DES FORMATIONS
exports.obtenirStatistiquesFormations = async (req, res) => {
  try {
    const whereFormation = {};
    if (!estAdministrateur(req) && !estApprenant(req)) {
      const idFormateur = obtenirIdFormateur(req);
      if (!idFormateur) {
        return res.status(401).json({ message: "Impossible d'identifier le formateur connecté." });
      }
      whereFormation.idFormateur = idFormateur;
    }
    if (estApprenant(req)) {
      whereFormation.publie = true;
      whereFormation.actif = true;
    }

    const formations = await Formation.findAll({
      where: whereFormation,
      attributes: ["numFormation"],
    });
    const idsFormations = formations.map((formation) => formation.numFormation);
    const totalFormations = formations.length;

    const totalModules = idsFormations.length ? await Module.count({
      where: { numFormation: { [Op.in]: idsFormations } },
    }) : 0;

    const compteur = await compterInscritsParFormation(idsFormations);
    const totalInscriptions = Object.values(compteur).reduce((t, v) => t + v, 0);

    return res.status(200).json({ totalFormations, totalModules, totalInscriptions });
  } catch (error) {
    return reponseErreur(res, error);
  }
};

// AFFICHER UNE FORMATION
exports.obtenirFormation = async (req, res) => {
  try {
    const acces = await verifierAccesFormation(req, req.params.id);
    if (!acces.autorise) {
      return res.status(acces.statut).json({
        message: acces.statut === 404 ? "Formation introuvable." : "Accès refusé à cette formation.",
      });
    }
    const formation = await Formation.findByPk(req.params.id, {
      include: [
        {
          model: Module,
          as: "modules",
          attributes: ["codeModule", "titreModule", "descriptionModule", "ordre", "contenu", "idFormateur", "numFormation"],
          required: false,
        },
      ],
      order: [[{ model: Module, as: "modules" }, "ordre", "ASC"]],
    });
    const compteur = await compterInscritsParFormation([Number(req.params.id)]);
    const plain = typeof formation.toJSON === "function" ? formation.toJSON() : formation;
    const nb = compteur[Number(req.params.id)] || 0;
    const modulesFormates = (plain.modules || []).map(formaterModule);
    return res.status(200).json({ ...plain, modules: modulesFormates, nombreApprenants: nb, nombreInscrits: nb, totalApprenants: nb });
  } catch (error) {
    return reponseErreur(res, error);
  }
};

// AJOUTER UNE FORMATION
exports.ajouterFormation = async (req, res) => {
  try {
    const { titre, description, dateDebut, dateFin } = req.body;
    const idFormateur = obtenirIdFormateur(req);
    if (!idFormateur) {
      return res.status(401).json({ message: "Impossible d'identifier le formateur connecté." });
    }
    if (!titre || !String(titre).trim()) {
      return res.status(400).json({ message: "Le nom de la formation est obligatoire." });
    }
    if (String(titre).trim().length > 150) {
      return res.status(400).json({ message: "Le nom ne doit pas dépasser 150 caractères." });
    }
    if (description && String(description).length > 255) {
      return res.status(400).json({ message: "La description ne doit pas dépasser 255 caractères." });
    }
    if (dateDebut && dateFin && new Date(dateFin) < new Date(dateDebut)) {
      return res.status(400).json({ message: "La date de fin doit être postérieure à la date de début." });
    }
    const formation = await Formation.create({
      titre: String(titre).trim(),
      description: description?.trim() || null,
      dateDebut: dateDebut || null,
      dateFin: dateFin || null,
      idFormateur: Number(idFormateur),
      actif: true,
      publie: false,
    });
    // ✅ JOURNAL — Création formation
    await enregistrerActivite(req, { action: "Création formation", description: `Formation créée : « ${formation.titre} »`, typeAction: "formation" });
    return res.status(201).json({ message: "Formation créée avec succès.", formation });
  } catch (error) {
    return reponseErreur(res, error);
  }
};

// MODIFIER UNE FORMATION
exports.modifierFormation = async (req, res) => {
  try {
    const acces = await verifierAccesFormation(req, req.params.id);
    if (!acces.autorise) {
      return res.status(acces.statut).json({
        message: acces.statut === 404 ? "Formation introuvable." : "Modification non autorisée.",
      });
    }
    const formation = acces.formation;

    if (!estAdministrateur(req) && estDesactivee(formation)) {
      return res.status(403).json({
        message: "Cette formation a été désactivée par l'administrateur.",
        formationDesactivee: true,
      });
    }

    const { titre, description, dateDebut, dateFin } = req.body;
    const nouveauTitre = titre === undefined ? formation.titre : String(titre).trim();
    const nouvelleDescription = description === undefined ? formation.description : description?.trim() || null;
    const nouveauDebut = dateDebut === undefined ? formation.dateDebut : dateDebut || null;
    const nouvelleFin = dateFin === undefined ? formation.dateFin : dateFin || null;
    if (!nouveauTitre) {
      return res.status(400).json({ message: "Le nom de la formation est obligatoire." });
    }
    if (nouveauTitre.length > 150) {
      return res.status(400).json({ message: "Le nom ne doit pas dépasser 150 caractères." });
    }
    if (nouvelleDescription && nouvelleDescription.length > 255) {
      return res.status(400).json({ message: "La description ne doit pas dépasser 255 caractères." });
    }
    if (nouveauDebut && nouvelleFin && new Date(nouvelleFin) < new Date(nouveauDebut)) {
      return res.status(400).json({ message: "La date de fin doit être postérieure à la date de début." });
    }
    formation.titre = nouveauTitre;
    formation.description = nouvelleDescription;
    formation.dateDebut = nouveauDebut;
    formation.dateFin = nouvelleFin;
    await formation.save();
    // ✅ JOURNAL — Modification formation
    await enregistrerActivite(req, { action: "Modification formation", description: `Formation modifiée : « ${formation.titre} »`, typeAction: "formation" });
    return res.status(200).json({ message: "Formation modifiée avec succès.", formation });
  } catch (error) {
    return reponseErreur(res, error);
  }
};

// SUPPRIMER UNE FORMATION
exports.supprimerFormation = async (req, res) => {
  try {
    const acces = await verifierAccesFormation(req, req.params.id);
    if (!acces.autorise) {
      return res.status(acces.statut).json({
        message: acces.statut === 404 ? "Formation introuvable." : "Suppression non autorisée.",
      });
    }

    if (!estAdministrateur(req) && estDesactivee(acces.formation)) {
      return res.status(403).json({
        message: "Cette formation a été désactivée par l'administrateur.",
        formationDesactivee: true
      });
    }

    const titreSupprime = acces.formation?.titre;
    await acces.formation.destroy();
    await enregistrerActivite(req, { action: "Suppression formation", description: `Formation supprimée : « ${titreSupprime} »`, typeAction: "formation" });
    return res.status(200).json({ message: "Formation supprimée avec succès." });
  } catch (error) {
    if (error.name === "SequelizeForeignKeyConstraintError") {
      return res.status(409).json({ message: "Impossible de supprimer cette formation : des modules ou certificats y sont associés." });
    }
    return reponseErreur(res, error);
  }
};