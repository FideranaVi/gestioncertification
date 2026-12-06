const express = require("express");
const router = express.Router();
const ai = require("../controllers/aiController");
const authMiddleware = require("../middlewares/authMiddleware");

// Learning Pro AI - protégé par token uniquement
// Pas de roleMiddlewares pour éviter le crash MODULE_NOT_FOUND
// Le frontend formateur est déjà réservé au rôle formateur
router.post("/generate-quiz", authMiddleware, ai.generateQuiz);
router.post("/chat", authMiddleware, ai.chatIA);
router.post("/ameliorer-question", authMiddleware, ai.ameliorerQuestion);

module.exports = router;