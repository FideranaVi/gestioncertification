const express = require("express");
const router = express.Router();
const evaluationController = require("../controllers/evaluationController");
const certificatController = require("../controllers/certificatController");
const quizFinalController = require("../controllers/quizFinalController");
const tentativeQuizController = require("../controllers/tentativeQuizController");

const {
  obtenirDashboardFormateur,
  obtenirStatsDashboardFormateur,
  obtenirModulesFormateur
} = require("../controllers/formateurController");

const quizController = require("../controllers/quizController");
const questionController = require("../controllers/questionController");

const { authMiddleware, verifierRole } = require("../middlewares/authMiddleware");
router.use(authMiddleware);
router.use(verifierRole("formateur", "admin"));

// ✅ STATS DASHBOARD : avant /dashboard, sinon /dashboard peut capter la requête
// GET /api/formateur/dashboard/stats?periode=7_jours
// GET /api/formateur/dashboard/stats?periode=30_jours
// GET /api/formateur/dashboard/stats?periode=ce_mois
// GET /api/formateur/dashboard/stats?periode=personnalise&dateDebut=2026-12-01&dateFin=2026-12-16
router.get("/dashboard/stats", obtenirStatsDashboardFormateur);
router.get("/dashboard", obtenirDashboardFormateur);
router.get("/modules", obtenirModulesFormateur);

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