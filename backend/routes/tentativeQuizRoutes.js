const express = require("express");
const router = express.Router();
const tentativeQuizController = require("../controllers/tentativeQuizController");
const { authMiddleware, verifierRole } = require("../middlewares/authMiddleware");

router.use(authMiddleware);

router.get("/formateur/live", verifierRole("formateur"), tentativeQuizController.obtenirTentativesLive);
router.get("/formateur", verifierRole("formateur"), tentativeQuizController.obtenirTentativesFormateur);
router.patch("/:id/certificat", verifierRole("formateur"), tentativeQuizController.validerCertificatTentative);
router.patch("/:id/surveillance", verifierRole("formateur"), tentativeQuizController.modifierStatutSurveillance);


router.get("/", verifierRole("apprenant"), tentativeQuizController.obtenirTentatives);
router.get("/:id", verifierRole("apprenant"), tentativeQuizController.obtenirTentative);
router.post("/", verifierRole("apprenant"), tentativeQuizController.commencerTentative);


router.post("/:id/reponses", verifierRole("apprenant"), tentativeQuizController.enregistrerReponses);
router.patch("/:id/reponses", verifierRole("apprenant"), tentativeQuizController.enregistrerReponses);
router.post("/:id/soumettre", verifierRole("apprenant"), tentativeQuizController.soumettreTentative);


router.post("/:id/activite", verifierRole("apprenant"), tentativeQuizController.enregistrerActivite);


router.post("/:id/heartbeat", verifierRole("apprenant"), tentativeQuizController.heartbeatTentative);
router.patch("/:id/heartbeat", verifierRole("apprenant"), tentativeQuizController.heartbeatTentative);

router.post("/:id/abandonner", verifierRole("apprenant"), tentativeQuizController.abandonnerTentative);
router.patch("/:id/abandonner", verifierRole("apprenant"), tentativeQuizController.abandonnerTentative);

module.exports = router;