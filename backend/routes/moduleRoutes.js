// backend/routes/moduleRoutes.js
const express = require("express");
const router = express.Router();

const moduleController = require("../controllers/moduleController");

const {
  authMiddleware,
  verifierRole
} = require("../middlewares/authMiddleware");

// Toutes les routes demandent d'être connecté
router.use(authMiddleware);

// --- LECTURE: formateur + apprenant (+ admin si tu en as) ---
// Apprenant a besoin de GET pour voir le contenu, sinon "Contenu indisponible"
router.get("/", verifierRole("formateur", "apprenant", "admin"), moduleController.obtenirModules);
router.get("/:id", verifierRole("formateur", "apprenant", "admin"), moduleController.obtenirModule);

// --- FORMATEUR SEULEMENT ---
router.get("/statistiques", verifierRole("formateur"), moduleController.obtenirStatistiquesModules);

router.post("/", verifierRole("formateur"), moduleController.ajouterModule);
router.put("/:id", verifierRole("formateur"), moduleController.modifierModule);
router.delete("/:id", verifierRole("formateur"), moduleController.supprimerModule);

module.exports = router;