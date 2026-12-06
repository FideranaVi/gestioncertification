const express = require("express");
const router = express.Router();
const ai = require("../controllers/aiController");
const authMiddleware = require("../middlewares/authMiddleware");
const { requireFormateur } = require("../middlewares/roleMiddlewares");

router.post("/generate-quiz", authMiddleware, requireFormateur, ai.generateQuiz);
router.post("/chat", authMiddleware, requireFormateur, ai.chatIA);
router.post("/ameliorer-question", authMiddleware, requireFormateur, ai.ameliorerQuestion);

module.exports = router;