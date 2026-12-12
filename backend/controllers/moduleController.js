// backend/controllers/moduleController.js
const { Op } = require("sequelize");
const Module = require("../models/Module");
const Formation = require("../models/Formation");

// ✅ JOURNAL — juste l'import, rien d'autre en haut
const { enregistrerActivite } = require("../utils/journal");

const TYPES_BLOC_VALIDES = ["texte", "code", "exercice", "resume"];
const TYPES_CONTENU_VALIDES = ["texte", "video", "pdf", "url"];

function parseContenu(contenu) {
  if (!contenu) return null;
  if (typeof contenu === "string") {
    try { return JSON.parse(contenu); } catch { return { type: "texte", texte: contenu, blocs: [], contenus: [], quizFin: [] }; }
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
    .map((q) => {
      // FIX : accepte question OU enonce, options OU reponses
      let options = [];
      let bonneReponse = 0;
      if (Array.isArray(q?.options)) {
        options = q.options.map((o) => String(typeof o === "string" ? o : o?.libelle ?? o?.texte ?? "").trim());
        bonneReponse = Number(q?.bonneReponse) || 0;
      } else if (Array.isArray(q?.reponses)) {
        options = q.reponses.map((r) => String(typeof r === "string" ? r : r?.libelle ?? r?.texte ?? "").trim());
        const idx = q.reponses.findIndex((r) => typeof r === "object" && (r?.esCorrect ?? r?.estCorrecte ?? r?.correct ?? r?.isCorrect));
        bonneReponse = idx >= 0 ? idx : 0;
      }
      return {
        question: String(q?.question || q?.enonce || "").trim(),
        options,
        bonneReponse,
      };
    })
    .filter((q) => q.question);
}

// FIX CONTENU N°1 : normalise les contenus externes video/pdf/url
function normaliserContenus(contenus) {
  if (!Array.isArray(contenus)) return [];
  return contenus.map((c, i) => {
    if (typeof c === "string") {
      const url = c.trim();
      let type = "url";
      if (/youtube|youtu\.be|\.mp4|\.webm/i.test(url)) type = "video";
      else if (/\.pdf/i.test(url)) type = "pdf";
      return { type, titre: `Ressource ${i + 1}`, url, description: "" };
    }
    const raw = String(c?.type || c?.typeContenu || "url").toLowerCase().trim();
    const type = raw === "lien" || raw === "link" ? "url" : raw === "document" || raw === "fichier" ? "pdf" : raw === "youtube" ? "video" : TYPES_CONTENU_VALIDES.includes(raw) ? raw : "url";
    const url = String(c?.url || c?.lien || c?.link || c?.src || "").trim();
    if (!url) return null;
    return {
      type,
      titre: String(c?.titre || c?.nom || (type === "video" ? `Vidéo ${i + 1}` : type === "pdf" ? `Document ${i + 1}` : `Lien ${i + 1}`)),
      url,
      description: String(c?.description || ""),
    };
  }).filter(Boolean);
}

function nettoyerBlocs(blocs) {
  if (!Array.isArray(blocs)) return [];
  return blocs
    .map((b) => {
      // FIX CONTENU N°2 : mappe les anciens types IA cours/lesson/introduction -> texte
      let rawType = String(b?.type || "texte").toLowerCase().trim();
      const mapType = { cours: "texte", lesson: "texte", lecon: "texte", leçon: "texte", introduction: "texte", chapitre: "texte", article: "texte", text: "texte", texte_long: "texte" };
      if (mapType[rawType]) rawType = mapType[rawType];
      // FIX CONTENU N°3 : C'EST LE BUG PRINCIPAL
      // Avant : texte = b?.texte seulement -> si l'IA envoie "contenu", texte = "" -> bloc jeté
      // Après : texte = texte OU contenu OU description OU explication OU consigne
      const texte = String(b?.texte ?? b?.contenu ?? b?.description ?? b?.explication ?? b?.consigne ?? "");
      return {
        type: rawType,
        titre: String(b?.titre || "").trim(),
        texte,
        contenu: texte,
        code: String(b?.code ?? ""),
        langage: String(b?.langage || "").trim(),
        consigne: String(b?.consigne || b?.question || ""),
        codeAvant: String(b?.codeAvant || ""),
        codeApres: String(b?.codeApres || ""),
        options: Array.isArray(b?.options) ? b.options.map((o) => String(typeof o === "string" ? o : o?.libelle ?? o?.texte ?? "").trim()).filter(Boolean) : [],
        bonneReponse: String(b?.bonneReponse ?? b?.solution ?? "").trim(),
        points: Array.isArray(b?.points) ? b.points.map((p) => String(p ?? "").trim()).filter(Boolean) : [],
        prochaineLecon: String(b?.prochaineLecon || ""),
      };
    })
    .filter((b) => {
      if (b.type === "texte") return !!b.texte.trim();
      if (b.type === "code") return !!b.code.trim() || !!b.texte.trim();
      if (b.type === "exercice") return !!b.consigne.trim() || !!b.texte.trim();
      if (b.type === "resume") return b.points.length > 0 || !!b.prochaineLecon.trim() || !!b.texte.trim();
      return false;
    });
}

// NOUVEAU: normalise les types que l'IA invente
function normaliserTypeContenu(contenu) {
  if (!contenu || typeof contenu !== "object") return "texte";
  let t = String(contenu.type || contenu.typeContenu || "").toLowerCase().trim();
  const map = {
    cours: "texte",
    lesson: "texte",
    lecon: "texte",
    leçon: "texte",
    introduction: "texte",
    texte_long: "texte",
    text: "texte",
    article: "texte",
    chapitre: "texte",
    youtube: "video",
    lien: "url",
    link: "url",
    document: "pdf",
    fichier: "pdf",
  };
  if (map[t]) return map[t];
  if (TYPES_CONTENU_VALIDES.includes(t)) return t;
  const url = String(contenu.url || contenu.lien || contenu.link || "").toLowerCase();
  if (url.includes("youtube") || url.includes("youtu.be") || url.includes(".mp4")) return "video";
  if (url.endsWith(".pdf")) return "pdf";
  if (url.startsWith("http")) return "url";
  return "texte";
}

function validerContenu(contenu) {
  if (!contenu || typeof contenu !== "object") {
    return { ok: false, message: "Le contenu est obligatoire." };
  }
  const type = normaliserTypeContenu(contenu);
  // FIX : on garde TOUJOURS les contenus video/pdf/url, même si type = texte
  const contenusExternes = normaliserContenus(contenu.contenus || contenu.ressources || contenu.resources || []);

  if (type === "texte") {
    let blocs = nettoyerBlocs(contenu.blocs);

    if (!blocs.length && String(contenu.texte || "").trim()) {
      blocs = [{
        type: "texte",
        titre: String(contenu.titre || "").trim(),
        texte: String(contenu.texte),
        contenu: String(contenu.texte),
        code: "",
        langage: "",
        consigne: "",
        codeAvant: "",
        codeApres: "",
        options: [],
        bonneReponse: "",
        points: [],
        prochaineLecon: "",
      }];
    }

    if (!blocs.length && Array.isArray(contenu.paragraphes)) {
      blocs = contenu.paragraphes.map((p) => ({
        type: "texte", titre: "", texte: String(p || ""), contenu: String(p || ""),
        code: "", langage: "", consigne: "", codeAvant: "", codeApres: "",
        options: [], bonneReponse: "", points: [], prochaineLecon: "",
      })).filter((b) => b.texte.trim());
    }

    if (!blocs.length && String(contenu.contenu || contenu.description || "").trim()) {
      const txt = String(contenu.contenu || contenu.description);
      blocs = [{
        type: "texte", titre: "", texte: txt, contenu: txt,
        code: "", langage: "", consigne: "", codeAvant: "", codeApres: "",
        options: [], bonneReponse: "", points: [], prochaineLecon: "",
      }];
    }

    // FIX : si le contenu est une URL seule dans texte, on la met en contenus, pas en bloc vide
    if (!blocs.length && contenusExternes.length > 0) {
      blocs = [{ type: "texte", titre: "Contenu du module", texte: "Voir les ressources ci-dessous.", contenu: "Voir les ressources ci-dessous.", code: "", langage: "", consigne: "", codeAvant: "", codeApres: "", options: [], bonneReponse: "", points: [], prochaineLecon: "" }];
    }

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
      if (b.type === "resume" && !b.points.length && !b.texte.trim()) {
        return { ok: false, message: `Leçon ${n} (Résumé) : ajoute au moins 1 point à retenir.` };
      }
    }

    const quizFin = parseQuizFin(contenu.quizFin);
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
        contenus: contenusExternes,
        quizFin,
      },
    };
  }

  // video / pdf / url - accepte url / lien / link
  const url = String(contenu.url || contenu.lien || contenu.link || "").trim();
  if (!url && contenusExternes.length === 0) {
    return { ok: false, message: "Le lien du contenu est obligatoire." };
  }
  // FIX : ne jette plus les blocs / contenus, on garde tout
  const blocs = nettoyerBlocs(contenu.blocs);
  const quizFin = parseQuizFin(contenu.quizFin);
  const contenusFinaux = contenusExternes.length ? contenusExternes : [{ type, titre: String(contenu.titre || "Ressource"), url, description: "" }];
  return {
    ok: true,
    contenu: {
      type: "texte",
      texte: String(contenu.texte || contenu.contenu || blocs.map((b) => b.texte).join("\n") || ""),
      url,
      blocs,
      contenus: contenusFinaux,
      quizFin,
    },
  };
}

// FIX : formaterModule renvoie TOUJOURS blocs + contenus + quizFin normalisés
function formaterModule(m) {
  const obj = m.toJSON ? m.toJSON() : { ...m };
  const contenuBrut = parseContenu(obj.contenu);
  const blocs = nettoyerBlocs(contenuBrut?.blocs || []);
  const contenus = normaliserContenus(contenuBrut?.contenus || contenuBrut?.ressources || []);
  // Cas ancien module video/pdf/url seul : on le remet en contenus
  if (contenus.length === 0 && contenuBrut?.url) {
    const c = normaliserContenus([{ type: contenuBrut.type, titre: contenuBrut.titre, url: contenuBrut.url }]);
    contenus.push(...c);
  }
  // Cas ancien module : texte seul sans blocs
  let blocsFinaux = blocs;
  if (blocsFinaux.length === 0 && String(contenuBrut?.texte || contenuBrut?.contenu || "").trim()) {
    const txt = String(contenuBrut.texte || contenuBrut.contenu);
    blocsFinaux = [{ type: "texte", titre: "", texte: txt, contenu: txt, code: "", langage: "", consigne: "", codeAvant: "", codeApres: "", options: [], bonneReponse: "", points: [], prochaineLecon: "" }];
  }
  const contenu = {
    type: "texte",
    texte: blocsFinaux.map((b) => b.texte).join("\n") || String(contenuBrut?.texte || ""),
    blocs: blocsFinaux,
    contenus,
    quizFin: parseQuizFin(contenuBrut?.quizFin),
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
}

function getIdUtilisateur(req) {
  return req.utilisateur?.idUtilisateur || req.utilisateur?.id || req.user?.idUtilisateur || req.user?.id;
}

function getRole(req) {
  const r = req.utilisateur?.role || req.utilisateur?.type || req.user?.role || req.user?.type || "";
  return String(r).toLowerCase().trim();
}

async function trouverModule(id) {
  let m = null;
  try { m = await Module.findByPk(id); } catch {}
  if (m) return m;
  m = await Module.findOne({ where: { [Op.or]: [{ numModule: id }, { codeModule: id }] } }).catch(() => null);
  return m;
}

function getCleModule(m) {
  return String(m.numModule ?? m.codeModule ?? m.id ?? "");
}

async function verifierFormationFormateur(numFormation, idUtilisateur) {
  const formation = await Formation.findOne({ where: { numFormation } });
  if (!formation) return { erreur: "Formation introuvable.", statut: 404 };
  if (formation.idFormateur && idUtilisateur && String(formation.idFormateur) !== String(idUtilisateur)) {
    return { erreur: "Vous n'avez pas accès à cette formation.", statut: 403 };
  }
  return { formation };
}

async function verifierAccesModule(module, req) {
  const idUtilisateur = getIdUtilisateur(req);
  const role = getRole(req);

  if (role === "formateur") {
    if (module.idFormateur && idUtilisateur && String(module.idFormateur) !== String(idUtilisateur)) {
      return { erreur: "Vous n'avez pas accès à ce module.", statut: 403 };
    }
    if (!module.idFormateur) {
      const check = await verifierFormationFormateur(module.numFormation, idUtilisateur);
      if (check.erreur) return check;
    }
    return { ok: true };
  }

  const formation = await Formation.findOne({ where: { numFormation: module.numFormation } });
  if (!formation) return { erreur: "Formation introuvable.", statut: 404 };
  if (!formation.publie || !formation.actif) {
    return { erreur: "Cette formation n'est pas disponible.", statut: 403 };
  }
  return { ok: true, formation };
}

exports.obtenirFormationsModules = async (req, res) => {
  try {
    const idUtilisateur = getIdUtilisateur(req);
    const formations = await Formation.findAll({
      where: idUtilisateur ? { idFormateur: idUtilisateur } : {},
      order: [["numFormation", "DESC"]],
    });
    return res.json(formations);
  } catch (e) {
    console.error("obtenirFormationsModules:", e);
    return res.status(500).json({ message: "Erreur serveur: " + e.message });
  }
};

exports.obtenirStatistiquesModules = async (req, res) => {
  try {
    const idUtilisateur = getIdUtilisateur(req);
    const whereFormation = idUtilisateur ? { idFormateur: idUtilisateur } : {};
    const formations = await Formation.findAll({ where: whereFormation, attributes: ["numFormation"] });
    const ids = formations.map((f) => f.numFormation);
    const total = ids.length ? await Module.count({ where: { numFormation: { [Op.in]: ids }, ...(idUtilisateur ? { idFormateur: idUtilisateur } : {}) } }) : 0;
    return res.json({ total, totalModules: total, totalFormations: ids.length });
  } catch (e) {
    console.error("obtenirStatistiquesModules:", e);
    return res.status(500).json({ message: "Erreur serveur: " + e.message });
  }
};

exports.obtenirModules = async (req, res) => {
  try {
    const { numFormation } = req.query;
    const idUtilisateur = getIdUtilisateur(req);
    const role = getRole(req);
    const where = {};
    if (numFormation) where.numFormation = numFormation;

    if (role === "formateur" && idUtilisateur) {
      where.idFormateur = idUtilisateur;
    }

    if (role === "apprenant" && numFormation) {
      const formation = await Formation.findOne({ where: { numFormation } });
      if (!formation || !formation.publie || !formation.actif) {
        return res.json([]);
      }
    }

    const modules = await Module.findAll({ where, order: [["ordre", "ASC"]] });
    return res.json(modules.map(formaterModule));
  } catch (e) {
    console.error("obtenirModules:", e);
    return res.status(500).json({ message: "Erreur serveur: " + e.message });
  }
};

exports.obtenirModule = async (req, res) => {
  try {
    const module = await trouverModule(req.params.id);
    if (!module) return res.status(404).json({ message: "Module introuvable." });
    const acces = await verifierAccesModule(module, req);
    if (acces.erreur) return res.status(acces.statut).json({ message: acces.erreur });
    return res.json(formaterModule(module));
  } catch (e) {
    console.error("obtenirModule:", e);
    return res.status(500).json({ message: "Erreur serveur: " + e.message });
  }
};

exports.ajouterModule = async (req, res) => {
  try {
    const idUtilisateur = getIdUtilisateur(req);
    const { titreModule, descriptionModule, ordre, numFormation, contenu } = req.body;

    if (!titreModule?.trim()) return res.status(400).json({ message: "Le titre du module est obligatoire." });
    if (!numFormation) return res.status(400).json({ message: "La formation est obligatoire." });

    const check = await verifierFormationFormateur(numFormation, idUtilisateur);
    if (check.erreur) return res.status(check.statut).json({ message: check.erreur });

    const ordreNum = Number(ordre);
    if (!Number.isInteger(ordreNum) || ordreNum < 1) {
      return res.status(400).json({ message: "L'ordre doit être un entier positif." });
    }
    const existe = await Module.findOne({ where: { numFormation, ordre: ordreNum, ...(idUtilisateur ? { idFormateur: idUtilisateur } : {}) } });
    if (existe) return res.status(400).json({ message: "Cet ordre existe déjà dans cette formation." });

    const contenuParse = parseContenu(contenu);
    const validation = validerContenu(contenuParse);
    if (!validation.ok) return res.status(400).json({ message: validation.message });

    const nouveau = await Module.create({
      titreModule: titreModule.trim(),
      descriptionModule: String(descriptionModule || "").trim(),
      ordre: ordreNum,
      numFormation,
      idFormateur: idUtilisateur,
      contenu: JSON.stringify(validation.contenu),
    });
    // ✅ JOURNAL — Création module
    await enregistrerActivite(req, { action: "Création module", description: `Module créé : « ${nouveau.titreModule} » (formation #${nouveau.numFormation})`, typeAction: "module" });
    return res.status(201).json(formaterModule(nouveau));
  } catch (e) {
    console.error("ajouterModule:", e);
    return res.status(500).json({ message: "Erreur serveur: " + e.message });
  }
};

exports.modifierModule = async (req, res) => {
  try {
    const idUtilisateur = getIdUtilisateur(req);
    const module = await trouverModule(req.params.id);
    if (!module) return res.status(404).json({ message: "Module introuvable." });

    if (module.idFormateur && idUtilisateur && String(module.idFormateur) !== String(idUtilisateur)) {
      return res.status(403).json({ message: "Vous n'avez pas accès à ce module." });
    }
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

      const conflit = await Module.findOne({
        where: { numFormation: numFormation || module.numFormation, ordre: ordreNum },
      });
      if (conflit && getCleModule(conflit) !== getCleModule(module)) {
        return res.status(400).json({ message: "Cet ordre existe déjà dans cette formation." });
      }
      module.ordre = ordreNum;
    }

    if (titreModule !== undefined) module.titreModule = String(titreModule).trim();
    if (descriptionModule !== undefined) module.descriptionModule = String(descriptionModule).trim();
    if (numFormation !== undefined) module.numFormation = numFormation;
    if (!module.idFormateur && idUtilisateur) module.idFormateur = idUtilisateur;
    module.contenu = JSON.stringify(contenuFinal);

    await module.save();
    // ✅ JOURNAL — Modification module
    await enregistrerActivite(req, { action: "Modification module", description: `Module modifié : « ${module.titreModule} » (formation #${module.numFormation})`, typeAction: "module" });
    return res.json(formaterModule(module));
  } catch (e) {
    console.error("modifierModule:", e);
    return res.status(500).json({ message: "Erreur serveur: " + e.message });
  }
};

exports.supprimerModule = async (req, res) => {
  try {
    const idUtilisateur = getIdUtilisateur(req);
    const module = await trouverModule(req.params.id);
    if (!module) return res.status(404).json({ message: "Module introuvable." });

    if (module.idFormateur && idUtilisateur && String(module.idFormateur) !== String(idUtilisateur)) {
      return res.status(403).json({ message: "Vous n'avez pas accès à ce module." });
    }
    const check = await verifierFormationFormateur(module.numFormation, idUtilisateur);
    if (check.erreur) return res.status(check.statut).json({ message: check.erreur });

    // ✅ JOURNAL — on sauve le titre AVANT destroy, sinon il est vide après
    const titreSupprime = module.titreModule;
    const numFormationSupprime = module.numFormation;
    await module.destroy();
    // ✅ JOURNAL — Suppression module
    await enregistrerActivite(req, { action: "Suppression module", description: `Module supprimé : « ${titreSupprime} » (formation #${numFormationSupprime})`, typeAction: "module" });
    return res.json({ message: "Module supprimé." });
  } catch (e) {
    console.error("supprimerModule:", e);
    return res.status(500).json({ message: "Erreur serveur: " + e.message });
  }
};

exports.parseContenu = parseContenu;
exports.formaterModule = formaterModule;
exports.normaliserContenus = normaliserContenus;
exports.nettoyerBlocs = nettoyerBlocs;