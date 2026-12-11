const express = require("express");
const router = express.Router();
const aiController = require("../controllers/aiController");

let authMiddleware;
try {
  const authMod = require("../middlewares/authMiddleware");
  authMiddleware = typeof authMod === "function" ? authMod : authMod.authMiddleware || authMod.default || authMod.verifyToken;
} catch (e) {
  console.log("⚠️ authMiddleware introuvable, routes AI sans auth pour test :", e.message);
  authMiddleware = (req, res, next) => next();
}

if (typeof authMiddleware !== "function") {
  console.log("⚠️ authMiddleware n'est pas une fonction, fallback sans auth");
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

module.exports = router;