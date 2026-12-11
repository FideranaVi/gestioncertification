// backend/controllers/aiController.js
const {
  sequelize,
  Quiz: QuizModel,
  Question: QuestionModel,
  Reponse: ReponseModel,
  Formation: FormationModel,
  Module: ModuleModel,
} = require("../models");

const VERSION = "Learning Pro AI v8.1";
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

const appelerGroq = async (messages, temperature = 0.7) => {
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
        max_tokens: 7000,
      }),
      signal: AbortSignal.timeout(45000),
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

const appelerPollinations = async (messages) => {
  try {
    const prompt = messages
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n\n");

    const url = `https://text.pollinations.ai/${encodeURIComponent(prompt)}`;

    const response = await fetch(url, {
      signal: AbortSignal.timeout(45000),
    });

    if (!response.ok) return null;

    return await response.text();
  } catch (error) {
    console.error("Erreur Pollinations:", error.message);
    return null;
  }
};

const appelerGemini = async (messages) => {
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
            maxOutputTokens: 7000,
          },
        }),
        signal: AbortSignal.timeout(45000),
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

const appelerIA = async (messages, temperature = 0.7) => {
  const groq = await appelerGroq(messages, temperature);
  if (groq) return { texte: groq, source: "Groq" };

  const pollinations = await appelerPollinations(messages);
  if (pollinations) {
    return { texte: pollinations, source: "Pollinations" };
  }

  const gemini = await appelerGemini(messages);
  if (gemini) return { texte: gemini, source: "Gemini" };

  throw new Error(
    "Aucun fournisseur IA disponible. Vérifiez les clés API GROQ_API_KEY et GEMINI_API_KEY."
  );
};

const demanderJSON = async (system, prompt, temperature = 0.7) => {
  const resultat = await appelerIA(
    [
      { role: "system", content: system },
      { role: "user", content: prompt },
    ],
    temperature
  );

  const json = extraireJSON(resultat.texte);

  if (!json) {
    throw new Error("L'IA n'a pas retourné un JSON valide.");
  }

  return { data: json, source: resultat.source };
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
      reponses,
    };
  });
};

// AJOUT - sans enlever ton format : convertit quizFin IA vers format moduleController
// moduleController veut { question, options[4], bonneReponse: index }
// Ton ancien format { enonce, reponses: [{libelle, esCorrect}] } est gardé dans normaliserQuestions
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
      bonneReponse = Number(q.bonneReponse ?? 0) || 0;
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

  // AJOUT : on garde ton ancien champ "contenu", on AJOUTE "texte" / "consigne" / "points"
  // pour que moduleController.nettoyerBlocs ne filtre plus le bloc (avant il voyait texte vide)
  const texteCommun = String(bloc.texte ?? bloc.contenu ?? bloc.description ?? "").trim();

  if (type === "code") {
    return {
      type: "code",
      titre: bloc.titre || `Exemple de code ${index + 1}`,
      langage: bloc.langage || "javascript",
      code: bloc.code || bloc.contenu || "",
      explication: bloc.explication || "",
      // champs ajoutés pour moduleController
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
      ? bloc.options.map((o) => String(typeof o === "string" ? o : o.libelle || "").trim()).filter(Boolean)
      : [];
    return {
      type: "exercice",
      titre: bloc.titre || `Exercice ${index + 1}`,
      consigne: bloc.consigne || bloc.contenu || "",
      solution: bloc.solution || "",
      // champs ajoutés pour moduleController
      contenu: bloc.contenu || bloc.consigne || texteCommun,
      texte: texteCommun,
      code: String(bloc.code || ""),
      langage: String(bloc.langage || ""),
      codeAvant: String(bloc.codeAvant || ""),
      codeApres: String(bloc.codeApres || ""),
      options: options.length >= 2 ? options : ["Option A", "Option B"],
      bonneReponse: String(bloc.bonneReponse ?? bloc.solution ?? options[0] ?? "Option A"),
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
      // champs ajoutés pour moduleController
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
    // champ ajouté pour moduleController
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

  let quizFin = normaliserQuestions(
    contenuSource.quizFin || module.quizFin || module.questions || []
  );

  if (quizFin.length === 0) {
    quizFin = [
      {
        typeQuestion: "choix_multiple",
        enonce: `Quel est l'objectif principal du module « ${titreModule} » ?`,
        points: 1,
        explication: "",
        reponses: [
          {
            libelle: descriptionModule || "Comprendre les notions abordées",
            esCorrect: true,
          },
          {
            libelle: "Ignorer les notions abordées",
            esCorrect: false,
          },
          {
            libelle: "Éviter la pratique",
            esCorrect: false,
          },
        ],
      },
    ];
  }

  // AJOUT : quizFin au format moduleController, en plus de ton format
  const quizFinModule = normaliserQuizFinModule(quizFin);

  const texte = contenuSource.texte || descriptionModule;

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
      quizFinOriginal: quizFin, // ton ancien format gardé
    },
    contenus: Array.isArray(module.contenus) ? module.contenus : [],
  };
};

const normaliserFormation = (formation = {}) => {
  const modules = Array.isArray(formation.modules)
    ? formation.modules.map((m, i) => normaliserModulePourBDD(m, i + 1))
    : [];

  return {
    titre: formation.titre || formation.nomFormation || "Nouvelle formation",
    description: formation.description || "",
    objectifs: Array.isArray(formation.objectifs)
      ? formation.objectifs
      : [],
    niveau: formation.niveau || "Débutant",
    duree: formation.duree || "",
    publie: false, // AJOUT : naît en BROUILLON, l'apprenant ne la voit qu'après Publier
    actif: true,
    modules,
  };
};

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
    {
      "titreModule": "...",
      "descriptionModule": "...",
      "ordre": 1,
      "contenu": {
        "type": "texte",
        "texte": "...",
        "blocs": [
          {"type":"texte","titre":"...","contenu":"...","texte":"..."},
          {"type":"code","titre":"...","langage":"javascript","code":"...","explication":"...","texte":"..."},
          {"type":"exercice","titre":"...","consigne":"...","solution":"..."},
          {"type":"resume","titre":"...","contenu":"...","texte":"...","points":["..."]}
        ],
        "quizFin": [
          {
            "typeQuestion":"choix_multiple",
            "enonce":"...",
            "question":"...",
            "points":1,
            "explication":"...",
            "options":["...","...","...","..."],
            "bonneReponse":0,
            "reponses":[
              {"libelle":"...","esCorrect":true},
              {"libelle":"...","esCorrect":false},
              {"libelle":"...","esCorrect":false},
              {"libelle":"...","esCorrect":false}
            ]
          }
        ]
      }
    }
  ]
}

Règles :
- Crée des contenus pédagogiques réels, détaillés et utiles.
- Chaque module doit comporter au moins trois blocs pédagogiques.
- Chaque module doit avoir au moins trois questions dans quizFin.
- Chaque question quizFin a EXACTEMENT 4 options / 4 reponses.
- Les exemples et exercices doivent correspondre au sujet.
- N'invente pas de liens de téléchargement.
- N'utilise pas de modèle Leçon séparé.
- La structure est Formation → Modules → Quiz final → Certificat.
`;

const systemeModule = (langue) => `
Tu es un formateur professionnel et ingénieur pédagogique de Learning Pro.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide, sans markdown.

Structure :
{
  "titreModule":"...",
  "descriptionModule":"...",
  "ordre":1,
  "contenu":{
    "type":"texte",
    "texte":"...",
    "blocs":[
      {"type":"texte","titre":"Introduction","contenu":"...","texte":"..."},
      {"type":"texte","titre":"Développement","contenu":"...","texte":"..."},
      {"type":"code","titre":"Exemple pratique","langage":"javascript","code":"...","explication":"..."},
      {"type":"exercice","titre":"Mise en pratique","consigne":"...","solution":"..."},
      {"type":"resume","titre":"À retenir","contenu":"...","texte":"...","points":["..."]}
    ],
    "quizFin":[
      {
        "typeQuestion":"choix_multiple",
        "enonce":"...",
        "question":"...",
        "points":1,
        "explication":"...",
        "options":["...","...","...","..."],
        "bonneReponse":0,
        "reponses":[
          {"libelle":"...","esCorrect":true},
          {"libelle":"...","esCorrect":false},
          {"libelle":"...","esCorrect":false},
          {"libelle":"...","esCorrect":false}
        ]
      }
    ]
  }
}

Règles :
- Fournis un véritable cours, pas seulement une liste de ressources.
- Développe les notions avec des explications compréhensibles.
- Ajoute des exemples concrets et des exercices corrigés.
- Prévois au moins trois blocs pédagogiques et trois questions.
- Chaque question quizFin a EXACTEMENT 4 options.
- Ne crée pas de table Leçon séparée.
`;

const systemeQuiz = (langue) => `
Tu es un expert en conception d'évaluations pédagogiques.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide :

{
  "nomQuiz":"...",
  "descriptionQuiz":"...",
  "duree":20,
  "seuilReussite":70,
  "questions":[
    {
      "typeQuestion":"choix_multiple",
      "enonce":"...",
      "points":1,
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
`;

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

const completerContenus = (module) => {
  const titre = module.titreModule || module.titre || "Cours";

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

const creerQuizBDD = async ({
  questions,
  nomQuiz,
  descriptionQuiz,
  duree,
  seuilReussite,
  codeModule,
  numFormation,
  idFormateur,
}) => {
  if (!idFormateur || (!codeModule && !numFormation)) return null;

  if (!Array.isArray(questions) || questions.length === 0) return null;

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
    };
  } catch (error) {
    await transaction.rollback();
    console.error("Erreur création quiz BDD:", error.message);
    return null;
  }
};

const detecterAction = (message = "") => {
  const t = message.toLowerCase();

  if (/^(salut|bonjour|bonsoir|hello|hi|hey|salama|manao ahoana)\b/.test(t)) {
    return "salutation";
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

// AJOUT - sans enlever quoi que ce soit : récupère idFormateur depuis les 2 formats de token
const getIdFormateur = (req) =>
  req.utilisateur?.idUtilisateur ||
  req.utilisateur?.id ||
  req.user?.idUtilisateur ||
  req.user?.id ||
  req.body?.idFormateur ||
  null;

// AJOUT - C'EST LA FONCTION QUI MANQUAIT : crée Formation + Modules en BDD, en une transaction
// Avant : aiController retournait juste un JSON, le frontend devait créer formation puis modules séparément -> modules perdus
// Après : cette fonction crée les 2, avec le même idFormateur, donc Publier marchera après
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

    const numFormation = formationCreee.numFormation ?? formationCreee.id ?? formationCreee.numformation;
    const modulesCrees = [];
    const modulesEnEchec = [];

    for (let i = 0; i < formationNormalisee.modules.length; i++) {
      const m = formationNormalisee.modules[i];
      try {
        const cree = await ModuleModel.create(
          {
            titreModule: m.titreModule,
            descriptionModule: m.descriptionModule,
            ordre: m.ordre,
            numFormation,
            idFormateur, // CRITIQUE : même propriétaire que la formation, sinon Publier / moduleController rejette en 403
            contenu: JSON.stringify(m.contenu),
          },
          { transaction }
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
    const action = detecterAction(message);

    if (action === "salutation") {
      const salutation = obtenirSalutation();

      const messages = {
        fr: `${salutation} ! Je suis l'assistant IA de Learning Pro. Je peux vous aider à créer des formations, des modules pédagogiques, des quiz et à améliorer vos contenus. Que souhaitez-vous faire ?`,
        en: `${salutation}! I am the Learning Pro AI assistant. I can help you create training courses, modules, quizzes and improve your educational content. How can I help you?`,
        mg: `${salutation} ! Izaho no mpanampy AI an'ny Learning Pro. Afaka manampy anao hamorona fiofanana, modules ary quiz aho. Inona no azoko anampiana anao?`,
        es: `${salutation}. Soy el asistente de Learning Pro. Puedo ayudarte a crear cursos, módulos y cuestionarios.`,
        pt: `${salutation}! Sou o assistente do Learning Pro. Posso ajudar a criar formações, módulos e questionários.`,
        de: `${salutation}! Ich bin der Learning-Pro-Assistent. Ich kann Kurse, Module und Tests erstellen.`,
      };

      return res.json(
        reponseChat(messages[langue] || messages.fr, "salutation")
      );
    }

    if (action === "creer_formation") {
      const resultat = await demanderJSON(
        systemeFormation(langueComplete),
        `Crée une formation complète à partir de cette demande : ${message}`
      );

      const formation = normaliserFormation(resultat.data);

      // MODIFIÉ - sans enlever le retour JSON : si le frontend demande la création directe,
      // on crée VRAIMENT Formation + Modules en BDD, pas seulement un JSON
      const demanderCreation =
        req.body?.creerDirectement === true ||
        req.body?.creeDirectement === true ||
        req.body?.creerEnBDD === true;

      if (demanderCreation) {
        const cree = await creerFormationCompleteBDD(formation, getIdFormateur(req));
        return res.json(
          reponseChat(
            `Formation créée avec ${cree.modulesCrees.length} module(s). Elle est en brouillon, publie-la pour que les apprenants la voient.${cree.modulesEnEchec.length ? ` ${cree.modulesEnEchec.length} module(s) en échec : ` + cree.modulesEnEchec.map((m) => m.titre + " -> " + m.erreur).join(" | ") : ""}`,
            "creer_formation",
            {
              formation: cree.formation,
              modulesCrees: cree.modulesCrees.length,
              modulesEnEchec: cree.modulesEnEchec,
              sourceIA: resultat.source,
            }
          )
        );
      }

      return res.json(
        reponseChat(
          `Voici une proposition de formation complète : ${formation.titre}. Elle contient ${formation.modules.length} module(s) avec leurs contenus pédagogiques et leurs quiz. Vous pouvez maintenant l'utiliser dans Learning Pro.`,
          "creer_formation",
          {
            formation,
            sourceIA: resultat.source,
          }
        )
      );
    }

    if (action === "creer_module") {
      const resultat = await demanderJSON(
        systemeModule(langueComplete),
        `Crée un module pédagogique complet à partir de cette demande : ${message}`
      );

      const module = completerContenus(
        normaliserModulePourBDD(resultat.data, 1)
      );

      return res.json(
        reponseChat(
          `Voici le module « ${module.titreModule} ». Il comprend un cours structuré, des exemples, un exercice et un quiz de fin.`,
          "creer_module",
          {
            module,
            sourceIA: resultat.source,
          }
        )
      );
    }

    if (action === "generer_quiz") {
      const resultat = await demanderJSON(
        systemeQuiz(langueComplete),
        `Crée un quiz adapté à cette demande : ${message}`
      );

      const questions = normaliserQuestions(resultat.data.questions || []);

      const quiz = {
        nomQuiz: resultat.data.nomQuiz || "Quiz généré par IA",
        descriptionQuiz: resultat.data.descriptionQuiz || "",
        duree: Number(resultat.data.duree) || 20,
        seuilReussite: Number(resultat.data.seuilReussite) || 70,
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
          idFormateur: req.user?.idUtilisateur,
        });
      }

      return res.json(
        reponseChat(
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
        )
      );
    }

    if (action === "ameliorer") {
      const resultat = await appelerIA([
        {
          role: "system",
          content: `Tu es un expert en pédagogie et en rédaction. Améliore le texte demandé en ${langueComplete}. Conserve son sens, corrige les erreurs et rends-le clair et professionnel. Retourne uniquement le texte amélioré.`,
        },
        { role: "user", content: message },
      ]);

      return res.json(
        reponseChat(resultat.texte, "ameliorer", {
          sourceIA: resultat.source,
        })
      );
    }

    if (action === "conseil") {
      const resultat = await appelerIA([
        {
          role: "system",
          content: `Tu es un conseiller pédagogique expert de Learning Pro. Donne des conseils pratiques, précis et structurés en ${langueComplete}.`,
        },
        { role: "user", content: message },
      ]);

      return res.json(
        reponseChat(resultat.texte, "conseil", {
          sourceIA: resultat.source,
        })
      );
    }

    if (action === "idee") {
      const resultat = await appelerIA([
        {
          role: "system",
          content: `Tu es un expert en ingénierie de formation. Propose des idées pertinentes, réalisables et structurées en ${langueComplete}.`,
        },
        { role: "user", content: message },
      ]);

      return res.json(
        reponseChat(resultat.texte, "idee", {
          sourceIA: resultat.source,
        })
      );
    }

    if (action === "expliquer") {
      const resultat = await appelerIA([
        {
          role: "system",
          content: `Tu es un enseignant expert. Explique clairement le sujet demandé en ${langueComplete}, avec des exemples simples et adaptés au niveau de l'apprenant.`,
        },
        { role: "user", content: message },
      ]);

      return res.json(
        reponseChat(resultat.texte, "expliquer", {
          sourceIA: resultat.source,
        })
      );
    }

    const resultat = await appelerIA([
      {
        role: "system",
        content: `Tu es l'assistant intelligent de Learning Pro, une plateforme de gestion de formations, modules, évaluations et certifications. Réponds naturellement, utilement et exclusivement en ${langueComplete}. Tu peux discuter de pédagogie, de développement informatique, de formation et d'évaluation. Si l'utilisateur demande une création précise, propose-lui de demander explicitement une formation, un module ou un quiz.`,
      },
      { role: "user", content: message },
    ]);

    return res.json(
      reponseChat(resultat.texte, "discuter", {
        sourceIA: resultat.source,
      })
    );
  } catch (error) {
    console.error("Erreur chat IA:", error);

    return res.status(500).json({
      message: "Erreur chat IA : " + error.message,
    });
  }
};

exports.generateQuiz = async (req, res) => {
  try {
    const langue = detecterLangue(
      req.body?.description || req.body?.sujet || req.body?.nomQuiz || ""
    );

    const prompt = `
Sujet : ${req.body?.sujet || req.body?.nomQuiz || "Formation générale"}
Description : ${req.body?.description || ""}
Nombre de questions : ${Number(req.body?.nombreQuestions) || 10}
Type : ${req.body?.typeQuiz || "choix_multiple"}
Niveau : ${req.body?.niveau || "Intermédiaire"}
`;

    const resultat = await demanderJSON(
      systemeQuiz(LANGUES[langue]),
      prompt
    );

    const questions = normaliserQuestions(resultat.data.questions || []);

    const quiz = {
      nomQuiz: resultat.data.nomQuiz || req.body?.nomQuiz || "Quiz IA",
      descriptionQuiz: resultat.data.descriptionQuiz || "",
      duree: Number(req.body?.duree || resultat.data.duree) || 20,
      seuilReussite:
        Number(req.body?.seuilReussite || resultat.data.seuilReussite) || 70,
    };

    let quizBDD = null;

    if (req.body?.creerDirectement === true) {
      quizBDD = await creerQuizBDD({
        ...quiz,
        questions,
        codeModule: req.body?.codeModule,
        numFormation: req.body?.numFormation,
        idFormateur: req.user?.idUtilisateur,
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
      prompt
    );

    const formation = normaliserFormation(resultat.data);

    // MODIFIÉ - sans enlever le retour JSON : si creerDirectement, crée Formation + Modules en BDD
    if (req.body?.creerDirectement === true || req.body?.creeDirectement === true || req.body?.creerEnBDD === true) {
      const cree = await creerFormationCompleteBDD(formation, getIdFormateur(req));
      return res.json({
        success: true,
        formation: cree.formation,
        modulesCrees: cree.modulesCrees.length,
        modulesEnEchec: cree.modulesEnEchec,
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

    const prompt = `
Demande : ${req.body?.prompt || ""}
Titre : ${req.body?.titre || req.body?.titreModule || ""}
Description : ${req.body?.description || req.body?.descriptionModule || ""}
Ordre : ${Number(req.body?.ordre) || 1}
Formation : ${req.body?.formation || ""}
Niveau : ${req.body?.niveau || "Débutant"}
`;

    const resultat = await demanderJSON(
      systemeModule(LANGUES[langue]),
      prompt
    );

    const module = completerContenus(
      normaliserModulePourBDD(resultat.data, 1)
    );

    return res.json({
      success: true,
      module,
      action: "creer_module",
      source: VERSION,
      sourceIA: resultat.source,
    });
  } catch (error) {
    console.error("Erreur generateModule:", error);

    return res.status(500).json({
      message: "Erreur génération module : " + error.message,
    });
  }
};

// AJOUT - nouvel export, ne remplace rien : le frontend appelle celui-ci pour créer Formation + Modules d'un coup
exports.creerFormationIA = async (req, res) => {
  try {
    const formation = normaliserFormation(req.body?.formation || req.body || {});
    const cree = await creerFormationCompleteBDD(formation, getIdFormateur(req));
    return res.json({
      success: true,
      formation: cree.formation,
      modulesCrees: cree.modulesCrees.length,
      modulesEnEchec: cree.modulesEnEchec,
      message: `Formation créée avec ${cree.modulesCrees.length} module(s). Publie-la pour que les apprenants la voient.`,
    });
  } catch (e) {
    console.error("creerFormationIA:", e);
    return res.status(500).json({ message: e.message });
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