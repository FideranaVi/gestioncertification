
const { Op } = require("sequelize");
const JournalActivite = require("../models/JournalActivite");
const Utilisateur = require("../models/Utilisateur");

const enregistrerActivite = async ({
  idUtilisateur = null,
  action,
  description = null,
  typeAction = null,
  adresseIP = null
}) => {
  try {
    return await JournalActivite.create({
      idUtilisateur,
      action,
      description,
      typeAction,
      adresseIP
    });
  } catch (error) {
    console.error("Erreur enregistrement journal :", error.message);
    return null;
  }
};

const obtenirLogs = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limite = Math.min(100, Math.max(1, parseInt(req.query.limite) || 20));
    const offset = (page - 1) * limite;

    const { recherche, typeAction, dateDebut, dateFin } = req.query;

    const where = {};

    if (typeAction) {
      where.typeAction = typeAction;
    }

    if (dateDebut || dateFin) {
      where.dateAction = {};

      if (dateDebut) {
        where.dateAction[Op.gte] = new Date(dateDebut);
      }

      if (dateFin) {
        const fin = new Date(dateFin);
        fin.setHours(23, 59, 59, 999);
        where.dateAction[Op.lte] = fin;
      }
    }

    if (recherche) {
      where[Op.or] = [
        { action: { [Op.like]: `%${recherche}%` } },
        { description: { [Op.like]: `%${recherche}%` } }
      ];
    }

    const { count, rows } = await JournalActivite.findAndCountAll({
      where,
      include: [
        {
          model: Utilisateur,
          attributes: ["idUtilisateur", "nom", "prenom", "email"],
          required: false
        }
      ],
      order: [["dateAction", "DESC"]],
      limit: limite,
      offset
    });

    return res.status(200).json({
      message: "Journaux récupérés avec succès.",
      total: count,
      page,
      limite,
      totalPages: Math.ceil(count / limite),
      logs: rows
    });
  } catch (error) {
    console.error("Erreur obtenirLogs :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération des journaux.",
      erreur: error.message
    });
  }
};

const obtenirMesLogs = async (req, res) => {
  try {
    const idUtilisateur = req.utilisateur.idUtilisateur;

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limite = Math.min(100, Math.max(1, parseInt(req.query.limite) || 20));
    const offset = (page - 1) * limite;

    const { count, rows } = await JournalActivite.findAndCountAll({
      where: { idUtilisateur },
      order: [["dateAction", "DESC"]],
      limit: limite,
      offset
    });

    return res.status(200).json({
      message: "Votre historique a été récupéré.",
      total: count,
      page,
      limite,
      totalPages: Math.ceil(count / limite),
      logs: rows
    });
  } catch (error) {
    console.error("Erreur obtenirMesLogs :", error);

    return res.status(500).json({
      message: "Erreur lors de la récupération de votre historique.",
      erreur: error.message
    });
  }
};

module.exports = {
  enregistrerActivite,
  obtenirLogs,
  obtenirMesLogs
};
