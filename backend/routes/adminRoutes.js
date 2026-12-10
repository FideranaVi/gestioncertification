const express = require("express");
const router = express.Router();

const {
  obtenirUtilisateurs,
  obtenirStatistiquesUtilisateurs,
  obtenirUtilisateur,
  ajouterUtilisateur,
  modifierUtilisateur,
  supprimerUtilisateur,
} = require("../controllers/utilisateurController");

const {
  authMiddleware,
  verifierRole,
} = require("../middlewares/authMiddleware");

const Utilisateur = require("../models/Utilisateur");
const Formation = require("../models/Formation");
const Module = require("../models/Module");


const sequelize = Formation.sequelize;

router.use(authMiddleware);

router.use((req, res, next) => {
  const role = (
    req.utilisateur?.role ||
    req.user?.role ||
    req.decoded?.role ||
    req.auth?.role ||
    ""
  ).toLowerCase();

  if (role === "admin" || role === "administrateur") {
    return next();
  }
 
  if (typeof verifierRole === "function") {
    return verifierRole("administrateur")(req, res, next);
  }
  return res.status(403).json({ message: "Accès réservé à l'administrateur." });
});

router.get("/statistiques", async (req, res) => {
  try {
    const totalUtilisateurs = await Utilisateur.count();
    const totalFormateurs = await Utilisateur.count({ where: { role: "formateur" } });
    const totalApprenants = await Utilisateur.count({ where: { role: "apprenant" } });
    const totalFormations = await Formation.count();
    const totalModules = await Module.count();
    const totalFormationsActives = await Formation.count({ where: { actif: true } });
    const totalUtilisateursActifs = await Utilisateur.count({ where: { actif: true } });

    return res.json({
      totalUtilisateurs,
      totalFormateurs,
      totalApprenants,
      totalFormations,
      totalModules,
      totalFormationsActives,
      totalUtilisateursActifs,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get("/utilisateurs/statistiques", obtenirStatistiquesUtilisateurs);
router.get("/utilisateurs", obtenirUtilisateurs);
router.get("/utilisateurs/:id", obtenirUtilisateur);
router.post("/utilisateurs", ajouterUtilisateur);
router.put("/utilisateurs/:id", modifierUtilisateur);
router.delete("/utilisateurs/:id", supprimerUtilisateur);

router.patch("/utilisateurs/:id/statut", async (req, res) => {
  try {
    const { actif } = req.body;
    if (typeof actif !== "boolean") {
      return res.status(400).json({ message: "Le champ actif (true/false) est requis." });
    }
    const user = await Utilisateur.findByPk(req.params.id);
    if (!user) return res.status(404).json({ message: "Utilisateur introuvable" });

    if (user.role === "admin" || user.role === "administrateur") {
      return res.status(403).json({ message: "Impossible de désactiver un administrateur" });
    }

    user.actif = actif;
    await user.save();
    return res.json({ message: `Utilisateur ${actif ? "activé" : "désactivé"}`, utilisateur: user });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});
router.get("/formations", async (req, res) => {
  try {
    const formations = await sequelize.query(
      `
      SELECT
        f.*,
        CONCAT(u.nom, ' ', u.prenom) AS nomFormateur,
        u.nom AS formateurNom,
        u.prenom AS formateurPrenom,
        u.email AS formateurEmail,
        (
          SELECT COUNT(*)
          FROM formation f2
          WHERE f2.idFormateur = f.idFormateur
        ) AS nbFormationsFormateur
      FROM formation f
      LEFT JOIN utilisateur u ON u.idUtilisateur = f.idFormateur
      ORDER BY f.numFormation DESC
      `,
      { type: sequelize.QueryTypes.SELECT }
    );

    return res.json(formations);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get("/formations/:id", async (req, res) => {
  try {
    const rows = await sequelize.query(
      `
      SELECT
        f.*,
        CONCAT(u.nom, ' ', u.prenom) AS nomFormateur,
        u.nom AS formateurNom,
        u.prenom AS formateurPrenom,
        u.email AS formateurEmail
      FROM formation f
      LEFT JOIN utilisateur u ON u.idUtilisateur = f.idFormateur
      WHERE f.numFormation = :id
      LIMIT 1
      `,
      {
        replacements: { id: req.params.id },
        type: sequelize.QueryTypes.SELECT,
      }
    );

    if (!rows || rows.length === 0) {
      return res.status(404).json({ message: "Formation introuvable" });
    }

    const formation = rows[0];

    // Autres formations du même formateur
    const autresFormations = await sequelize.query(
      `
      SELECT numFormation, titre, description, dateDebut, dateFin, actif
      FROM formation
      WHERE idFormateur = :idFormateur
        AND numFormation != :numFormation
      ORDER BY numFormation DESC
      `,
      {
        replacements: {
          idFormateur: formation.idFormateur,
          numFormation: formation.numFormation,
        },
        type: sequelize.QueryTypes.SELECT,
      }
    );

    return res.json({
      ...formation,
      autresFormations,
      nbFormationsFormateur: autresFormations.length + 1,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.patch("/formations/:id/statut", async (req, res) => {
  try {
    const { actif } = req.body;
    if (typeof actif !== "boolean") {
      return res.status(400).json({ message: "Le champ actif (true/false) est requis." });
    }
    const formation = await Formation.findByPk(req.params.id);
    if (!formation) return res.status(404).json({ message: "Formation introuvable" });

    formation.actif = actif;
    await formation.save();
    return res.json({ message: `Formation ${actif ? "activée" : "désactivée"}`, formation });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

module.exports = router;