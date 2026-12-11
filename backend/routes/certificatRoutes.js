
const express = require("express");
const router = express.Router();

const { authMiddleware } = require("../middlewares/authMiddleware");

const {
  obtenirCertificats,
  obtenirCertificat,
  genererCertificat,
  modifierStatutCertificat,
  telechargerCertificatPDF
} = require("../controllers/certificatController");

router.use(authMiddleware);

router.get("/", obtenirCertificats);

router.get("/:id/pdf", telechargerCertificatPDF);

router.get("/:id", obtenirCertificat);

router.post("/", genererCertificat);

router.patch("/:id/statut", modifierStatutCertificat);

module.exports = router;
