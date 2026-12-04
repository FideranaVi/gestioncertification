const express = require("express");
const router = express.Router();

const { authMiddleware } = require("../middlewares/authMiddleware");

const {
  obtenirCertificats,
  obtenirCertificat,
  obtenirCertificatsFormateur,
  genererCertificat,
  modifierStatutCertificat,
  traiterCertificat,
  telechargerCertificatPDF,
  verifierCertificatPublic
} = require("../controllers/certificatController");

router.get("/verify/:numero", verifierCertificatPublic);

router.use(authMiddleware);

router.get("/", obtenirCertificats);

router.get("/formateur", obtenirCertificatsFormateur);

router.get("/:id/pdf", telechargerCertificatPDF);

router.put("/:id/valider", traiterCertificat);

router.get("/:id", obtenirCertificat);


router.post("/", genererCertificat);

router.patch("/:id/statut", modifierStatutCertificat);

module.exports = router;