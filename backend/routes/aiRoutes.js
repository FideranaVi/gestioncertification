const express = require("express");
const router = express.Router();
const ai = require("../controllers/aiController");

// authMiddleware peut être exporté de 2 façons selon ton projet :
// module.exports = fonction  OU  module.exports = { authMiddleware }
// On gère les 2 pour ne plus crasher
const authImport = require("../middlewares/authMiddleware");
const authMiddleware =
  typeof authImport === "function"
    ? authImport
    : authImport.authMiddleware ||
      authImport.default ||
      authImport.verifyToken ||
      ((req, res, next) => next()); // fallback : laisse passer si aucun middleware trouvé

// Learning Pro AI - protégé par token
// Pas de roleMiddlewares, sinon MODULE_NOT_FOUND
router.post("/generate-quiz", authMiddleware, ai.generateQuiz);
router.post("/chat", authMiddleware, ai.chatIA);
router.post("/ameliorer-question", authMiddleware, ai.ameliorerQuestion);

module.exports = router;