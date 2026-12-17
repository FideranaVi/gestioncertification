// backend/routes/aiRoutes.js
const express = require("express");
const router = express.Router();
const aiController = require("../controllers/aiController");

let authMiddleware;
try {
  const authMod = require("../middlewares/authMiddleware");
  authMiddleware = typeof authMod === "function" ? authMod : authMod.authMiddleware || authMod.default || authMod.verifyToken;
} catch (e) {
  console.log("⚠ authMiddleware introuvable, routes AI sans auth pour test :", e.message);
  authMiddleware = (req, res, next) => next();
}
if (typeof authMiddleware !== "function") {
  authMiddleware = (req, res, next) => next();
}

router.post("/chat", authMiddleware, aiController.chatIA);
router.post("/generate-quiz", authMiddleware, aiController.generateQuiz);
router.post("/ameliorer", authMiddleware, aiController.ameliorerQuestion);
router.get("/test", (req, res) => {
  res.json({ ok: true, message: "Route /api/ai OK", gemini: !!process.env.GEMINI_API_KEY });
});
router.get("/debug", aiController.debugIA);
router.post("/generate-formation", authMiddleware, aiController.generateFormation);
router.post("/generate-module", authMiddleware, aiController.generateModule);
router.post("/conseil", authMiddleware, aiController.conseilIA);
router.post("/creer-formation", authMiddleware, aiController.creerFormationIA);
router.get("/historique", authMiddleware, aiController.getHistoriqueChat);
router.delete("/historique", authMiddleware, aiController.effacerHistoriqueChat);

router.post("/quiz-final", authMiddleware, aiController.creerQuizFinalIA);
router.post("/creer-quiz-final", authMiddleware, aiController.creerQuizFinalIA);
router.post("/generate-quiz-final", authMiddleware, aiController.creerQuizFinalIA);
router.post("/modifier-quiz", aiController.modifierQuizIA);

router.post("/quiz/modifier", aiController.modifierQuizIA);
router.put("/quiz/:codeQuiz", aiController.modifierQuizIA);


router.post("/analyser-tentative/:id", authMiddleware, aiController.analyserTentativeIA);
router.post("/analyser-tentative", authMiddleware, aiController.analyserTentativeIA);

module.exports = router;