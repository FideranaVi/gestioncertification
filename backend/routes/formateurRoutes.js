// backend/routes/formateurRoutes.js
const express = require("express");
const router = express.Router();
const { Op } = require("sequelize");
const evaluationController = require("../controllers/evaluationController");
const certificatController = require("../controllers/certificatController");
const quizFinalController = require("../controllers/quizFinalController");
const tentativeQuizController = require("../controllers/tentativeQuizController");

const {
  obtenirDashboardFormateur,
  obtenirStatsDashboardFormateur,
  obtenirModulesFormateur,
  basculerPublierFormation
} = require("../controllers/formateurController");

const quizController = require("../controllers/quizController");
const questionController = require("../controllers/questionController");

const { db, obtenirIdUtilisateur } = require("../controllers/utilsController");
const { Formation, Module, Utilisateur } = db;


const SuiviFormation =
  db.SuiviFormation ||
  db.SuiviFormations ||
  db.Inscription ||
  db.Inscriptions ||
  db.Suivi ||
  null;


async function compterApprenantsParFormation(idsFormations) {
  const compteur = {};
  if (!SuiviFormation || !idsFormations.length) return compteur;
  try {
    const suivis = await SuiviFormation.findAll({
      where: { numFormation: { [Op.in]: idsFormations } },
      attributes: ["numFormation", "idApprenant"],
      raw: true,
    });
    const vus = {};
    suivis.forEach((s) => {
      const idF = Number(s.numFormation);
      if (Number.isNaN(idF)) return;
      if (!vus[idF]) vus[idF] = new Set();
      vus[idF].add(String(s.idApprenant));
    });
    Object.keys(vus).forEach((idF) => { compteur[idF] = vus[idF].size; });
  } catch (e) {
    console.log("Erreur comptage apprenants inscrits:", e.message);
  }
  return compteur;
}


let moduleController = null;
try { moduleController = require("../controllers/moduleController"); } catch (e) { moduleController = null; }

const { authMiddleware, verifierRole } = require("../middlewares/authMiddleware");
router.use(authMiddleware);
router.use(verifierRole("formateur", "admin"));

// ✅ STATS DASHBOARD : avant /dashboard, sinon /dashboard peut capter la requête
router.get("/dashboard/stats", obtenirStatsDashboardFormateur);
router.get("/dashboard", obtenirDashboardFormateur);
router.get("/modules", obtenirModulesFormateur);

// ===== MODULES : POST manquant pour la création IA depuis le chat =====
router.post("/modules", async (req, res) => {
  const fn = moduleController && (
    moduleController.ajouterModule ||
    moduleController.creerModule ||
    moduleController.ajouterModuleFormateur ||
    moduleController.createModule
  );
  if (fn) return fn(req, res);

  try {
    const idFormateur = obtenirIdUtilisateur(req);
    if (!idFormateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    const { titreModule, titre, descriptionModule, description, ordre, ordreModule, numFormation, contenu } = req.body || {};
    const titreFinal = String(titreModule || titre || "").slice(0, 150);
    if (!titreFinal) return res.status(400).json({ message: "Le titre du module est obligatoire." });
    if (!numFormation) return res.status(400).json({ message: "La formation est obligatoire." });

    const formation = await Formation.findOne({ where: { numFormation, idFormateur } });
    if (!formation) return res.status(404).json({ message: "Formation introuvable." });

    const moduleCree = await Module.create({
      titreModule: titreFinal,
      descriptionModule: String(descriptionModule || description || "").slice(0, 250),
      ordre: Number(ordre ?? ordreModule ?? 1) || 1,
      numFormation: Number(numFormation),
      idFormateur,
      contenu: typeof contenu === "string" ? contenu : JSON.stringify(contenu || { type: "texte", texte: "", blocs: [] }),
    });
    return res.status(201).json({ message: "Module créé.", module: moduleCree });
  } catch (error) {
    console.error("Erreur POST /formateur/modules :", error);
    return res.status(500).json({ message: "Impossible de créer le module.", error: error.message });
  }
});

// ===== PROFIL : la page essaie /profil, /me, /profile =====
const obtenirProfilFormateur = async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);
    if (!idFormateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    const user = await Utilisateur.findOne({
      where: { idUtilisateur: idFormateur },
      attributes: ["idUtilisateur", "nom", "prenom", "email", "username", "photo", "role"],
      raw: true,
    });
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable." });
    return res.status(200).json({ utilisateur: user, formateur: user });
  } catch (error) {
    console.error("Erreur profil formateur :", error);
    return res.status(500).json({ message: "Impossible de récupérer le profil.", error: error.message });
  }
};
router.get("/profil", obtenirProfilFormateur);
router.get("/me", obtenirProfilFormateur);
router.get("/profile", obtenirProfilFormateur);

// ===== FORMATIONS : la page appelle GET /formations + POST + DELETE =====
router.get("/formations", async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);
    if (!idFormateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    const formations = await Formation.findAll({
      where: { idFormateur },
      order: [["numFormation", "DESC"]],
    });

    const ids = formations.map((f) => Number(f.numFormation));

    // ✅ FIX : nb d'apprenants inscrits par formation
    const compteur = await compterApprenantsParFormation(ids);

    // ✅ Modules rattachés (la page compte formation.modules.length,
    // et Publier exige au moins 1 module)
    const modulesParFormation = {};
    if (ids.length) {
      const modules = await Module.findAll({
        where: { numFormation: { [Op.in]: ids } },
        attributes: ["codeModule", "titreModule", "descriptionModule", "ordre", "numFormation"],
        order: [["ordre", "ASC"]],
        raw: true,
      }).catch(() => []);
      modules.forEach((m) => {
        const idF = Number(m.numFormation);
        if (!modulesParFormation[idF]) modulesParFormation[idF] = [];
        modulesParFormation[idF].push(m);
      });
    }

    const formationsAvecNb = formations.map((f) => {
      const plain = typeof f.toJSON === "function" ? f.toJSON() : { ...f };
      const nb = compteur[Number(plain.numFormation)] || 0;
      const modules = modulesParFormation[Number(plain.numFormation)] || [];
      return {
        ...plain,
        modules,
        nombreModules: modules.length,
        nombreApprenants: nb,
        nombreInscrits: nb,
        totalApprenants: nb,
      };
    });

    const totalInscriptions = formationsAvecNb.reduce((t, f) => t + f.nombreApprenants, 0);
    return res.status(200).json({ formations: formationsAvecNb, data: formationsAvecNb, totalInscriptions });
  } catch (error) {
    console.error("Erreur GET /formateur/formations :", error);
    return res.status(500).json({ message: "Impossible de récupérer les formations.", error: error.message });
  }
});

router.post("/formations", async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);
    if (!idFormateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    const { titre, description, dateDebut, dateFin } = req.body || {};
    if (!String(titre || "").trim()) return res.status(400).json({ message: "Le titre de la formation est obligatoire." });
    if (!dateDebut) return res.status(400).json({ message: "La date de début est obligatoire." });
    const formation = await Formation.create({
      titre: String(titre).trim().slice(0, 100),
      description: String(description || "").slice(0, 250),
      dateDebut,
      dateFin: dateFin || null,
      idFormateur,
      publie: false,
    });
    return res.status(201).json({ message: "Formation créée.", formation });
  } catch (error) {
    console.error("Erreur POST /formateur/formations :", error);
    return res.status(500).json({ message: "Impossible de créer la formation.", error: error.message });
  }
});

router.get("/formations/:id", async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);
    const formation = await Formation.findOne({ where: { numFormation: req.params.id, idFormateur } });
    if (!formation) return res.status(404).json({ message: "Formation introuvable." });
    const compteur = await compterApprenantsParFormation([Number(req.params.id)]);
    const nb = compteur[Number(req.params.id)] || 0;
    const plain = typeof formation.toJSON === "function" ? formation.toJSON() : { ...formation };
    return res.status(200).json({ formation: { ...plain, nombreApprenants: nb, nombreInscrits: nb, totalApprenants: nb } });
  } catch (error) {
    return res.status(500).json({ message: "Impossible de récupérer la formation.", error: error.message });
  }
});

router.put("/formations/:id", async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);
    const formation = await Formation.findOne({ where: { numFormation: req.params.id, idFormateur } });
    if (!formation) return res.status(404).json({ message: "Formation introuvable." });
    const { titre, description, dateDebut, dateFin } = req.body || {};
    if (titre != null) formation.titre = String(titre).slice(0, 100);
    if (description != null) formation.description = String(description).slice(0, 250);
    if (dateDebut != null) formation.dateDebut = dateDebut;
    if (dateFin !== undefined) formation.dateFin = dateFin || null;
    await formation.save();
    return res.status(200).json({ message: "Formation modifiée.", formation });
  } catch (error) {
    return res.status(500).json({ message: "Impossible de modifier la formation.", error: error.message });
  }
});

router.delete("/formations/:id", async (req, res) => {
  try {
    const idFormateur = obtenirIdUtilisateur(req);
    const formation = await Formation.findOne({ where: { numFormation: req.params.id, idFormateur } });
    if (!formation) return res.status(404).json({ message: "Formation introuvable." });
    await formation.destroy();
    return res.status(200).json({ message: "Formation supprimée." });
  } catch (error) {
    console.error("Erreur DELETE /formateur/formations/:id :", error);
    return res.status(500).json({ message: "Impossible de supprimer la formation.", error: error.message });
  }
});

router.patch("/formations/:id/publier", basculerPublierFormation);
router.post("/formations/:id/publier", basculerPublierFormation);

// ===== INSCRIPTIONS : ✅ FIX NOM — on renvoie nomApprenant + titreFormation,
// sinon la notification affiche "Apprenant #22 a suivi votre formation" =====
router.get("/inscriptions", async (req, res) => {
  try {
    if (!SuiviFormation) return res.status(200).json({ inscriptions: [], data: [] });
    const idFormateur = obtenirIdUtilisateur(req);
    const mesFormations = await Formation.findAll({
      where: { idFormateur },
      attributes: ["numFormation", "titre"],
      raw: true,
    });
    const ids = mesFormations.map((f) => Number(f.numFormation));
    if (!ids.length) return res.status(200).json({ inscriptions: [], data: [] });

    const suivis = await SuiviFormation.findAll({
      where: { numFormation: { [Op.in]: ids } },
      raw: true,
    }).catch(() => []);

    // ✅ On va chercher les noms des apprenants (prenom, nom, username)
    const idsApprenants = [...new Set(suivis.map((s) => s.idApprenant).filter((x) => x != null))];
    const apprenants = idsApprenants.length
      ? await Utilisateur.findAll({
          where: { idUtilisateur: { [Op.in]: idsApprenants } },
          attributes: ["idUtilisateur", "nom", "prenom", "username"],
          raw: true,
        }).catch(() => [])
      : [];
    const apprenantParId = {};
    apprenants.forEach((u) => { apprenantParId[String(u.idUtilisateur)] = u; });

    const titreParFormation = {};
    mesFormations.forEach((f) => { titreParFormation[String(f.numFormation)] = f.titre; });

    const inscriptions = suivis.map((s) => {
      const u = apprenantParId[String(s.idApprenant)] || {};
      const nomApprenant =
        [u.prenom, u.nom].filter(Boolean).join(" ").trim() ||
        u.username ||
        null;
      return {
        ...s,
        apprenant: u.idUtilisateur ? u : null,
        nomApprenant,
        titreFormation: titreParFormation[String(s.numFormation)] || null,
      };
    });

    return res.status(200).json({ inscriptions, data: inscriptions, suivis: inscriptions });
  } catch (error) {
    console.error("Erreur GET /formateur/inscriptions :", error);
    return res.status(200).json({ inscriptions: [], data: [] });
  }
});

router.get("/quiz/statistiques", quizController.obtenirStatistiquesQuiz);
router.get("/quiz", quizController.obtenirQuiz);
router.get("/quiz/:id", quizController.obtenirQuizParId);
router.post("/quiz", quizController.ajouterQuiz);
router.put("/quiz/:id", quizController.modifierQuiz);
router.delete("/quiz/:id", quizController.supprimerQuiz);

router.get("/questions", questionController.obtenirQuestions);
router.get("/questions/:id", questionController.obtenirQuestion);
router.post("/questions", questionController.ajouterQuestion);
router.put("/questions/:id", questionController.modifierQuestion);
router.delete("/questions/:id", questionController.supprimerQuestion);

router.post("/questions/:id/reponses", questionController.ajouterReponse);
router.put("/reponses/:id", questionController.modifierReponse);
router.delete("/reponses/:id", questionController.supprimerReponse);

router.get("/evaluations", evaluationController.obtenirEvaluations);
router.get("/evaluations/:id", evaluationController.obtenirEvaluationParId);

router.get("/tentatives", tentativeQuizController.obtenirTentativesFormateur);
router.patch("/tentatives/:id/certificat", tentativeQuizController.validerCertificatTentative);
router.patch("/tentatives/:id/surveillance", tentativeQuizController.modifierStatutSurveillance);

router.get("/certificats", certificatController.obtenirCertificats);
router.get("/certificats/:id", certificatController.obtenirCertificat);
router.patch("/certificats/:id", certificatController.modifierStatutCertificat);
router.patch("/certificats/:id/statut", certificatController.modifierStatutCertificat);

router.get("/formations/:numFormation/quiz-final", quizFinalController.obtenirQuizFinal);
router.post("/formations/:numFormation/quiz-final", quizFinalController.ajouterQuizFinal);

module.exports = router;