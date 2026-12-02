const express = require("express");
const router = express.Router();

const {
  obtenirUtilisateurs,
  obtenirStatistiquesUtilisateurs,
  obtenirUtilisateur,
  ajouterUtilisateur,
  modifierUtilisateur,
  supprimerUtilisateur,
} = require("../controllers/utilisateurController");

const {
  authMiddleware,
  verifierRole,
} = require("../middlewares/authMiddleware");

// Models - MAJUSCULES comme chez toi
const Utilisateur = require("../models/Utilisateur");
const Formation = require("../models/Formation");
const Module = require("../models/Module");

router.use(authMiddleware);

// Accepte admin ET administrateur, parce que ton token dit "admin"
// mais ton utilisateurRoutes attend "administrateur"
router.use((req, res, next) => {
  const role = (
    req.utilisateur?.role ||
    req.user?.role ||
    req.decoded?.role ||
    req.auth?.role ||
    ""
  ).toLowerCase();

  if (role === "admin" || role === "administrateur") {
    return next();
  }
  // Sinon, essaie le verifierRole officiel
  if (typeof verifierRole === "function") {
    return verifierRole("administrateur")(req, res, next);
  }
  return res.status(403).json({ message: "Accès réservé à l'administrateur." });
});

// ========== STATISTIQUES GLOBALES POUR LE DASHBOARD ==========
// IMPORTANT : AVANT les routes avec :id
router.get("/statistiques", async (req, res) => {
  try {
    const totalUtilisateurs = await Utilisateur.count();
    const totalFormateurs = await Utilisateur.count({ where: { role: "formateur" } });
    const totalApprenants = await Utilisateur.count({ where: { role: "apprenant" } });
    const totalFormations = await Formation.count();
    const totalModules = await Module.count();
    const totalFormationsActives = await Formation.count({ where: { actif: true } });
    const totalUtilisateursActifs = await Utilisateur.count({ where: { actif: true } });

    return res.json({
      totalUtilisateurs,
      totalFormateurs,
      totalApprenants,
      totalFormations,
      totalModules,
      totalFormationsActives,
      totalUtilisateursActifs,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// ========== TES ROUTES UTILISATEURS - INTACTES ==========
// IMPORTANT : /statistiques AVANT /:id, sinon "statistiques" est pris pour un id
router.get("/utilisateurs/statistiques", obtenirStatistiquesUtilisateurs);
router.get("/utilisateurs", obtenirUtilisateurs);
router.get("/utilisateurs/:id", obtenirUtilisateur);
router.post("/utilisateurs", ajouterUtilisateur);
router.put("/utilisateurs/:id", modifierUtilisateur);
router.delete("/utilisateurs/:id", supprimerUtilisateur);

// ========== ACTIF / INACTIF UTILISATEUR ==========
router.patch("/utilisateurs/:id/statut", async (req, res) => {
  try {
    const { actif } = req.body;
    if (typeof actif !== "boolean") {
      return res.status(400).json({ message: "Le champ actif (true/false) est requis." });
    }
    const user = await Utilisateur.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

    // On ne désactive jamais un admin
    if (user.role === "admin" || user.role === "administrateur") {
      return res.status(403).json({ message: "Impossible de désactiver un administrateur" });
    }

    user.actif = actif;
    await user.save();
    return res.json({ message: `Utilisateur ${actif ? "activé" : "désactivé"}`, utilisateur: user });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// ========== FORMATIONS - SUPERVISION UNIQUEMENT ==========
// Liste pour le dashboard admin
router.get("/formations", async (req, res) => {
  try {
    const formations = await Formation.findAll({
      order: [["numFormation", "DESC"]],
    });
    return res.json(formations);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

// Activer / Désactiver une formation - ADMIN SEULEMENT
// Admin ne modifie PAS le contenu, juste actif/inactif
router.patch("/formations/:id/statut", async (req, res) => {
  try {
    const { actif } = req.body;
    if (typeof actif !== "boolean") {
      return res.status(400).json({ message: "Le champ actif (true/false) est requis." });
    }
    const formation = await Formation.findByPk(req.params.id);
    if (!formation) return res.status(404).json({ message: "Formation introuvable" });

    formation.actif = actif;
    await formation.save();
    return res.json({ message: `Formation ${actif ? "activée" : "désactivée"}`, formation });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;