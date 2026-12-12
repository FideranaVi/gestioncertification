// backend/controllers/aiController.js
const {
  sequelize,
  Quiz: QuizModel,
  Question: QuestionModel,
  Reponse: ReponseModel,
  Formation: FormationModel,
  Module: ModuleModel,
  Utilisateur: UtilisateurModel,
} = require("../models");

const VERSION = "Learning Pro AI v9.0";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-120b";

const LANGUES = {
  fr: "français",
  en: "anglais",
  mg: "malgache",
  es: "espagnol",
  pt: "portugais",
  de: "allemand",
};

// Points par difficulté pour le quiz final (mets 1 partout si tu veux que toutes les questions pèsent pareil)
const POINTS_PAR_DIFFICULTE = { facile: 1, moyen: 2, difficile: 3 };

/* ============================================================
   CRÉATRICE DE LEARNING PRO — NE JAMAIS MODIFIER PAR L'IA
   ============================================================ */
const CREATRICE = {
  nom: "SANTA",
  prenom: "Fiderana Viridiana",
  nomComplet: "SANTA Fiderana Viridiana",
  age: 19,
  ecole: "ENI Fianarantsoa — École Nationale d'Informatique",
  diplome: "Licence en Informatique Générale, obtenue à 19 ans",
  role: "Développeuse Full-Stack & créatrice de Learning Pro",
  competences: "JavaScript, Node.js, 【entity-Express¦canonical_name=Express】, Next.js, React, MySQL, PostgreSQL, HTML, CSS, Sequelize, API REST, Git / GitHub, déploiement Render / Clever Cloud",
};

const reponseCreatrice = (langue = "fr") => {
  const textes = {
    fr: `Learning Pro a été créée par ${CREATRICE.nomComplet} 👩‍💻\n\nElle a seulement ${CREATRICE.age} ans et elle étudie à l'${CREATRICE.ecole}. Elle a obtenu sa ${CREATRICE.diplome} à 19 ans, oui oui, à 19 ans 😅\n\nC'est une développeuse Full-Stack experte et très douée : ${CREATRICE.competences}.\n\nElle a conçu Learning Pro toute seule : formations, modules, quiz, évaluations, certificats, tableau de bord formateur / apprenant / admin, et même moi, son assistant IA. Bref, une vraie experte, skillfull comme on dit 😎`,
    en: `Learning Pro was created by ${CREATRICE.nomComplet} 👩‍💻\n\nShe is only ${CREATRICE.age} years old and she studies at ${CREATRICE.ecole}. She got her ${CREATRICE.diplome} at 19 years old, yes, at 19 😅\n\nShe is an expert and very skilled Full-Stack developer: ${CREATRICE.competences}.\n\nShe built Learning Pro all by herself: formations, modules, quizzes, evaluations, certificates, formateur / apprenant / admin dashboards, and even me, her AI assistant. A real expert 😎`,
    mg: `Learning Pro dia noforonin'i ${CREATRICE.nomComplet} 👩‍💻\n\n${CREATRICE.age} taona monja izy ary mianatra ao amin'ny ${CREATRICE.ecole}. Nahazo ny ${CREATRICE.diplome} izy tamin'ny faha-${CREATRICE.age} taonany 😅\n\nDéveloppeuse Full-Stack experte sy mahay be izy : ${CREATRICE.competences}.\n\nIzy irery no namorona an'i Learning Pro : formations, modules, quiz, évaluations, certificats, tableau de bord formateur / apprenant / admin, ary na izaho aza, ilay mpanampy AI-ny 😎`,
    es: `Learning Pro fue creada por ${CREATRICE.nomComplet} 👩‍💻\n\nTiene solo ${CREATRICE.age} años y estudia en ${CREATRICE.ecole}. Obtuvo su ${CREATRICE.diplome} a los 19 años 😅\n\nEs una desarrolladora Full-Stack experta y muy talentosa: ${CREATRICE.competences}.\n\nElla sola creó Learning Pro: formaciones, módulos, cuestionarios, evaluaciones, certificados, paneles de formateur / apprenant / admin, e incluso yo, su asistente IA 😎`,
    pt: `O Learning Pro foi criado por ${CREATRICE.nomComplet} 👩‍💻\n\nEla tem apenas ${CREATRICE.age} anos e estuda na ${CREATRICE.ecole}. Obteve a sua ${CREATRICE.diplome} aos 19 anos 😅\n\nÉ uma desenvolvedora Full-Stack especialista e muito talentosa: ${CREATRICE.competences}.\n\nEla criou o Learning Pro sozinha: formações, módulos, questionários, avaliações, certificados, painéis de formateur / apprenant / admin, e até eu, o seu assistente IA 😎`,
    de: `Learning Pro wurde von ${CREATRICE.nomComplet} erstellt 👩‍💻\n\nSie ist erst ${CREATRICE.age} Jahre alt und studiert an der ${CREATRICE.ecole}. Sie hat ihren ${CREATRICE.diplome} mit 19 Jahren erhalten 😅\n\nSie ist eine expertin und sehr talentierte Full-Stack-Entwicklerin: ${CREATRICE.competences}.\n\nSie hat Learning Pro ganz allein gebaut: Formationen, Module, Quiz, Evaluierungen, Zertifikate, Formateur- / Apprenant- / Admin-Dashboards und sogar mich, ihren KI-Assistenten 😎`,
  };
  return textes[langue] || textes.fr;
};

// Détecte : "who created learning pro", "qui a créé learning pro", "c'est qui la créatrice", "who made this platform", etc.
const detecterQuestionCreatrice = (message = "") => {
  const t = message
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const parleCreateur =
    /(qui|who|quien|quem|wer|iza).{0,40}(cree|created|creado|criou|create|made|concu|developpe|fonde|invent)/i.test(t) ||
    /(createur|creator|creador|criador|createuse|creatrice|auteur|author|founder|fondateur|developpeur|developer)/i.test(t) ||
    /(learning pro|plateforme|platform|plataforma|site|app|application).{0,40}(cree|created|appartient|belongs|a qui|whose)/i.test(t) ||
    /(c est qui|ces qui|who is).{0,30}(derriere|behind|learning pro)/i.test(t);
  const parlePlateforme =
    /(learning pro|plateforme|platform|plataforma|site|app|application|projet|project)/i.test(t);
  return parleCreateur && (parlePlateforme || /(qui|who|quien|quem|wer|iza)/i.test(t));
};

/* ============================================================
   COMPTE FORMATEUR + HISTORIQUE CHAT (par formateur)
   ============================================================ */
// Historique en mémoire : Map<idFormateur, [{role, content, date}]>
// Si tu crées plus tard une table ConversationIA, remplace juste ces 3 fonctions.
const historiqueParFormateur = new Map();
const MAX_HISTORIQUE = 20;

const ajouterHistorique = (idFormateur, role, content) => {
  if (!idFormateur || !content) return;
  const liste = historiqueParFormateur.get(Number(idFormateur)) || [];
  liste.push({ role, content: String(content).slice(0, 4000), date: new Date().toISOString() });
  historiqueParFormateur.set(Number(idFormateur), liste.slice(-MAX_HISTORIQUE));
};

const getHistorique = (idFormateur) => {
  if (!idFormateur) return [];
  return historiqueParFormateur.get(Number(idFormateur)) || [];
};

// Charge le VRAI compte du formateur connecté (même compte que celui qui utilise l'IA)
const getCompteFormateur = async (req) => {
  const idFormateur = getIdFormateur(req);
  if (!idFormateur) return { idFormateur: null, nom: "", prenom: "", email: "", role: "formateur" };
  try {
    if (!UtilisateurModel) return { idFormateur, nom: "", prenom: "", email: "", role: "formateur" };
    const u = await UtilisateurModel.findByPk(idFormateur);
    if (!u) return { idFormateur, nom: "", prenom: "", email: "", role: "formateur" };
    return {
      idFormateur: u.idUtilisateur ?? u.id ?? idFormateur,
      nom: u.nom || "",
      prenom: u.prenom || "",
      email: u.email || "",
      role: u.role || "formateur",
    };
  } catch (_) {
    return { idFormateur, nom: "", prenom: "", email: "", role: "formateur" };
  }
};

const texteCompteFormateur = (compte) => {
  if (!compte?.idFormateur) return "Formateur non identifié.";
  const nom = [compte.nom, compte.prenom].filter(Boolean).join(" ").trim() || `Formateur #${compte.idFormateur}`;
  return `Tu parles à ${nom} (idUtilisateur=${compte.idFormateur}, email=${compte.email || "—"}, rôle=${compte.role}). C'est SON compte, SON historique, SES formations. Ne confonds jamais avec un autre formateur.`;
};

const obtenirHeureMadagascar = () => {
  const date = new Date(Date.now() + 3 * 60 * 60 * 1000);
  return `${String(date.getUTCHours()).padStart(2, "0")}:${String(
    date.getUTCMinutes()
  ).padStart(2, "0")}`;
};

const obtenirSalutation = () => {
  const heure = Number(obtenirHeureMadagascar().split(":")[0]);

  if (heure >= 5 && heure < 12) return "Bonjour";
  if (heure >= 12 && heure < 18) return "Bon après-midi";
  return "Bonsoir";
};

const detecterLangue = (texte = "") => {
  const t = texte.toLowerCase();

  if (
    /\b(manao ahoana|salama|azafady|misaotra|fomba|inona|ahoana|mamorona|fampianarana)\b/.test(
      t
    )
  ) return "mg";

  if (
    /\b(hello|hi|hey|please|thank you|create|generate|explain|course|module|quiz|training)\b/.test(
      t
    )
  ) return "en";

  if (
    /\b(hola|buenos|gracias|crear|generar|explicar|curso|módulo|evaluación)\b/.test(
      t
    )
  ) return "es";

  if (
    /\b(olá|obrigado|criar|gerar|explicar|curso|módulo|avaliação)\b/.test(
      t
    )
  ) return "pt";

  if (
    /\b(hallo|danke|erstellen|generieren|erklären|kurs|modul|prüfung)\b/.test(
      t
    )
  ) return "de";

  return "fr";
};

const extraireJSON = (texte) => {
  if (!texte) return null;

  if (typeof texte === "object") return texte;

  let contenu = String(texte)
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(contenu);
  } catch (_) {}

  const debutObjet = contenu.indexOf("{");
  const debutTableau = contenu.indexOf("[");

  let debut = -1;
  let ouverture = "";
  let fermeture = "";

  if (debutObjet === -1 && debutTableau === -1) return null;

  if (
    debutObjet !== -1 &&
    (debutTableau === -1 || debutObjet < debutTableau)
  ) {
    debut = debutObjet;
    ouverture = "{";
    fermeture = "}";
  } else {
    debut = debutTableau;
    ouverture = "[";
    fermeture = "]";
  }

  let profondeur = 0;
  let dansChaine = false;
  let echappe = false;

  for (let i = debut; i < contenu.length; i++) {
    const caractere = contenu[i];

    if (echappe) {
      echappe = false;
      continue;
    }

    if (caractere === "\\" && dansChaine) {
      echappe = true;
      continue;
    }

    if (caractere === '"') {
      dansChaine = !dansChaine;
      continue;
    }

    if (dansChaine) continue;

    if (caractere === ouverture) profondeur++;
    if (caractere === fermeture) profondeur--;

    if (profondeur === 0) {
      try {
        return JSON.parse(contenu.slice(debut, i + 1));
      } catch (_) {
        return null;
      }
    }
  }

  return null;
};

// options = { maxTokens, timeout } : les formations complètes ont besoin de plus de place
const appelerGroq = async (messages, temperature = 0.7, options = {}) => {
  if (!process.env.GROQ_API_KEY) return null;

  try {
    const response = await fetch(GROQ_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        messages,
        temperature,
        max_tokens: options.maxTokens || 7000,
      }),
      signal: AbortSignal.timeout(options.timeout || 60000),
    });

    if (!response.ok) {
      const erreur = await response.text();
      console.error("Groq:", response.status, erreur);
      return null;
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || null;
  } catch (error) {
    console.error("Erreur Groq:", error.message);
    return null;
  }
};

const appelerPollinations = async (messages, options = {}) => {
  try {
    const prompt = messages
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n\n");

    const url = `https://text.pollinations.ai/${encodeURIComponent(prompt)}`;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(options.timeout || 60000),
    });

    if (!response.ok) return null;

    return await response.text();
  } catch (error) {
    console.error("Erreur Pollinations:", error.message);
    return null;
  }
};

const appelerGemini = async (messages, options = {}) => {
  const cle = process.env.GEMINI_API_KEY;
  if (!cle) return null;

  try {
    const contents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

    const system = messages.find((m) => m.role === "system")?.content || "";

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${cle}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: system }],
          },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: options.maxTokens || 7000,
          },
        }),
        signal: AbortSignal.timeout(options.timeout || 60000),
      }
    );

    if (!response.ok) {
      console.error("Gemini:", response.status, await response.text());
      return null;
    }

    const data = await response.json();

    return (
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text || "")
        .join("") || null
    );
  } catch (error) {
    console.error("Erreur Gemini:", error.message);
    return null;
  }
};

const appelerIA = async (messages, temperature = 0.7, options = {}) => {
  const groq = await appelerGroq(messages, temperature, options);
  if (groq) return { texte: groq, source: "Groq" };

  const pollinations = await appelerPollinations(messages, options);
  if (pollinations) {
    return { texte: pollinations, source: "Pollinations" };
  }

  const gemini = await appelerGemini(messages, options);
  if (gemini) return { texte: gemini, source: "Gemini" };

  throw new Error(
    "Aucun fournisseur IA disponible. Vérifiez les clés API GROQ_API_KEY et GEMINI_API_KEY."
  );
};

const demanderJSON = async (system, prompt, temperature = 0.7, options = {}) => {
  const resultat = await appelerIA(
    [
      { role: "system", content: system },
      { role: "user", content: prompt },
    ],
    temperature,
    options
  );

  const json = extraireJSON(resultat.texte);

  if (!json) {
    throw new Error("L'IA n'a pas retourné un JSON valide.");
  }

  return { data: json, source: resultat.source };
};

/* ============================================================
   DIFFICULTÉ (facile / moyen / difficile)
   ============================================================ */
const sansAccent = (v) =>
  String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const normaliserDifficulte = (d) => {
  const t = sansAccent(d);
  if (/facile|easy|debutant|simple/.test(t)) return "facile";
  if (/difficile|hard|avance|expert|complexe/.test(t)) return "difficile";
  return "moyen";
};

// Difficulté demandée dans un message de chat : facile / moyen / difficile / mixte
const detecterDifficulte = (message = "") => {
  const t = sansAccent(message);
  if (/\b(facile|facilite|easy|debutant)\b/.test(t)) return "facile";
  if (/\b(difficile|hard|avance|expert)\b/.test(t)) return "difficile";
  if (/\b(moyen|moyenne|intermediaire|medium)\b/.test(t)) return "moyen";
  return "mixte";
};

const detecterNombreQuestions = (message = "", defaut = 10) => {
  const m = String(message).match(/(\d{1,2})\s*questions?/i);
  const n = m ? Number(m[1]) : defaut;
  return Math.min(Math.max(n || defaut, 3), 30);
};

// Enregistre la difficulté SEULEMENT si le modèle a une colonne compatible (sinon on ne casse rien)
const NOMS_COLONNE_DIFFICULTE = ["difficulte", "niveauDifficulte", "niveau"];
const champDifficulte = (Model, valeur) => {
  if (!valeur) return {};
  const attrs = Model?.rawAttributes || {};
  const cible = valeur === "mixte" ? "mixte" : normaliserDifficulte(valeur);

  for (const nom of NOMS_COLONNE_DIFFICULTE) {
    const col = attrs[nom];
    if (!col || col.references) continue;

    const cle = col.type?.key;

    if (cle === "ENUM") {
      const valeurs = col.values || col.type?.values || [];
      const trouve =
        valeurs.find((x) => sansAccent(x) === cible) ??
        (cible === "mixte" ? valeurs.find((x) => sansAccent(x) === "moyen") : undefined);
      return trouve ? { [nom]: trouve } : {};
    }

    if (cle === "STRING" || cle === "TEXT") return { [nom]: cible };
  }

  return {};
};

const normaliserQuestions = (questions = []) => {
  if (!Array.isArray(questions)) return [];

  return questions.map((q, index) => {
    const typeQuestion =
      q.typeQuestion === "vrai_faux" ? "vrai_faux" : "choix_multiple";

    let reponses = Array.isArray(q.reponses) ? q.reponses : [];

    reponses = reponses.map((r, i) => ({
      libelle: String(
        typeof r === "string" ? r : r.libelle || r.texte || ""
      ).trim(),
      esCorrect: Boolean(
        typeof r === "object" &&
        (r.esCorrect ?? r.estCorrecte ?? r.correct ?? r.isCorrect)
      ),
    })).filter((r) => r.libelle);

    if (typeQuestion === "vrai_faux") {
      const bonneReponse = reponses.find((r) => r.esCorrect);

      reponses = [
        { libelle: "Vrai", esCorrect: bonneReponse
          ? /vrai|true/i.test(bonneReponse.libelle)
          : true },
        { libelle: "Faux", esCorrect: bonneReponse
          ? /faux|false/i.test(bonneReponse.libelle)
          : false },
      ];

      if (!reponses.some((r) => r.esCorrect)) {
        reponses[0].esCorrect = true;
      }
    } else {
      if (reponses.length < 2) {
        reponses = [
          { libelle: "Réponse A", esCorrect: true },
          { libelle: "Réponse B", esCorrect: false },
          { libelle: "Réponse C", esCorrect: false },
        ];
      }

      if (!reponses.some((r) => r.esCorrect)) {
        reponses[0].esCorrect = true;
      }

      let bonneReponseTrouvee = false;

      reponses = reponses.map((r) => {
        if (r.esCorrect && !bonneReponseTrouvee) {
          bonneReponseTrouvee = true;
          return r;
        }

        return { ...r, esCorrect: false };
      });
    }

    return {
      typeQuestion,
      enonce: String(q.enonce || q.question || `Question ${index + 1}`).trim(),
      points: Number(q.points) > 0 ? Number(q.points) : 1,
      explication: String(q.explication || ""),
      difficulte: normaliserDifficulte(q.difficulte),
      reponses,
    };
  });
};

// Convertit quizFin IA vers le format moduleController : { question, options[4], bonneReponse: index }
// Accepte les 2 formats : { options[], bonneReponse } OU { reponses: [{libelle, esCorrect}] }
const lireIndexBonneReponse = (q, options) => {
  const brut = q.bonneReponse ?? q.indexBonneReponse ?? q.reponseCorrecte;
  if (typeof brut === "number" && Number.isInteger(brut)) return brut;
  if (typeof brut === "string" && brut.trim()) {
    const s = brut.trim();
    if (/^[A-Da-d]$/.test(s)) return s.toUpperCase().charCodeAt(0) - 65;
    if (/^\d+$/.test(s)) return Number(s);
    const idx = options.findIndex((o) => o.toLowerCase() === s.toLowerCase());
    if (idx >= 0) return idx;
  }
  return 0;
};

const normaliserQuizFinModule = (quizFin = []) => {
  let liste = quizFin;
  if (typeof liste === "string") {
    try { liste = JSON.parse(liste); } catch { return []; }
  }
  if (!Array.isArray(liste)) return [];
  return liste.map((q, index) => {
    const question = String(q.question || q.enonce || q.texte || `Question ${index + 1}`).trim();
    let options = [];
    let bonneReponse = 0;
    if (Array.isArray(q.options)) {
      options = q.options.map((o) => String(typeof o === "string" ? o : o.libelle || o.texte || "").trim()).filter(Boolean);
      bonneReponse = lireIndexBonneReponse(q, options);
    } else if (Array.isArray(q.reponses)) {
      options = q.reponses.map((r) => String(typeof r === "string" ? r : r.libelle || r.texte || "").trim()).filter(Boolean);
      const idx = q.reponses.findIndex((r) => typeof r === "object" && (r.esCorrect ?? r.estCorrecte ?? r.correct ?? r.isCorrect));
      bonneReponse = idx >= 0 ? idx : 0;
    }
    // moduleController exige EXACTEMENT 4 options
    while (options.length < 4) options.push(`Option ${options.length + 1}`);
    options = options.slice(0, 4);
    if (bonneReponse < 0 || bonneReponse > 3) bonneReponse = 0;
    // On garde les 2 formats pour ne rien casser côté frontend / quiz BDD
    return {
      question, enonce: question, options, bonneReponse,
      typeQuestion: q.typeQuestion || "choix_multiple",
      difficulte: normaliserDifficulte(q.difficulte),
      points: Number(q.points) > 0 ? Number(q.points) : 1,
      explication: String(q.explication || ""),
      reponses: options.map((libelle, i) => ({ libelle, esCorrect: i === bonneReponse })),
    };
  }).filter((q) => q.question);
};

const normaliserBloc = (bloc, index) => {
  const type = ["texte", "code", "exercice", "resume"].includes(bloc.type)
    ? bloc.type
    : "texte";

  // On garde le champ "contenu", on AJOUTE "texte" / "consigne" / "points"
  // pour que moduleController.nettoyerBlocs ne filtre pas le bloc
  const texteCommun = String(
    bloc.texte || bloc.contenu || bloc.description || bloc.explication || ""
  ).trim();

  if (type === "code") {
    return {
      type: "code",
      titre: bloc.titre || `Exemple de code ${index + 1}`,
      langage: bloc.langage || "javascript",
      code: bloc.code || bloc.contenu || "",
      explication: bloc.explication || "",
      contenu: bloc.contenu || bloc.code || texteCommun,
      texte: texteCommun,
      consigne: "",
      codeAvant: String(bloc.codeAvant || ""),
      codeApres: String(bloc.codeApres || ""),
      options: [],
      bonneReponse: "",
      points: [],
      prochaineLecon: String(bloc.prochaineLecon || ""),
    };
  }

  if (type === "exercice") {
    const options = Array.isArray(bloc.options)
      ? bloc.options.map((o) => String(typeof o === "string" ? o : o.libelle || o.texte || "").trim()).filter(Boolean)
      : [];
    const optionsFinales = options.length >= 2 ? options : ["Option A", "Option B"];

    // la bonne réponse doit être EXACTEMENT l'une des options
    let bonne = String(bloc.bonneReponse ?? bloc.solution ?? "").trim();
    if (!optionsFinales.includes(bonne)) {
      const proche = optionsFinales.find((o) => o.toLowerCase() === bonne.toLowerCase());
      bonne = proche || optionsFinales[0];
    }

    return {
      type: "exercice",
      titre: bloc.titre || `Exercice ${index + 1}`,
      consigne: bloc.consigne || bloc.contenu || "",
      solution: bloc.solution || "",
      contenu: bloc.contenu || bloc.consigne || texteCommun,
      texte: texteCommun,
      code: String(bloc.code || ""),
      langage: String(bloc.langage || ""),
      codeAvant: String(bloc.codeAvant || ""),
      codeApres: String(bloc.codeApres || ""),
      options: optionsFinales,
      bonneReponse: bonne,
      points: [],
      prochaineLecon: String(bloc.prochaineLecon || ""),
    };
  }

  if (type === "resume") {
    let points = Array.isArray(bloc.points) ? bloc.points.map((p) => String(p).trim()).filter(Boolean) : [];
    if (!points.length && texteCommun) points = [texteCommun];
    return {
      type: "resume",
      titre: bloc.titre || `À retenir ${index + 1}`,
      contenu: bloc.contenu || texteCommun,
      texte: texteCommun,
      code: "",
      langage: "",
      consigne: "",
      codeAvant: "",
      codeApres: "",
      options: [],
      bonneReponse: "",
      points,
      prochaineLecon: String(bloc.prochaineLecon || ""),
    };
  }

  return {
    type,
    titre: bloc.titre || `Partie ${index + 1}`,
    contenu: bloc.contenu || bloc.texte || "",
    texte: texteCommun,
    code: String(bloc.code || ""),
    langage: String(bloc.langage || ""),
    consigne: "",
    codeAvant: "",
    codeApres: "",
    options: [],
    bonneReponse: "",
    points: [],
    prochaineLecon: String(bloc.prochaineLecon || ""),
  };
};

// Liens de recherche (YouTube / Google) : l'IA ne peut pas vérifier de vraies URL, donc on ne les invente jamais
const genererLienReel = (terme, type = "video") => {
  const recherche = encodeURIComponent(terme || "formation");

  if (type === "video") {
    return `https://www.youtube.com/results?search_query=${recherche}`;
  }

  if (type === "pdf") {
    return `https://www.google.com/search?q=${recherche}+filetype%3Apdf`;
  }

  return `https://www.google.com/search?q=${recherche}`;
};

// Ressources (vidéo / pdf / lien) proposées par l'IA : { type, titre, recherche } -> { type, titre, url }
const construireRessources = (module = {}) => {
  const brutes = Array.isArray(module.ressources) ? module.ressources : [];

  return brutes
    .map((r) => {
      const type = ["video", "pdf", "url"].includes(r?.type) ? r.type : "url";
      const titre = String(r?.titre || "").trim();
      if (!titre) return null;
      const recherche = String(r?.recherche || titre).trim();
      return {
        type,
        titre: titre.slice(0, 100),
        description: "",
        url: genererLienReel(recherche, type),
      };
    })
    .filter(Boolean)
    .slice(0, 5);
};

const normaliserModulePourBDD = (module = {}, index = 1) => {
  const titreModule =
    module.titreModule || module.titre || `Module ${index}`;

  const descriptionModule =
    module.descriptionModule || module.description || "";

  let contenuSource = module.contenu;

  if (typeof contenuSource === "string") {
    try {
      contenuSource = JSON.parse(contenuSource);
    } catch (_) {
      contenuSource = { type: "texte", texte: contenuSource };
    }
  }

  if (!contenuSource || typeof contenuSource !== "object") {
    contenuSource = {};
  }

  let blocs = Array.isArray(contenuSource.blocs)
    ? contenuSource.blocs
    : Array.isArray(module.blocs)
      ? module.blocs
      : [];

  blocs = blocs.map(normaliserBloc);

  if (blocs.length === 0) {
    const texte =
      contenuSource.texte ||
      module.texte ||
      module.contenuPedagogique ||
      descriptionModule ||
      titreModule;

    blocs = [
      {
        type: "texte",
        titre: "Introduction",
        contenu: texte,
        texte: String(texte),
        code: "",
        langage: "",
        consigne: "",
        codeAvant: "",
        codeApres: "",
        options: [],
        bonneReponse: "",
        points: [],
        prochaineLecon: "",
      },
    ];
  }

  // quizFin au format moduleController (question / options[4] / bonneReponse + difficulte)
  let quizFinModule = normaliserQuizFinModule(
    contenuSource.quizFin || module.quizFin || module.questions || []
  );

  if (quizFinModule.length === 0) {
    quizFinModule = normaliserQuizFinModule([
      {
        enonce: `Quel est l'objectif principal du module « ${titreModule} » ?`,
        difficulte: "facile",
        options: [
          descriptionModule || "Comprendre les notions abordées",
          "Ignorer les notions abordées",
          "Éviter la pratique",
          "Ne rien apprendre",
        ],
        bonneReponse: 0,
      },
    ]);
  }

  // ancien format gardé (enonce / reponses[{libelle, esCorrect}])
  const quizFin = normaliserQuestions(quizFinModule);

  const texte = contenuSource.texte || descriptionModule;

  const ressources = construireRessources(module);

  return {
    titreModule,
    titre: titreModule,
    descriptionModule,
    description: descriptionModule,
    ordre: Number(module.ordre || module.ordreModule || index),
    ordreModule: Number(module.ordre || module.ordreModule || index),
    contenu: {
      type: "texte",
      texte,
      blocs,
      quizFin: quizFinModule, // format moduleController : question/options/bonneReponse
      quizFinOriginal: quizFin, // ancien format gardé
    },
    contenus: ressources.length
      ? ressources
      : Array.isArray(module.contenus)
        ? module.contenus
        : [],
  };
};

// Garde les ressources proposées par l'IA ; sinon ajoute vidéo / pdf / lien de recherche par défaut
const completerContenus = (module) => {
  const titre = module.titreModule || module.titre || "Cours";

  if (Array.isArray(module.contenus) && module.contenus.length > 0) {
    return { ...module };
  }

  return {
    ...module,
    contenus: [
      {
        type: "video",
        titre: `Vidéos sur ${titre}`,
        url: genererLienReel(titre, "video"),
      },
      {
        type: "pdf",
        titre: `Documents sur ${titre}`,
        url: genererLienReel(titre, "pdf"),
      },
      {
        type: "url",
        titre: `Ressources complémentaires sur ${titre}`,
        url: genererLienReel(titre, "url"),
      },
    ],
  };
};

const normaliserFormation = (formation = {}) => {
  const modules = Array.isArray(formation.modules)
    ? formation.modules.map((m, i) =>
        completerContenus(normaliserModulePourBDD(m, i + 1))
      )
    : [];

  return {
    titre: formation.titre || formation.nomFormation || "Nouvelle formation",
    description: formation.description || "",
    objectifs: Array.isArray(formation.objectifs)
      ? formation.objectifs
      : [],
    niveau: formation.niveau || "Débutant",
    duree: formation.duree || "",
    publie: false, // naît en BROUILLON, l'apprenant ne la voit qu'après Publier
    actif: true,
    modules,
  };
};

/* ============================================================
   PROMPTS
   ============================================================ */
const REGLES_CONTENU = `
Règles de contenu (OBLIGATOIRES pour chaque module) :
- Chaque module contient AU MOINS 6 blocs, dans cet ordre : 1 "texte" (introduction), 1 "texte" (notions clés expliquées), 1 "code" (exemple concret), 1 "exercice" (exercice à trou cliquable), 1 "texte" (cas pratique ou erreurs fréquentes), 1 "resume".
- Bloc "code" : pour un sujet de programmation, du vrai code commenté ; pour un autre sujet (bureautique, langues, gestion, design, etc.), mets dans "code" une formule, une commande, un modèle de phrase ou un exemple chiffré, et indique le logiciel ou la langue dans "langage". "texte" = explication de l'exemple.
- Bloc "exercice" : "consigne" claire ; "codeAvant" et "codeApres" = le texte ou le code autour du trou à compléter ("codeAvant" peut être vide) ; "options" = 3 ou 4 propositions ; "bonneReponse" = EXACTEMENT l'une des options ; "solution" = courte justification.
- Bloc "resume" : "points" = 3 à 5 points à retenir ; "prochaineLecon" = une phrase qui annonce la suite.
- "ressources" : 3 par module (1 "video", 1 "pdf", 1 "url") avec "titre" et "recherche" (mots-clés précis pour les retrouver). N'invente JAMAIS d'URL.
- "quizFin" : 3 questions par module, une "facile", une "moyen", une "difficile" (champ "difficulte"), chacune avec EXACTEMENT 4 "options" et "bonneReponse" = index de la bonne option (0 à 3).
- Les contenus sont réels, détaillés, adaptés au niveau, avec des exemples qui correspondent au sujet.
- N'utilise pas de modèle Leçon séparé : la structure est Formation → Modules → Quiz final → Certificat.
`;

const SCHEMA_MODULE = `{
  "titreModule": "...",
  "descriptionModule": "...",
  "ordre": 1,
  "contenu": {
    "type": "texte",
    "texte": "résumé du module en 2 phrases",
    "blocs": [
      {"type":"texte","titre":"Introduction","texte":"..."},
      {"type":"texte","titre":"...","texte":"..."},
      {"type":"code","titre":"...","langage":"...","code":"...","texte":"explication de l'exemple"},
      {"type":"exercice","titre":"...","consigne":"...","codeAvant":"...","codeApres":"...","options":["...","...","..."],"bonneReponse":"...","solution":"..."},
      {"type":"texte","titre":"Cas pratique","texte":"..."},
      {"type":"resume","titre":"À retenir","points":["...","...","..."],"prochaineLecon":"..."}
    ],
    "quizFin": [
      {"enonce":"...","difficulte":"facile","options":["...","...","...","..."],"bonneReponse":0,"explication":"..."},
      {"enonce":"...","difficulte":"moyen","options":["...","...","...","..."],"bonneReponse":1,"explication":"..."},
      {"enonce":"...","difficulte":"difficile","options":["...","...","...","..."],"bonneReponse":2,"explication":"..."}
    ]
  },
  "ressources": [
    {"type":"video","titre":"...","recherche":"..."},
    {"type":"pdf","titre":"...","recherche":"..."},
    {"type":"url","titre":"...","recherche":"..."}
  ]
}`;

const systemeFormation = (langue) => `
Tu es un ingénieur pédagogique expert de Learning Pro.
Tu crées des formations professionnelles, structurées et complètes.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide, sans markdown.

Structure obligatoire :
{
  "titre": "...",
  "description": "...",
  "objectifs": ["..."],
  "niveau": "Débutant, Intermédiaire ou Avancé",
  "duree": "...",
  "modules": [
    ${SCHEMA_MODULE}
  ]
}
${REGLES_CONTENU}
`;

const systemeModule = (langue) => `
Tu es un formateur professionnel et ingénieur pédagogique de Learning Pro.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide, sans markdown.

Structure d'UN module :
${SCHEMA_MODULE}
${REGLES_CONTENU}
- Fournis un véritable cours, pas seulement une liste de ressources.
`;

const systemeQuiz = (langue, difficulte = "mixte") => `
Tu es un expert en conception d'évaluations pédagogiques.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide :

{
  "nomQuiz":"...",
  "descriptionQuiz":"...",
  "duree":20,
  "seuilReussite":70,
  "difficulte":"${difficulte}",
  "questions":[
    {
      "typeQuestion":"choix_multiple",
      "enonce":"...",
      "points":1,
      "difficulte":"facile",
      "explication":"...",
      "reponses":[
        {"libelle":"...","esCorrect":true},
        {"libelle":"...","esCorrect":false},
        {"libelle":"...","esCorrect":false}
      ]
    }
  ]
}

Règles :
- Crée des questions précises et sans ambiguïté.
- Une seule bonne réponse pour chaque choix multiple.
- Utilise aussi le type vrai_faux lorsque pertinent.
- Ne donne pas des réponses identiques ou absurdes.
- Chaque question a un champ "difficulte" : "facile", "moyen" ou "difficile".
- Niveau demandé : ${
  difficulte === "mixte"
    ? "mixte (environ 40 % facile, 40 % moyen, 20 % difficile)"
    : `toutes les questions sont de difficulté "${difficulte}"`
}.
`;

const systemeQuizFinal = (langue, nombre, difficulte) => `
Tu es un expert en conception d'évaluations finales et de certifications.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide :

{
  "nomQuiz":"Évaluation finale – ...",
  "descriptionQuiz":"...",
  "duree":30,
  "seuilReussite":70,
  "difficulte":"${difficulte}",
  "questions":[
    {
      "typeQuestion":"choix_multiple",
      "enonce":"...",
      "points":1,
      "difficulte":"facile",
      "explication":"...",
      "reponses":[
        {"libelle":"...","esCorrect":true},
        {"libelle":"...","esCorrect":false},
        {"libelle":"...","esCorrect":false},
        {"libelle":"...","esCorrect":false}
      ]
    }
  ]
}

Règles :
- Crée EXACTEMENT ${nombre} questions qui couvrent TOUS les modules de la formation, de façon équilibrée.
- Cette évaluation décide du certificat : questions précises, sans ambiguïté, qui vérifient une vraie compréhension.
- "choix_multiple" : exactement 4 réponses dont UNE seule correcte. "vrai_faux" : 2 réponses (Vrai / Faux), au maximum 20 % des questions.
- Chaque question a un champ "difficulte" : "facile", "moyen" ou "difficile".
- Niveau demandé : ${
  difficulte === "mixte"
    ? "mixte (environ 40 % facile, 40 % moyen, 20 % difficile)"
    : `toutes les questions sont de difficulté "${difficulte}"`
}.
- Mélange la position de la bonne réponse. Pas de réponses absurdes ou identiques.
- Ne copie pas mot pour mot les questions des quiz de modules : reformule ou approfondis.
`;

/* ============================================================
   CONTEXTE FORMATION (formation existante + ses modules)
   ============================================================ */
const erreurHttp = (message, status) => {
  const e = new Error(message);
  e.status = status;
  return e;
};

const numeroFormation = (f) => f?.numFormation ?? f?.id ?? f?.numformation;

const chargerContexteFormation = async (numFormation, idFormateur) => {
  if (!FormationModel || !ModuleModel) {
    throw erreurHttp("Modèles Formation / Module introuvables dans ../models/index.", 500);
  }

  const formation = await FormationModel.findByPk(numFormation);
  if (!formation) throw erreurHttp("Formation introuvable.", 404);

  if (
    formation.idFormateur != null &&
    idFormateur &&
    Number(formation.idFormateur) !== Number(idFormateur)
  ) {
    throw erreurHttp("Cette formation ne t'appartient pas.", 403);
  }

  const modules = await ModuleModel.findAll({
    where: { numFormation },
    order: [["ordre", "ASC"]],
  });

  return { formation, modules };
};

const prochainOrdre = (modules = []) =>
  modules.reduce((max, m) => Math.max(max, Number(m.ordre) || 0), 0) + 1;

// Liste lisible des modules (titre, description et titres des blocs) pour guider l'IA
const resumerModulesPourPrompt = (modules = []) =>
  modules
    .map((m, i) => {
      let titres = [];
      try {
        const c = typeof m.contenu === "string" ? JSON.parse(m.contenu) : m.contenu;
        titres = (c?.blocs || []).map((b) => b?.titre).filter(Boolean).slice(0, 8);
      } catch (_) {}
      const desc = m.descriptionModule ? ` — ${m.descriptionModule}` : "";
      const notions = titres.length ? ` (notions : ${titres.join(", ")})` : "";
      return `${m.ordre ?? i + 1}. ${m.titreModule}${desc}${notions}`;
    })
    .join("\n");

const texteContexteFormation = ({ formation, modules }) => `
Formation concernée : « ${formation.titre} »
Description : ${formation.description || "—"}
Modules déjà existants :
${modules.length ? resumerModulesPourPrompt(modules) : "(aucun)"}
Le nouveau module doit COMPLÉTER cette formation : ne répète pas les modules existants, et poursuis la progression.`;

/* ============================================================
   QUIZ FINAL (certificat)
   ============================================================ */
const genererQuizFinalPourFormation = async ({
  formation,
  modules,
  nombreQuestions,
  difficulte,
}) => {
  if (!modules || modules.length === 0) {
    throw erreurHttp(
      "Cette formation n'a encore aucun module : ajoute d'abord des modules, puis génère le quiz final.",
      400
    );
  }

  const n = Math.min(Math.max(Number(nombreQuestions) || 10, 3), 30);
  const niveau = ["facile", "moyen", "difficile", "mixte"].includes(difficulte)
    ? difficulte
    : "mixte";

  const langue = LANGUES[detecterLangue(`${formation.titre} ${formation.description || ""}`)] || "français";

  const prompt = `
Formation : ${formation.titre}
Description : ${formation.description || "—"}
Modules :
${resumerModulesPourPrompt(modules)}

Nombre de questions : ${n}
Difficulté : ${niveau}
`;

  const resultat = await demanderJSON(
    systemeQuizFinal(langue, n, niveau),
    prompt,
    0.6,
    { maxTokens: 9000, timeout: 90000 }
  );

  let questions = normaliserQuestions(resultat.data.questions || []);

  if (questions.length === 0) {
    throw erreurHttp("L'IA n'a généré aucune question pour le quiz final.", 502);
  }

  questions = questions.slice(0, n).map((q) => {
    const d = niveau === "mixte" ? q.difficulte : niveau;
    return { ...q, difficulte: d, points: POINTS_PAR_DIFFICULTE[d] || 1 };
  });

  const quiz = {
    nomQuiz: String(resultat.data.nomQuiz || `Évaluation finale – ${formation.titre}`).slice(0, 100),
    descriptionQuiz: String(resultat.data.descriptionQuiz || ""),
    duree: Number(resultat.data.duree) || Math.max(10, n * 2),
    seuilReussite: Number(resultat.data.seuilReussite) || 70,
    difficulte: niveau,
  };

  return { quiz, questions, sourceIA: resultat.source };
};

const creerQuizBDD = async ({
  questions,
  nomQuiz,
  descriptionQuiz,
  duree,
  seuilReussite,
  difficulte,
  codeModule,
  numFormation,
  idFormateur,
  lancerErreur = false, // true : remonte l'erreur au lieu de retourner null
}) => {
  if (!idFormateur || (!codeModule && !numFormation)) {
    if (lancerErreur) throw erreurHttp("Formateur ou formation non identifié.", 400);
    return null;
  }

  if (!Array.isArray(questions) || questions.length === 0) {
    if (lancerErreur) throw erreurHttp("Aucune question à enregistrer.", 400);
    return null;
  }

  const typeQuiz = codeModule ? "module" : "final";

  const transaction = await sequelize.transaction();

  try {
    const quiz = await QuizModel.create(
      {
        nomQuiz: nomQuiz || "Quiz généré par IA",
        descriptionQuiz: descriptionQuiz || "",
        duree: Number(duree) || 20,
        seuilReussite: Number(seuilReussite) || 70,
        typeQuiz,
        codeModule: codeModule || null,
        numFormation: numFormation || null,
        idFormateur,
        ...champDifficulte(QuizModel, difficulte),
      },
      { transaction }
    );

    for (const q of normaliserQuestions(questions)) {
      const question = await QuestionModel.create(
        {
          typeQuestion: q.typeQuestion,
          enonce: q.enonce,
          points: q.points,
          codeQuiz: quiz.codeQuiz,
          ...champDifficulte(QuestionModel, q.difficulte),
        },
        { transaction }
      );

      for (const r of q.reponses) {
        await ReponseModel.create(
          {
            libelle: r.libelle,
            estCorrecte: r.esCorrect,
            numQuestion: question.numQuestion,
          },
          { transaction }
        );
      }
    }

    await transaction.commit();

    return {
      codeQuiz: quiz.codeQuiz,
      nomQuiz: quiz.nomQuiz,
      descriptionQuiz: quiz.descriptionQuiz,
      duree: quiz.duree,
      seuilReussite: quiz.seuilReussite,
      typeQuiz: quiz.typeQuiz,
      difficulte: difficulte || null,
    };
  } catch (error) {
    await transaction.rollback();
    console.error("Erreur création quiz BDD:", error.message);
    if (lancerErreur) throw error;
    return null;
  }
};

const verifierPasDeQuizFinal = async (numFormation) => {
  const existant = await QuizModel.findOne({
    where: { numFormation, typeQuiz: "final" },
  });
  if (existant) {
    throw erreurHttp(
      "Cette formation a déjà un quiz final. Modifie-le depuis la page Quiz et évaluations.",
      409
    );
  }
};

// Génère ET enregistre le quiz final d'une formation existante
const creerQuizFinalAutomatique = async (numFormation, idFormateur, options = {}) => {
  const contexte = await chargerContexteFormation(numFormation, idFormateur);
  await verifierPasDeQuizFinal(numFormation);

  const gen = await genererQuizFinalPourFormation({
    formation: contexte.formation,
    modules: contexte.modules,
    nombreQuestions: options.nombreQuestions,
    difficulte: options.difficulte,
  });

  const enregistre = await creerQuizBDD({
    ...gen.quiz,
    questions: gen.questions,
    numFormation,
    idFormateur,
    lancerErreur: true,
  });

  return { quiz: enregistre, questions: gen.questions, sourceIA: gen.sourceIA };
};

/* ============================================================
   DÉTECTION D'INTENTION (chat)
   ============================================================ */
const detecterAction = (message = "", numFormation = null) => {
  const t = message.toLowerCase();

  if (/^(salut|bonjour|bonsoir|hello|hi|hey|salama|manao ahoana)\b/.test(t)) {
    return "salutation";
  }

  // Quiz final / évaluation finale / certificat
  const veutQuizFinal =
    /(quiz|questionnaire|évaluation|evaluation|examen|qcm).{0,30}(final|finale|certificat)|(final|finale|certificat).{0,30}(quiz|questionnaire|évaluation|evaluation|examen|qcm)/i.test(t);
  if (veutQuizFinal) {
    // formation choisie, ou aucune mention de « formation » -> quiz final d'une formation existante
    if (numFormation || !/formation/.test(t)) return "quiz_final";
    // « crée une formation avec un quiz final » -> formation complète (le quiz final est généré ensuite)
    return "creer_formation";
  }

  if (
    /(amélior|corrig|reformul|ameliore|corrige|reformule)/i.test(t)
  ) return "ameliorer";

  if (
    /(conseil|recommand|comment faire|comment réussir|aide-moi|aidez-moi)/i.test(t)
  ) return "conseil";

  if (
    /(idée|idee|proposition de sujet|sujet de formation|thème de formation)/i.test(t)
  ) return "idee";

  if (
    /(explique|expliquer|définition|definition|qu'est-ce que|c'est quoi)/i.test(t)
  ) return "expliquer";

  if (
    /(quiz|questionnaire|évaluation|evaluation|qcm|questions)/i.test(t)
  ) return "generer_quiz";

  // « une formation avec 3 modules » = formation complète (pluriel), sauf si une formation est choisie
  if (!numFormation && /(formation|parcours)/i.test(t) && /\bmodules\b/i.test(t)) {
    return "creer_formation";
  }

  if (
    /(module|chapitre|cours|contenu pédagogique|contenu pedagogique)/i.test(t)
  ) return "creer_module";

  if (
    /(formation|programme de formation|parcours pédagogique|parcours pedagogique)/i.test(t)
  ) return "creer_formation";

  return "discuter";
};

const reponseChat = (reponse, action, extras = {}) => ({
  reponse,
  action,
  source: VERSION,
  ...extras,
});

// récupère idFormateur depuis les 2 formats de token
const getIdFormateur = (req) =>
  req.utilisateur?.idUtilisateur ||
  req.utilisateur?.id ||
  req.user?.idUtilisateur ||
  req.user?.id ||
  req.body?.idFormateur ||
  null;

// Crée Formation + Modules en BDD, en une transaction (chaque module dans un savepoint)
const creerFormationCompleteBDD = async (formationNormalisee, idFormateur) => {
  if (!FormationModel || !ModuleModel) throw new Error("Modèles Formation / Module introuvables dans ../models/index.");
  if (!idFormateur) throw new Error("Formateur non identifié. Reconnecte-toi puis réessaie.");
  if (!formationNormalisee.modules || formationNormalisee.modules.length === 0) {
    throw new Error("La formation IA n'a aucun module à créer.");
  }

  const transaction = await sequelize.transaction();
  try {
    const formationCreee = await FormationModel.create(
      {
        titre: formationNormalisee.titre,
        description: formationNormalisee.description,
        dateDebut: new Date(),
        dateFin: null,
        idFormateur,
        actif: true,
        publie: false, // BROUILLON : apprenant ne voit qu'après Publier
      },
      { transaction }
    );

    const numFormation = numeroFormation(formationCreee);
    const modulesCrees = [];
    const modulesEnEchec = [];

    for (let i = 0; i < formationNormalisee.modules.length; i++) {
      const m = formationNormalisee.modules[i];
      try {
        // savepoint : un module qui échoue n'annule pas les autres
        const cree = await sequelize.transaction({ transaction }, async (t) =>
          ModuleModel.create(
            {
              titreModule: m.titreModule,
              descriptionModule: m.descriptionModule,
              ordre: m.ordre,
              numFormation,
              idFormateur, // même propriétaire que la formation, sinon Publier / moduleController rejette en 403
              contenu: JSON.stringify({ ...m.contenu, contenus: m.contenus || [] }),
            },
            { transaction: t }
          )
        );
        modulesCrees.push(cree);
      } catch (e) {
        modulesEnEchec.push({ titre: m.titreModule, erreur: e.message });
      }
    }

    if (modulesCrees.length === 0) {
      throw new Error("Formation créée, mais 0 module créé : " + modulesEnEchec.map((x) => x.erreur).join(" | "));
    }

    await transaction.commit();
    return { formation: formationCreee, modulesCrees, modulesEnEchec };
  } catch (e) {
    await transaction.rollback();
    throw e;
  }
};

// Après la création directe d'une formation : génère aussi son quiz final si demandé
const ajouterQuizFinalSiDemande = async (body, cree, idFormateur) => {
  if (body?.genererQuizFinal !== true) return {};
  try {
    const qf = await creerQuizFinalAutomatique(numeroFormation(cree.formation), idFormateur, {
      nombreQuestions: body?.nombreQuestionsFinal,
      difficulte: body?.difficulteFinal,
    });
    return { quizFinal: qf.quiz, quizFinalQuestions: qf.questions.length };
  } catch (e) {
    return { quizFinalErreur: e.message };
  }
};

const envoyerErreur = (res, error, prefixe = "") =>
  res.status(Number.isInteger(error?.status) ? error.status : 500).json({
    message: prefixe + error.message,
  });

exports.chatIA = async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();

    if (!message) {
      return res.status(400).json({
        message: "Veuillez saisir un message.",
      });
    }

    const langue = detecterLangue(message);
    const langueComplete = LANGUES[langue] || "français";
    const numFormation = Number(req.body?.numFormation) || null;
    const action = detecterAction(message, numFormation);

    // === COMPTE + HISTORIQUE du formateur qui utilise l'IA ===
    const compte = await getCompteFormateur(req);
    const idFormateur = compte.idFormateur || getIdFormateur(req);
    const contexteCompte = texteCompteFormateur(compte);
    const historique = getHistorique(idFormateur);
    ajouterHistorique(idFormateur, "user", message);
    // Historique à envoyer à l'IA (sans le message courant, déjà ajouté ci-dessous)
    const messagesHistorique = historique.map((h) => ({ role: h.role === "assistant" ? "assistant" : "user", content: h.content }));

    const finir = (texteReponse, actionFinale, extras = {}) => {
      ajouterHistorique(idFormateur, "assistant", texteReponse);
      return res.json(reponseChat(texteReponse, actionFinale, { ...extras, compte: { idFormateur, nom: compte.nom, prenom: compte.prenom, email: compte.email, role: compte.role } }));
    };

    // === CRÉATRICE : réponse directe, sans passer par Groq ===
    if (detecterQuestionCreatrice(message)) {
      const texte = reponseCreatrice(langue);
      return finir(texte, "createur", { createur: CREATRICE });
    }

    if (action === "salutation") {
      const salutation = obtenirSalutation();

      const messages = {
        fr: `${salutation} ! Je suis l'assistant IA de Learning Pro. Je peux vous aider à créer des formations, des modules pédagogiques, des quiz (y compris le quiz final de certification) et à améliorer vos contenus. Que souhaitez-vous faire ?`,
        en: `${salutation}! I am the Learning Pro AI assistant. I can help you create training courses, modules, quizzes and improve your educational content. How can I help you?`,
        mg: `${salutation} ! Izaho no mpanampy AI an'ny Learning Pro. Afaka manampy anao hamorona fiofanana, modules ary quiz aho. Inona no azoko anampiana anao?`,
        es: `${salutation}. Soy el asistente de Learning Pro. Puedo ayudarte a crear cursos, módulos y cuestionarios.`,
        pt: `${salutation}! Sou o assistente do Learning Pro. Posso ajudar a criar formações, módulos e questionários.`,
        de: `${salutation}! Ich bin der Learning-Pro-Assistent. Ich kann Kurse, Module und Tests erstellen.`,
      };

      return finir(messages[langue] || messages.fr, "salutation");
    }

    if (action === "quiz_final") {
      if (!numFormation) {
        return finir(
          "Pour créer le quiz final, choisis d'abord la formation concernée dans la liste « Formation concernée » en haut du chat, puis redemande-le.",
          "quiz_final"
        );
      }

      const contexte = await chargerContexteFormation(numFormation, idFormateur);
      await verifierPasDeQuizFinal(numFormation);

      const gen = await genererQuizFinalPourFormation({
        formation: contexte.formation,
        modules: contexte.modules,
        nombreQuestions: detecterNombreQuestions(message, 10),
        difficulte: detecterDifficulte(message),
      });

      return finir(
        `Voici le quiz final de « ${contexte.formation.titre} » : ${gen.questions.length} question(s), difficulté ${gen.quiz.difficulte}. Vérifie-le puis enregistre-le : il servira d'évaluation pour le certificat.`,
        "quiz_final",
        {
          quizFinal: {
            numFormation,
            quiz: gen.quiz,
            questions: gen.questions,
          },
          sourceIA: gen.sourceIA,
        }
      );
    }

    if (action === "creer_formation") {
      const resultat = await demanderJSON(
        systemeFormation(langueComplete) + `\nContexte compte : ${contexteCompte}\nLa créatrice de Learning Pro est ${CREATRICE.nomComplet}, 19 ans, ENI Fianarantsoa.`,
        `Crée une formation complète à partir de cette demande : ${message}`,
        0.7,
        { maxTokens: 12000, timeout: 90000 }
      );

      const formation = normaliserFormation(resultat.data);

      // Si le frontend demande la création directe, on crée VRAIMENT Formation + Modules en BDD
      const demanderCreation =
        req.body?.creerDirectement === true ||
        req.body?.creeDirectement === true ||
        req.body?.creerEnBDD === true;

      if (demanderCreation) {
        const cree = await creerFormationCompleteBDD(formation, idFormateur);
        const extra = await ajouterQuizFinalSiDemande(req.body, cree, idFormateur);
        return finir(
          `Formation créée avec ${cree.modulesCrees.length} module(s). Elle est en brouillon, publie-la pour que les apprenants la voient.${cree.modulesEnEchec.length ? ` ${cree.modulesEnEchec.length} module(s) en échec : ` + cree.modulesEnEchec.map((m) => m.titre + " -> " + m.erreur).join(" | ") : ""}${extra.quizFinal ? ` Quiz final créé (${extra.quizFinalQuestions} questions).` : ""}${extra.quizFinalErreur ? ` Quiz final non créé : ${extra.quizFinalErreur}` : ""}`,
          "creer_formation",
          {
            formation: cree.formation,
            modulesCrees: cree.modulesCrees.length,
            modulesEnEchec: cree.modulesEnEchec,
            ...extra,
            sourceIA: resultat.source,
          }
        );
      }

      return finir(
        `Voici une proposition de formation complète : ${formation.titre}. Elle contient ${formation.modules.length} module(s) avec leçons variées (texte, code, exercices, résumé), ressources et quiz par module. Vous pouvez maintenant l'utiliser dans Learning Pro.`,
        "creer_formation",
        {
          formation,
          sourceIA: resultat.source,
        }
      );
    }

    if (action === "creer_module") {
      // Si une formation existante est choisie : l'IA connaît ses modules et propose le bon ordre
      let contexte = null;
      if (numFormation) {
        contexte = await chargerContexteFormation(numFormation, idFormateur);
      }

      const promptModule = contexte
        ? `Crée un module pédagogique complet à partir de cette demande : ${message}\n${texteContexteFormation(contexte)}`
        : `Crée un module pédagogique complet à partir de cette demande : ${message}`;

      const resultat = await demanderJSON(
        systemeModule(langueComplete) + `\nContexte compte : ${contexteCompte}`,
        promptModule,
        0.7,
        { maxTokens: 8000, timeout: 90000 }
      );

      const module = completerContenus(
        normaliserModulePourBDD(resultat.data, 1)
      );

      if (contexte) {
        const ordre = prochainOrdre(contexte.modules);
        module.ordre = ordre;
        module.ordreModule = ordre;
      }

      return finir(
        contexte
          ? `Voici le module « ${module.titreModule} » pour la formation « ${contexte.formation.titre} » (ordre ${module.ordre}). Il comprend un cours varié (texte, code, exercice, résumé), des ressources et un quiz de fin.`
          : `Voici le module « ${module.titreModule} ». Il comprend un cours structuré, des exemples, un exercice et un quiz de fin.`,
        "creer_module",
        {
          module,
          numFormation: numFormation || null,
          sourceIA: resultat.source,
        }
      );
    }

    if (action === "generer_quiz") {
      const difficulteDemandee = detecterDifficulte(message);

      const resultat = await demanderJSON(
        systemeQuiz(langueComplete, difficulteDemandee) + `\nContexte compte : ${contexteCompte}`,
        `Crée un quiz adapté à cette demande : ${message}`
      );

      const questions = normaliserQuestions(resultat.data.questions || []).map((q) => ({
        ...q,
        difficulte:
          difficulteDemandee === "mixte" ? q.difficulte : difficulteDemandee,
      }));

      const quiz = {
        nomQuiz: resultat.data.nomQuiz || "Quiz généré par IA",
        descriptionQuiz: resultat.data.descriptionQuiz || "",
        duree: Number(resultat.data.duree) || 20,
        seuilReussite: Number(resultat.data.seuilReussite) || 70,
        difficulte: difficulteDemandee,
      };

      let quizBDD = null;

      const demanderCreation =
        req.body?.creerDirectement === true ||
        req.body?.creeDirectement === true;

      if (demanderCreation) {
        quizBDD = await creerQuizBDD({
          ...quiz,
          questions,
          codeModule: req.body?.codeModule,
          numFormation: req.body?.numFormation,
          idFormateur,
        });
      }

      return finir(
        quizBDD
          ? "Le quiz a été généré et enregistré dans votre espace."
          : "Votre quiz est prêt. Vous pouvez vérifier les questions et utiliser le bouton prévu pour l'ajouter dans Learning Pro.",
        "generer_quiz",
        {
          quiz: quizBDD || quiz,
          questions,
          creeDirectement: Boolean(quizBDD),
          sourceIA: resultat.source,
        }
      );
    }

    if (action === "ameliorer") {
      const resultat = await appelerIA([
        {
          role: "system",
          content: `Tu es un expert en pédagogie et en rédaction. Améliore le texte demandé en ${langueComplete}. Conserve son sens, corrige les erreurs et rends-le clair et professionnel. Retourne uniquement le texte amélioré.\nContexte compte : ${contexteCompte}\nCréatrice de Learning Pro : ${CREATRICE.nomComplet}, 19 ans, ENI Fianarantsoa.`,
        },
        ...messagesHistorique,
        { role: "user", content: message },
      ]);

      return finir(resultat.texte, "ameliorer", {
        sourceIA: resultat.source,
      });
    }

    if (action === "conseil") {
      const resultat = await appelerIA([
        {
          role: "system",
          content: `Tu es un conseiller pédagogique expert de Learning Pro. Donne des conseils pratiques, précis et structurés en ${langueComplete}.\nContexte compte : ${contexteCompte}\nCréatrice de Learning Pro : ${CREATRICE.nomComplet}, 19 ans, ENI Fianarantsoa.`,
        },
        ...messagesHistorique,
        { role: "user", content: message },
      ]);

      return finir(resultat.texte, "conseil", {
        sourceIA: resultat.source,
      });
    }

    if (action === "idee") {
      const resultat = await appelerIA([
        {
          role: "system",
          content: `Tu es un expert en ingénierie de formation. Propose des idées pertinentes, réalisables et structurées en ${langueComplete}.\nContexte compte : ${contexteCompte}`,
        },
        ...messagesHistorique,
        { role: "user", content: message },
      ]);

      return finir(resultat.texte, "idee", {
        sourceIA: resultat.source,
      });
    }

    if (action === "expliquer") {
      const resultat = await appelerIA([
        {
          role: "system",
          content: `Tu es un enseignant expert. Explique clairement le sujet demandé en ${langueComplete}, avec des exemples simples et adaptés au niveau de l'apprenant.\nContexte compte : ${contexteCompte}\nSi on te demande qui a créé Learning Pro, réponds : ${CREATRICE.nomComplet}, 19 ans, ENI Fianarantsoa, développeuse Full-Stack experte.`,
        },
        ...messagesHistorique,
        { role: "user", content: message },
      ]);

      return finir(resultat.texte, "expliquer", {
        sourceIA: resultat.source,
      });
    }

    const resultat = await appelerIA([
      {
        role: "system",
        content: `Tu es l'assistant intelligent de Learning Pro, une plateforme de gestion de formations, modules, évaluations et certifications. Réponds naturellement, utilement et exclusivement en ${langueComplete}. Tu peux discuter de pédagogie, de développement informatique, de formation et d'évaluation. Si l'utilisateur demande une création précise, propose-lui de demander explicitement une formation, un module ou un quiz.\nContexte compte : ${contexteCompte}\nCréatrice de Learning Pro : ${CREATRICE.nomComplet}, 19 ans, ENI Fianarantsoa, développeuse Full-Stack experte (JavaScript, Node.js, Express, Next.js, React, MySQL). Si on te demande qui a créé Learning Pro / la plateforme / le site, dis-le avec fierté, ne dis jamais que c'est un autre.`,
      },
      ...messagesHistorique,
      { role: "user", content: message },
    ]);

    return finir(resultat.texte, "discuter", {
      sourceIA: resultat.source,
    });
  } catch (error) {
    console.error("Erreur chat IA:", error);

    return envoyerErreur(res, error, "Erreur chat IA : ");
  }
};

// NOUVEAU : récupérer l'historique du formateur connecté
exports.getHistoriqueChat = async (req, res) => {
  try {
    const compte = await getCompteFormateur(req);
    const idFormateur = compte.idFormateur || getIdFormateur(req);
    return res.json({ success: true, historique: getHistorique(idFormateur), compte: { idFormateur, nom: compte.nom, prenom: compte.prenom, email: compte.email, role: compte.role } });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};

// NOUVEAU : effacer l'historique du formateur connecté
exports.effacerHistoriqueChat = async (req, res) => {
  try {
    const idFormateur = getIdFormateur(req);
    if (idFormateur) historiqueParFormateur.delete(Number(idFormateur));
    return res.json({ success: true, message: "Historique effacé." });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};

exports.generateQuiz = async (req, res) => {
  try {
    const langue = detecterLangue(
      req.body?.description || req.body?.sujet || req.body?.nomQuiz || ""
    );

    const difficulteDemandee = ["facile", "moyen", "difficile", "mixte"].includes(
      req.body?.difficulte
    )
      ? req.body.difficulte
      : "mixte";

    const prompt = `
Sujet : ${req.body?.sujet || req.body?.nomQuiz || "Formation générale"}
Description : ${req.body?.description || ""}
Nombre de questions : ${Number(req.body?.nombreQuestions) || 10}
Type : ${req.body?.typeQuiz || "choix_multiple"}
Niveau : ${req.body?.niveau || "Intermédiaire"}
Difficulté : ${difficulteDemandee}
`;

    const resultat = await demanderJSON(
      systemeQuiz(LANGUES[langue], difficulteDemandee),
      prompt
    );

    const questions = normaliserQuestions(resultat.data.questions || []).map((q) => ({
      ...q,
      difficulte:
        difficulteDemandee === "mixte" ? q.difficulte : difficulteDemandee,
    }));

    const quiz = {
      nomQuiz: resultat.data.nomQuiz || req.body?.nomQuiz || "Quiz IA",
      descriptionQuiz: resultat.data.descriptionQuiz || "",
      duree: Number(req.body?.duree || resultat.data.duree) || 20,
      seuilReussite:
        Number(req.body?.seuilReussite || resultat.data.seuilReussite) || 70,
      difficulte: difficulteDemandee,
    };

    let quizBDD = null;

    if (req.body?.creerDirectement === true) {
      quizBDD = await creerQuizBDD({
        ...quiz,
        questions,
        codeModule: req.body?.codeModule,
        numFormation: req.body?.numFormation,
        idFormateur: getIdFormateur(req),
      });
    }

    return res.json({
      success: true,
      quiz: quizBDD || quiz,
      questions,
      creeDirectement: Boolean(quizBDD),
      source: VERSION,
      sourceIA: resultat.source,
    });
  } catch (error) {
    console.error("Erreur generateQuiz:", error);

    return res.status(500).json({
      message: "Erreur génération quiz : " + error.message,
    });
  }
};

exports.generateFormation = async (req, res) => {
  try {
    const langue = detecterLangue(
      req.body?.description || req.body?.titre || req.body?.prompt || ""
    );

    const prompt = `
Demande : ${req.body?.prompt || req.body?.description || ""}
Titre souhaité : ${req.body?.titre || ""}
Nombre de modules : ${Number(req.body?.nombreModules) || 4}
Niveau : ${req.body?.niveau || "Débutant"}
Durée : ${req.body?.duree || "À définir"}
`;

    const resultat = await demanderJSON(
      systemeFormation(LANGUES[langue]),
      prompt,
      0.7,
      { maxTokens: 12000, timeout: 90000 }
    );

    const formation = normaliserFormation(resultat.data);

    // Si creerDirectement, crée Formation + Modules (+ quiz final si genererQuizFinal) en BDD
    if (req.body?.creerDirectement === true || req.body?.creeDirectement === true || req.body?.creerEnBDD === true) {
      const idFormateur = getIdFormateur(req);
      const cree = await creerFormationCompleteBDD(formation, idFormateur);
      const extra = await ajouterQuizFinalSiDemande(req.body, cree, idFormateur);
      return res.json({
        success: true,
        formation: cree.formation,
        modulesCrees: cree.modulesCrees.length,
        modulesEnEchec: cree.modulesEnEchec,
        ...extra,
        action: "creer_formation",
        source: VERSION,
        sourceIA: resultat.source,
      });
    }

    return res.json({
      success: true,
      formation,
      action: "creer_formation",
      source: VERSION,
      sourceIA: resultat.source,
    });
  } catch (error) {
    console.error("Erreur generateFormation:", error);

    return res.status(500).json({
      message: "Erreur génération formation : " + error.message,
    });
  }
};

exports.generateModule = async (req, res) => {
  try {
    const langue = detecterLangue(
      req.body?.description || req.body?.titre || req.body?.prompt || ""
    );

    // Si numFormation est fourni : l'IA connaît la formation et ses modules, et propose le bon ordre
    const numFormation = Number(req.body?.numFormation) || null;
    const contexte = numFormation
      ? await chargerContexteFormation(numFormation, getIdFormateur(req))
      : null;

    const prompt = `
Demande : ${req.body?.prompt || ""}
Titre : ${req.body?.titre || req.body?.titreModule || ""}
Description : ${req.body?.description || req.body?.descriptionModule || ""}
Ordre : ${contexte ? prochainOrdre(contexte.modules) : Number(req.body?.ordre) || 1}
Formation : ${req.body?.formation || ""}
Niveau : ${req.body?.niveau || "Débutant"}
${contexte ? texteContexteFormation(contexte) : ""}
`;

    const resultat = await demanderJSON(
      systemeModule(LANGUES[langue]),
      prompt,
      0.7,
      { maxTokens: 8000, timeout: 90000 }
    );

    const module = completerContenus(
      normaliserModulePourBDD(resultat.data, 1)
    );

    if (contexte) {
      const ordre = prochainOrdre(contexte.modules);
      module.ordre = ordre;
      module.ordreModule = ordre;
    }

    return res.json({
      success: true,
      module,
      numFormation,
      action: "creer_module",
      source: VERSION,
      sourceIA: resultat.source,
    });
  } catch (error) {
    console.error("Erreur generateModule:", error);

    return envoyerErreur(res, error, "Erreur génération module : ");
  }
};

// Crée Formation + Modules d'un coup (le frontend peut appeler celui-ci)
exports.creerFormationIA = async (req, res) => {
  try {
    const formation = normaliserFormation(req.body?.formation || req.body || {});
    const idFormateur = getIdFormateur(req);
    const cree = await creerFormationCompleteBDD(formation, idFormateur);
    const extra = await ajouterQuizFinalSiDemande(req.body, cree, idFormateur);
    return res.json({
      success: true,
      formation: cree.formation,
      modulesCrees: cree.modulesCrees.length,
      modulesEnEchec: cree.modulesEnEchec,
      ...extra,
      message: `Formation créée avec ${cree.modulesCrees.length} module(s). Publie-la pour que les apprenants la voient.`,
    });
  } catch (e) {
    console.error("creerFormationIA:", e);
    return res.status(500).json({ message: e.message });
  }
};

// NOUVEAU : quiz final d'une formation existante (pour le certificat)
// - sans "questions" dans le body : l'IA génère le quiz à partir des modules, puis il est enregistré
// - avec "questions" (quiz déjà vérifié par le formateur) : enregistré tel quel
exports.creerQuizFinalIA = async (req, res) => {
  try {
    const idFormateur = getIdFormateur(req);
    const numFormation = Number(req.body?.numFormation);

    if (!idFormateur) {
      return res.status(401).json({
        message: "Formateur non identifié. Reconnecte-toi puis réessaie.",
      });
    }

    if (!numFormation) {
      return res.status(400).json({ message: "numFormation est obligatoire." });
    }

    const questionsFournies = Array.isArray(req.body?.questions)
      ? req.body.questions
      : [];

    if (questionsFournies.length === 0) {
      const cree = await creerQuizFinalAutomatique(numFormation, idFormateur, {
        nombreQuestions: req.body?.nombreQuestions,
        difficulte: req.body?.difficulte,
      });

      return res.json({
        success: true,
        quiz: cree.quiz,
        questions: cree.questions,
        message: `Quiz final créé (${cree.questions.length} questions).`,
        source: VERSION,
        sourceIA: cree.sourceIA,
      });
    }

    await chargerContexteFormation(numFormation, idFormateur);
    await verifierPasDeQuizFinal(numFormation);

    const q = req.body?.quiz || {};
    const questions = normaliserQuestions(questionsFournies).map((x) => ({
      ...x,
      points:
        Number(questionsFournies[0]?.points) > 0
          ? x.points
          : POINTS_PAR_DIFFICULTE[x.difficulte] || 1,
    }));

    const enregistre = await creerQuizBDD({
      nomQuiz: String(q.nomQuiz || "Évaluation finale").slice(0, 100),
      descriptionQuiz: q.descriptionQuiz || "",
      duree: q.duree,
      seuilReussite: q.seuilReussite,
      difficulte: q.difficulte,
      questions,
      numFormation,
      idFormateur,
      lancerErreur: true,
    });

    return res.json({
      success: true,
      quiz: enregistre,
      questions,
      message: `Quiz final enregistré (${questions.length} questions).`,
      source: VERSION,
    });
  } catch (e) {
    console.error("creerQuizFinalIA:", e);
    return envoyerErreur(res, e);
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const texte =
      req.body?.texte ||
      req.body?.question ||
      req.body?.enonce ||
      "";

    if (!texte.trim()) {
      return res.status(400).json({
        message: "Le texte à améliorer est obligatoire.",
      });
    }

    const langue = detecterLangue(texte);

    const resultat = await appelerIA([
      {
        role: "system",
        content: `Tu es un expert en pédagogie. Améliore cette question en ${LANGUES[langue]}. Corrige la grammaire, clarifie la formulation et conserve le sens. Retourne uniquement la question corrigée.`,
      },
      { role: "user", content: texte },
    ]);

    return res.json({
      success: true,
      texte: resultat.texte,
      question: resultat.texte,
      source: VERSION,
      sourceIA: resultat.source,
    });
  } catch (error) {
    console.error("Erreur ameliorerQuestion:", error);

    return res.status(500).json({
      message: "Erreur amélioration : " + error.message,
    });
  }
};

exports.conseilIA = async (req, res) => {
  try {
    const message =
      req.body?.message ||
      req.body?.question ||
      req.body?.sujet ||
      "";

    if (!message.trim()) {
      return res.status(400).json({
        message: "Veuillez préciser votre demande.",
      });
    }

    const langue = detecterLangue(message);

    const resultat = await appelerIA([
      {
        role: "system",
        content: `Tu es un conseiller pédagogique et informatique de Learning Pro. Réponds en ${LANGUES[langue]}. Donne des conseils pratiques, clairs et adaptés à la demande.`,
      },
      { role: "user", content: message },
    ]);

    return res.json({
      success: true,
      conseil: resultat.texte,
      reponse: resultat.texte,
      source: VERSION,
      sourceIA: resultat.source,
    });
  } catch (error) {
    console.error("Erreur conseilIA:", error);

    return res.status(500).json({
      message: "Erreur conseil IA : " + error.message,
    });
  }
};

exports.debugIA = async (req, res) => {
  return res.json({
    ok: true,
    version: VERSION,
    heureMadagascar: obtenirHeureMadagascar(),
    fournisseurs: {
      groq: Boolean(process.env.GROQ_API_KEY),
      pollinations: true,
      gemini: Boolean(process.env.GEMINI_API_KEY),
    },
    timezone: "UTC+3",
    message: "Service IA opérationnel.",
  });
};

exports.chat = exports.chatIA;
exports.conseil = exports.conseilIA;