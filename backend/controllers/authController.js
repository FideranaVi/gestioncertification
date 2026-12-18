// backend/controllers/authController.js
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Utilisateur = require("../models/Utilisateur");
const { OAuth2Client } = require("google-auth-library");
// ✅ FIX : bon fichier, même que certificatController
const { enregistrerActivite } = require("../utils/journal");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const normaliserRole = (role) => {
  const roles = {
    admin: "admin",
    administrateur: "admin",
    formateur: "formateur",
    apprenant: "apprenant"
  };

  return roles[String(role || "").trim().toLowerCase()] || null;
};

const estDesactive = (valeur) => {
  return valeur === false || valeur === 0 || valeur === "0" || valeur === "false";
};

const obtenirIP = (req) => {
  return (
    req.headers["x-forwarded-for"]?.split(",")[0]?.trim() ||
    req.ip ||
    req.socket?.remoteAddress ||
    null
  );
};

// ✅ FIX PRINCIPAL : le log ne doit JAMAIS faire planter login / inscription
// ✅ FIX : bonne signature enregistrerActivite(req, {...}) de utils/journal.js
// ✅ FIX : typeAction en paramètre, minuscule comme "certificat" / "module"
const enregistrerLog = async (req, idUtilisateur, action, description, typeAction = "authentification") => {
  try {
    await enregistrerActivite(req, {
      idUtilisateur,
      action,
      description,
      typeAction
      // adresseIP : journal.js la récupère tout seul depuis req, pas besoin
    });
  } catch (e) {
    console.error("⚠ Journal ignoré (login continue) :", e.message);
  }
};

const inscription = async (req, res) => {
  try {
    const { nom, prenom, email, pwd } = req.body;

    if (!nom || !prenom || !email || !pwd) {
      return res.status(400).json({
        message: "Tous les champs sont obligatoires."
      });
    }

    const nomNormalise = String(nom).trim();
    const prenomNormalise = String(prenom).trim();
    const emailNormalise = String(email).trim().toLowerCase();
    const motDePasse = String(pwd);

    if (!nomNormalise || !prenomNormalise || !emailNormalise) {
      return res.status(400).json({
        message: "Tous les champs sont obligatoires."
      });
    }

    if (
      nomNormalise.length > 50 ||
      prenomNormalise.length > 50 ||
      emailNormalise.length > 100
    ) {
      return res.status(400).json({
        message: "La longueur d'un champ dépasse la limite autorisée."
      });
    }

    if (motDePasse.length < 8) {
      return res.status(400).json({
        message: "Le mot de passe doit contenir au moins 8 caractères."
      });
    }

    const utilisateurExistant = await Utilisateur.findOne({
      where: { email: emailNormalise }
    });

    if (utilisateurExistant) {
      return res.status(409).json({
        message: "Cette adresse email est déjà utilisée."
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET non configuré.");
    }

    const pwdHash = await bcrypt.hash(motDePasse, 10);

    const utilisateur = await Utilisateur.create({
      nom: nomNormalise,
      prenom: prenomNormalise,
      email: emailNormalise,
      pwd: pwdHash,
      role: "apprenant",
      // ✅ AJOUT : date d'inscription pour stats admin
      dateInscription: new Date()
    });

    const token = jwt.sign(
      {
        idUtilisateur: utilisateur.idUtilisateur,
        role: "apprenant"
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    // ✅ JOURNAL — typeAction "inscription", pas "authentification"
    await enregistrerLog(
      req,
      utilisateur.idUtilisateur,
      "Inscription",
      `Création d'un nouveau compte apprenant : ${utilisateur.nom} ${utilisateur.prenom} (${utilisateur.email}).`,
      "inscription"
    );

    return res.status(201).json({
      message: "Inscription réussie.",
      token,
      utilisateur: {
        idUtilisateur: utilisateur.idUtilisateur,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        email: utilisateur.email,
        role: utilisateur.role,
        dateInscription: utilisateur.dateInscription
      },
      redirectTo: "/dashboard/apprenant"
    });
  } catch (error) {
    console.error("Erreur inscription :", error);

    return res.status(500).json({
      message: "Erreur lors de l'inscription."
    });
  }
};

const connexion = async (req, res) => {
  try {
    const { email, pwd } = req.body;

    if (!email || !pwd) {
      return res.status(400).json({
        message: "Email et mot de passe obligatoires."
      });
    }

    const emailNormalise = String(email).trim().toLowerCase();

    const utilisateur = await Utilisateur.findOne({
      where: { email: emailNormalise }
    });

    if (!utilisateur) {
      await enregistrerLog(
        req,
        null,
        "Échec de connexion",
        `Tentative de connexion avec un compte inexistant (${emailNormalise}).`,
        "authentification"
      );

      return res.status(401).json({
        message: "Email ou mot de passe incorrect."
      });
    }

    const motDePasseStocke = String(utilisateur.pwd || "");

    let motDePasseValide = false;

    const estHashBcrypt = /^\$2[aby]\$\d{2}\$/.test(
      motDePasseStocke
    );

    if (estHashBcrypt) {
      motDePasseValide = await bcrypt.compare(
        String(pwd),
        motDePasseStocke
      );
    } else {
      motDePasseValide = String(pwd) === motDePasseStocke;

      if (motDePasseValide) {
        const nouveauHash = await bcrypt.hash(String(pwd), 10);

        await utilisateur.update({
          pwd: nouveauHash
        });
      }
    }

    if (!motDePasseValide) {
      await enregistrerLog(
        req,
        utilisateur.idUtilisateur,
        "Échec de connexion",
        `Mot de passe incorrect pour ${utilisateur.nom} ${utilisateur.prenom} (${utilisateur.email}).`,
        "authentification"
      );

      return res.status(401).json({
        message: "Email ou mot de passe incorrect."
      });
    }

    if (estDesactive(utilisateur.actif)) {
      await enregistrerLog(
        req,
        utilisateur.idUtilisateur,
        "Connexion refusée",
        `Tentative de connexion avec un compte désactivé : ${utilisateur.nom} ${utilisateur.prenom}.`,
        "authentification"
      );

      return res.status(403).json({
        message: "Votre compte a été désactivé par l'administrateur.",
        compteDesactive: true
      });
    }

    const role = normaliserRole(utilisateur.role);

    if (!role) {
      return res.status(403).json({
        message: "Rôle utilisateur non reconnu."
      });
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET non configuré.");
    }

    const token = jwt.sign(
      {
        idUtilisateur: utilisateur.idUtilisateur,
        role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    await enregistrerLog(
      req,
      utilisateur.idUtilisateur,
      "Connexion réussie",
      `Connexion à Learning Pro : ${utilisateur.nom} ${utilisateur.prenom} avec le rôle ${role}.`,
      "authentification"
    );

    return res.status(200).json({
      message: "Connexion réussie.",
      token,
      utilisateur: {
        idUtilisateur: utilisateur.idUtilisateur,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        email: utilisateur.email,
        role,
        dateInscription: utilisateur.dateInscription
      },
      redirectTo: `/dashboard/${role}`
    });
  } catch (error) {
    console.error("Erreur connexion :", error);

    return res.status(500).json({
      message: "Erreur lors de la connexion."
    });
  }
};

const connexionGoogle = async (req, res) => {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({
        message: "Token Google manquant."
      });
    }

    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new Error("GOOGLE_CLIENT_ID non configuré.");
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET non configuré.");
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const emailNormalise = String(payload.email || "").trim().toLowerCase();

    if (!emailNormalise) {
      return res.status(400).json({
        message: "Email Google introuvable."
      });
    }

    const nomNormalise = String(
      payload.family_name || payload.name || "Utilisateur"
    ).trim().slice(0, 50);

    const prenomNormalise = String(
      payload.given_name || payload.name || "Google"
    ).trim().slice(0, 50);

    let utilisateur = await Utilisateur.findOne({
      where: { email: emailNormalise }
    });

    let nouvelUtilisateur = false;

    if (!utilisateur) {
      const pwdHash = await bcrypt.hash(
        Math.random().toString(36) + Date.now(),
        10
      );

      utilisateur = await Utilisateur.create({
        nom: nomNormalise,
        prenom: prenomNormalise,
        email: emailNormalise,
        pwd: pwdHash,
        role: "apprenant",
        // ✅ AJOUT : date d'inscription Google aussi
        dateInscription: new Date()
      });

      nouvelUtilisateur = true;

      console.log("Nouvel apprenant créé via Google :", emailNormalise);
    } else {
      console.log(
        "Connexion Google existant :",
        emailNormalise,
        "Role :",
        utilisateur.role
      );
    }

    if (estDesactive(utilisateur.actif)) {
      await enregistrerLog(
        req,
        utilisateur.idUtilisateur,
        "Connexion Google refusée",
        `Tentative de connexion Google avec un compte désactivé : ${utilisateur.nom} ${utilisateur.prenom}.`,
        "authentification"
      );

      return res.status(403).json({
        message: "Votre compte a été désactivé par l'administrateur.",
        compteDesactive: true
      });
    }

    const role = normaliserRole(utilisateur.role);

    if (!role) {
      return res.status(403).json({
        message: "Rôle utilisateur non reconnu."
      });
    }

    const token = jwt.sign(
      {
        idUtilisateur: utilisateur.idUtilisateur,
        role
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1d"
      }
    );

    // ✅ JOURNAL — inscription Google = "inscription", connexion Google = "authentification"
    await enregistrerLog(
      req,
      utilisateur.idUtilisateur,
      nouvelUtilisateur ? "Inscription Google" : "Connexion Google réussie",
      nouvelUtilisateur
        ? `Création d'un compte apprenant via Google : ${utilisateur.nom} ${utilisateur.prenom} (${utilisateur.email}).`
        : `Connexion à Learning Pro via Google : ${utilisateur.nom} ${utilisateur.prenom} avec le rôle ${role}.`,
      nouvelUtilisateur ? "inscription" : "authentification"
    );

    return res.status(200).json({
      message: "Connexion Google réussie.",
      token,
      utilisateur: {
        idUtilisateur: utilisateur.idUtilisateur,
        nom: utilisateur.nom,
        prenom: utilisateur.prenom,
        email: utilisateur.email,
        role,
        dateInscription: utilisateur.dateInscription
      },
      redirectTo: `/dashboard/${role}`
    });
  } catch (error) {
    console.error("Erreur connexion Google :", error);

    return res.status(401).json({
      message: "Connexion Google échouée."
    });
  }
};

module.exports = {
  inscription,
  connexion,
  connexionGoogle
};