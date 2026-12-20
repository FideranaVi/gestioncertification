const { Op } = require("sequelize");
const crypto = require("crypto");
const { db, obtenirIdUtilisateur } = require("./utilsController");
const sequelize = require("../config/database");
const ActiviteTentative = require("../models/ActiviteTentative");
const { Quiz, Module, Formation, Question, Reponse, TentativeQuiz, ReponseApprenant, Evaluation, SuiviFormation, SuiviModule, Utilisateur, Certificat } = db;

// Colonnes DB tentativequiz :
// idTentative, idApprenant, codeQuiz, dateTentative, score,
// statut, derniereActivite, estEnLigne, nbSortiesEcran, derniereSortie,
// questionActuelle, nbReponsesDonnees, statutSurveillance,
// tempsHorsEcran, dateDebut, dateFin, statutLive
// ⚠ horsEcran n'existe PAS en base, c'est juste un bool calculé pour le frontend

const TYPES_SORTIE = ["sortie_onglet", "sortie_fenetre", "page_quittee", "sortie", "hors_ecran", "hidden", "blur"];
const SEUIL_VERIFICATION = 4;
const STATUTS_ACTIFS = ["en_cours", "hors_ecran"];
const DELAI_ABANDON_SECONDES = 60;

function estPubliee(formation) {
  if (!formation) return false;
  return formation.publie === true || formation.publie === 1 || formation.publie === "1" || formation.publie === "true";
}
function estDesactivee(formation) {
  if (!formation) return false;
  return formation.actif === false || formation.actif === 0 || formation.actif === "0" || formation.actif === "false";
}
function estVisibleApprenant(formation) {
  return estPubliee(formation) && !estDesactivee(formation);
}

function calculerStatutLive(tentative) {
  if (!tentative) return null;
  const data = tentative.toJSON ? tentative.toJSON() : { ...tentative };
  if (data.statut === "terminee") return { ...data, statutLive: "terminee", estEnLigne: false, horsEcran: false };
  if (data.statut === "abandonnee") return { ...data, statutLive: "abandonnee", estEnLigne: false, horsEcran: false };
  const derniere = data.derniereActivite ? new Date(data.derniereActivite) : null;
  const secondesSansPing = derniere ? Math.floor((Date.now() - derniere.getTime()) / 1000) : 999;
  if (secondesSansPing > DELAI_ABANDON_SECONDES) {
    return { ...data, statutLive: "abandonnee", horsEcran: false, secondesSansPing };
  }
  if (data.statut === "hors_ecran") {
    return { ...data, statutLive: "hors_ecran", estEnLigne: true, horsEcran: true, secondesSansPing };
  }
  return { ...data, statutLive: "en_cours", estEnLigne: true, horsEcran: false, secondesSansPing };
}

function obtenirQuestionsOptions() {
  return { model: Question, as: "questions", attributes: ["numQuestion", "typeQuestion", "enonce", "points"], include: [{ model: Reponse, as: "reponses", attributes: ["numReponse", "libelle", "estCorrecte"] }] };
}

function quizPourApprenant(quiz) {
  if (!quiz) return null;
  const donnees = quiz.toJSON ? quiz.toJSON() : JSON.parse(JSON.stringify(quiz));
  if (Array.isArray(donnees.questions)) {
    donnees.questions = donnees.questions.map(function (question) {
      return Object.assign({}, question, {
        reponses: (question.reponses || []).map(function (reponse) {
          const copie = Object.assign({}, reponse);
          delete copie.estCorrecte;
          delete copie.esCorrect;
          return copie;
        })
      });
    });
  }
  return donnees;
}

function obtenirDateExpiration(tentative, quiz) {
  const duree = Number(quiz && quiz.duree ? quiz.duree : 0);
  if (!duree || !tentative || !tentative.dateTentative) return null;
  return new Date(new Date(tentative.dateTentative).getTime() + duree * 60 * 1000);
}

function estExpiree(tentative, quiz) {
  const expiration = obtenirDateExpiration(tentative, quiz);
  return expiration ? Date.now() >= expiration.getTime() : false;
}

// ✅ FIX DUREE : si la cloture arrive apres l'expiration (ex quiz 1 min
// ferme a 64s), dateFin = expiration, jamais l'heure de cloture backend.
function obtenirDateFinEffective(tentative, quiz) {
  const expiration = obtenirDateExpiration(tentative, quiz);
  const maintenant = new Date();
  return expiration && maintenant > expiration ? expiration : maintenant;
}

function normaliserReponses(reponses) {
  if (!Array.isArray(reponses)) return [];
  return reponses.map(function (item) {
    const numQuestion = Number(item ? item.numQuestion : NaN);
    let valeurs = [];
    if (Array.isArray(item ? item.numReponses : null)) valeurs = item.numReponses;
    else if (Array.isArray(item ? item.reponses : null)) valeurs = item.reponses.map(function (r) { return typeof r === "object" ? r.numReponse : r; });
    else if (item && item.numReponse !== undefined && item.numReponse !== null) valeurs = [item.numReponse];
    return { numQuestion: numQuestion, numReponses: Array.from(new Set(valeurs.map(Number).filter(function (id) { return Number.isInteger(id) && id > 0; }))) };
  });
}

async function compterQuestionsRepondues(idTentative, transaction) {
  const lignes = await ReponseApprenant.findAll({
    where: { idTentative: idTentative },
    attributes: ["numQuestion"],
    transaction: transaction || null,
    raw: true,
  });
  return new Set(lignes.map((r) => Number(r.numQuestion))).size;
}
async function compterQuestionsQuiz(codeQuiz, transaction) {
  const n = await Question.count({ where: { codeQuiz: codeQuiz }, transaction: transaction || null });
  return Number(n || 0);
}
function calculerProgression(nbReponses, nbQuestions, termine) {
  if (termine) return 100;
  if (!nbQuestions || nbQuestions <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((nbReponses / nbQuestions) * 100)));
}

async function chargerQuiz(codeQuiz, transaction) {
  if (!transaction) transaction = null;
  return Quiz.findByPk(codeQuiz, { include: [{ model: Module, as: "module", required: false, include: [{ model: Formation, as: "formation", required: false }] }, obtenirQuestionsOptions()], transaction: transaction });
}

function obtenirIdApprenant(req) {
  const id = Number(obtenirIdUtilisateur(req));
  return Number.isInteger(id) && id > 0 ? id : null;
}

function tentativesIllimitees(quiz) { return true; }
function obtenirNombreTentativesMax(quiz) { return 999999; }

async function obtenirFormationDuQuiz(quiz, transaction) {
  if (!transaction) transaction = null;
  if (!quiz) return null;
  if (quiz.numFormation) {
    const n = Number(quiz.numFormation);
    if (Number.isInteger(n) && n > 0) return n;
  }
  if (quiz.module && quiz.module.numFormation) return Number(quiz.module.numFormation);
  if (quiz.module && quiz.module.formation && quiz.module.formation.numFormation) return Number(quiz.module.formation.numFormation);
  if (quiz.codeModule) {
    const m = await Module.findByPk(quiz.codeModule, { transaction: transaction });
    return m ? Number(m.numFormation) : null;
  }
  return null;
}

async function verifierModuleTermine(idApprenant, module, transaction) {
  if (!transaction) transaction = null;
  if (!module) return false;
  const s = await SuiviModule.findOne({ where: { idApprenant: idApprenant, codeModule: module.codeModule }, transaction: transaction });
  return s && s.statut === "terminee";
}

async function verifierFormationModulesTermines(idApprenant, numFormation, transaction) {
  if (!transaction) transaction = null;
  const modules = await Module.findAll({ where: { numFormation: Number(numFormation) }, order: [["ordre", "ASC"], ["codeModule", "ASC"]], transaction: transaction });
  if (!modules.length) return { autorise: false, totalModules: 0, modulesTermines: 0, progression: 0 };
  const r = await Promise.all(modules.map(function (m) { return verifierModuleTermine(idApprenant, m, transaction); }));
  const done = r.filter(Boolean).length;
  return { autorise: done === modules.length, totalModules: modules.length, modulesTermines: done, progression: Math.round(done / modules.length * 100) };
}

async function verifierAccesQuiz(quiz, idApprenant, transaction) {
  if (!transaction) transaction = null;
  if (!quiz || !idApprenant) return { autorise: false, message: "Utilisateur ou quiz invalide." };
  const numFormation = await obtenirFormationDuQuiz(quiz, transaction);
  if (!numFormation) return { autorise: false, message: "Ce quiz n est pas associe a une formation." };
  const formation = await Formation.findByPk(numFormation, { transaction: transaction });
  if (formation && !estPubliee(formation)) return { autorise: false, message: "Cette formation n'est pas encore publiée.", formationNonPubliee: true };
  if (formation && estDesactivee(formation)) return { autorise: false, message: "Cette formation a été désactivée par l'administrateur.", formationDesactivee: true };
  const inscription = await SuiviFormation.findOne({ where: { idApprenant: idApprenant, numFormation: numFormation }, transaction: transaction });
  if (!inscription) return { autorise: false, message: "Vous devez vous inscrire a cette formation avant de passer ce quiz." };
  if (quiz.typeQuiz === "final") {
    const progression = await verifierFormationModulesTermines(idApprenant, numFormation, transaction);
    if (!progression.autorise) return { autorise: false, message: "Vous devez terminer tous les modules de cette formation avant de passer le quiz final.", progression: progression };
    return { autorise: true, type: "final", numFormation: numFormation, progression: progression };
  }
  if (quiz.typeQuiz === "module" || quiz.codeModule) {
    const module = quiz.codeModule ? await Module.findByPk(quiz.codeModule, { transaction: transaction }) : null;
    if (!module || Number(module.numFormation) !== Number(numFormation)) return { autorise: false, message: "Le module associe a ce quiz est introuvable." };
    const ok = await verifierModuleTermine(idApprenant, module, transaction);
    if (!ok) return { autorise: false, message: "Vous devez terminer le module associe avant de passer ce quiz." };
    return { autorise: true, type: "module", numFormation: numFormation, codeModule: module.codeModule };
  }
  return { autorise: false, message: "Type de quiz non reconnu." };
}

async function enregistrerUneQuestion(params) {
  const idTentative = params.idTentative;
  const numQuestion = params.numQuestion;
  const numReponses = params.numReponses;
  const quiz = params.quiz;
  const transaction = params.transaction;
  const question = (quiz.questions || []).find(function (item) { return Number(item.numQuestion) === Number(numQuestion); });
  if (!question) throw new Error("Cette question n appartient pas a ce quiz.");
  const autorisees = new Set((question.reponses || []).map(function (item) { return Number(item.numReponse); }));
  const selection = Array.from(new Set(numReponses.map(Number)));
  for (const id of selection) {
    if (!Number.isInteger(id) || !autorisees.has(id)) throw new Error("Une reponse ne correspond pas a cette question.");
  }
  await ReponseApprenant.destroy({ where: { idTentative: idTentative, numQuestion: numQuestion }, transaction: transaction });
  if (selection.length) await ReponseApprenant.bulkCreate(selection.map(function (numReponse) { return { idTentative: idTentative, numQuestion: numQuestion, numReponse: numReponse }; }), { transaction: transaction });
}

function estUneBonneReponse(v) { return v === true || v === 1 || v === "1" || String(v).toLowerCase() === "true"; }

async function calculerResultat(tentative, quiz, transaction) {
  const questions = quiz.questions || [];
  const enregistrees = await ReponseApprenant.findAll({ where: { idTentative: tentative.idTentative }, transaction: transaction });
  const parQ = new Map();
  for (const r of enregistrees) {
    const q = Number(r.numQuestion);
    const rep = Number(r.numReponse);
    if (!parQ.has(q)) parQ.set(q, new Set());
    parQ.get(q).add(rep);
  }
  let obtenus = 0;
  let total = 0;
  const details = [];
  for (const q of questions) {
    const pq = Number(q.points !== undefined && q.points !== null ? q.points : 1);
    const pts = Number.isFinite(pq) && pq >= 0 ? pq : 1;
    total += pts;
    const bonnes = (q.reponses || []).filter(function (r) { return estUneBonneReponse(r.estCorrecte !== undefined ? r.estCorrecte : r.esCorrect); }).map(function (r) { return Number(r.numReponse); }).sort(function (a, b) { return a - b; });
    const sel = Array.from(parQ.get(Number(q.numQuestion)) || []).sort(function (a, b) { return a - b; });
    const exact = bonnes.length > 0 && bonnes.length === sel.length && bonnes.every(function (id, i) { return id === sel[i]; });
    const gagnes = exact ? pts : 0;
    obtenus += gagnes;
    details.push({ numQuestion: Number(q.numQuestion), enonce: q.enonce, reponsesSelectionnees: sel, reponsesCorrectes: bonnes, pointsObtenus: gagnes, pointsPossibles: pts, correct: exact });
  }
  const score = total > 0 ? Number((obtenus / total * 100).toFixed(2)) : 0;
  const seuil = Number(quiz.seuilReussite !== undefined && quiz.seuilReussite !== null ? quiz.seuilReussite : 0);
  return { score: score, resultat: score >= seuil ? "reussi" : "echoue", pointsObtenus: obtenus, pointsTotal: total, details: details };
}

async function creerDemandeCertificatSiAdmissible(idApprenant, numFormation, idFormateur, transaction) {
  if (!idApprenant || !numFormation || !idFormateur) return null;
  const existant = await Certificat.findOne({ where: { idApprenant: idApprenant, numFormation: numFormation }, transaction: transaction, lock: transaction.LOCK.UPDATE });
  if (existant) return existant;
  const modules = await Module.findAll({ where: { numFormation: numFormation }, attributes: ["codeModule"], transaction: transaction });
  const conditionsQuiz = [{ numFormation: numFormation }];
  const codesModules = modules.map(function (m) { return m.codeModule; });
  if (codesModules.length) conditionsQuiz.push({ codeModule: { [Op.in]: codesModules } });
  const quizzes = await Quiz.findAll({ where: { [Op.or]: conditionsQuiz }, transaction: transaction });
  if (!quizzes.length) return null;
  for (const quiz of quizzes) {
    const evaluations = await Evaluation.findAll({ where: { resultat: "reussi" }, include: [{ model: TentativeQuiz, as: "tentative", required: true, where: { idApprenant: idApprenant, codeQuiz: quiz.codeQuiz, statut: "terminee" } }], transaction: transaction });
    const admissible = evaluations.some(function (e) { return ["normal", "validee"].includes((e.tentative && e.tentative.statutSurveillance) || "normal"); });
    if (!admissible) return null;
  }
  return Certificat.create({ numeroCertificat: "LP-" + numFormation + "-" + idApprenant + "-" + Date.now() + "-" + crypto.randomBytes(3).toString("hex").toUpperCase(), dateObtention: new Date(), statutCertificat: "en_attente", idApprenant: idApprenant, numFormation: numFormation, idFormateur: idFormateur }, { transaction: transaction });
}

async function creerCertificatDirectSiAbsent(idApprenant, numFormation, idFormateur, statutCertificat, transaction) {
  const existant = await Certificat.findOne({ where: { idApprenant: idApprenant, numFormation: numFormation }, transaction: transaction, lock: transaction ? transaction.LOCK.UPDATE : undefined });
  if (existant) return existant;
  return Certificat.create({ numeroCertificat: "LP-" + numFormation + "-" + idApprenant + "-" + Date.now() + "-" + crypto.randomBytes(3).toString("hex").toUpperCase(), dateObtention: new Date(), statutCertificat: statutCertificat, idApprenant: idApprenant, numFormation: numFormation, idFormateur: idFormateur }, { transaction: transaction });
}

async function terminerEtEnregistrer(tentative, quiz, transaction) {
  const resultat = await calculerResultat(tentative, quiz, transaction);
  const statutSurveillance = tentative.statutSurveillance || "normal";
  // ✅ FIX DUREE : dateFin plafonnee a l'expiration si cloture en retard
  const dateFinEffective = obtenirDateFinEffective(tentative, quiz);
  await tentative.update({ score: resultat.score, statut: "terminee", statutLive: "terminee", estEnLigne: false, derniereActivite: new Date(), dateFin: dateFinEffective }, { transaction: transaction });
  const existante = await Evaluation.findOne({ where: { idTentative: tentative.idTentative }, transaction: transaction });
  const donnees = { score: resultat.score, dateEvaluation: new Date(), resultat: resultat.resultat };
  if (existante) await existante.update(donnees, { transaction: transaction });
  else await Evaluation.create(Object.assign({}, donnees, { idTentative: tentative.idTentative }), { transaction: transaction });
  let certificat = null;
  if (quiz.typeQuiz === "final" && resultat.resultat === "reussi" && ["normal", "validee"].includes(statutSurveillance)) {
    const numFormation = await obtenirFormationDuQuiz(quiz, transaction);
    if (!numFormation) throw new Error("Impossible de creer la demande : formation introuvable.");
    if (!quiz.idFormateur) throw new Error("Impossible de creer la demande : formateur introuvable.");
    certificat = await creerDemandeCertificatSiAdmissible(tentative.idApprenant, numFormation, quiz.idFormateur, transaction);
  }
  return Object.assign({}, resultat, { certificat: certificat, statutSurveillance: statutSurveillance });
}

// ✅ Cloture auto si temps ecoule, meme si l'apprenant a ferme l'onglet
async function cloturerSiExpiree(tentative) {
  try {
    if (!tentative || !STATUTS_ACTIFS.includes(tentative.statut)) return false;
    const quiz = await chargerQuiz(tentative.codeQuiz);
    if (!quiz || !estExpiree(tentative, quiz)) return false;
    const transaction = await sequelize.transaction();
    try {
      const verrouillee = await TentativeQuiz.findByPk(tentative.idTentative, { transaction: transaction, lock: transaction.LOCK.UPDATE });
      if (!verrouillee || !STATUTS_ACTIFS.includes(verrouillee.statut)) {
        await transaction.commit();
        return false;
      }
      await terminerEtEnregistrer(verrouillee, quiz, transaction);
      await transaction.commit();
      tentative.statut = "terminee";
      tentative.statutLive = "terminee";
      tentative.estEnLigne = false;
      tentative.score = verrouillee.score;
      tentative.dateFin = verrouillee.dateFin;
      tentative.derniereActivite = verrouillee.derniereActivite;
      return true;
    } catch (error) {
      if (!transaction.finished) await transaction.rollback();
      console.error("Erreur cloturerSiExpiree :", error.message);
      return false;
    }
  } catch (error) {
    console.error("Erreur cloturerSiExpiree :", error.message);
    return false;
  }
}

function construireReponseResultat(params) {
  return { message: params.message, tentative: params.tentative, nomQuiz: params.quiz.nomQuiz, score: params.resultat.score, resultat: params.resultat.resultat, pointsObtenus: params.resultat.pointsObtenus, pointsTotal: params.resultat.pointsTotal, seuilReussite: Number(params.quiz.seuilReussite !== undefined && params.quiz.seuilReussite !== null ? params.quiz.seuilReussite : 0), statutSurveillance: params.tentative.statutSurveillance || "normal", certificat: params.certificat || null, details: params.resultat.details };
}

async function obtenirHistoriqueTentatives(idApprenant, codeQuiz) {
  return TentativeQuiz.findAll({ where: { idApprenant: idApprenant, codeQuiz: codeQuiz }, attributes: ["idTentative", "score", "statut", "statutSurveillance"], order: [["idTentative", "ASC"]] });
}

async function verifierLimiteTentatives(idApprenant, quiz) {
  const historique = await obtenirHistoriqueTentatives(idApprenant, quiz.codeQuiz);
  return { autorise: true, dejaReussi: false, limiteAtteinte: false, tentativesEffectuees: historique.length, nombreTentativesMax: 999999, tentativesIllimitees: true, tentativesRestantes: null };
}

exports.obtenirTentatives = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    if (!idApprenant) return res.status(401).json({ message: "Utilisateur non identifie." });
    const tentatives = await TentativeQuiz.findAll({ where: { idApprenant: idApprenant }, include: [{ model: Quiz, as: "quiz" }, { model: Evaluation, as: "evaluation" }], order: [["idTentative", "DESC"]] });
    for (const t of tentatives) await cloturerSiExpiree(t);
    const avecLive = [];
    for (const t of tentatives) {
      const live = calculerStatutLive(t);
      const nbQuestions = await compterQuestionsQuiz(t.codeQuiz);
      const nbReponses = await compterQuestionsRepondues(t.idTentative);
      avecLive.push(Object.assign({}, live, {
        nbQuestions: nbQuestions,
        nombreQuestions: nbQuestions,
        nbReponses: nbReponses,
        nombreReponses: nbReponses,
        progression: calculerProgression(nbReponses, nbQuestions, t.statut === "terminee"),
      }));
    }
    return res.json({ tentatives: avecLive });
  } catch (error) { console.error("Erreur obtenirTentatives :", error); return res.status(500).json({ message: "Impossible de recuperer vos tentatives." }); }
};

exports.obtenirTentative = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    const idTentative = Number(req.params.id);
    if (!idApprenant || !Number.isInteger(idTentative) || idTentative < 1) return res.status(400).json({ message: "Identifiant invalide." });
    let tentative = await TentativeQuiz.findOne({ where: { idTentative: idTentative, idApprenant: idApprenant }, include: [{ model: Quiz, as: "quiz", include: [obtenirQuestionsOptions()] }, { model: ReponseApprenant, as: "reponsesApprenant" }, { model: Evaluation, as: "evaluation" }] });
    if (!tentative) return res.status(404).json({ message: "Tentative introuvable." });
    if (await cloturerSiExpiree(tentative)) {
      tentative = await TentativeQuiz.findOne({ where: { idTentative: idTentative, idApprenant: idApprenant }, include: [{ model: Quiz, as: "quiz", include: [obtenirQuestionsOptions()] }, { model: ReponseApprenant, as: "reponsesApprenant" }, { model: Evaluation, as: "evaluation" }] });
    }
    const donnees = calculerStatutLive(tentative); donnees.quiz = quizPourApprenant(donnees.quiz);
    const nbQuestions = Array.isArray(tentative.quiz?.questions) ? tentative.quiz.questions.length : await compterQuestionsQuiz(tentative.codeQuiz);
    const nbReponses = await compterQuestionsRepondues(idTentative);
    donnees.nbQuestions = nbQuestions;
    donnees.nombreQuestions = nbQuestions;
    donnees.nbReponses = nbReponses;
    donnees.nombreReponses = nbReponses;
    donnees.progression = calculerProgression(nbReponses, nbQuestions, tentative.statut === "terminee");
    const expiration = obtenirDateExpiration(tentative, tentative.quiz);
    return res.json({ tentative: donnees, expiration: expiration, dureeRestante: expiration ? Math.max(0, Math.ceil((expiration.getTime() - Date.now()) / 1000)) : null });
  } catch (error) { console.error("Erreur obtenirTentative :", error); return res.status(500).json({ message: "Impossible de recuperer cette tentative." }); }
};

exports.commencerTentative = async (req, res) => {
  try {
    const codeQuiz = Number(req.body.codeQuiz);
    const idApprenant = obtenirIdApprenant(req);
    if (!idApprenant) return res.status(401).json({ message: "Utilisateur non identifie." });
    if (!Number.isInteger(codeQuiz) || codeQuiz < 1) return res.status(400).json({ message: "Identifiant du quiz invalide." });
    const quiz = await chargerQuiz(codeQuiz);
    if (!quiz) return res.status(404).json({ message: "Quiz introuvable." });
    if (!quiz.questions || !quiz.questions.length) return res.status(400).json({ message: "Ce quiz ne contient aucune question." });
    const acces = await verifierAccesQuiz(quiz, idApprenant);
    if (!acces.autorise) return res.status(403).json({ message: acces.message, progression: acces.progression || null, formationNonPubliee: acces.formationNonPubliee || false });
    let tentative = await TentativeQuiz.findOne({ where: { idApprenant: idApprenant, codeQuiz: codeQuiz, statut: { [Op.in]: STATUTS_ACTIFS } }, order: [["idTentative", "DESC"]] });
    if (tentative && estExpiree(tentative, quiz)) {
      const transaction = await sequelize.transaction();
      try {
        const verrouillee = await TentativeQuiz.findByPk(tentative.idTentative, { transaction: transaction, lock: transaction.LOCK.UPDATE });
        if (STATUTS_ACTIFS.includes(verrouillee.statut)) {
          const resultat = await terminerEtEnregistrer(verrouillee, quiz, transaction);
          await transaction.commit();
          const base = construireReponseResultat({ tentative: verrouillee, quiz: quiz, resultat: resultat, certificat: resultat.certificat, message: "Le temps de cette tentative est ecoule." });
          return res.status(409).json(Object.assign({}, base, { tentativeTerminee: true }));
        }
        await transaction.commit();
        return res.status(409).json({ message: "Cette tentative est deja terminee.", tentativeTerminee: true });
      } catch (error) { if (!transaction.finished) await transaction.rollback(); throw error; }
    }
    if (!tentative) {
      const limite = await verifierLimiteTentatives(idApprenant, quiz);
      if (!limite.autorise) return res.status(403).json({ message: limite.message, dejaReussi: limite.dejaReussi, limiteAtteinte: limite.limiteAtteinte, tentativesEffectuees: limite.tentativesEffectuees, nombreTentativesMax: limite.nombreTentativesMax });
    }
    const reprise = Boolean(tentative);
    if (!tentative) {
      // ✅ FIX DUREE : une seule date de depart pour dateTentative ET dateDebut
      const maintenant = new Date();
      tentative = await TentativeQuiz.create({ idApprenant: idApprenant, codeQuiz: codeQuiz, dateTentative: maintenant, dateDebut: maintenant, score: 0, statut: "en_cours", statutLive: "en_cours", statutSurveillance: "normal", nbSortiesEcran: 0, tempsHorsEcran: 0, estEnLigne: true, derniereActivite: maintenant, questionActuelle: 1, nbReponsesDonnees: 0 });
    } else {
      await tentative.update({ statut: "en_cours", statutLive: "en_cours", estEnLigne: true, derniereActivite: new Date() });
    }
    const expiration = obtenirDateExpiration(tentative, quiz);
    const reponsesSauvegardees = await ReponseApprenant.findAll({ where: { idTentative: tentative.idTentative } });
    const limite = await verifierLimiteTentatives(idApprenant, quiz);
    const nbQuestions = quiz.questions ? quiz.questions.length : 0;
    const nbReponses = new Set(reponsesSauvegardees.map((r) => Number(r.numQuestion))).size;
    const tentativeLive = calculerStatutLive(tentative);
    tentativeLive.nbQuestions = nbQuestions;
    tentativeLive.nombreQuestions = nbQuestions;
    tentativeLive.nbReponses = nbReponses;
    tentativeLive.nombreReponses = nbReponses;
    tentativeLive.progression = calculerProgression(nbReponses, nbQuestions, false);
    return res.status(reprise ? 200 : 201).json({ message: reprise ? "Votre ancienne tentative a ete recuperee." : "Tentative commencee.", reprise: reprise, tentative: tentativeLive, quiz: quizPourApprenant(quiz), reponsesSauvegardees: reponsesSauvegardees, expiration: expiration, dureeRestante: expiration ? Math.max(0, Math.ceil((expiration.getTime() - Date.now()) / 1000)) : null, nombreTentativesMax: obtenirNombreTentativesMax(quiz), tentativesIllimitees: tentativesIllimitees(quiz), tentativesEffectuees: limite.tentativesEffectuees, tentativesRestantes: limite.tentativesRestantes });
  } catch (error) { console.error("Erreur commencerTentative :", error); return res.status(500).json({ message: error.message || "Impossible de commencer le quiz." }); }
};

exports.enregistrerReponses = async (req, res) => {
  let transaction;
  try {
    transaction = await sequelize.transaction();
    const idTentative = Number(req.params.id);
    const idApprenant = obtenirIdApprenant(req);
    if (!idApprenant || !Number.isInteger(idTentative) || idTentative < 1) throw new Error("Identifiant de tentative invalide.");
    const donneesReponses = Array.isArray(req.body.reponses) ? req.body.reponses : [req.body];
    const reponsesNormalisees = normaliserReponses(donneesReponses);
    if (!reponsesNormalisees.length) throw new Error("Aucune reponse a enregistrer.");
    const questionsVues = new Set();
    for (const item of reponsesNormalisees) {
      if (!Number.isInteger(item.numQuestion) || item.numQuestion < 1 || questionsVues.has(item.numQuestion)) throw new Error("Identifiant de question invalide.");
      questionsVues.add(item.numQuestion);
    }
    const tentative = await TentativeQuiz.findOne({ where: { idTentative: idTentative, idApprenant: idApprenant }, transaction: transaction, lock: transaction.LOCK.UPDATE });
    if (!tentative) throw new Error("Tentative introuvable.");
    if (!STATUTS_ACTIFS.includes(tentative.statut)) throw new Error("Cette tentative est deja terminee.");
    const quiz = await chargerQuiz(tentative.codeQuiz, transaction);
    if (!quiz) throw new Error("Quiz introuvable.");
    const acces = await verifierAccesQuiz(quiz, idApprenant, transaction);
    if (!acces.autorise) throw new Error(acces.message);
    if (estExpiree(tentative, quiz)) {
      const resultat = await terminerEtEnregistrer(tentative, quiz, transaction);
      await transaction.commit(); transaction = null;
      const base = construireReponseResultat({ tentative: tentative, quiz: quiz, resultat: resultat, certificat: resultat.certificat, message: "Le temps du quiz est ecoule." });
      return res.status(409).json(Object.assign({}, base, { tentativeTerminee: true }));
    }
    for (const item of reponsesNormalisees) await enregistrerUneQuestion({ idTentative: idTentative, numQuestion: item.numQuestion, numReponses: item.numReponses, quiz: quiz, transaction: transaction });
    const nbReponses = await compterQuestionsRepondues(idTentative, transaction);
    const nbQuestions = quiz.questions ? quiz.questions.length : await compterQuestionsQuiz(tentative.codeQuiz, transaction);
    await tentative.update({ statut: "en_cours", statutLive: "en_cours", derniereActivite: new Date(), estEnLigne: true, questionActuelle: reponsesNormalisees[reponsesNormalisees.length - 1].numQuestion, nbReponsesDonnees: nbReponses }, { transaction: transaction });
    await transaction.commit(); transaction = null;
    return res.json({ message: "Reponses sauvegardees avec succes.", idTentative: idTentative, reponses: reponsesNormalisees, nbQuestions: nbQuestions, nombreQuestions: nbQuestions, nbReponses: nbReponses, nombreReponses: nbReponses, progression: calculerProgression(nbReponses, nbQuestions, false) });
  } catch (error) {
    if (transaction && !transaction.finished) await transaction.rollback();
    console.error("Erreur enregistrerReponses :", error);
    const status = error.message === "Tentative introuvable." ? 404 : error.message === "Cette tentative est deja terminee." ? 409 : 400;
    return res.status(status).json({ message: error.message || "Impossible de sauvegarder les reponses." });
  }
};

exports.soumettreTentative = async (req, res) => {
  let transaction;
  try {
    transaction = await sequelize.transaction();
    const idTentative = Number(req.params.id);
    const idApprenant = obtenirIdApprenant(req);
    if (!idApprenant || !Number.isInteger(idTentative) || idTentative < 1) throw new Error("Identifiant de tentative invalide.");
    const tentative = await TentativeQuiz.findOne({ where: { idTentative: idTentative, idApprenant: idApprenant }, transaction: transaction, lock: transaction.LOCK.UPDATE });
    if (!tentative) { await transaction.rollback(); transaction = null; return res.status(404).json({ message: "Tentative introuvable." }); }
    const quiz = await chargerQuiz(tentative.codeQuiz, transaction);
    if (!quiz) throw new Error("Quiz introuvable.");
    if (tentative.statut === "terminee") {
      const resultat = await calculerResultat(tentative, quiz, transaction);
      const evaluation = await Evaluation.findOne({ where: { idTentative: idTentative }, transaction: transaction });
      const numFormation = await obtenirFormationDuQuiz(quiz, transaction);
      const certificat = quiz.typeQuiz === "final" && numFormation ? await Certificat.findOne({ where: { idApprenant: idApprenant, numFormation: numFormation }, transaction: transaction }) : null;
      await transaction.commit(); transaction = null;
      const resultatFinal = Object.assign({}, resultat, { score: evaluation ? Number(evaluation.score) : resultat.score, resultat: (evaluation && evaluation.resultat) || resultat.resultat });
      return res.json(construireReponseResultat({ tentative: tentative, quiz: quiz, resultat: resultatFinal, certificat: certificat, message: "Quiz deja soumis." }));
    }
    if (tentative.statut === "abandonnee") { await transaction.rollback(); transaction = null; return res.status(409).json({ message: "Cette tentative a été abandonnée. Recommence un nouveau quiz." }); }
    const acces = await verifierAccesQuiz(quiz, idApprenant, transaction);
    if (!acces.autorise) throw new Error(acces.message);
    // ✅ FIX DUREE : apres expiration, on ignore les reponses envoyees en retard
    if (req.body.reponses !== undefined && !estExpiree(tentative, quiz)) {
      const reponses = normaliserReponses(req.body.reponses);
      const questionsVues = new Set();
      for (const item of reponses) {
        if (!Number.isInteger(item.numQuestion) || item.numQuestion < 1 || questionsVues.has(item.numQuestion)) throw new Error("Liste de reponses invalide.");
        questionsVues.add(item.numQuestion);
        await enregistrerUneQuestion({ idTentative: idTentative, numQuestion: item.numQuestion, numReponses: item.numReponses, quiz: quiz, transaction: transaction });
      }
    }
    const resultat = await terminerEtEnregistrer(tentative, quiz, transaction);
    await tentative.update({ estEnLigne: false, derniereActivite: new Date() }, { transaction: transaction });
    await transaction.commit(); transaction = null;
    return res.json(construireReponseResultat({ tentative: tentative, quiz: quiz, resultat: resultat, certificat: resultat.certificat, message: "Quiz soumis avec succes." }));
  } catch (error) { if (transaction && !transaction.finished) await transaction.rollback(); console.error("Erreur soumettreTentative :", error); return res.status(400).json({ message: error.message || "Impossible de soumettre le quiz." }); }
};

exports.obtenirTentativesFormateur = async (req, res) => {
  try {
    const idFormateur = obtenirIdApprenant(req);
    if (!idFormateur) return res.status(401).json({ message: "Utilisateur non identifie." });
    const quizFormateur = await Quiz.findAll({ where: { idFormateur: idFormateur }, attributes: ["codeQuiz"], raw: true });
    const codesQuiz = quizFormateur.map(function (q) { return Number(q.codeQuiz); }).filter(function (n) { return Number.isInteger(n) && n > 0; });
    if (!codesQuiz.length) return res.json({ tentatives: [] });
    const tentativesBrutes = await TentativeQuiz.findAll({ where: { codeQuiz: { [Op.in]: codesQuiz } }, order: [["dateTentative", "DESC"], ["idTentative", "DESC"]] });
    if (!tentativesBrutes.length) return res.json({ tentatives: [] });
    for (const t of tentativesBrutes) await cloturerSiExpiree(t);
    const idsTentatives = tentativesBrutes.map(function (t) { return Number(t.idTentative); }).filter(function (n) { return n > 0; });
    const idsApprenants = Array.from(new Set(tentativesBrutes.map(function (t) { return Number(t.idApprenant); }).filter(function (n) { return n > 0; })));
    const codesQuizTentatives = Array.from(new Set(tentativesBrutes.map(function (t) { return Number(t.codeQuiz); }).filter(function (n) { return n > 0; })));
    const resultats = await Promise.all([
      Quiz.findAll({ where: { codeQuiz: { [Op.in]: codesQuizTentatives } } }),
      Utilisateur.findAll({ where: { idUtilisateur: { [Op.in]: idsApprenants } }, attributes: ["idUtilisateur", "nom", "prenom", "email"] }),
      Evaluation.findAll({ where: { idTentative: { [Op.in]: idsTentatives } } }),
      ReponseApprenant.findAll({ where: { idTentative: { [Op.in]: idsTentatives } }, attributes: ["idTentative", "numQuestion"] }),
      Module.findAll(),
      Question.findAll({ where: { codeQuiz: { [Op.in]: codesQuizTentatives } }, attributes: ["codeQuiz", "numQuestion"], raw: true }),
    ]);
    const quizzes = resultats[0];
    const apprenants = resultats[1];
    const evaluations = resultats[2];
    const reponses = resultats[3];
    const modules = resultats[4];
    const lignesQuestions = resultats[5];
    const mapQuiz = new Map(quizzes.map(function (q) { return [Number(q.codeQuiz), q]; }));
    const mapApprenants = new Map(apprenants.map(function (a) { return [Number(a.idUtilisateur), a]; }));
    const mapEvaluations = new Map(evaluations.map(function (e) { return [Number(e.idTentative), e]; }));
    const mapModules = new Map(modules.map(function (m) { return [Number(m.codeModule), m]; }));
    const mapNbQuestions = new Map();
    for (const lq of lignesQuestions) {
      const cq = Number(lq.codeQuiz);
      mapNbQuestions.set(cq, (mapNbQuestions.get(cq) || 0) + 1);
    }
    const numFormations = Array.from(new Set(quizzes.map(function (q) {
      const module = q.codeModule ? mapModules.get(Number(q.codeModule)) : null;
      return Number(q.numFormation || (module && module.numFormation));
    }).filter(function (n) { return Number.isInteger(n) && n > 0; })));
    const formations = numFormations.length ? await Formation.findAll({ where: { numFormation: { [Op.in]: numFormations } } }) : [];
    const mapFormations = new Map(formations.map(function (f) { return [Number(f.numFormation), f]; }));
    const certificats = (idsApprenants.length && numFormations.length) ? await Certificat.findAll({ where: { idApprenant: { [Op.in]: idsApprenants }, numFormation: { [Op.in]: numFormations } } }) : [];
    const mapCertificats = new Map(certificats.map(function (c) { return [Number(c.idApprenant) + "-" + Number(c.numFormation), c]; }));
    const repondues = new Map();
    for (const r of reponses) {
      const id = Number(r.idTentative);
      if (!repondues.has(id)) repondues.set(id, new Set());
      repondues.get(id).add(Number(r.numQuestion));
    }
    let activites = [];
    try { activites = await ActiviteTentative.findAll({ where: { idTentative: { [Op.in]: idsTentatives } }, order: [["dateActivite", "ASC"], ["idActivite", "ASC"]] }); } catch (e) { console.error("Erreur activites :", e.message); activites = []; }
    const activitesParTentative = new Map();
    for (const a of activites) {
      const id = Number(a.idTentative);
      if (!activitesParTentative.has(id)) activitesParTentative.set(id, []);
      activitesParTentative.get(id).push(a);
    }
    const resultat = tentativesBrutes.map(function (tentative) {
      const live = calculerStatutLive(tentative);
      const donnees = live;
      const quiz = mapQuiz.get(Number(tentative.codeQuiz));
      const module = quiz && quiz.codeModule ? mapModules.get(Number(quiz.codeModule)) : null;
      const numFormation = Number((quiz && quiz.numFormation) || (module && module.numFormation)) || null;
      const formation = numFormation ? mapFormations.get(numFormation) : null;
      const nbQuestions = mapNbQuestions.get(Number(tentative.codeQuiz)) || 0;
      const reponsesTentative = repondues.get(Number(tentative.idTentative)) || new Set();
      const nbReponses = reponsesTentative.size;
      const termine = tentative.statut === "terminee";
      const progression = calculerProgression(nbReponses, nbQuestions, termine);
      const evenements = activitesParTentative.get(Number(tentative.idTentative)) || [];
      const sorties = evenements.filter(function (e) { return TYPES_SORTIE.includes(e.type); });
      const derniere = evenements[evenements.length - 1] || null;
      const tempsHorsEcranActivites = evenements.filter(function (e) { return e.type === "retour"; }).reduce(function (total, e) { return total + Number(e.dureeSecondes || 0); }, 0);
      const tempsHorsEcran = Math.max(Number(tentative.tempsHorsEcran || 0), tempsHorsEcranActivites);
      const evaluation = mapEvaluations.get(Number(tentative.idTentative));
      const certificat = numFormation ? mapCertificats.get(Number(tentative.idApprenant) + "-" + numFormation) || null : null;
      return Object.assign({}, donnees, {
        nbSorties: Math.max(sorties.length, Number(tentative.nbSortiesEcran || 0)),
        nbSortiesEcran: Math.max(sorties.length, Number(tentative.nbSortiesEcran || 0)),
        statutSurveillance: tentative.statutSurveillance || "normal",
        quiz: quiz ? { codeQuiz: quiz.codeQuiz, nomQuiz: quiz.nomQuiz, typeQuiz: quiz.typeQuiz, seuilReussite: quiz.seuilReussite, duree: quiz.duree, codeModule: quiz.codeModule, numFormation: quiz.numFormation, nombreTentativesMax: quiz.nombreTentativesMax, tentativesIllimitees: quiz.tentativesIllimitees, nbQuestions: nbQuestions } : null,
        evaluation: evaluation || null,
        apprenant: mapApprenants.get(Number(tentative.idApprenant)) || null,
        formation: formation ? { numFormation: formation.numFormation, titre: formation.titre, publie: formation.publie, actif: formation.actif } : null,
        moduleInfo: module ? { codeModule: module.codeModule, titreModule: module.titreModule } : null,
        certificat: certificat ? certificat.toJSON() : null,
        idCertificat: certificat ? certificat.idCertificat : null,
        statutCertificat: certificat ? certificat.statutCertificat : "en_attente",
        nbQuestions: nbQuestions,
        nombreQuestions: nbQuestions,
        nbReponses: nbReponses,
        nombreReponses: nbReponses,
        progression: progression,
        tempsHorsEcran: tempsHorsEcran,
        horsEcran: live.statutLive === "hors_ecran",
        estEnLigne: live.statutLive === "en_cours" || live.statutLive === "hors_ecran",
        derniereActivite: tentative.derniereActivite || null,
        activites: evenements.slice(-30).map(function (e) { return { idActivite: e.idActivite, type: e.type, dateActivite: e.dateActivite, dureeSecondes: e.dureeSecondes }; })
      });
    });
    return res.json({ tentatives: resultat });
  } catch (error) { console.error("Erreur obtenirTentativesFormateur :", error); return res.status(500).json({ message: "Impossible de recuperer les resultats des apprenants.", erreur: error.message }); }
};

exports.validerCertificatTentative = async (req, res) => {
  let transaction;
  try {
    const idFormateur = obtenirIdApprenant(req);
    const idTentative = Number(req.params.id);
    const decision = String((req.body && req.body.decision) || "");
    if (!idFormateur) return res.status(401).json({ message: "Utilisateur non identifie." });
    if (!Number.isInteger(idTentative) || idTentative <= 0) return res.status(400).json({ message: "Identifiant de tentative invalide." });
    if (!["valider", "refuser"].includes(decision)) return res.status(400).json({ message: "Decision invalide. Utilisez valider ou refuser." });
    transaction = await sequelize.transaction();
    const tentative = await TentativeQuiz.findByPk(idTentative, { transaction: transaction, lock: transaction.LOCK.UPDATE });
    if (!tentative) { await transaction.rollback(); transaction = null; return res.status(404).json({ message: "Tentative introuvable." }); }
    const quiz = await Quiz.findOne({ where: { codeQuiz: tentative.codeQuiz, idFormateur: idFormateur }, transaction: transaction });
    if (!quiz) { await transaction.rollback(); transaction = null; return res.status(403).json({ message: "Vous ne pouvez pas traiter cette tentative." }); }
    if (tentative.statut !== "terminee") { await transaction.rollback(); transaction = null; return res.status(409).json({ message: "La tentative doit etre terminee avant la validation du certificat." }); }
    const evaluation = await Evaluation.findOne({ where: { idTentative: idTentative }, transaction: transaction });
    if (!evaluation || evaluation.resultat !== "reussi") { await transaction.rollback(); transaction = null; return res.status(400).json({ message: "L apprenant n a pas encore reussi cette evaluation." }); }
    const numFormation = await obtenirFormationDuQuiz(quiz, transaction);
    if (!numFormation) { await transaction.rollback(); transaction = null; return res.status(400).json({ message: "Formation introuvable pour cette tentative." }); }
    const nouveauStatut = decision === "valider" ? "validee" : "annulee";
    let certificat = await Certificat.findOne({ where: { idApprenant: tentative.idApprenant, numFormation: numFormation }, transaction: transaction, lock: transaction.LOCK.UPDATE });
    if (certificat) {
      if (certificat.statutCertificat === "validee" && nouveauStatut === "validee") { await transaction.rollback(); transaction = null; return res.status(409).json({ message: "Ce certificat est deja valide." }); }
      await certificat.update({ statutCertificat: nouveauStatut, idFormateur: quiz.idFormateur }, { transaction: transaction });
    } else certificat = await creerCertificatDirectSiAbsent(tentative.idApprenant, numFormation, quiz.idFormateur, nouveauStatut, transaction);
    await transaction.commit(); transaction = null;
    return res.status(200).json({ message: nouveauStatut === "validee" ? "Certificat valide avec succes. L apprenant peut maintenant le telecharger." : "Certificat refuse.", certificat: certificat });
  } catch (error) { if (transaction && !transaction.finished) await transaction.rollback(); console.error("Erreur validerCertificatTentative :", error); return res.status(500).json({ message: "Impossible de traiter le certificat.", erreur: error.message }); }
};

exports.modifierStatutSurveillance = async (req, res) => {
  let transaction;
  try {
    const idFormateur = obtenirIdApprenant(req);
    const idTentative = Number(req.params.id);
    const statutSurveillance = String((req.body && req.body.statutSurveillance) || "");
    if (!idFormateur) return res.status(401).json({ message: "Utilisateur non identifie." });
    if (!Number.isInteger(idTentative) || idTentative <= 0) return res.status(400).json({ message: "Identifiant de tentative invalide." });
    if (!["validee", "invalidee"].includes(statutSurveillance)) return res.status(400).json({ message: "Le statut doit etre validee ou invalidee." });
    transaction = await sequelize.transaction();
    const tentative = await TentativeQuiz.findByPk(idTentative, { transaction: transaction, lock: transaction.LOCK.UPDATE });
    if (!tentative) { await transaction.rollback(); transaction = null; return res.status(404).json({ message: "Tentative introuvable." }); }
    const quiz = await Quiz.findOne({ where: { codeQuiz: tentative.codeQuiz, idFormateur: idFormateur }, transaction: transaction });
    if (!quiz) { await transaction.rollback(); transaction = null; return res.status(403).json({ message: "Vous ne pouvez pas traiter cette tentative." }); }
    if (tentative.statut !== "terminee") { await transaction.rollback(); transaction = null; return res.status(409).json({ message: "La tentative doit etre terminee avant sa validation." }); }
    const ancienStatut = tentative.statutSurveillance || "normal";
    if (!["a_verifier", "normal"].includes(ancienStatut)) { await transaction.rollback(); transaction = null; return res.status(409).json({ message: "Cette tentative a deja ete traitee." }); }
    await tentative.update({ statutSurveillance: statutSurveillance }, { transaction: transaction });
    let certificat = null;
    if (statutSurveillance === "validee") {
      const evaluation = await Evaluation.findOne({ where: { idTentative: idTentative }, transaction: transaction });
      if (evaluation && evaluation.resultat === "reussi" && quiz.typeQuiz === "final") {
        const numFormation = await obtenirFormationDuQuiz(quiz, transaction);
        if (numFormation) certificat = await creerDemandeCertificatSiAdmissible(tentative.idApprenant, numFormation, quiz.idFormateur, transaction);
      }
    }
    await transaction.commit(); transaction = null;
    return res.status(200).json({ message: statutSurveillance === "validee" ? "Tentative validee par le formateur." : "Tentative invalidee par le formateur.", tentative: tentative, statutSurveillance: statutSurveillance, certificat: certificat });
  } catch (error) { if (transaction && !transaction.finished) await transaction.rollback(); console.error("Erreur modifierStatutSurveillance :", error); return res.status(500).json({ message: "Impossible de modifier le statut de surveillance.", erreur: error.message }); }
};

exports.enregistrerActivite = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    const idTentative = Number(req.params.id);
    let body = req.body;
    if (typeof body === "string") { try { body = JSON.parse(body); } catch (e) { body = {}; } }
    if (body && typeof body === "object" && Buffer.isBuffer(body)) { try { body = JSON.parse(body.toString("utf8")); } catch (e) { body = {}; } }
    const type = String((body && body.type) || "");
    if (!idApprenant || !Number.isInteger(idTentative) || idTentative < 1) return res.status(400).json({ message: "Identifiant invalide." });
    if (!type) return res.json({ message: "Type manquant." });
    const tentative = await TentativeQuiz.findOne({ where: { idTentative: idTentative, idApprenant: idApprenant } });
    if (!tentative) return res.status(404).json({ message: "Tentative introuvable." });
    if (!STATUTS_ACTIFS.includes(tentative.statut)) return res.json({ message: "Tentative deja terminee, activite ignoree." });
    if (await cloturerSiExpiree(tentative)) return res.json({ message: "Temps ecoule, tentative terminee.", statutLive: "terminee", tentativeTerminee: true });
    const estSortie = TYPES_SORTIE.includes(type);
    const estRetour = type === "retour";
    let dureeSecondes = Number((body && body.dureeSecondes) || 0);
    if (estRetour && tentative.derniereSortie) {
      dureeSecondes = Math.max(0, Math.round((Date.now() - new Date(tentative.derniereSortie).getTime()) / 1000));
    }
    try { await ActiviteTentative.create({ idTentative: idTentative, type: type, dateActivite: new Date(), dureeSecondes: dureeSecondes }); } catch (e) { console.error("Erreur save activite:", e.message); }
    const nbSortiesEcran = estSortie ? (tentative.nbSortiesEcran || 0) + 1 : (tentative.nbSortiesEcran || 0);
    const tempsHorsEcran = estRetour ? (tentative.tempsHorsEcran || 0) + dureeSecondes : (tentative.tempsHorsEcran || 0);
    await tentative.update({
      derniereActivite: new Date(),
      estEnLigne: true,
      nbSortiesEcran: nbSortiesEcran,
      tempsHorsEcran: tempsHorsEcran,
      derniereSortie: estSortie ? new Date() : tentative.derniereSortie,
      statutSurveillance: estSortie && (tentative.statutSurveillance === "normal") && nbSortiesEcran >= SEUIL_VERIFICATION ? "a_verifier" : tentative.statutSurveillance,
      statut: estSortie ? "hors_ecran" : estRetour ? "en_cours" : tentative.statut,
      statutLive: estSortie ? "hors_ecran" : estRetour ? "en_cours" : tentative.statutLive
    });
    return res.json({ message: "Activite enregistree.", statutLive: estSortie ? "hors_ecran" : estRetour ? "en_cours" : tentative.statutLive, nbSortiesEcran: nbSortiesEcran, tempsHorsEcran: tempsHorsEcran });
  } catch (error) { console.error("Erreur enregistrerActivite :", error); return res.json({ message: "Activite ignoree." }); }
};

exports.heartbeatTentative = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    const idTentative = Number(req.params.id);
    if (!idApprenant || !Number.isInteger(idTentative) || idTentative < 1) return res.status(400).json({ message: "Identifiant invalide." });
    const tentative = await TentativeQuiz.findOne({ where: { idTentative: idTentative, idApprenant: idApprenant } });
    if (!tentative) return res.status(404).json({ message: "Tentative introuvable." });
    if (!STATUTS_ACTIFS.includes(tentative.statut)) return res.json({ message: "Tentative deja terminee.", statutLive: tentative.statut });
    if (await cloturerSiExpiree(tentative)) return res.json({ message: "Temps ecoule, tentative terminee.", statutLive: "terminee", tentativeTerminee: true });
    await tentative.update({ derniereActivite: new Date(), estEnLigne: true, statut: tentative.statut === "hors_ecran" ? "hors_ecran" : "en_cours", statutLive: tentative.statut === "hors_ecran" ? "hors_ecran" : "en_cours" });
    return res.json({ message: "OK", statutLive: tentative.statut === "hors_ecran" ? "hors_ecran" : "en_cours" });
  } catch (error) { console.error("Erreur heartbeat :", error); return res.json({ message: "Heartbeat ignore." }); }
};

exports.abandonnerTentative = async (req, res) => {
  try {
    const idApprenant = obtenirIdApprenant(req);
    const idTentative = Number(req.params.id);
    if (!idApprenant || !Number.isInteger(idTentative) || idTentative < 1) return res.status(400).json({ message: "Identifiant invalide." });
    const tentative = await TentativeQuiz.findOne({ where: { idTentative: idTentative, idApprenant: idApprenant } });
    if (!tentative) return res.status(404).json({ message: "Tentative introuvable." });
    if (!STATUTS_ACTIFS.includes(tentative.statut)) return res.status(409).json({ message: "Tentative deja terminee." });
    await tentative.update({ statut: "abandonnee", statutLive: "abandonnee", estEnLigne: false, derniereActivite: new Date(), dateFin: new Date() });
    try { await ActiviteTentative.create({ idTentative: idTentative, type: "page_quittee", dateActivite: new Date(), dureeSecondes: 0 }); } catch (e) {}
    return res.json({ message: "Tentative abandonnee.", statutLive: "abandonnee" });
  } catch (error) { console.error("Erreur abandonner :", error); return res.status(500).json({ message: "Impossible d abandonner." }); }
};

exports.obtenirTentativesLive = async (req, res) => {
  try {
    const idFormateur = obtenirIdApprenant(req);
    if (!idFormateur) return res.status(401).json({ message: "Utilisateur non identifie." });
    req.query = req.query || {};
    return exports.obtenirTentativesFormateur(req, res);
  } catch (error) {
    console.error("Erreur tentatives live :", error);
    return res.status(500).json({ message: "Impossible de recuperer les tentatives live." });
  }
};

exports.obtenirContexteTentativeIA = async (idTentative, idFormateur) => {
  const tentative = await TentativeQuiz.findByPk(idTentative);
  if (!tentative) return { erreur: 404, message: "Tentative introuvable." };
  const quiz = await Quiz.findOne({ where: { codeQuiz: tentative.codeQuiz, idFormateur: idFormateur } });
  if (!quiz) return { erreur: 403, message: "Vous ne pouvez pas analyser cette tentative." };
  await cloturerSiExpiree(tentative);
  const quizComplet = await chargerQuiz(tentative.codeQuiz);
  const resultat = await calculerResultat(tentative, quizComplet);
  const apprenant = await Utilisateur.findByPk(tentative.idApprenant, { attributes: ["idUtilisateur", "nom", "prenom", "email"] });
  const historique = await TentativeQuiz.findAll({
    where: { idApprenant: tentative.idApprenant, codeQuiz: tentative.codeQuiz },
    order: [["idTentative", "ASC"]],
    attributes: ["idTentative", "score", "statut", "statutSurveillance", "nbSortiesEcran", "tempsHorsEcran", "dateTentative", "dateDebut", "dateFin"]
  });
  let activites = [];
  try {
    activites = await ActiviteTentative.findAll({ where: { idTentative: idTentative }, order: [["dateActivite", "ASC"]] });
  } catch (e) { activites = []; }
  const mapReponses = new Map();
  for (const q of quizComplet.questions || []) {
    for (const r of q.reponses || []) mapReponses.set(Number(r.numReponse), r.libelle);
  }
  const details = resultat.details.map(function (d) {
    return Object.assign({}, d, {
      reponsesSelectionneesLibelles: d.reponsesSelectionnees.map(function (id) { return mapReponses.get(Number(id)) || id; }),
      reponsesCorrectesLibelles: d.reponsesCorrectes.map(function (id) { return mapReponses.get(Number(id)) || id; })
    });
  });
  // ✅ FIX DUREE : anciennes tentatives deja a 64s en base plafonnees
  // a la duree prevue du quiz (1 min = 60s max)
  const dureeBrute = tentative.dateDebut && tentative.dateFin
    ? Math.round((new Date(tentative.dateFin) - new Date(tentative.dateDebut)) / 1000)
    : null;
  const dureeMaxSecondes = Number(quiz.duree || 0) * 60;
  const dureeSecondes = dureeBrute !== null && dureeMaxSecondes > 0
    ? Math.min(dureeBrute, dureeMaxSecondes)
    : dureeBrute;
  return {
    tentative: calculerStatutLive(tentative),
    quiz: { codeQuiz: quiz.codeQuiz, nomQuiz: quiz.nomQuiz, typeQuiz: quiz.typeQuiz, seuilReussite: quiz.seuilReussite, duree: quiz.duree },
    formation: quizComplet.module && quizComplet.module.formation ? { numFormation: quizComplet.module.formation.numFormation, titre: quizComplet.module.formation.titre } : null,
    moduleInfo: quizComplet.module ? { codeModule: quizComplet.module.codeModule, titreModule: quizComplet.module.titreModule } : null,
    apprenant: apprenant ? apprenant.toJSON() : null,
    historique: historique.map(function (h) { return h.toJSON(); }),
    activites: activites.map(function (a) { return { type: a.type, dateActivite: a.dateActivite, dureeSecondes: a.dureeSecondes }; }),
    scoreCalcule: resultat.score,
    resultat: resultat.resultat,
    pointsObtenus: resultat.pointsObtenus,
    pointsTotal: resultat.pointsTotal,
    details: details,
    dureeSecondes: dureeSecondes
  };
};

exports.verifierAccesQuiz = verifierAccesQuiz;
exports.cloturerSiExpiree = cloturerSiExpiree;