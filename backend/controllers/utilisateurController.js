// backend/controllers/utilisateurController.js
const { Utilisateur } = require("../models");
const { Op } = require("sequelize");
const bcrypt = require("bcrypt");

// ✅ JOURNAL
const { enregistrerActivite } = require("../utils/journal");

const ROLES = ["administrateur", "formateur", "apprenant"];
const ROLES_ACCEPTES = ["administrateur", "admin", "formateur", "apprenant"];

function rolePourBase(role) {
  const r = String(role || "").toLowerCase().trim();
  if (r === "admin" || r === "administrateur") return "administrateur";
  return r;
}
function roleValide(role) {
  return ROLES_ACCEPTES.includes(String(role || "").toLowerCase().trim());
}

const obtenirUtilisateurs = async (req, res) => {
  try {
    const {
      search = "",
      role = "",
      page = 1,
      limit = 10,
      sortBy = "idUtilisateur",
      order = "DESC"
    } = req.query;
    const pageNumber = Math.max(1, parseInt(page) || 1);
    const limitNumber = Math.min(100, Math.max(1, parseInt(limit) || 10));
    const offset = (pageNumber - 1) * limitNumber;
    // ✅ AJOUT : on peut trier par dateInscription
    const allowedSort = ["idUtilisateur", "nom", "prenom", "email", "role", "dateInscription", "actif"];
    const sortColumn = allowedSort.includes(sortBy) ? sortBy : "idUtilisateur";
    const sortOrder = order.toUpperCase() === "ASC" ? "ASC" : "DESC";
    const where = {};
    if (search.trim()) {
      where[Op.or] = [
        { nom: { [Op.like]: `%${search.trim()}%` } },
        { prenom: { [Op.like]: `%${search.trim()}%` } },
        { email: { [Op.like]: `%${search.trim()}%` } }
      ];
    }
    if (role) {
      if (!roleValide(role)) {
        return res.status(400).json({ message: "Rôle invalide." });
      }
      where.role = rolePourBase(role);
    }
    const { count, rows } = await Utilisateur.findAndCountAll({
      where,
      attributes: { exclude: ["pwd"] },
      limit: limitNumber,
      offset,
      order: [[sortColumn, sortOrder]]
    });
    res.json({
      utilisateurs: rows,
      pagination: { total: count, page: pageNumber, limit: limitNumber, totalPages: Math.ceil(count / limitNumber) }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération des utilisateurs." });
  }
};

const obtenirStatistiquesUtilisateurs = async (req, res) => {
  try {
    const total = await Utilisateur.count();
    const administrateurs = await Utilisateur.count({ where: { role: "administrateur" } });
    const formateurs = await Utilisateur.count({ where: { role: "formateur" } });
    const apprenants = await Utilisateur.count({ where: { role: "apprenant" } });
    // ✅ AJOUT : pour que la carte Modules / Actifs du dashboard admin ne reste pas à 0 si le frontend les attend
    const actifs = await Utilisateur.count({ where: { actif: true } });
    res.json({ total, administrateurs, formateurs, apprenants, totalUtilisateurs: total, totalFormateurs: formateurs, totalApprenants: apprenants, totalActifs: actifs });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors du calcul des statistiques." });
  }
};

const obtenirUtilisateur = async (req, res) => {
  try {
    const utilisateur = await Utilisateur.findByPk(req.params.id, { attributes: { exclude: ["pwd"] } });
    if (!utilisateur) return res.status(404).json({ message: "Utilisateur introuvable." });
    res.json(utilisateur);
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la récupération de l'utilisateur." });
  }
};

const ajouterUtilisateur = async (req, res) => {
  try {
    const { nom, prenom, email, pwd, role, dateInscription } = req.body;
    if (!nom?.trim() || !prenom?.trim() || !email?.trim() || !pwd || !role) {
      return res.status(400).json({ message: "Tous les champs sont obligatoires." });
    }
    if (!roleValide(role)) return res.status(400).json({ message: "Rôle invalide." });
    if (pwd.length < 8) return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
    const emailFinal = email.trim().toLowerCase();
    const existant = await Utilisateur.findOne({ where: { email: emailFinal } });
    if (existant) return res.status(409).json({ message: "Cette adresse email est déjà utilisée." });
    const hash = await bcrypt.hash(pwd, 10);
    const utilisateur = await Utilisateur.create({
      nom: nom.trim(), prenom: prenom.trim(), email: emailFinal, pwd: hash, role: rolePourBase(role),
      // ✅ AJOUT : si on envoie une date, on la garde, sinon NOW() du modèle
      dateInscription: dateInscription ? new Date(dateInscription) : new Date()
    });
    const resultat = utilisateur.toJSON();
    delete resultat.pwd;

    // ✅ JOURNAL — Création utilisateur par admin
    // idUtilisateur = l'admin qui fait l'action, l'utilisateur créé est dans la description
    await enregistrerActivite(req, {
      action: "Création utilisateur",
      description: `Utilisateur créé : ${utilisateur.nom} ${utilisateur.prenom} (${utilisateur.email}) — rôle ${utilisateur.role}`,
      typeAction: "utilisateur",
      idUtilisateur: req.utilisateur?.idUtilisateur || null
    });

    res.status(201).json({ message: "Utilisateur ajouté avec succès.", utilisateur: resultat });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de l'ajout de l'utilisateur." });
  }
};

const modifierUtilisateur = async (req, res) => {
  try {
    const utilisateur = await Utilisateur.findByPk(req.params.id);
    if (!utilisateur) return res.status(404).json({ message: "Utilisateur introuvable." });
    const { nom, prenom, email, pwd, role, dateInscription, actif } = req.body;
    if (role && !roleValide(role)) return res.status(400).json({ message: "Rôle invalide." });
    if (email !== undefined) {
      const emailFinal = email.trim().toLowerCase();
      const existant = await Utilisateur.findOne({ where: { email: emailFinal, idUtilisateur: { [Op.ne]: utilisateur.idUtilisateur } } });
      if (existant) return res.status(409).json({ message: "Cette adresse email est déjà utilisée." });
    }

    // ✅ JOURNAL — on garde l'ancien état avant modification, surtout actif et rôle
    const ancienActif = utilisateur.actif;
    const ancienRole = utilisateur.role;
    const ancienNomComplet = `${utilisateur.nom} ${utilisateur.prenom}`;

    const modifications = {};
    if (nom !== undefined) modifications.nom = nom.trim();
    if (prenom !== undefined) modifications.prenom = prenom.trim();
    if (email !== undefined) modifications.email = email.trim().toLowerCase();
    if (role !== undefined) modifications.role = rolePourBase(role);
    if (actif !== undefined) modifications.actif = actif === true || actif === 1 || actif === "1";
    // ✅ AJOUT : on peut corriger la date d'inscription d'un ancien utilisateur si besoin
    if (dateInscription !== undefined && dateInscription !== null && dateInscription !== "") {
      modifications.dateInscription = new Date(dateInscription);
    }
    if (pwd) {
      if (pwd.length < 8) return res.status(400).json({ message: "Le mot de passe doit contenir au moins 8 caractères." });
      modifications.pwd = await bcrypt.hash(pwd, 10);
    }
    await utilisateur.update(modifications);
    const resultat = utilisateur.toJSON();
    delete resultat.pwd;

    // ✅ JOURNAL — Blocage / déblocage / modification, on distingue pour que l'admin comprenne
    const etaitActif = !(ancienActif === false || ancienActif === 0 || ancienActif === "0" || ancienActif === "false");
    const estActif = !(utilisateur.actif === false || utilisateur.actif === 0 || utilisateur.actif === "0" || utilisateur.actif === "false");

    let actionJournal = "Modification utilisateur";
    let descriptionJournal = `Utilisateur modifié : ${utilisateur.nom} ${utilisateur.prenom} (${utilisateur.email}) — rôle ${utilisateur.role}`;

    if (etaitActif && !estActif) {
      actionJournal = "Blocage utilisateur";
      descriptionJournal = `Compte bloqué / désactivé : ${utilisateur.nom} ${utilisateur.prenom} (${utilisateur.email}) — rôle ${utilisateur.role}`;
    } else if (!etaitActif && estActif) {
      actionJournal = "Déblocage utilisateur";
      descriptionJournal = `Compte débloqué / réactivé : ${utilisateur.nom} ${utilisateur.prenom} (${utilisateur.email}) — rôle ${utilisateur.role}`;
    } else if (ancienRole !== utilisateur.role) {
      descriptionJournal = `Rôle modifié pour ${ancienNomComplet} (${utilisateur.email}) : ${ancienRole} → ${utilisateur.role}`;
    }

    await enregistrerActivite(req, {
      action: actionJournal,
      description: descriptionJournal,
      typeAction: "utilisateur",
      idUtilisateur: req.utilisateur?.idUtilisateur || null
    });

    res.json({ message: "Utilisateur modifié avec succès.", utilisateur: resultat });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la modification de l'utilisateur." });
  }
};

const supprimerUtilisateur = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: "Identifiant invalide." });
    if (id === req.utilisateur.idUtilisateur) return res.status(400).json({ message: "Vous ne pouvez pas supprimer votre propre compte." });
    const utilisateur = await Utilisateur.findByPk(id);
    if (!utilisateur) return res.status(404).json({ message: "Utilisateur introuvable." });
    if (utilisateur.role === "administrateur") {
      const nombreAdmins = await Utilisateur.count({ where: { role: "administrateur" } });
      if (nombreAdmins <= 1) return res.status(400).json({ message: "Impossible de supprimer le dernier administrateur." });
    }

    // ✅ JOURNAL — on garde les infos avant suppression
    const nomSupprime = `${utilisateur.nom} ${utilisateur.prenom}`;
    const emailSupprime = utilisateur.email;
    const roleSupprime = utilisateur.role;

    await utilisateur.destroy();

    // ✅ JOURNAL — Suppression utilisateur par admin
    // idUtilisateur = l'admin, pas l'utilisateur supprimé (sinon clé étrangère cassée lol)
    await enregistrerActivite(req, {
      action: "Suppression utilisateur",
      description: `Utilisateur supprimé : ${nomSupprime} (${emailSupprime}) — rôle ${roleSupprime}`,
      typeAction: "utilisateur",
      idUtilisateur: req.utilisateur?.idUtilisateur || null
    });

    res.json({ message: "Utilisateur supprimé avec succès." });
  } catch (error) {
    console.error(error);
    res.status(409).json({ message: "Suppression impossible : cet utilisateur possède peut-être des données associées." });
  }
};

module.exports = {
  obtenirUtilisateurs,
  obtenirStatistiquesUtilisateurs,
  obtenirUtilisateur,
  ajouterUtilisateur,
  modifierUtilisateur,
  supprimerUtilisateur
};