
const express = require("express");
const router = express.Router();

const {
  authMiddleware,
  verifierRole
} = require("../middlewares/authMiddleware");

const {
  obtenirLogs,
  obtenirMesLogs
} = require("../controllers/journalController");

router.use(authMiddleware);

router.get(
  "/",
  verifierRole("admin"),
  obtenirLogs
);

router.get(
  "/mes-activites",
  verifierRole("formateur"),
  obtenirMesLogs
);

module.exports = router;
