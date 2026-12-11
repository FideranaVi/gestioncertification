
const PDFDocument = require("pdfkit");
const crypto = require("crypto");
const QRCode = require("qrcode");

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

function obtenirNomComplet(utilisateur, valeurParDefaut) {
  if (!utilisateur) return valeurParDefaut;

  const nom = String(utilisateur.nom || "").trim().toUpperCase();

  const prenom = String(utilisateur.prenom || "")
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map(m => m.charAt(0).toUpperCase() + m.slice(1))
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

function dessinerSignature(doc, x, y, couleur) {
  doc.save();

  doc.strokeColor(couleur)
    .lineWidth(1.6)
    .lineCap("round")
    .lineJoin("round");

  doc.moveTo(x, y + 18)
    .bezierCurveTo(x + 8, y - 12, x + 22, y - 18, x + 28, y + 4)
    .bezierCurveTo(x + 32, y + 14, x + 22, y + 22, x + 14, y + 12)
    .bezierCurveTo(x + 10, y + 6, x + 18, y + 2, x + 26, y + 8);

  doc.moveTo(x + 28, y + 8)
    .bezierCurveTo(x + 38, y + 2, x + 44, y + 12, x + 52, y + 6)
    .bezierCurveTo(x + 58, y + 2, x + 62, y + 10, x + 68, y + 8)
    .bezierCurveTo(x + 76, y + 4, x + 82, y + 12, x + 90, y + 6)
    .bezierCurveTo(x + 98, y + 2, x + 104, y + 12, x + 112, y + 10);

  doc.moveTo(x + 6, y + 26)
    .bezierCurveTo(x + 40, y + 32, x + 90, y + 30, x + 122, y + 22)
    .bezierCurveTo(x + 130, y + 20, x + 132, y + 24, x + 128, y + 26);

  doc.moveTo(x + 128, y + 14).lineTo(x + 130, y + 16);

  doc.stroke();
  doc.restore();
}

function dessinerEtoile(doc, cx, cy, rExt, rInt, couleur) {
  const points = [];

  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? rExt : rInt;

    points.push([
      cx + r * Math.cos(angle),
      cy + r * Math.sin(angle)
    ]);
  }

  doc.save();
  doc.polygon(...points).fill(couleur);
  doc.restore();
}

function dessinerLosange(doc, cx, cy, r, couleur) {
  doc.save();
  doc.polygon(
    [cx, cy - r],
    [cx + r, cy],
    [cx, cy + r],
    [cx - r, cy]
  ).fill(couleur);
  doc.restore();
}

async function verifierQuizReussi(idApprenant, quiz) {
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
  const formation = await Formation.findByPk(numFormation, {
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

  if (!formation) return null;

  const quizzesModules = (formation.modules || []).flatMap(module => {
    return module.quizzes || [];
  });

  const quizzesFinaux = await Quiz.findAll({
    where: {
      numFormation,
      typeQuiz: "final"
    }
  });

  const tousLesQuizzes = new Map();

  for (const quiz of [...quizzesModules, ...quizzesFinaux]) {
    tousLesQuizzes.set(
      Number(quiz.codeQuiz),
      quiz
    );
  }

  return {
    ...formation.toJSON(),
    quizzes: Array.from(tousLesQuizzes.values())
  };
}

async function obtenirCertificatExistant(idApprenant, numFormation, options = {}) {
  return Certificat.findOne({
    where: {
      idApprenant,
      numFormation
    },
    ...options
  });
}

async function verifierEligibiliteCertificat(idApprenant, formation) {
  const quizzes = formation.quizzes || [];

  if (quizzes.length === 0) {
    return {
      valide: false,
      message: "Cette formation ne contient aucun quiz."
    };
  }

  const quizFinal = quizzes.find(
    quiz => quiz.typeQuiz === "final"
  );

  if (!quizFinal) {
    return {
      valide: false,
      message: "Cette formation ne possède pas de quiz final."
    };
  }

  for (const quiz of quizzes) {
    const reussi = await verifierQuizReussi(
      idApprenant,
      quiz
    );

    if (!reussi) {
      return {
        valide: false,
        message: `Vous devez réussir et faire valider le quiz "${quiz.nomQuiz}" avant de demander votre certificat.`
      };
    }
  }

  return {
    valide: true
  };
}

function obtenirFormateurDesQuizzes(quizzes) {
  const formateurs = [
    ...new Set(
      quizzes
        .map(quiz => Number(quiz.idFormateur))
        .filter(id => Number.isInteger(id) && id > 0)
    )
  ];

  return formateurs[0] || null;
}

function inclureDonneesCertificat() {
  return [
    {
      model: Formation,
      as: "formation",
      attributes: ["numFormation", "titre"]
    },
    {
      model: Utilisateur,
      as: "apprenant",
      attributes: ["idUtilisateur", "nom", "prenom", "email"]
    },
    {
      model: Utilisateur,
      as: "formateur",
      attributes: ["idUtilisateur", "nom", "prenom"]
    }
  ];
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
      return res.status(401).json({
        message: "Utilisateur non authentifié."
      });
    }

    let where = {};

    if (estApprenant(role)) {
      where.idApprenant = idUtilisateur;
    } else if (estFormateur(role)) {
      where.idFormateur = idUtilisateur;
      where.statutCertificat = "en_attente";
    } else if (!estAdmin(role)) {
      return res.status(403).json({
        message: "Accès interdit."
      });
    }

    const certificats = await Certificat.findAll({
      where,
      include: inclureDonneesCertificat(),
      order: [
        ["dateObtention", "DESC"]
      ]
    });

    return res.status(200).json(certificats);
  } catch (error) {
    console.error("Erreur obtenirCertificats :", error);

    return reponseErreur(
      res,
      error,
      "Impossible de récupérer les certificats."
    );
  }
};

// =====================================================
// CERTIFICATS DU FORMATEUR
// UNIQUEMENT LES DEMANDES EN ATTENTE
// =====================================================

exports.obtenirCertificatsFormateur = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);

    if (!idUtilisateur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié."
      });
    }

    if (!estFormateur(role) && !estAdmin(role)) {
      return res.status(403).json({
        message: "Accès interdit."
      });
    }

    const idFormateur =
      estAdmin(role) && req.query?.idFormateur
        ? Number(req.query.idFormateur)
        : Number(idUtilisateur);

    if (!Number.isInteger(idFormateur) || idFormateur <= 0) {
      return res.status(400).json({
        message: "Identifiant du formateur invalide."
      });
    }

    const certificats = await Certificat.findAll({
      where: {
        idFormateur,
        statutCertificat: "en_attente"
      },
      include: inclureDonneesCertificat(),
      order: [
        ["dateObtention", "DESC"]
      ]
    });

    return res.status(200).json(certificats);
  } catch (error) {
    console.error("Erreur obtenirCertificatsFormateur :", error);

    return reponseErreur(
      res,
      error,
      "Impossible de récupérer les demandes de certificats."
    );
  }
};

// =====================================================
// OBTENIR UN CERTIFICAT
// =====================================================

exports.obtenirCertificat = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);

    if (!idUtilisateur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié."
      });
    }

    if (!Number.isInteger(idCertificat) || idCertificat <= 0) {
      return res.status(400).json({
        message: "Identifiant de certificat invalide."
      });
    }

    const certificat = await Certificat.findByPk(idCertificat, {
      include: [
        { model: Formation, as: "formation" },
        { model: Utilisateur, as: "apprenant" },
        { model: Utilisateur, as: "formateur" }
      ]
    });

    if (!certificat) {
      return res.status(404).json({
        message: "Certificat introuvable."
      });
    }

    if (
      estApprenant(role) &&
      Number(certificat.idApprenant) !== Number(idUtilisateur)
    ) {
      return res.status(403).json({
        message: "Accès interdit."
      });
    }

    if (
      estFormateur(role) &&
      Number(certificat.idFormateur) !== Number(idUtilisateur)
    ) {
      return res.status(403).json({
        message: "Accès interdit."
      });
    }

    if (
      !estApprenant(role) &&
      !estFormateur(role) &&
      !estAdmin(role)
    ) {
      return res.status(403).json({
        message: "Accès interdit."
      });
    }

    return res.status(200).json(certificat);
  } catch (error) {
    console.error("Erreur obtenirCertificat :", error);

    return reponseErreur(
      res,
      error,
      "Impossible de récupérer le certificat."
    );
  }
};

// =====================================================
// GÉNÉRER UNE DEMANDE DE CERTIFICAT
// UN SEUL CERTIFICAT PAR APPRENANT ET FORMATION
// =====================================================

exports.genererCertificat = async (req, res) => {
  let transaction;

  try {
    const role = obtenirRole(req);
    const idApprenant = obtenirIdUtilisateur(req);
    const numFormation = Number(req.body?.numFormation);

    if (!estApprenant(role)) {
      return res.status(403).json({
        message: "Seul un apprenant peut demander un certificat."
      });
    }

    if (!idApprenant) {
      return res.status(401).json({
        message: "Utilisateur non authentifié."
      });
    }

    if (!Number.isInteger(numFormation) || numFormation <= 0) {
      return res.status(400).json({
        message: "Identifiant de formation invalide."
      });
    }

    const sequelize = Certificat.sequelize;
    transaction = await sequelize.transaction();

    // Verrouille l'apprenant pour éviter deux créations simultanées.
    const apprenant = await Utilisateur.findByPk(idApprenant, {
      transaction,
      lock: transaction.LOCK.UPDATE
    });

    if (!apprenant) {
      await transaction.rollback();
      transaction = null;

      return res.status(404).json({
        message: "Apprenant introuvable."
      });
    }

    const formation = await obtenirFormationAvecQuiz(numFormation);

    if (!formation) {
      await transaction.rollback();
      transaction = null;

      return res.status(404).json({
        message: "Formation introuvable."
      });
    }

    // Vérification prioritaire : le certificat existe-t-il déjà ?
    const dejaCree = await obtenirCertificatExistant(
      idApprenant,
      numFormation,
      {
        transaction,
        lock: transaction.LOCK.UPDATE
      }
    );

    if (dejaCree) {
      await transaction.rollback();
      transaction = null;

      if (dejaCree.statutCertificat === "validee") {
        return res.status(200).json({
          dejaObtenu: true,
          message: "Vous possédez déjà le certificat validé de cette formation. Votre certificat reste valable même si vous reprenez le quiz.",
          certificat: dejaCree
        });
      }

      if (dejaCree.statutCertificat === "en_attente") {
        return res.status(200).json({
          demandeExistante: true,
          message: "Votre demande de certificat est déjà en attente de validation.",
          certificat: dejaCree
        });
      }

      return res.status(409).json({
        message: "Votre précédente demande de certificat a été annulée. Aucune nouvelle demande n'a été créée.",
        certificat: dejaCree
      });
    }

    // Vérification de tous les quiz de la formation.
    const eligibilite = await verifierEligibiliteCertificat(
      idApprenant,
      formation
    );

    if (!eligibilite.valide) {
      await transaction.rollback();
      transaction = null;

      return res.status(400).json({
        message: eligibilite.message
      });
    }

    const idFormateur = obtenirFormateurDesQuizzes(
      formation.quizzes
    );

    if (!idFormateur) {
      await transaction.rollback();
      transaction = null;

      return res.status(400).json({
        message: "Aucun formateur n'est associé aux quiz de cette formation."
      });
    }

    const formateur = await Utilisateur.findOne({
      where: {
        idUtilisateur: idFormateur,
        role: "formateur"
      },
      transaction
    });

    if (!formateur) {
      await transaction.rollback();
      transaction = null;

      return res.status(400).json({
        message: "Le formateur associé est introuvable."
      });
    }

    const numeroCertificat = genererNumeroCertificat();

    const certificat = await Certificat.create({
      numeroCertificat,
      dateObtention: new Date(),
      statutCertificat: "en_attente",
      idApprenant,
      numFormation,
      idFormateur: formateur.idUtilisateur
    }, {
      transaction
    });

    await transaction.commit();
    transaction = null;

    return res.status(201).json({
      message: "Votre demande de certificat a été envoyée au formateur.",
      certificat
    });
  } catch (error) {
    if (transaction && !transaction.finished) {
      await transaction.rollback();
    }

    console.error("Erreur genererCertificat :", error);

    return reponseErreur(
      res,
      error,
      "Impossible de créer la demande de certificat."
    );
  }
};

// =====================================================
// MODIFIER LE STATUT DU CERTIFICAT
// =====================================================

exports.modifierStatutCertificat = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);

    const statutCertificat = String(
      req.body?.statutCertificat || ""
    );

    if (!estFormateur(role)) {
      return res.status(403).json({
        message: "Seul un formateur peut traiter les demandes."
      });
    }

    if (!idUtilisateur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié."
      });
    }

    if (!Number.isInteger(idCertificat) || idCertificat <= 0) {
      return res.status(400).json({
        message: "Identifiant de certificat invalide."
      });
    }

    if (!["validee", "annulee"].includes(statutCertificat)) {
      return res.status(400).json({
        message: "Le statut doit être validee ou annulee."
      });
    }

    const certificat = await Certificat.findOne({
      where: {
        idCertificat,
        idFormateur: idUtilisateur
      }
    });

    if (!certificat) {
      return res.status(404).json({
        message: "Demande introuvable ou accès interdit."
      });
    }

    if (certificat.statutCertificat !== "en_attente") {
      return res.status(409).json({
        message: certificat.statutCertificat === "validee"
          ? "Ce certificat est déjà validé. Sa validation est définitive."
          : "Cette demande a déjà été traitée."
      });
    }

    certificat.statutCertificat = statutCertificat;

    await certificat.save();

    return res.status(200).json({
      message: statutCertificat === "validee"
        ? "Certificat validé avec succès."
        : "Demande de certificat annulée.",
      certificat
    });
  } catch (error) {
    console.error("Erreur modifierStatutCertificat :", error);

    return reponseErreur(
      res,
      error,
      "Impossible de modifier le statut du certificat."
    );
  }
};

exports.traiterCertificat = async (req, res) => {
  const decision = String(req.body?.decision || "");

  let statutCertificat = String(
    req.body?.statutCertificat || ""
  );

  if (!statutCertificat) {
    if (decision === "valider" || decision === "validee") {
      statutCertificat = "validee";
    } else if (decision === "refuser" || decision === "annulee") {
      statutCertificat = "annulee";
    }
  }

  req.body = {
    ...req.body,
    statutCertificat
  };

  return exports.modifierStatutCertificat(req, res);
};

// =====================================================
// TÉLÉCHARGER LE CERTIFICAT PDF
// VRAI QR SCANNABLE + SIGNATURE MANUSCRITE
// =====================================================

exports.telechargerCertificatPDF = async (req, res) => {
  try {
    const role = obtenirRole(req);
    const idUtilisateur = obtenirIdUtilisateur(req);
    const idCertificat = Number(req.params.id);

    if (!estApprenant(role)) {
      return res.status(403).json({
        message: "Accès réservé aux apprenants."
      });
    }

    if (!idUtilisateur) {
      return res.status(401).json({
        message: "Utilisateur non authentifié."
      });
    }

    if (!Number.isInteger(idCertificat) || idCertificat <= 0) {
      return res.status(400).json({
        message: "Identifiant de certificat invalide."
      });
    }

    const certificat = await Certificat.findOne({
      where: {
        idCertificat,
        idApprenant: idUtilisateur
      },
      include: [
        { model: Formation, as: "formation" },
        { model: Utilisateur, as: "apprenant" },
        { model: Utilisateur, as: "formateur" }
      ]
    });

    if (!certificat) {
      return res.status(404).json({
        message: "Certificat introuvable."
      });
    }

    if (certificat.statutCertificat !== "validee") {
      return res.status(403).json({
        message: certificat.statutCertificat === "annulee"
          ? "Cette demande de certificat a été annulée."
          : "Votre certificat doit d'abord être validé par le formateur."
      });
    }

    const nomApprenant = obtenirNomComplet(
      certificat.apprenant,
      "Apprenant"
    );

    const nomFormateur = obtenirNomComplet(
      certificat.formateur,
      "Formateur"
    );

    const titreFormation =
      certificat.formation?.titre || "Formation LearningPro";

    const dateObtention = certificat.dateObtention
      ? new Date(certificat.dateObtention).toLocaleDateString(
          "fr-FR",
          {
            day: "2-digit",
            month: "long",
            year: "numeric"
          }
        )
      : "Non disponible";

    const urlVerification =
      `https://gestioncertification-frontend.onrender.com/verify/${certificat.numeroCertificat}`;

    let qrBuffer = null;

    try {
      qrBuffer = await QRCode.toBuffer(urlVerification, {
        errorCorrectionLevel: "M",
        type: "png",
        margin: 1,
        width: 220,
        color: {
          dark: "#1f2933",
          light: "#ffffff"
        }
      });
    } catch (e) {
      console.error("Erreur QR :", e);
    }

    const ENCRE = "#1f2933";
    const OR = "#a8863d";
    const OR_CLAIR = "#d9c79a";
    const CREME = "#fcfaf5";
    const GRIS = "#6b7280";

    const doc = new PDFDocument({
      size: "A4",
      layout: "landscape",
      margins: {
        top: 0,
        bottom: 0,
        left: 0,
        right: 0
      },
      info: {
        Title: "Certificat LearningPro",
        Author: "LearningPro"
      }
    });

    const nomFichier =
      `Certificat-LearningPro-${certificat.idCertificat}.pdf`;

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${nomFichier}"`
    );

    doc.pipe(res);

    const W = doc.page.width;
    const H = doc.page.height;

    doc.rect(0, 0, W, H).fill(CREME);

    doc.rect(16, 16, W - 32, H - 32)
      .lineWidth(2)
      .strokeColor(ENCRE)
      .stroke();

    doc.rect(25, 25, W - 50, H - 50)
      .lineWidth(0.8)
      .strokeColor(OR)
      .stroke();

    const eq = 26;
    const off = 36;

    doc.lineWidth(2).strokeColor(OR);

    doc.moveTo(off, off + eq)
      .lineTo(off, off)
      .lineTo(off + eq, off)
      .stroke();

    doc.moveTo(W - off - eq, off)
      .lineTo(W - off, off)
      .lineTo(W - off, off + eq)
      .stroke();

    doc.moveTo(off, H - off - eq)
      .lineTo(off, H - off)
      .lineTo(off + eq, H - off)
      .stroke();

    doc.moveTo(W - off - eq, H - off)
      .lineTo(W - off, H - off)
      .lineTo(W - off, H - off - eq)
      .stroke();

    doc.roundedRect(62, 52, 30, 30, 4).fill(ENCRE);

    doc.fillColor(OR_CLAIR)
      .font("Times-Bold")
      .fontSize(20)
      .text("L", 62, 57, {
        width: 30,
        align: "center"
      });

    doc.fillColor(ENCRE)
      .font("Helvetica-Bold")
      .fontSize(15)
      .text("LearningPro", 102, 58);

    doc.fillColor(GRIS)
      .font("Helvetica")
      .fontSize(8.5)
      .text(
        `N° ${certificat.numeroCertificat}`,
        W - 252,
        60,
        {
          width: 190,
          align: "right",
          characterSpacing: 0.5
        }
      );

    doc.moveTo(62, 98)
      .lineTo(W - 62, 98)
      .lineWidth(0.6)
      .strokeColor(OR_CLAIR)
      .stroke();

    doc.fillColor(OR)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text("CERTIFICAT DE RÉUSSITE", 0, 118, {
        width: W,
        align: "center",
        characterSpacing: 4
      });

    doc.fillColor(ENCRE)
      .font("Times-Bold")
      .fontSize(48)
      .text("Certificat", 0, 136, {
        width: W,
        align: "center"
      });

    const ornY = 198;

    doc.moveTo(W / 2 - 90, ornY)
      .lineTo(W / 2 - 10, ornY)
      .lineWidth(0.8)
      .strokeColor(OR)
      .stroke();

    doc.moveTo(W / 2 + 10, ornY)
      .lineTo(W / 2 + 90, ornY)
      .lineWidth(0.8)
      .strokeColor(OR)
      .stroke();

    dessinerLosange(doc, W / 2, ornY, 3.5, OR);

    doc.fillColor(GRIS)
      .font("Times-Italic")
      .fontSize(13)
      .text("Ce certificat est décerné à", 0, 214, {
        width: W,
        align: "center"
      });

    doc.fillColor(ENCRE)
      .font("Times-Bold")
      .fontSize(32)
      .text(nomApprenant, 60, 238, {
        width: W - 120,
        align: "center"
      });

    doc.moveTo(W / 2 - 130, 282)
      .lineTo(W / 2 + 130, 282)
      .lineWidth(0.8)
      .strokeColor(OR)
      .stroke();

    doc.fillColor(GRIS)
      .font("Helvetica")
      .fontSize(11)
      .text(
        "Pour avoir réussi avec succès la formation",
        0,
        298,
        {
          width: W,
          align: "center"
        }
      );

    doc.fillColor(ENCRE)
      .font("Times-Bold")
      .fontSize(21)
      .text(titreFormation, 80, 318, {
        width: W - 160,
        align: "center"
      });

    const basY = 412;
    const sigX = 70;

    dessinerSignature(doc, sigX + 10, basY, ENCRE);

    doc.moveTo(sigX + 10, basY + 34)
      .lineTo(sigX + 180, basY + 34)
      .lineWidth(0.8)
      .strokeColor(OR)
      .stroke();

    doc.fillColor(ENCRE)
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(nomFormateur, sigX, basY + 40, {
        width: 190,
        align: "center"
      });

    doc.fillColor(GRIS)
      .font("Helvetica")
      .fontSize(9)
      .text("Formateur", sigX, basY + 54, {
        width: 190,
        align: "center"
      });

    doc.fillColor(GRIS)
      .font("Helvetica")
      .fontSize(9)
      .text(
        `Date d'obtention : ${dateObtention}`,
        sigX,
        basY + 72,
        {
          width: 260,
          align: "left"
        }
      );

    const qrX = W / 2 - 34;
    const qrY = basY - 4;

    if (qrBuffer) {
      doc.rect(qrX - 5, qrY - 5, 78, 78)
        .lineWidth(0.8)
        .strokeColor(OR)
        .stroke();

      doc.image(qrBuffer, qrX, qrY, {
        width: 68,
        height: 68
      });
    }

    doc.fillColor(ENCRE)
      .font("Helvetica-Bold")
      .fontSize(7)
      .text("SCANNEZ POUR VÉRIFIER", qrX - 22, qrY + 79, {
        width: 112,
        align: "center",
        characterSpacing: 0.6
      });

    doc.fillColor(GRIS)
      .font("Helvetica")
      .fontSize(6.5)
      .text(urlVerification, qrX - 50, qrY + 90, {
        width: 168,
        align: "center"
      });

    const sceauCX = W - 155;
    const sceauCY = basY + 30;

    doc.circle(sceauCX, sceauCY, 50)
      .lineWidth(2)
      .strokeColor(OR)
      .stroke();

    doc.circle(sceauCX, sceauCY, 44)
      .lineWidth(0.6)
      .strokeColor(OR)
      .stroke();

    doc.save();

    doc.translate(sceauCX, sceauCY).rotate(-10);

    doc.fillColor(OR)
      .font("Helvetica-Bold")
      .fontSize(7.5)
      .text("LEARNING PRO", -50, -24, {
        width: 100,
        align: "center",
        characterSpacing: 1
      });

    doc.fillColor(ENCRE)
      .font("Times-Bold")
      .fontSize(18)
      .text("Validé", -50, -12, {
        width: 100,
        align: "center"
      });

    doc.fillColor(GRIS)
      .font("Helvetica")
      .fontSize(6.5)
      .text("FIN DE FORMATION", -50, 10, {
        width: 100,
        align: "center",
        characterSpacing: 0.8
      });

    dessinerEtoile(doc, 0, 27, 6, 2.6, OR);

    doc.restore();

    doc.moveTo(W / 2 - 120, H - 62)
      .lineTo(W / 2 + 120, H - 62)
      .lineWidth(0.6)
      .strokeColor(OR_CLAIR)
      .stroke();

    doc.fillColor(OR)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(
        "LEARNING PRO  •  APPRENDRE ET RÉUSSIR",
        0,
        H - 52,
        {
          width: W,
          align: "center",
          characterSpacing: 1.5
        }
      );

    doc.end();
  } catch (error) {
    console.error("Erreur génération certificat PDF :", error);

    if (!res.headersSent) {
      return res.status(500).json({
        message: "Impossible de générer le certificat PDF."
      });
    }

    res.end();
  }
};

// =====================================================
// VÉRIFICATION PUBLIQUE DU QR
// GET /certificats/verify/:numero
// PAS DE TOKEN
// =====================================================

exports.verifierCertificatPublic = async (req, res) => {
  try {
    const numero = String(
      req.params.numero || ""
    ).trim();

    if (!numero) {
      return res.status(400).json({
        valide: false,
        message: "Numéro de certificat manquant."
      });
    }

    const certificat = await Certificat.findOne({
      where: {
        numeroCertificat: numero
      },
      include: [
        { model: Formation, as: "formation" },
        { model: Utilisateur, as: "apprenant" },
        { model: Utilisateur, as: "formateur" }
      ]
    });

    if (!certificat) {
      return res.status(404).json({
        valide: false,
        message: "Certificat introuvable."
      });
    }

    return res.status(200).json({
      valide: certificat.statutCertificat === "validee",
      numeroCertificat: certificat.numeroCertificat,
      statutCertificat: certificat.statutCertificat,
      dateObtention: certificat.dateObtention,
      apprenant: {
        nom: certificat.apprenant?.nom || "",
        prenom: certificat.apprenant?.prenom || "",
        nomComplet: obtenirNomComplet(
          certificat.apprenant,
          ""
        )
      },
      formation: {
        titre: certificat.formation?.titre || ""
      },
      formateur: {
        nomComplet: obtenirNomComplet(
          certificat.formateur,
          ""
        )
      }
    });
  } catch (error) {
    console.error("Erreur verifierCertificatPublic :", error);

    return res.status(500).json({
      valide: false,
      message: "Erreur de vérification."
    });
  }
};
