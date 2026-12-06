const jwt = require("jsonwebtoken");
const { Utilisateur, Formation, Quiz, Module, TentativeQuiz } = require("../models");

const normaliserRole = (role) => {
  const r = String(role || "").trim().toLowerCase();
  const roles = {
    admin: "admin",
    administrateur: "admin",
    administrator: "admin",
    formateur: "formateur",
    enseignant: "formateur",
    professeur: "formateur",
    prof: "formateur",
    apprenant: "apprenant",
    etudiant: "apprenant",
    eleve: "apprenant",
    student: "apprenant",
  };
  return roles[r] || null;
};

// ===== FIX 1 : vrai test actif =====
const estDesactive = (valeur) => {
  return valeur === false || valeur === 0 || valeur === "0" || valeur === "false";
};

const authMiddleware = async (req, res, next) => {
  try {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentification requise." });
    }
    const token = authorization.substring(7).trim();
    if (!token) {
      return res.status(401).json({ message: "Token manquant." });
    }
    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET non configuré.");
      return res.status(500).json({ message: "Configuration du serveur incorrecte." });
    }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const rawRole =
      decoded.role ??
      decoded.roleUtilisateur ??
      decoded.typeUtilisateur ??
      decoded.type ??
      decoded.utilisateur?.role ??
      decoded.user?.role ??
      "";
    const idUtilisateur =
      decoded.idUtilisateur ??
      decoded.id ??
      decoded.utilisateur?.idUtilisateur ??
      decoded.user?.idUtilisateur ??
      decoded.user?.id ??
      null;
    if (!idUtilisateur || !rawRole) {
      console.log("TOKEN INVALIDE:", decoded);
      return res.status(401).json({ message: "Token invalide." });
    }
    const role = normaliserRole(rawRole);
    if (!role) {
      console.log("ROLE NON RECONNU:", { rawRole, decoded });
      return res.status(403).json({ message: "Rôle utilisateur non reconnu." });
    }
    const utilisateurDB = await Utilisateur.findByPk(Number(idUtilisateur), {
      attributes: ["idUtilisateur", "actif"],
    });
    if (!utilisateurDB) {
      return res.status(401).json({ message: "Utilisateur introuvable." });
    }
    if (estDesactive(utilisateurDB.actif)) {
      return res.status(403).json({
        message: "Votre compte a été désactivé par l'administrateur.",
        compteDesactive: true,
      });
    }
    req.utilisateur = { idUtilisateur: Number(idUtilisateur), role };
    req.user = req.utilisateur;
    next();
  } catch (error) {
    console.error("Erreur authentification :", error.message);
    return res.status(401).json({ message: "Token invalide ou expiré." });
  }
};

const verifierRole = (...rolesAutorises) => {
  return (req, res, next) => {
    if (!req.utilisateur) {
      return res.status(401).json({ message: "Authentification requise." });
    }
    const roleUtilisateur = normaliserRole(req.utilisateur.role);
    const roles = rolesAutorises.map(normaliserRole);
    if (!roleUtilisateur || roles.includes(null) || !roles.includes(roleUtilisateur)) {
      console.log("VERIFIER ROLE BLOQUE:", {
        roleUtilisateur: req.utilisateur.role,
        rolesAutorises,
        url: req.originalUrl,
      });
      return res.status(403).json({
        message: "Accès interdit. Vous n'avez pas les autorisations nécessaires.",
      });
    }
    next();
  };
};

const verifierFormationActive = async (req, res, next) => {
  try {
    if (normaliserRole(req.utilisateur?.role) === "admin") return next();

    let numFormation = null;

    // ===== FIX 2 : on retrouve la formation par le bon id, selon la route =====

    // 1. Quiz : /quiz/:codeQuiz ou body.codeQuiz
    const codeQuiz = req.params.codeQuiz || req.body?.codeQuiz;
    if (codeQuiz) {
      const quiz = await Quiz.findByPk(Number(codeQuiz), { attributes: ["numFormation"] });
      if (quiz) numFormation = Number(quiz.numFormation);
    }

    // 2. Module : /modules/:id/commencer -> id = codeModule, pas numFormation
    if (!numFormation && req.originalUrl.includes("/modules/") && req.params.id) {
      const mod = await Module.findByPk(Number(req.params.id), { attributes: ["numFormation"] });
      if (mod) numFormation = Number(mod.numFormation);
    }

    // 3. Tentative : /tentatives/:id -> tentative -> quiz -> formation
    if (!numFormation && req.params.idTentative) {
      const t = await TentativeQuiz.findByPk(Number(req.params.idTentative), { attributes: ["codeQuiz"] });
      if (t?.codeQuiz) {
        const quiz = await Quiz.findByPk(Number(t.codeQuiz), { attributes: ["numFormation"] });
        if (quiz) numFormation = Number(quiz.numFormation);
      }
    }
    if (!numFormation && req.originalUrl.includes("/tentatives/") && req.params.id) {
      const t = await TentativeQuiz.findByPk(Number(req.params.id), { attributes: ["codeQuiz"] });
      if (t?.codeQuiz) {
        const quiz = await Quiz.findByPk(Number(t.codeQuiz), { attributes: ["numFormation"] });
        if (quiz) numFormation = Number(quiz.numFormation);
      }
    }

    // 4. Formation directe : /formations/:id/... ou body.numFormation / numFormation / formationId / idFormation
    if (!numFormation) {
      const direct =
        req.body?.numFormation ?? req.body?.formationId ?? req.body?.idFormation ??
        req.query?.numFormation ??
        (req.originalUrl.includes("/formations/") ? req.params.id : null) ??
        req.params.numFormation;
      if (direct !== undefined && direct !== null && direct !== "") {
        numFormation = Number(direct);
      }
    }

    if (!numFormation || !Number.isInteger(numFormation) || numFormation <= 0) return next();

    const formation = await Formation.findByPk(numFormation, { attributes: ["numFormation", "actif"] });
    if (!formation) return next();
    if (estDesactive(formation.actif)) {
      return res.status(403).json({
        message: "Cette formation a été désactivée par l'administrateur.",
        formationDesactivee: true,
      });
    }
    next();
  } catch (e) {
    console.error("Erreur verifierFormationActive:", e);
    return next();
  }
};

module.exports = { authMiddleware, verifierRole, normaliserRole, verifierFormationActive };