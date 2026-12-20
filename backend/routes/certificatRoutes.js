// backend/routes/certificatRoutes.js
const express = require("express");
const router = express.Router();

const { authMiddleware } = require("../middlewares/authMiddleware");

const {
  obtenirCertificats,
  obtenirCertificat,
  genererCertificat,
  modifierStatutCertificat,
  telechargerCertificatPDF,
  telechargerCertificatImage,
  verifierCertificatPublic
} = require("../controllers/certificatController");

router.get("/verify/:numero", verifierCertificatPublic);

router.use(authMiddleware);

router.get("/", obtenirCertificats);

router.get("/:id/pdf", telechargerCertificatPDF);

router.get("/:id/image", telechargerCertificatImage);

router.get("/:id", obtenirCertificat);

router.post("/", genererCertificat);

router.patch("/:id/statut", modifierStatutCertificat);

module.exports = router;