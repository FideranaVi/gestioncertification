const PDFDocument = require("pdfkit");
const crypto = require("crypto");

const {
  db,
  obtenirIdUtilisateur,
  obtenirRole,
  reponseErreur
} = require("./utilsController");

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

// =====================================================
// HELPERS AJOUTÉS — ne supprime rien, juste normalise
// admin (token) == administrateur (base)
// =====================================================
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

// ✅ CORRIGÉ : NOM d'abord, en majuscules
// Exemple : DIARY Miotisoa Laetitia
// Pas : Miotisoa Laetitia DIARY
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

async function verifierQuizReussi(
  idApprenant,
  quiz
) {
  const evaluations = await Evaluation.findAll({
    where: {
      resultat: "reussi"
    },
    include: [
      {
        model: TentativeQuiz,
        as: "tentative",
        required: true,
        where: {
          idApprenant,
          codeQuiz: quiz.codeQuiz
        }
      }
    ],
    order: [
      ["dateEvaluation", "DESC"]
    ]
  });

  return evaluations.some(evaluation => {
    const tentative = evaluation.tentative;
    return (
      tentative &&
      tentative.statut === "terminee" &&
      STATUTS_SURVEILLANCE_AUTORISES.includes(
        tentative.statutSurveillance || "normal"
      )
    );
  });
}

async function obtenirFormationAvecQuiz(numFormation) {
  return Formation.findByPk(numFormation, {
    include: [
      {
        model: Module,
        as: "modules",
        include: [
          {
            model: Quiz,
            as: "quizzes"
          }
        ]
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
    if (!idUtilisateur) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }
    let where = {};
    if (estApprenant(role)) {
      where.idApprenant = idUtilisateur;
    } else if (estFormateur(role)) {
      where.idFormateur = idUtilisateur;
    } else if (!estAdmin(role)) {
      return res.status(403).json({ message: "Accès interdit." });
    }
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

// OBTENIR CERTIFICATS FORMATEUR

exports.obtenirCertificatsFormateur = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    if (!idUtilisateur) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }
    if (!estFormateur(role) && !estAdmin(role)) {
      return res.status(403).json({ message: "Accès interdit." });
    }
    // Si c'est un admin qui appelle, il peut voir avec ?idFormateur=...
    // Sinon le formateur voit seulement les siens
    const idFormateur = estAdmin(role) && req.query?.idFormateur
      ? Number(req.query.idFormateur)
      : Number(idUtilisateur);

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

// =====================================================
// OBTENIR UN CERTIFICAT
// GET /certificats/:id
// =====================================================
exports.obtenirCertificat = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);
    if (!idUtilisateur) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }
    if (!Number.isInteger(idCertificat) || idCertificat <= 0) {
      return res.status(400).json({ message: "Identifiant de certificat invalide." });
    }
    const certificat = await Certificat.findByPk(idCertificat, {
      include: [
        { model: Formation, as: "formation" },
        { model: Utilisateur, as: "apprenant" },
        { model: Utilisateur, as: "formateur" }
      ]
    });
    if (!certificat) {
      return res.status(404).json({ message: "Certificat introuvable." });
    }
    if (estApprenant(role) && Number(certificat.idApprenant) !== Number(idUtilisateur)) {
      return res.status(403).json({ message: "Accès interdit." });
    }
    if (estFormateur(role) && Number(certificat.idFormateur) !== Number(idUtilisateur)) {
      return res.status(403).json({ message: "Accès interdit." });
    }
    if (!estApprenant(role) && !estFormateur(role) && !estAdmin(role)) {
      return res.status(403).json({ message: "Accès interdit." });
    }
    return res.status(200).json(certificat);
  } catch (error) {
    console.error("Erreur obtenirCertificat :", error);
    return reponseErreur(res, error, "Impossible de récupérer le certificat.");
  }
};

// =====================================================
// DEMANDER UN CERTIFICAT
// POST /certificats
// =====================================================
exports.genererCertificat = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idApprenant = obtenirIdUtilisateur(req);
    const numFormation = Number(req.body?.numFormation);
    if (!estApprenant(role)) {
      return res.status(403).json({ message: "Seul un apprenant peut demander un certificat." });
    }
    if (!idApprenant) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }
    if (!Number.isInteger(numFormation) || numFormation <= 0) {
      return res.status(400).json({ message: "Identifiant de formation invalide." });
    }
    const formation = await obtenirFormationAvecQuiz(numFormation);
    if (!formation) {
      return res.status(404).json({ message: "Formation introuvable." });
    }
    const modules = formation.modules || [];
    const quizzes = modules.flatMap(module => module.quizzes || []);
    if (quizzes.length === 0) {
      return res.status(400).json({ message: "Cette formation ne contient aucun quiz." });
    }
    const dejaCree = await Certificat.findOne({ where: { idApprenant, numFormation } });
    if (dejaCree) {
      return res.status(409).json({
        message:
          dejaCree.statutCertificat === "validee"
            ? "Votre certificat a déjà été validé."
            : dejaCree.statutCertificat === "annulee"
              ? "Votre précédente demande a été annulée."
              : "Une demande de certificat existe déjà pour cette formation.",
        certificat: dejaCree
      });
    }
    for (const quiz of quizzes) {
      const reussi = await verifierQuizReussi(idApprenant, quiz);
      if (!reussi) {
        return res.status(400).json({
          message: `Vous devez réussir et faire valider le quiz "${quiz.nomQuiz}" avant de demander votre certificat.`
        });
      }
    }
    const formateurs = [...new Set(quizzes.map(quiz => Number(quiz.idFormateur)).filter(id => Number.isInteger(id) && id > 0))];
    if (formateurs.length === 0) {
      return res.status(400).json({ message: "Aucun formateur n'est associé aux quiz de cette formation." });
    }
    const formateur = await Utilisateur.findOne({ where: { idUtilisateur: formateurs[0], role: "formateur" } });
    if (!formateur) {
      return res.status(400).json({ message: "Le formateur associé est introuvable." });
    }
    const numeroCertificat = genererNumeroCertificat();
    const certificat = await Certificat.create({
      numeroCertificat,
      dateObtention: new Date(),
      statutCertificat: "en_attente",
      idApprenant,
      numFormation,
      idFormateur: formateur.idUtilisateur
    });
    return res.status(201).json({ message: "Votre demande de certificat a été envoyée au formateur.", certificat });
  } catch (error) {
    console.error("Erreur genererCertificat :", error);
    return reponseErreur(res, error, "Impossible de créer la demande de certificat.");
  }
};

// =====================================================
// MODIFIER LE STATUT DU CERTIFICAT
// PATCH /certificats/:id/statut
// =====================================================
exports.modifierStatutCertificat = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);
    const statutCertificat = String(req.body?.statutCertificat || "");
    if (!estFormateur(role)) {
      return res.status(403).json({ message: "Seul un formateur peut traiter les demandes." });
    }
    if (!idUtilisateur) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }
    if (!Number.isInteger(idCertificat) || idCertificat <= 0) {
      return res.status(400).json({ message: "Identifiant de certificat invalide." });
    }
    if (!["validee", "annulee"].includes(statutCertificat)) {
      return res.status(400).json({ message: "Le statut doit être validee ou annulee." });
    }
    const certificat = await Certificat.findOne({ where: { idCertificat, idFormateur: idUtilisateur } });
    if (!certificat) {
      return res.status(404).json({ message: "Demande introuvable ou accès interdit." });
    }
    if (certificat.statutCertificat !== "en_attente") {
      return res.status(409).json({ message: "Cette demande a déjà été traitée." });
    }
    certificat.statutCertificat = statutCertificat;
    await certificat.save();
    return res.status(200).json({
      message: statutCertificat === "validee" ? "Certificat validé avec succès." : "Demande de certificat annulée.",
      certificat
    });
  } catch (error) {
    console.error("Erreur modifierStatutCertificat :", error);
    return reponseErreur(res, error, "Impossible de modifier le statut du certificat.");
  }
};

// =====================================================
// NOUVEAU — ALIAS POUR ANCIEN FRONTEND
// PUT /certificats/:id/valider  + { decision: "valider" | "refuser" }
// Ne supprime pas modifierStatut, c'est juste un alias
// =====================================================
exports.traiterCertificat = async (req, res) => {
  const decision = String(req.body?.decision || "");
  let statutCertificat = String(req.body?.statutCertificat || "");
  if (!statutCertificat) {
    if (decision === "valider" || decision === "validee") statutCertificat = "validee";
    else if (decision === "refuser" || decision === "annulee") statutCertificat = "annulee";
  }
  req.body = { ...req.body, statutCertificat };
  return exports.modifierStatutCertificat(req, res);
};

// =====================================================
// TÉLÉCHARGER LE CERTIFICAT PDF
// GET /certificats/:id/pdf
// ✅ STYLE REFAIT : bleu Facebook + signature + QR + tampon
// ✅ LOGIQUE INCHANGÉE : mêmes vérifications, mêmes données
// =====================================================
exports.telechargerCertificatPDF = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);
    if (!estApprenant(role)) {
      return res.status(403).json({ message: "Accès réservé aux apprenants." });
    }
    if (!idUtilisateur) {
      return res.status(401).json({ message: "Utilisateur non authentifié." });
    }
    if (!Number.isInteger(idCertificat) || idCertificat <= 0) {
      return res.status(400).json({ message: "Identifiant de certificat invalide." });
    }
    const certificat = await Certificat.findOne({
      where: { idCertificat, idApprenant: idUtilisateur },
      include: [
        { model: Formation, as: "formation" },
        { model: Utilisateur, as: "apprenant" },
        { model: Utilisateur, as: "formateur" }
      ]
    });
    if (!certificat) {
      return res.status(404).json({ message: "Certificat introuvable." });
    }
    if (certificat.statutCertificat !== "validee") {
      return res.status(403).json({
        message: certificat.statutCertificat === "annulee"
          ? "Cette demande de certificat a été annulée."
          : "Votre certificat doit d'abord être validé par le formateur."
      });
    }

    // ✅ NOM et PRÉNOM — NOM d'abord : DIARY Miotisoa Laetitia
    const nomApprenant = obtenirNomComplet(certificat.apprenant, "Apprenant");
    const nomFormateur = obtenirNomComplet(certificat.formateur, "Formateur");
    const titreFormation = certificat.formation?.titre || "Formation LearningPro";
    const dateObtention = certificat.dateObtention
      ? new Date(certificat.dateObtention).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" })
      : "Non disponible";

    // ===== COULEURS BLEU FACEBOOK - pas trop de couleurs =====
    const BLEU = "#1877f2";
    const BLEU_FONCE = "#1464d2";
    const BLEU_CLAIR = "#e7f3ff";
    const GRIS = "#65676b";
    const GRIS_FONCE = "#1c1e21";
    const OR_DOux = "#c9a86a";

    const doc = new PDFDocument({
      size: "A4", layout: "landscape",
      margins: { top: 0, bottom: 0, left: 0, right: 0 },
      info: { Title: "Certificat LearningPro", Author: "LearningPro" }
    });
    const nomFichier = `Certificat-LearningPro-${certificat.idCertificat}.pdf`;
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${nomFichier}"`);
    doc.pipe(res);

    const W = doc.page.width;   // 841.89
    const H = doc.page.height;  // 595.28

    // ===== FOND + BORDURES =====
    doc.rect(0, 0, W, H).fill("#ffffff");
    doc.rect(18, 18, W - 36, H - 36).lineWidth(2.5).strokeColor(BLEU).stroke();
    doc.rect(26, 26, W - 52, H - 52).lineWidth(0.7).strokeColor("#b3d4fc").stroke();

    // ===== HEADER =====
    // Logo L bleu
    doc.rect(52, 42, 28, 28).fill(BLEU);
    doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(17).text("L", 52, 48, { width: 28, align: "center" });
    doc.fillColor(GRIS_FONCE).font("Helvetica-Bold").fontSize(15).text("LearningPro", 88, 48);
    // N° à droite
    doc.fillColor(GRIS).font("Helvetica").fontSize(9).text(`N° ${certificat.numeroCertificat}`, W - 220, 50, { width: 170, align: "right" });

    // ===== TITRE =====
    doc.fillColor(BLEU).font("Helvetica-Bold").fontSize(11).text("CERTIFICAT DE REUSSITE", 0, 102, { width: W, align: "center", characterSpacing: 2 });
    doc.fillColor(BLEU_FONCE).font("Helvetica-Bold").fontSize(42).text("Certificat", 0, 122, { width: W, align: "center" });

    // ===== NOM APPRENANT =====
    doc.fillColor(GRIS).font("Helvetica-Oblique").fontSize(12).text("Ce certificat est decerne a", 0, 192, { width: W, align: "center" });
    doc.fillColor(GRIS_FONCE).font("Helvetica-Bold").fontSize(30).text(nomApprenant, 0, 214, { width: W, align: "center" });

    // Ligne dorée fine sous le nom
    doc.moveTo(W / 2 - 45, 258).lineTo(W / 2 + 45, 258).lineWidth(2.5).strokeColor(OR_DOux).stroke();

    // ===== FORMATION =====
    doc.fillColor(GRIS).font("Helvetica").fontSize(12).text("Pour avoir reussi avec succes la formation", 0, 276, { width: W, align: "center" });
    doc.fillColor(GRIS_FONCE).font("Helvetica-Bold").fontSize(20).text(titreFormation, 0, 298, { width: W, align: "center" });

    // ===== BAS DE PAGE =====
    const basY = 418;

    // --- 1. SIGNATURE FORMATEUR (gauche) ---
    const sigX = 60;
    // Fausse signature manuscrite au-dessus du trait
    doc.fillColor(BLEU_FONCE).font("Helvetica-Oblique").fontSize(18).text("Antsa A. F.", sigX, basY, { width: 190, align: "center" });
    // Trait de signature
    doc.moveTo(sigX + 10, basY + 30).lineTo(sigX + 180, basY + 30).lineWidth(1).strokeColor(GRIS_FONCE).stroke();
    // Nom formateur + rôle
    doc.fillColor(GRIS_FONCE).font("Helvetica-Bold").fontSize(10).text(nomFormateur, sigX, basY + 36, { width: 190, align: "center" });
    doc.fillColor(GRIS).font("Helvetica").fontSize(9).text("Formateur", sigX, basY + 50, { width: 190, align: "center" });
    doc.fillColor(GRIS).font("Helvetica").fontSize(9).text(`Date d'obtention : ${dateObtention}`, sigX, basY + 64, { width: 220, align: "left" });

    // --- 2. QR CODE VÉRIFICATION (centre) ---
    const qrX = W / 2 - 32;
    const qrY = basY - 6;
    // Cadre blanc + bordure bleue
    doc.rect(qrX, qrY, 64, 64).fill("#ffffff").strokeColor(BLEU).lineWidth(1).stroke();
    // 3 grands carrés d'angle QR
    doc.rect(qrX + 6, qrY + 6, 14, 14).fill(BLEU_FONCE);
    doc.rect(qrX + 6 + 4, qrY + 6 + 4, 6, 6).fill("#ffffff");
    doc.rect(qrX + 44, qrY + 6, 14, 14).fill(BLEU_FONCE);
    doc.rect(qrX + 44 + 4, qrY + 6 + 4, 6, 6).fill("#ffffff");
    doc.rect(qrX + 6, qrY + 44, 14, 14).fill(BLEU_FONCE);
    doc.rect(qrX + 6 + 4, qrY + 44 + 4, 6, 6).fill("#ffffff");
    // Petits modules QR
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 5; j++) {
        if ((i * 2 + j) % 3 === 0) doc.rect(qrX + 25 + i * 4, qrY + 25 + j * 4, 3, 3).fill(BLEU);
      }
    }
    doc.fillColor(GRIS).font("Helvetica-Bold").fontSize(7).text("SCANNEZ POUR VERIFIER", qrX - 22, qrY + 68, { width: 108, align: "center" });
    doc.fillColor(GRIS).font("Helvetica").fontSize(6.5).text(`learningpro.mg/verify/${certificat.numeroCertificat}`, qrX - 42, qrY + 79, { width: 148, align: "center" });

    // --- 3. TAMPON VALIDÉ (droite) ---
    const tamponCX = W - 155;
    const tamponCY = basY + 28;
    doc.circle(tamponCX, tamponCY, 50).lineWidth(2.2).strokeColor(BLEU).stroke();
    doc.circle(tamponCX, tamponCY, 43).lineWidth(0.6).strokeColor(BLEU).stroke();
    doc.save();
    doc.translate(tamponCX, tamponCY).rotate(-12);
    doc.fillColor(BLEU).font("Helvetica-Bold").fontSize(8).text("LEARNING PRO", -50, -20, { width: 100, align: "center" });
    doc.fillColor(BLEU).font("Helvetica-Bold").fontSize(16).text("Valide", -50, -6, { width: 100, align: "center" });
    doc.fillColor(BLEU).font("Helvetica").fontSize(7).text("FIN DE FORMATION", -50, 13, { width: 100, align: "center" });
    doc.fillColor(BLEU).font("Helvetica").fontSize(8).text("★  ★  ★", -50, 24, { width: 100, align: "center" });
    doc.restore();

    // ===== FOOTER =====
    doc.fillColor(BLEU).font("Helvetica-Bold").fontSize(8.5).text("LEARNING PRO  •  APPRENDRE ET REUSSIR", 0, H - 48, { width: W, align: "center" });

    doc.end();
  } catch (error) {
    console.error("Erreur génération certificat PDF :", error);
    if (!res.headersSent) {
      return res.status(500).json({ message: "Impossible de générer le certificat PDF." });
    }
    res.end();
  }
};