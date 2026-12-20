// backend/controllers/certificatController.js
const PDFDocument = require("pdfkit");
const crypto = require("crypto");
const QRCode = require("qrcode");

const {
  db,
  obtenirIdUtilisateur,
  obtenirRole,
  reponseErreur
} = require("./utilsController");

// ✅ JOURNAL — juste l'import, rien d'autre en haut
const { enregistrerActivite } = require("../utils/journal");

const {
  Certificat,
  Formation,
  Module,
  Quiz,
  TentativeQuiz,
  Evaluation,
  Utilisateur
} = db;

const STATUTS_CERTIFICAT = [
  "en_attente",
  "validee",
  "annulee"
];

const STATUTS_SURVEILLANCE_AUTORISES = [
  "normal",
  "validee"
];

function estAdmin(role) {
  const r = String(role || "").toLowerCase().trim();
  return r === "admin" || r === "administrateur" || r === "administrator";
}
function estFormateur(role) {
  return String(role || "").toLowerCase().trim() === "formateur";
}
function estApprenant(role) {
  return String(role || "").toLowerCase().trim() === "apprenant";
}

// ✅ NOM d'abord : DIARY Miotisoa Laetitia
function obtenirNomComplet(utilisateur, valeurParDefaut) {
  if (!utilisateur) return valeurParDefaut;
  const nom = String(utilisateur.nom || "").trim().toUpperCase();
  const prenom = String(utilisateur.prenom || "").trim().toLowerCase()
    .split(/\s+/).filter(Boolean)
    .map((m) => m.charAt(0).toUpperCase() + m.slice(1))
    .join(" ");
  const complet = [nom, prenom].filter(Boolean).join(" ");
  return complet || valeurParDefaut;
}

function genererNumeroCertificat() {
  return (
    "LP-" +
    Date.now() +
    "-" +
    crypto.randomBytes(3).toString("hex").toUpperCase()
  );
}

// ✅ VRAIE SIGNATURE MANUSCRITE - dessinée au stylo, pas du texte
// Signature cursive, couleur ardoise sobre
function dessinerSignature(doc, x, y, couleur) {
  doc.save();
  doc.strokeColor(couleur).lineWidth(1.6).lineCap("round").lineJoin("round");
  // Grande boucle du A de Antsa
  doc.moveTo(x, y + 18)
    .bezierCurveTo(x + 8, y - 12, x + 22, y - 18, x + 28, y + 4)
    .bezierCurveTo(x + 32, y + 14, x + 22, y + 22, x + 14, y + 12)
    .bezierCurveTo(x + 10, y + 6, x + 18, y + 2, x + 26, y + 8);
  // n-t-s-a en cursive
  doc.moveTo(x + 28, y + 8)
    .bezierCurveTo(x + 38, y + 2, x + 44, y + 12, x + 52, y + 6)
    .bezierCurveTo(x + 58, y + 2, x + 62, y + 10, x + 68, y + 8)
    .bezierCurveTo(x + 76, y + 4, x + 82, y + 12, x + 90, y + 6)
    .bezierCurveTo(x + 98, y + 2, x + 104, y + 12, x + 112, y + 10);
  // Paraphe final - soulignement élégant
  doc.moveTo(x + 6, y + 26)
    .bezierCurveTo(x + 40, y + 32, x + 90, y + 30, x + 122, y + 22)
    .bezierCurveTo(x + 130, y + 20, x + 132, y + 24, x + 128, y + 26);
  // Point
  doc.moveTo(x + 128, y + 14).lineTo(x + 130, y + 16);
  doc.stroke();
  doc.restore();
}

async function verifierQuizReussi(idApprenant, quiz) {
  const evaluations = await Evaluation.findAll({
    where: { resultat: "reussi" },
    include: [
      {
        model: TentativeQuiz,
        as: "tentative",
        required: true,
        where: { idApprenant, codeQuiz: quiz.codeQuiz }
      }
    ],
    order: [["dateEvaluation", "DESC"]]
  });
  return evaluations.some(evaluation => {
    const tentative = evaluation.tentative;
    return (
      tentative &&
      tentative.statut === "terminee" &&
      STATUTS_SURVEILLANCE_AUTORISES.includes(tentative.statutSurveillance || "normal")
    );
  });
}

async function obtenirFormationAvecQuiz(numFormation) {
  return Formation.findByPk(numFormation, {
    include: [
      {
        model: Module,
        as: "modules",
        include: [{ model: Quiz, as: "quizzes" }]
      }
    ]
  });
}

// =====================================================
// OBTENIR TOUS LES CERTIFICATS
// GET /certificats
// =====================================================
exports.obtenirCertificats = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    if (!idUtilisateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    let where = {};
    if (estApprenant(role)) where.idApprenant = idUtilisateur;
    else if (estFormateur(role)) where.idFormateur = idUtilisateur;
    else if (!estAdmin(role)) return res.status(403).json({ message: "Accès interdit." });
    const certificats = await Certificat.findAll({
      where,
      include: [
        { model: Formation, as: "formation", attributes: ["numFormation", "titre"] },
        { model: Utilisateur, as: "apprenant", attributes: ["idUtilisateur", "nom", "prenom", "email"] },
        { model: Utilisateur, as: "formateur", attributes: ["idUtilisateur", "nom", "prenom"] }
      ],
      order: [["dateObtention", "DESC"]]
    });
    return res.status(200).json(certificats);
  } catch (error) {
    console.error("Erreur obtenirCertificats :", error);
    return reponseErreur(res, error, "Impossible de récupérer les certificats.");
  }
};

exports.obtenirCertificatsFormateur = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    if (!idUtilisateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    if (!estFormateur(role) && !estAdmin(role)) return res.status(403).json({ message: "Accès interdit." });
    const idFormateur = estAdmin(role) && req.query?.idFormateur ? Number(req.query.idFormateur) : Number(idUtilisateur);
    const certificats = await Certificat.findAll({
      where: { idFormateur },
      include: [
        { model: Formation, as: "formation", attributes: ["numFormation", "titre"] },
        { model: Utilisateur, as: "apprenant", attributes: ["idUtilisateur", "nom", "prenom", "email"] },
        { model: Utilisateur, as: "formateur", attributes: ["idUtilisateur", "nom", "prenom"] }
      ],
      order: [["dateObtention", "DESC"]]
    });
    return res.status(200).json(certificats);
  } catch (error) {
    console.error("Erreur obtenirCertificatsFormateur :", error);
    return reponseErreur(res, error, "Impossible de récupérer les certificats.");
  }
};

exports.obtenirCertificat = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);
    if (!idUtilisateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    if (!Number.isInteger(idCertificat) || idCertificat <= 0) return res.status(400).json({ message: "Identifiant de certificat invalide." });
    const certificat = await Certificat.findByPk(idCertificat, {
      include: [
        { model: Formation, as: "formation" },
        { model: Utilisateur, as: "apprenant" },
        { model: Utilisateur, as: "formateur" }
      ]
    });
    if (!certificat) return res.status(404).json({ message: "Certificat introuvable." });
    if (estApprenant(role) && Number(certificat.idApprenant) !== Number(idUtilisateur)) return res.status(403).json({ message: "Accès interdit." });
    if (estFormateur(role) && Number(certificat.idFormateur) !== Number(idUtilisateur)) return res.status(403).json({ message: "Accès interdit." });
    if (!estApprenant(role) && !estFormateur(role) && !estAdmin(role)) return res.status(403).json({ message: "Accès interdit." });
    return res.status(200).json(certificat);
  } catch (error) {
    console.error("Erreur obtenirCertificat :", error);
    return reponseErreur(res, error, "Impossible de récupérer le certificat.");
  }
};

exports.genererCertificat = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idApprenant = obtenirIdUtilisateur(req);
    const numFormation = Number(req.body?.numFormation);
    if (!estApprenant(role)) return res.status(403).json({ message: "Seul un apprenant peut demander un certificat." });
    if (!idApprenant) return res.status(401).json({ message: "Utilisateur non authentifié." });
    if (!Number.isInteger(numFormation) || numFormation <= 0) return res.status(400).json({ message: "Identifiant de formation invalide." });
    const formation = await obtenirFormationAvecQuiz(numFormation);
    if (!formation) return res.status(404).json({ message: "Formation introuvable." });
    const modules = formation.modules || [];
    const quizzes = modules.flatMap(module => module.quizzes || []);
    if (quizzes.length === 0) return res.status(400).json({ message: "Cette formation ne contient aucun quiz." });
    const dejaCree = await Certificat.findOne({ where: { idApprenant, numFormation } });
    if (dejaCree) {
      return res.status(409).json({
        message:
          dejaCree.statutCertificat === "validee" ? "Votre certificat a déjà été validé."
          : dejaCree.statutCertificat === "annulee" ? "Votre précédente demande a été annulée."
          : "Une demande de certificat existe déjà pour cette formation.",
        certificat: dejaCree
      });
    }
    for (const quiz of quizzes) {
      const reussi = await verifierQuizReussi(idApprenant, quiz);
      if (!reussi) return res.status(400).json({ message: `Vous devez réussir et faire valider le quiz "${quiz.nomQuiz}" avant de demander votre certificat.` });
    }
    const formateurs = [...new Set(quizzes.map(quiz => Number(quiz.idFormateur)).filter(id => Number.isInteger(id) && id > 0))];
    if (formateurs.length === 0) return res.status(400).json({ message: "Aucun formateur n'est associé aux quiz de cette formation." });
    const formateur = await Utilisateur.findOne({ where: { idUtilisateur: formateurs[0], role: "formateur" } });
    if (!formateur) return res.status(400).json({ message: "Le formateur associé est introuvable." });
    const numeroCertificat = genererNumeroCertificat();
    const certificat = await Certificat.create({
      numeroCertificat,
      dateObtention: new Date(),
      statutCertificat: "en_attente",
      idApprenant,
      numFormation,
      idFormateur: formateur.idUtilisateur
    });
    // ✅ JOURNAL — Demande certificat (apprenant)
    await enregistrerActivite(req, { action: "Demande certificat", description: `Demande de certificat pour la formation « ${formation.titre} » (n° ${numeroCertificat})`, typeAction: "certificat" });
    return res.status(201).json({ message: "Votre demande de certificat a été envoyée au formateur.", certificat });
  } catch (error) {
    console.error("Erreur genererCertificat :", error);
    return reponseErreur(res, error, "Impossible de créer la demande de certificat.");
  }
};

exports.modifierStatutCertificat = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);
    const statutCertificat = String(req.body?.statutCertificat || "");
    if (!estFormateur(role)) return res.status(403).json({ message: "Seul un formateur peut traiter les demandes." });
    if (!idUtilisateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    if (!Number.isInteger(idCertificat) || idCertificat <= 0) return res.status(400).json({ message: "Identifiant de certificat invalide." });
    if (!["validee", "annulee", "en_attente"].includes(statutCertificat)) return res.status(400).json({ message: "Le statut doit être validee, annulee ou en_attente." });
    const certificat = await Certificat.findOne({ where: { idCertificat, idFormateur: idUtilisateur } });
    if (!certificat) return res.status(404).json({ message: "Demande introuvable ou accès interdit." });

    const ancienStatut = certificat.statutCertificat;

    // ✅ LOGIQUE JURY-PROOF — Annuler = retour en attente
    // en_attente -> validee / annulee
    // validee -> en_attente (Annuler la validation)
    // annulee -> en_attente (Annuler le refus)
    // validee -> annulee et annulee -> validee INTERDITS : il faut passer par En attente
    const transitionAutorisee =
      (ancienStatut === "en_attente" && (statutCertificat === "validee" || statutCertificat === "annulee")) ||
      ((ancienStatut === "validee" || ancienStatut === "annulee") && statutCertificat === "en_attente") ||
      (ancienStatut === statutCertificat);

    if (!transitionAutorisee) {
      return res.status(409).json({ message: "Transition impossible. Annulez d'abord la décision pour revenir en attente." });
    }

    certificat.statutCertificat = statutCertificat;
    await certificat.save();

    // ✅ JOURNAL — Validation / Refus / Annulation décision (formateur)
    const formationLog = await Formation.findByPk(certificat.numFormation).catch(() => null);
    let actionJournal = "Validation certificat";
    let descriptionJournal = `Certificat validé : n° ${certificat.numeroCertificat}${formationLog?.titre ? ` — formation « ${formationLog.titre} »` : ""}`;
    let messageRetour = "Certificat validé avec succès.";

    if (statutCertificat === "annulee") {
      actionJournal = "Refus certificat";
      descriptionJournal = `Demande de certificat refusée : n° ${certificat.numeroCertificat}${formationLog?.titre ? ` — formation « ${formationLog.titre} »` : ""}`;
      messageRetour = "Demande de certificat annulée.";
    } else if (statutCertificat === "en_attente") {
      actionJournal = "Annulation décision certificat";
      descriptionJournal = `Décision annulée (${ancienStatut} → en_attente) : n° ${certificat.numeroCertificat}${formationLog?.titre ? ` — formation « ${formationLog.titre} »` : ""}`;
      messageRetour = "Décision annulée. Certificat remis en attente.";
    }

    await enregistrerActivite(req, {
      action: actionJournal,
      description: descriptionJournal,
      typeAction: "certificat"
    });

    return res.status(200).json({
      message: messageRetour,
      certificat
    });
  } catch (error) {
    console.error("Erreur modifierStatutCertificat :", error);
    return reponseErreur(res, error, "Impossible de modifier le statut du certificat.");
  }
};

exports.traiterCertificat = async (req, res) => {
  const decision = String(req.body?.decision || "");
  let statutCertificat = String(req.body?.statutCertificat || "");
  if (!statutCertificat) {
    if (decision === "valider" || decision === "validee") statutCertificat = "validee";
    else if (decision === "refuser" || decision === "annulee") statutCertificat = "annulee";
    else if (decision === "annuler" || decision === "en_attente") statutCertificat = "en_attente";
  }
  req.body = { ...req.body, statutCertificat };
  return exports.modifierStatutCertificat(req, res);
};

// =====================================================
// TÉLÉCHARGER LE CERTIFICAT PDF
// GET /certificats/:id/pdf
// ✅ VRAI QR scannable + VRAIE signature manuscrite
// ✅ Style sobre et professionnel : ardoise #4a6b8a + accent or discret
// ✅ LOGIQUE INCHANGÉE (seuls les couleurs et le style ont changé)
// =====================================================
exports.telechargerCertificatPDF = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);
    if (!estApprenant(role)) return res.status(403).json({ message: "Accès réservé aux apprenants." });
    if (!idUtilisateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    if (!Number.isInteger(idCertificat) || idCertificat <= 0) return res.status(400).json({ message: "Identifiant de certificat invalide." });

    const certificat = await Certificat.findOne({
      where: { idCertificat, idApprenant: idUtilisateur },
      include: [
        { model: Formation, as: "formation" },
        { model: Utilisateur, as: "apprenant" },
        { model: Utilisateur, as: "formateur" }
      ]
    });
    if (!certificat) return res.status(404).json({ message: "Certificat introuvable." });
    if (certificat.statutCertificat !== "validee") {
      return res.status(403).json({
        message: certificat.statutCertificat === "annulee"
          ? "Cette demande de certificat a été annulée."
          : "Votre certificat doit d'abord être validé par le formateur."
      });
    }

    const nomApprenant = obtenirNomComplet(certificat.apprenant, "Apprenant");
    const nomFormateur = obtenirNomComplet(certificat.formateur, "Formateur");
    const titreFormation = certificat.formation?.titre || "Formation LearningPro";
    const dateObtention = certificat.dateObtention
      ? new Date(certificat.dateObtention).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })
      : "Non disponible";

    // ===== VRAI QR CODE - URL de vérification =====
    const urlVerification = `https://gestioncertification-frontend.onrender.com/verify/${certificat.numeroCertificat}`;
    let qrBuffer = null;
    try {
      qrBuffer = await QRCode.toBuffer(urlVerification, {
        errorCorrectionLevel: "M",
        type: "png",
        margin: 1,
        width: 220,
        color: { dark: "#1c1e21", light: "#ffffff" }
      });
    } catch (e) { console.error("Erreur QR :", e); }

    // ===== PALETTE PRO (ardoise + or discret) =====
    const ARDOISE = "#4a6b8a";
    const ARDOISE_FONCE = "#3d5a73";
    const ARDOISE_CLAIR = "#c9d4e0";
    const FOND = "#fbfcfd";
    const GRIS = "#65676b";
    const GRIS_FONCE = "#1c1e21";
    const OR = "#b8975a";

    const doc = new PDFDocument({
      size: "A4", layout: "landscape",
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      info: { Title: "Certificat LearningPro", Author: "LearningPro" }
    });
    const nomFichier = `Certificat-LearningPro-${certificat.idCertificat}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${nomFichier}"`);
    doc.pipe(res);

    const W = doc.page.width;
    const H = doc.page.height;

    // Fond + double bordure (ardoise épaisse + filet doré fin)
    doc.rect(0, 0, W, H).fill(FOND);
    doc.rect(18, 18, W - 36, H - 36).lineWidth(2.2).strokeColor(ARDOISE).stroke();
    doc.rect(26, 26, W - 52, H - 52).lineWidth(0.6).strokeColor(OR).stroke();

    // Petits angles décoratifs dorés
    const coin = 14;
    doc.save();
    doc.lineWidth(1.4).strokeColor(OR);
    doc.moveTo(34, 34 + coin).lineTo(34, 34).lineTo(34 + coin, 34).stroke();
    doc.moveTo(W - 34 - coin, 34).lineTo(W - 34, 34).lineTo(W - 34, 34 + coin).stroke();
    doc.moveTo(34, H - 34 - coin).lineTo(34, H - 34).lineTo(34 + coin, H - 34).stroke();
    doc.moveTo(W - 34 - coin, H - 34).lineTo(W - 34, H - 34).lineTo(W - 34, H - 34 - coin).stroke();
    doc.restore();

    // Header
    doc.rect(52, 42, 28, 28).fill(ARDOISE);
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(17).text("L", 52, 48, { width: 28, align: "center" });
    doc.fillColor(GRIS_FONCE).font("Helvetica-Bold").fontSize(15).text("LearningPro", 88, 48);
    doc.fillColor(GRIS).font("Helvetica").fontSize(9).text(`N° ${certificat.numeroCertificat}`, W - 220, 50, { width: 170, align: "right" });
    doc.moveTo(52, 82).lineTo(W - 52, 82).lineWidth(0.6).strokeColor(ARDOISE_CLAIR).stroke();

    // Titre
    doc.fillColor(OR).font("Helvetica-Bold").fontSize(11).text("CERTIFICAT DE REUSSITE", 0, 102, { width: W, align: "center", characterSpacing: 3 });
    doc.fillColor(ARDOISE_FONCE).font("Times-Bold").fontSize(44).text("Certificat", 0, 120, { width: W, align: "center" });

    // Nom apprenant - DIARY Miotisoa Laetitia
    doc.fillColor(GRIS).font("Helvetica-Oblique").fontSize(12).text("Ce certificat est decerne a", 0, 192, { width: W, align: "center" });
    doc.fillColor(GRIS_FONCE).font("Times-Bold").fontSize(30).text(nomApprenant, 0, 212, { width: W, align: "center" });
    doc.moveTo(W / 2 - 45, 258).lineTo(W / 2 + 45, 258).lineWidth(1.8).strokeColor(OR).stroke();

    // Formation
    doc.fillColor(GRIS).font("Helvetica").fontSize(12).text("Pour avoir reussi avec succes la formation", 0, 276, { width: W, align: "center" });
    doc.fillColor(ARDOISE_FONCE).font("Helvetica-Bold").fontSize(20).text(titreFormation, 0, 298, { width: W, align: "center" });

    // ===== BAS DE PAGE =====
    const basY = 412;

    // 1. VRAIE SIGNATURE (gauche) - dessinée, pas du texte
    const sigX = 70;
    dessinerSignature(doc, sigX + 10, basY, ARDOISE_FONCE);
    doc.moveTo(sigX + 10, basY + 34).lineTo(sigX + 180, basY + 34).lineWidth(0.8).strokeColor(GRIS).stroke();
    doc.fillColor(GRIS_FONCE).font("Helvetica-Bold").fontSize(10).text(nomFormateur, sigX, basY + 40, { width: 190, align: "center" });
    doc.fillColor(GRIS).font("Helvetica").fontSize(9).text("Formateur", sigX, basY + 54, { width: 190, align: "center" });
    doc.fillColor(GRIS).font("Helvetica").fontSize(9).text(`Date d'obtention : ${dateObtention}`, sigX, basY + 68, { width: 230, align: "left" });

    // 2. VRAI QR CODE SCANNABLE (centre)
    const qrX = W / 2 - 34;
    const qrY = basY - 4;
    if (qrBuffer) {
      doc.rect(qrX - 4, qrY - 4, 76, 76).lineWidth(0.6).strokeColor(ARDOISE_CLAIR).stroke();
      doc.image(qrBuffer, qrX, qrY, { width: 68, height: 68 });
    }
    doc.fillColor(ARDOISE).font("Helvetica-Bold").fontSize(7).text("SCANNEZ POUR VERIFIER", qrX - 22, qrY + 76, { width: 112, align: "center" });
    doc.fillColor(GRIS).font("Helvetica").fontSize(6.5).text(urlVerification, qrX - 50, qrY + 87, { width: 168, align: "center" });

    // 3. TAMPON VALIDÉ (droite)
    const tamponCX = W - 155;
    const tamponCY = basY + 30;
    doc.circle(tamponCX, tamponCY, 50).lineWidth(2).strokeColor(ARDOISE).stroke();
    doc.circle(tamponCX, tamponCY, 43).lineWidth(0.6).strokeColor(OR).stroke();
    doc.save();
    doc.translate(tamponCX, tamponCY).rotate(-12);
    doc.fillColor(ARDOISE).font("Helvetica-Bold").fontSize(8).text("LEARNING PRO", -50, -20, { width: 100, align: "center" });
    doc.fillColor(ARDOISE_FONCE).font("Helvetica-Bold").fontSize(16).text("Valide", -50, -6, { width: 100, align: "center" });
    doc.fillColor(ARDOISE).font("Helvetica").fontSize(7).text("FIN DE FORMATION", -50, 13, { width: 100, align: "center" });
    doc.fillColor(OR).font("Helvetica").fontSize(8).text("★  ★  ★", -50, 24, { width: 100, align: "center" });
    doc.restore();

    doc.fillColor(ARDOISE).font("Helvetica-Bold").fontSize(8.5).text("LEARNING PRO  •  APPRENDRE ET REUSSIR", 0, H - 48, { width: W, align: "center", characterSpacing: 1 });
    doc.end();

    // ✅ JOURNAL — Téléchargement PDF (apprenant) — après doc.end(), ne bloque pas le PDF
    await enregistrerActivite(req, { action: "Téléchargement certificat", description: `Certificat téléchargé : n° ${certificat.numeroCertificat} — formation « ${titreFormation} »`, typeAction: "certificat" });
  } catch (error) {
    console.error("Erreur génération certificat PDF :", error);
    if (!res.headersSent) return res.status(500).json({ message: "Impossible de générer le certificat PDF." });
    res.end();
  }
};

// =====================================================
// ✅ AJOUT — TÉLÉCHARGER LE CERTIFICAT EN IMAGE
// GET /certificats/:id/image
// Même dessin EXACT que le PDF (mêmes coordonnées A4 paysage
// 842x595, mêmes couleurs, signature, QR, tampon), en SVG :
// image nette à tous les zooms, aucun package à installer.
// À coller AVANT exports.verifierCertificatPublic
// =====================================================
function echapperXml(texte) {
  return String(texte || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

exports.telechargerCertificatImage = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);
    if (!estApprenant(role)) return res.status(403).json({ message: "Accès réservé aux apprenants." });
    if (!idUtilisateur) return res.status(401).json({ message: "Utilisateur non authentifié." });
    if (!Number.isInteger(idCertificat) || idCertificat <= 0) return res.status(400).json({ message: "Identifiant de certificat invalide." });

    const certificat = await Certificat.findOne({
      where: { idCertificat, idApprenant: idUtilisateur },
      include: [
        { model: Formation, as: "formation" },
        { model: Utilisateur, as: "apprenant" },
        { model: Utilisateur, as: "formateur" }
      ]
    });
    if (!certificat) return res.status(404).json({ message: "Certificat introuvable." });
    if (certificat.statutCertificat !== "validee") {
      return res.status(403).json({
        message: certificat.statutCertificat === "annulee"
          ? "Cette demande de certificat a été annulée."
          : "Votre certificat doit d'abord être validé par le formateur."
      });
    }

    const nomApprenant = echapperXml(obtenirNomComplet(certificat.apprenant, "Apprenant"));
    const nomFormateur = echapperXml(obtenirNomComplet(certificat.formateur, "Formateur"));
    const titreFormation = echapperXml(certificat.formation?.titre || "Formation LearningPro");
    const dateObtention = certificat.dateObtention
      ? new Date(certificat.dateObtention).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })
      : "Non disponible";
    const numero = echapperXml(certificat.numeroCertificat);

    const urlVerification = `https://gestioncertification-frontend.onrender.com/verify/${certificat.numeroCertificat}`;
    let qrDataUrl = "";
    try {
      qrDataUrl = await QRCode.toDataURL(urlVerification, {
        errorCorrectionLevel: "M", margin: 1, width: 220,
        color: { dark: "#1c1e21", light: "#ffffff" }
      });
    } catch (e) { console.error("Erreur QR :", e); }

    const ARDOISE = "#4a6b8a", ARDOISE_FONCE = "#3d5a73", ARDOISE_CLAIR = "#c9d4e0";
    const FOND = "#fbfcfd", GRIS = "#65676b", GRIS_FONCE = "#1c1e21", OR = "#b8975a";
    const W = 842, H = 595, basY = 412, sigX = 70;
    const qrX = W / 2 - 34, qrY = basY - 4;
    const tamponCX = W - 155, tamponCY = basY + 30;
    const SANS = "Helvetica, Arial, sans-serif";
    const SERIF = "'Times New Roman', Times, serif";

    // Même signature manuscrite que dessinerSignature(), en chemin SVG
    const sx = sigX + 10, sy = basY;
    const signature = `
      <path d="M ${sx} ${sy + 18}
        C ${sx + 8} ${sy - 12}, ${sx + 22} ${sy - 18}, ${sx + 28} ${sy + 4}
        C ${sx + 32} ${sy + 14}, ${sx + 22} ${sy + 22}, ${sx + 14} ${sy + 12}
        C ${sx + 10} ${sy + 6}, ${sx + 18} ${sy + 2}, ${sx + 26} ${sy + 8}
        M ${sx + 28} ${sy + 8}
        C ${sx + 38} ${sy + 2}, ${sx + 44} ${sy + 12}, ${sx + 52} ${sy + 6}
        C ${sx + 58} ${sy + 2}, ${sx + 62} ${sy + 10}, ${sx + 68} ${sy + 8}
        C ${sx + 76} ${sy + 4}, ${sx + 82} ${sy + 12}, ${sx + 90} ${sy + 6}
        C ${sx + 98} ${sy + 2}, ${sx + 104} ${sy + 12}, ${sx + 112} ${sy + 10}
        M ${sx + 6} ${sy + 26}
        C ${sx + 40} ${sy + 32}, ${sx + 90} ${sy + 30}, ${sx + 122} ${sy + 22}
        C ${sx + 130} ${sy + 20}, ${sx + 132} ${sy + 24}, ${sx + 128} ${sy + 26}
        M ${sx + 128} ${sy + 14} L ${sx + 130} ${sy + 16}"
        fill="none" stroke="${ARDOISE_FONCE}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`;

    const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
     width="1684" height="1190" viewBox="0 0 ${W} ${H}">
  <rect x="0" y="0" width="${W}" height="${H}" fill="${FOND}"/>
  <rect x="18" y="18" width="${W - 36}" height="${H - 36}" fill="none" stroke="${ARDOISE}" stroke-width="2.2"/>
  <rect x="26" y="26" width="${W - 52}" height="${H - 52}" fill="none" stroke="${OR}" stroke-width="0.6"/>
  <g fill="none" stroke="${OR}" stroke-width="1.4">
    <path d="M 34 48 L 34 34 L 48 34"/>
    <path d="M ${W - 48} 34 L ${W - 34} 34 L ${W - 34} 48"/>
    <path d="M 34 ${H - 48} L 34 ${H - 34} L 48 ${H - 34}"/>
    <path d="M ${W - 48} ${H - 34} L ${W - 34} ${H - 34} L ${W - 34} ${H - 48}"/>
  </g>

  <rect x="52" y="42" width="28" height="28" fill="${ARDOISE}"/>
  <text x="66" y="64" text-anchor="middle" font-family="${SANS}" font-weight="bold" font-size="17" fill="#ffffff">L</text>
  <text x="88" y="63" font-family="${SANS}" font-weight="bold" font-size="15" fill="${GRIS_FONCE}">LearningPro</text>
  <text x="${W - 50}" y="59" text-anchor="end" font-family="${SANS}" font-size="9" fill="${GRIS}">N° ${numero}</text>
  <line x1="52" y1="82" x2="${W - 52}" y2="82" stroke="${ARDOISE_CLAIR}" stroke-width="0.6"/>

  <text x="${W / 2}" y="113" text-anchor="middle" font-family="${SANS}" font-weight="bold" font-size="11" letter-spacing="3" fill="${OR}">CERTIFICAT DE REUSSITE</text>
  <text x="${W / 2}" y="164" text-anchor="middle" font-family="${SERIF}" font-weight="bold" font-size="44" fill="${ARDOISE_FONCE}">Certificat</text>

  <text x="${W / 2}" y="204" text-anchor="middle" font-family="${SANS}" font-style="italic" font-size="12" fill="${GRIS}">Ce certificat est decerne a</text>
  <text x="${W / 2}" y="242" text-anchor="middle" font-family="${SERIF}" font-weight="bold" font-size="30" fill="${GRIS_FONCE}">${nomApprenant}</text>
  <line x1="${W / 2 - 45}" y1="258" x2="${W / 2 + 45}" y2="258" stroke="${OR}" stroke-width="1.8"/>

  <text x="${W / 2}" y="288" text-anchor="middle" font-family="${SANS}" font-size="12" fill="${GRIS}">Pour avoir reussi avec succes la formation</text>
  <text x="${W / 2}" y="318" text-anchor="middle" font-family="${SANS}" font-weight="bold" font-size="20" fill="${ARDOISE_FONCE}">${titreFormation}</text>

  ${signature}
  <line x1="${sigX + 10}" y1="${basY + 34}" x2="${sigX + 180}" y2="${basY + 34}" stroke="${GRIS}" stroke-width="0.8"/>
  <text x="${sigX + 95}" y="${basY + 50}" text-anchor="middle" font-family="${SANS}" font-weight="bold" font-size="10" fill="${GRIS_FONCE}">${nomFormateur}</text>
  <text x="${sigX + 95}" y="${basY + 63}" text-anchor="middle" font-family="${SANS}" font-size="9" fill="${GRIS}">Formateur</text>
  <text x="${sigX}" y="${basY + 77}" font-family="${SANS}" font-size="9" fill="${GRIS}">Date d'obtention : ${echapperXml(dateObtention)}</text>

  ${qrDataUrl ? `<rect x="${qrX - 4}" y="${qrY - 4}" width="76" height="76" fill="#ffffff" stroke="${ARDOISE_CLAIR}" stroke-width="0.6"/>
  <image x="${qrX}" y="${qrY}" width="68" height="68" xlink:href="${qrDataUrl}"/>` : ""}
  <text x="${W / 2}" y="${qrY + 83}" text-anchor="middle" font-family="${SANS}" font-weight="bold" font-size="7" fill="${ARDOISE}">SCANNEZ POUR VERIFIER</text>
  <text x="${W / 2}" y="${qrY + 94}" text-anchor="middle" font-family="${SANS}" font-size="6.5" fill="${GRIS}">${echapperXml(urlVerification)}</text>

  <circle cx="${tamponCX}" cy="${tamponCY}" r="50" fill="none" stroke="${ARDOISE}" stroke-width="2"/>
  <circle cx="${tamponCX}" cy="${tamponCY}" r="43" fill="none" stroke="${OR}" stroke-width="0.6"/>
  <g transform="rotate(-12 ${tamponCX} ${tamponCY})" text-anchor="middle">
    <text x="${tamponCX}" y="${tamponCY - 12}" font-family="${SANS}" font-weight="bold" font-size="8" fill="${ARDOISE}">LEARNING PRO</text>
    <text x="${tamponCX}" y="${tamponCY + 10}" font-family="${SANS}" font-weight="bold" font-size="16" fill="${ARDOISE_FONCE}">Valide</text>
    <text x="${tamponCX}" y="${tamponCY + 20}" font-family="${SANS}" font-size="7" fill="${ARDOISE}">FIN DE FORMATION</text>
    <text x="${tamponCX}" y="${tamponCY + 32}" font-family="${SANS}" font-size="8" fill="${OR}">★  ★  ★</text>
  </g>

  <text x="${W / 2}" y="${H - 40}" text-anchor="middle" font-family="${SANS}" font-weight="bold" font-size="8.5" letter-spacing="1" fill="${ARDOISE}">LEARNING PRO  •  APPRENDRE ET REUSSIR</text>
</svg>`;

    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="Certificat-LearningPro-${certificat.idCertificat}.svg"`);
    res.send(svg);

    await enregistrerActivite(req, { action: "Téléchargement certificat image", description: `Certificat image téléchargé : n° ${certificat.numeroCertificat} — formation « ${certificat.formation?.titre || ""} »`, typeAction: "certificat" });
  } catch (error) {
    console.error("Erreur génération certificat image :", error);
    if (!res.headersSent) return res.status(500).json({ message: "Impossible de générer le certificat en image." });
    res.end();
  }
};

exports.verifierCertificatPublic = async (req, res) => {
  try {
    const numero = String(req.params.numero || "").trim();
    if (!numero) return res.status(400).json({ valide: false, message: "Numéro de certificat manquant." });

    const certificat = await Certificat.findOne({
      where: { numeroCertificat: numero },
      include: [
        { model: Formation, as: "formation" },
        { model: Utilisateur, as: "apprenant" },
        { model: Utilisateur, as: "formateur" }
      ]
    });

    if (!certificat) {
      return res.status(404).json({ valide: false, message: "Certificat introuvable." });
    }

    return res.status(200).json({
      valide: certificat.statutCertificat === "validee",
      numeroCertificat: certificat.numeroCertificat,
      statutCertificat: certificat.statutCertificat,
      dateObtention: certificat.dateObtention,
      apprenant: {
        nom: certificat.apprenant?.nom || "",
        prenom: certificat.apprenant?.prenom || "",
        nomComplet: obtenirNomComplet(certificat.apprenant, "")
      },
      formation: { titre: certificat.formation?.titre || "" },
      formateur: { nomComplet: obtenirNomComplet(certificat.formateur, "") }
    });
  } catch (error) {
    console.error("Erreur verifierCertificatPublic :", error);
    return res.status(500).json({ valide: false, message: "Erreur de vérification." });
  }
};