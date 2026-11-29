const jwt = require("jsonwebtoken");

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

const authMiddleware = (req, res, next) => {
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

    // FIX: le role peut etre dans plusieurs champs selon comment ton login cree le token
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

    req.utilisateur = { idUtilisateur: Number(idUtilisateur), role };
    // Compatibilite: certains controllers lisent req.user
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

    // LOG pour voir pourquoi ca bloque en prod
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

module.exports = { authMiddleware, verifierRole, normaliserRole };