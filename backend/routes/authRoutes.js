const express = require("express");
const router = express.Router();

const {
  inscription,
  connexion,
  connexionGoogle 
} = require("../controllers/authController");

router.post("/inscription", inscription);
router.post("/connexion", connexion);
router.post("/google", connexionGoogle);
module.exports = router;