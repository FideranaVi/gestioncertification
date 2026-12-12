// backend/controllers/journalController.js
// CONFORME à ta route :
// router.get("/", verifierRole("admin"), obtenirLogs)
// router.get("/mes-activites", verifierRole("formateur"), obtenirMesLogs)
// + même style que tes autres controllers : db + utilsController + reponseErreur

const { Op } = require("sequelize");

const {
  db,
  obtenirIdUtilisateur,
  obtenirRole,
  reponseErreur
} = require("./utilsController");

const { JournalActivite, Utilisateur } = db;

// =====================================================
// OBTENIR TOUS LES LOGS — ADMIN
// GET /api/journal
// =====================================================
exports.obtenirLogs = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);

    if (!idUtilisateur) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }
    // Double sécurité, même si verifierRole("admin") est déjà dans la route
    if (String(role).toLowerCase() !== "admin" && String(role).toLowerCase() !== "administrateur") {
      return res.status(403).json({ message: "Accès interdit." });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limite = Math.min(50, Math.max(1, Number(req.query.limite) || Number(req.query.limit) || 10));
    const offset = (page - 1) * limite;
    const { recherche = "", typeAction = "", dateDebut = "", dateFin = "" } = req.query;

    const where = {};
    if (typeAction) where.typeAction = typeAction;
    if (dateDebut || dateFin) {
      where.dateAction = {};
      if (dateDebut) where.dateAction[Op.gte] = new Date(`${dateDebut}T00:00:00.000Z`);
      if (dateFin) where.dateAction[Op.lte] = new Date(`${dateFin}T23:59:59.999Z`);
    }
    if (String(recherche).trim()) {
      const q = String(recherche).trim();
      where[Op.or] = [
        { action: { [Op.like]: `%${q}%` } },
        { description: { [Op.like]: `%${q}%` } },
        { adresseIP: { [Op.like]: `%${q}%` } },
      ];
    }

    const { count, rows } = await JournalActivite.findAndCountAll({
      where,
      // "Utilisateur" = alias dans ton models/index.js
      // JournalActivite.belongsTo(Utilisateur, { as: "Utilisateur" })
      include: [
        {
          model: Utilisateur,
          as: "Utilisateur",
          attributes: ["idUtilisateur", "nom", "prenom", "email", "role"],
          required: false,
        },
      ],
      order: [["dateAction", "DESC"]],
      limit: limite,
      offset,
      distinct: true,
    });

    return res.status(200).json({
      logs: rows,
      pagination: {
        total: count,
        page,
        limite,
        totalPages: Math.ceil(count / limite),
      },
      total: count,
    });
  } catch (error) {
    console.error("Erreur obtenirLogs :", error);
    return reponseErreur(res, error, "Impossible de récupérer les logs.");
  }
};

// =====================================================
// OBTENIR MES LOGS — FORMATEUR
// GET /api/journal/mes-activites
// =====================================================
exports.obtenirMesLogs = async (req, res) => {
  try {
    const idUtilisateur = obtenirIdUtilisateur(req);

    if (!idUtilisateur) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limite = Math.min(50, Math.max(1, Number(req.query.limite) || Number(req.query.limit) || 10));
    const offset = (page - 1) * limite;
    const { recherche = "", typeAction = "", dateDebut = "", dateFin = "" } = req.query;

    // Le formateur ne voit QUE ses propres logs
    const where = { idUtilisateur: Number(idUtilisateur) };
    if (typeAction) where.typeAction = typeAction;
    if (dateDebut || dateFin) {
      where.dateAction = {};
      if (dateDebut) where.dateAction[Op.gte] = new Date(`${dateDebut}T00:00:00.000Z`);
      if (dateFin) where.dateAction[Op.lte] = new Date(`${dateFin}T23:59:59.999Z`);
    }
    if (String(recherche).trim()) {
      const q = String(recherche).trim();
      where[Op.and] = [
        { idUtilisateur: Number(idUtilisateur) },
        {
          [Op.or]: [
            { action: { [Op.like]: `%${q}%` } },
            { description: { [Op.like]: `%${q}%` } },
            { adresseIP: { [Op.like]: `%${q}%` } },
          ],
        },
      ];
      delete where.idUtilisateur;
    }

    const { count, rows } = await JournalActivite.findAndCountAll({
      where,
      include: [
        {
          model: Utilisateur,
          as: "Utilisateur",
          attributes: ["idUtilisateur", "nom", "prenom", "email", "role"],
          required: false,
        },
      ],
      order: [["dateAction", "DESC"]],
      limit: limite,
      offset,
      distinct: true,
    });

    return res.status(200).json({
      logs: rows,
      pagination: {
        total: count,
        page,
        limite,
        totalPages: Math.ceil(count / limite),
      },
      total: count,
    });
  } catch (error) {
    console.error("Erreur obtenirMesLogs :", error);
    return reponseErreur(res, error, "Impossible de récupérer vos activités.");
  }
};

// Alias au cas où un autre fichier appelle encore l'ancien nom
exports.listerJournal = exports.obtenirLogs;