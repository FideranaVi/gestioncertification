const express = require("express");
const router = express.Router();
const evaluationController = require("../controllers/evaluationController");
const certificatController = require("../controllers/certificatController");
const quizFinalController = require("../controllers/quizFinalController");
const tentativeQuizController = require("../controllers/tentativeQuizController");

const {
  obtenirDashboardFormateur,
  obtenirModulesFormateur
} = require("../controllers/formateurController");

const quizController = require("../controllers/quizController");
const questionController = require("../controllers/questionController");

const { authMiddleware, verifierRole } = require("../middlewares/authMiddleware");

// FIX: formateur + admin peuvent entrer. Apprenant reste bloque.
// Avant tu avais verifierRole("formateur") seul -> admin = 403 sur TOUTES les pages formateur
router.use(authMiddleware);
router.use(verifierRole("formateur", "admin"));

// DASHBOARD
router.get("/dashboard", obtenirDashboardFormateur);
router.get("/modules", obtenirModulesFormateur);

// QUIZ - ordre important: statistiques AVANT :id
router.get("/quiz/statistiques", quizController.obtenirStatistiquesQuiz);
router.get("/quiz", quizController.obtenirQuiz);
router.get("/quiz/:id", quizController.obtenirQuizParId);
router.post("/quiz", quizController.ajouterQuiz);
router.put("/quiz/:id", quizController.modifierQuiz);
router.delete("/quiz/:id", quizController.supprimerQuiz);

// QUESTIONS
router.get("/questions", questionController.obtenirQuestions);
router.get("/questions/:id", questionController.obtenirQuestion);
router.post("/questions", questionController.ajouterQuestion);
router.put("/questions/:id", questionController.modifierQuestion);
router.delete("/questions/:id", questionController.supprimerQuestion);

// REPONSES
router.post("/questions/:id/reponses", questionController.ajouterReponse);
router.put("/reponses/:id", questionController.modifierReponse);
router.delete("/reponses/:id", questionController.supprimerReponse);

// EVALUATIONS
router.get("/evaluations", evaluationController.obtenirEvaluations);
router.get("/evaluations/:id", evaluationController.obtenirEvaluationParId);

// TENTATIVES
router.get("/tentatives", tentativeQuizController.obtenirTentativesFormateur);
router.patch("/tentatives/:id/certificat", tentativeQuizController.validerCertificatTentative);
router.patch("/tentatives/:id/surveillance", tentativeQuizController.modifierStatutSurveillance);

// CERTIFICATS FORMATEUR - pour valider / refuser
router.get("/certificats", certificatController.obtenirCertificats);
router.get("/certificats/:id", certificatController.obtenirCertificat);
router.patch("/certificats/:id", certificatController.modifierStatutCertificat);
router.patch("/certificats/:id/statut", certificatController.modifierStatutCertificat);

// QUIZ FINAL
router.get("/formations/:numFormation/quiz-final", quizFinalController.obtenirQuizFinal);
router.post("/formations/:numFormation/quiz-final", quizFinalController.ajouterQuizFinal);

module.exports = router;