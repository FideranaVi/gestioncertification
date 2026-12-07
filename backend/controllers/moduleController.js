// backend/controllers/moduleController.js
const { Op } = require("sequelize");
const Module = require("../models/Module");
const Formation = require("../models/Formation");

const TYPES_BLOC_VALIDES = ["texte", "code", "exercice", "resume"];
const TYPES_CONTENU_VALIDES = ["texte", "video", "pdf", "url"];

/* ================= HELPERS ================= */

function parseContenu(contenu) {
  if (!contenu) return null;
  if (typeof contenu === "string") {
    try { return JSON.parse(contenu); } catch { return null; }
  }
  if (typeof contenu === "object") return contenu;
  return null;
}

function parseQuizFin(quizFin) {
  if (!quizFin) return [];
  let liste = quizFin;
  if (typeof quizFin === "string") {
    try { liste = JSON.parse(quizFin); } catch { return []; }
  }
  if (!Array.isArray(liste)) return [];
  return liste
    .map((q) => ({
      question: String(q?.question || "").trim(),
      options: Array.isArray(q?.options) ? q.options.map((o) => String(o ?? "").trim()) : [],
      bonneReponse: Number(q?.bonneReponse) || 0,
    }))
    .filter((q) => q.question);
}

function nettoyerBlocs(blocs) {
  if (!Array.isArray(blocs)) return [];
  return blocs
    .map((b) => ({
      type: String(b?.type || "texte").toLowerCase().trim(),
      titre: String(b?.titre || "").trim(),
      texte: String(b?.texte ?? ""),
      code: String(b?.code ?? ""),
      langage: String(b?.langage || "").trim(),
      consigne: String(b?.consigne || ""),
      codeAvant: String(b?.codeAvant || ""),
      codeApres: String(b?.codeApres || ""),
      options: Array.isArray(b?.options) ? b.options.map((o) => String(o ?? "").trim()).filter(Boolean) : [],
      bonneReponse: String(b?.bonneReponse ?? "").trim(),
      points: Array.isArray(b?.points) ? b.points.map((p) => String(p ?? "").trim()).filter(Boolean) : [],
      prochaineLecon: String(b?.prochaineLecon || ""),
    }))
    .filter((b) => {
      if (b.type === "texte") return !!b.texte.trim();
      if (b.type === "code") return !!b.code.trim() || !!b.texte.trim();
      if (b.type === "exercice") return !!b.consigne.trim() || !!b.texte.trim();
      if (b.type === "resume") return b.points.length > 0 || !!b.prochaineLecon.trim();
      return false;
    });
}

function validerContenu(contenu) {
  if (!contenu || typeof contenu !== "object") {
    return { ok: false, message: "Le contenu est obligatoire." };
  }
  const type = String(contenu.type || "").toLowerCase().trim();
  if (!TYPES_CONTENU_VALIDES.includes(type)) {
    return { ok: false, message: "Type de contenu invalide." };
  }

  // --- Texte SoloLearn ---
  if (type === "texte") {
    const blocs = nettoyerBlocs(contenu.blocs);
    if (!blocs.length) {
      return { ok: false, message: "Ajoute au moins une leçon." };
    }
    for (let i = 0; i < blocs.length; i++) {
      const b = blocs[i];
      const n = i + 1;
      if (!TYPES_BLOC_VALIDES.includes(b.type)) {
        return { ok: false, message: `Leçon ${n} : Type de bloc invalide.` };
      }
      if (b.type === "texte" && !b.texte.trim()) {
        return { ok: false, message: `Leçon ${n} (Texte) : le texte est obligatoire.` };
      }
      if (b.type === "code" && !b.code.trim() && !b.texte.trim()) {
        return { ok: false, message: `Leçon ${n} (Code) : le code est obligatoire.` };
      }
      if (b.type === "exercice" && !b.consigne.trim() && !b.texte.trim()) {
        return { ok: false, message: `Leçon ${n} (Exercice) : la consigne est obligatoire.` };
      }
      if (b.type === "exercice" && b.options.length < 2) {
        return { ok: false, message: `Leçon ${n} (Exercice) : ajoute au moins 2 options.` };
      }
      if (b.type === "exercice" && !b.bonneReponse) {
        return { ok: false, message: `Leçon ${n} (Exercice) : choisis la bonne réponse.` };
      }
      if (b.type === "resume" && !b.points.length) {
        return { ok: false, message: `Leçon ${n} (Résumé) : ajoute au moins 1 point à retenir.` };
      }
    }

    const quizFin = parseQuizFin(contenu.quizFin);
    if (!quizFin.length) {
      return { ok: false, message: "Ajoute au moins une question complète pour le quiz de fin." };
    }
    for (let i = 0; i < quizFin.length; i++) {
      const q = quizFin[i];
      if (q.options.length !== 4 || q.options.some((o) => !o)) {
        return { ok: false, message: `Question ${i + 1} du quiz : remplis les 4 options.` };
      }
      if (!Number.isInteger(q.bonneReponse) || q.bonneReponse < 0 || q.bonneReponse > 3) {
        return { ok: false, message: `Question ${i + 1} du quiz : choisis la bonne réponse.` };
      }
    }

    return {
      ok: true,
      contenu: {
        type: "texte",
        texte: blocs.map((b) => b.texte || b.consigne || b.code || b.points.join(" ")).join("\n\n"),
        blocs,
        quizFin,
      },
    };
  }

  // --- Video / PDF / URL (ancien fonctionnement, gardé tel quel) ---
  if (!String(contenu.url || "").trim()) {
    return { ok: false, message: "Le lien du contenu est obligatoire." };
  }
  return { ok: true, contenu: { type, url: String(contenu.url).trim() } };
}

function formaterModule(m) {
  const obj = m.toJSON ? m.toJSON() : { ...m };
  const contenu = parseContenu(obj.contenu);
  return { ...obj, contenu, blocs: contenu?.blocs || [], quizFin: contenu?.quizFin || [] };
}

async function verifierFormationFormateur(numFormation, idUtilisateur) {
  const formation = await Formation.findOne({ where: { numFormation } });
  if (!formation) return { erreur: "Formation introuvable.", statut: 404 };
  if (formation.idFormateur && String(formation.idFormateur) !== String(idUtilisateur)) {
    return { erreur: "Vous n'avez pas accès à cette formation.", statut: 403 };
  }
  return { formation };
}

/* ================= CONTROLLERS ================= */

// GET /api/.../modules/formations — formations du formateur pour le select
exports.obtenirFormationsModules = async (req, res) => {
  try {
    const idUtilisateur = req.utilisateur?.idUtilisateur || req.user?.idUtilisateur || req.utilisateur?.id;
    const formations = await Formation.findAll({
      where: idUtilisateur ? { idFormateur: idUtilisateur } : {},
      order: [["numFormation", "DESC"]],
    });
    return res.json(formations);
  } catch (e) {
    console.error("obtenirFormationsModules:", e);
    return res.status(500).json({ message: "Erreur serveur." });
  }
};

// GET /api/.../modules/statistiques
exports.obtenirStatistiquesModules = async (req, res) => {
  try {
    const idUtilisateur = req.utilisateur?.idUtilisateur || req.user?.idUtilisateur || req.utilisateur?.id;
    const whereFormation = idUtilisateur ? { idFormateur: idUtilisateur } : {};
    const formations = await Formation.findAll({ where: whereFormation, attributes: ["numFormation"] });
    const ids = formations.map((f) => f.numFormation);
    const total = ids.length ? await Module.count({ where: { numFormation: { [Op.in]: ids } } }) : 0;
    return res.json({ total, totalModules: total, totalFormations: ids.length });
  } catch (e) {
    console.error("obtenirStatistiquesModules:", e);
    return res.status(500).json({ message: "Erreur serveur." });
  }
};

// GET /api/.../modules?numFormation=...
exports.obtenirModules = async (req, res) => {
  try {
    const { numFormation } = req.query;
    const where = {};
    if (numFormation) where.numFormation = numFormation;
    const modules = await Module.findAll({ where, order: [["ordre", "ASC"]] });
    return res.json(modules.map(formaterModule));
  } catch (e) {
    console.error("obtenirModules:", e);
    return res.status(500).json({ message: "Erreur serveur." });
  }
};

// GET /api/.../modules/:id
exports.obtenirModule = async (req, res) => {
  try {
    const module = await Module.findByPk(req.params.id);
    if (!module) return res.status(404).json({ message: "Module introuvable." });
    return res.json(formaterModule(module));
  } catch (e) {
    console.error("obtenirModule:", e);
    return res.status(500).json({ message: "Erreur serveur." });
  }
};

// POST /api/.../modules
exports.ajouterModule = async (req, res) => {
  try {
    const idUtilisateur = req.utilisateur?.idUtilisateur || req.user?.idUtilisateur || req.utilisateur?.id;
    const { titreModule, descriptionModule, ordre, numFormation, contenu } = req.body;

    if (!titreModule?.trim()) return res.status(400).json({ message: "Le titre du module est obligatoire." });
    if (!numFormation) return res.status(400).json({ message: "La formation est obligatoire." });

    const check = await verifierFormationFormateur(numFormation, idUtilisateur);
    if (check.erreur) return res.status(check.statut).json({ message: check.erreur });

    const ordreNum = Number(ordre);
    if (!Number.isInteger(ordreNum) || ordreNum < 1) {
      return res.status(400).json({ message: "L'ordre doit être un entier positif." });
    }
    const existe = await Module.findOne({ where: { numFormation, ordre: ordreNum } });
    if (existe) return res.status(400).json({ message: "Cet ordre existe déjà dans cette formation." });

    const contenuParse = parseContenu(contenu);
    const validation = validerContenu(contenuParse);
    if (!validation.ok) return res.status(400).json({ message: validation.message });

    const nouveau = await Module.create({
      titreModule: titreModule.trim(),
      descriptionModule: String(descriptionModule || "").trim(),
      ordre: ordreNum,
      numFormation,
      contenu: JSON.stringify(validation.contenu),
    });
    return res.status(201).json(formaterModule(nouveau));
  } catch (e) {
    console.error("ajouterModule:", e);
    return res.status(500).json({ message: "Erreur serveur." });
  }
};

// PUT /api/.../modules/:id
exports.modifierModule = async (req, res) => {
  try {
    const idUtilisateur = req.utilisateur?.idUtilisateur || req.user?.idUtilisateur || req.utilisateur?.id;
    const module = await Module.findByPk(req.params.id);
    if (!module) return res.status(404).json({ message: "Module introuvable." });

    const check = await verifierFormationFormateur(module.numFormation, idUtilisateur);
    if (check.erreur) return res.status(check.statut).json({ message: check.erreur });

    const { titreModule, descriptionModule, ordre, numFormation, contenu } = req.body;

    if (numFormation && String(numFormation) !== String(module.numFormation)) {
      const check2 = await verifierFormationFormateur(numFormation, idUtilisateur);
      if (check2.erreur) return res.status(check2.statut).json({ message: check2.erreur });
    }

    let contenuFinal = parseContenu(module.contenu);
    if (contenu !== undefined) {
      const contenuParse = parseContenu(contenu);
      const validation = validerContenu(contenuParse);
      if (!validation.ok) return res.status(400).json({ message: validation.message });
      contenuFinal = validation.contenu;
    }

    if (ordre !== undefined) {
      const ordreNum = Number(ordre);
      if (!Number.isInteger(ordreNum) || ordreNum < 1) {
        return res.status(400).json({ message: "L'ordre doit être un entier positif." });
      }
      const existe = await Module.findOne({
        where: {
          numFormation: numFormation || module.numFormation,
          ordre: ordreNum,
          [Op.not]: { numModule: module.numModule, codeModule: module.codeModule, id: module.id },
        },
      });
      // Fallback simple si numModule/codeModule/id ne correspondent pas au modèle
      const existeSimple = existe || (await Module.findOne({
        where: { numFormation: numFormation || module.numFormation, ordre: ordreNum },
      }).then((m) => (m && String(m.numModule || m.codeModule || m.id) !== String(module.numModule || module.codeModule || module.id) ? m : null)));
      if (existeSimple) return res.status(400).json({ message: "Cet ordre existe déjà dans cette formation." });
      module.ordre = ordreNum;
    }

    if (titreModule !== undefined) module.titreModule = String(titreModule).trim();
    if (descriptionModule !== undefined) module.descriptionModule = String(descriptionModule).trim();
    if (numFormation !== undefined) module.numFormation = numFormation;
    module.contenu = JSON.stringify(contenuFinal);

    await module.save();
    return res.json(formaterModule(module));
  } catch (e) {
    console.error("modifierModule:", e);
    return res.status(500).json({ message: "Erreur serveur." });
  }
};

// DELETE /api/.../modules/:id
exports.supprimerModule = async (req, res) => {
  try {
    const idUtilisateur = req.utilisateur?.idUtilisateur || req.user?.idUtilisateur || req.utilisateur?.id;
    const module = await Module.findByPk(req.params.id);
    if (!module) return res.status(404).json({ message: "Module introuvable." });

    const check = await verifierFormationFormateur(module.numFormation, idUtilisateur);
    if (check.erreur) return res.status(check.statut).json({ message: check.erreur });

    await module.destroy();
    return res.json({ message: "Module supprimé." });
  } catch (e) {
    console.error("supprimerModule:", e);
    return res.status(500).json({ message: "Erreur serveur." });
  }
};