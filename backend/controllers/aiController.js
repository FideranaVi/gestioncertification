
const GROQ_KEY = process.env.GROQ_API_KEY;
const GEMINI_KEY = process.env.GEMINI_API_KEY;

const {
  sequelize,
  Formation: FormationModel,
  Module: ModuleModel,
  Quiz: QuizModel,
  Question: QuestionModel,
  Reponse: ReponseModel
} = require("../models");

const VERSION = "Learning Pro AI v8.0 - Complete Pedagogical Generator";

const LANG_LABEL = {
  fr: "FRANÇAIS",
  en: "ENGLISH",
  mg: "MALAGASY (teny gasy tsotra sy mazava)",
  es: "ESPAÑOL",
  pt: "PORTUGUÊS",
  de: "DEUTSCH"
};

const GREETINGS = {
  fr: {
    matin: "Bonjour",
    apresMidi: "Bon après-midi",
    soir: "Bonsoir",
    nuit: "Bonne nuit"
  },
  en: {
    matin: "Good morning",
    apresMidi: "Good afternoon",
    soir: "Good evening",
    nuit: "Good night"
  },
  mg: {
    matin: "Salama maraina",
    apresMidi: "Salama tolakandro",
    soir: "Salama hariva",
    nuit: "Salama alina"
  },
  es: {
    matin: "Buenos días",
    apresMidi: "Buenas tardes",
    soir: "Buenas noches",
    nuit: "Buenas noches"
  },
  pt: {
    matin: "Bom dia",
    apresMidi: "Boa tarde",
    soir: "Boa noite",
    nuit: "Boa noite"
  },
  de: {
    matin: "Guten Morgen",
    apresMidi: "Guten Tag",
    soir: "Guten Abend",
    nuit: "Gute Nacht"
  }
};

function detecterLangue(message) {
  const m = String(message || "").toLowerCase();

  if (/parle.*anglais|speak.*english|in english|en anglais/.test(m)) return "en";
  if (/parle.*fran|in french|en fran/.test(m)) return "fr";
  if (/malagasy|teny gasy|salama|manao ahoana|azafady|mamorona|inona|ahoana/.test(m)) return "mg";
  if (/parle.*espagnol|speak.*spanish|en espa|hola|crear|cuestionario/.test(m)) return "es";
  if (/parle.*portugais|in portuguese|ola|criar|questionario/.test(m)) return "pt";
  if (/parle.*allemand|in german|hallo|erstelle|guten tag/.test(m)) return "de";

  if (/\b(hello|hi|please|create|make|give me|what is|how to|can you|lesson)\b/.test(m)) return "en";

  return "fr";
}

function getHeureMadagascar() {
  return Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Antananarivo",
      hour: "2-digit",
      hourCycle: "h23"
    }).format(new Date())
  );
}

function getSalutation(lang = "fr") {
  const h = getHeureMadagascar();
  const g = GREETINGS[lang] || GREETINGS.fr;

  if (h >= 5 && h < 12) return g.matin;
  if (h >= 12 && h < 18) return g.apresMidi;
  if (h >= 18 && h < 22) return g.soir;

  return g.nuit;
}

function getMomentLabel(lang = "fr") {
  const h = getHeureMadagascar();

  if (lang === "en") {
    return h < 12 ? "this morning" : h < 18 ? "this afternoon" : h < 22 ? "this evening" : "tonight";
  }

  if (lang === "mg") {
    return h < 12 ? "maraina" : h < 18 ? "tolakandro" : h < 22 ? "hariva" : "alina";
  }

  return h < 12 ? "ce matin" : h < 18 ? "cet après-midi" : h < 22 ? "ce soir" : "cette nuit";
}

function normaliserTexte(value, fallback = "") {
  if (typeof value === "string") return value.trim();
  if (value === null || value === undefined) return fallback;
  return String(value).trim();
}

function couper(texte, limite = 250) {
  const t = normaliserTexte(texte);

  if (t.length <= limite) return t;

  const coupe = t.slice(0, limite - 3);
  const espace = coupe.lastIndexOf(" ");

  return (espace > limite * 0.6 ? coupe.slice(0, espace) : coupe) + "...";
}

function veutCreationDirecte(message, creerDirectForce) {
  if (
    creerDirectForce === true ||
    creerDirectForce === "true" ||
    creerDirectForce === 1
  ) {
    return true;
  }

  const m = String(message || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  return /cree directement|creer directement|cree le quiz|cree-le|cree tout de suite|mets en ligne|publie le|publie-le|cree sans demander|vas-y cree|oui cree|oui, cree|ok cree|directement|juste cree/.test(m);
}

function genererLienReel(type, sujet, titre) {
  const recherche = encodeURIComponent(`${sujet} ${titre}`.slice(0, 100));
  const s = `${sujet} ${titre}`.toLowerCase();

  if (type === "video") {
    return `https://www.youtube.com/results?search_query=${recherche}`;
  }

  if (s.includes("python")) return "https://docs.python.org/3/";
  if (/javascript|react|html|css|web/.test(s)) return "https://developer.mozilla.org/fr/docs/Web";
  if (s.includes("java") && !s.includes("javascript")) return "https://docs.oracle.com/javase/tutorial/";
  if (/sql|mysql|base de donn/.test(s)) return "https://www.w3schools.com/sql/";
  if (s.includes("php")) return "https://www.php.net/manual/fr/";
  if (/node|express/.test(s)) return "https://nodejs.org/docs/latest/api/";
  if (/excel|bureautique/.test(s)) return "https://support.microsoft.com/fr-fr/excel";
  if (/anglais|english/.test(s)) return "https://www.bbc.co.uk/learningenglish/";
  if (/cyber|securite informatique|sécurité informatique/.test(s)) return "https://www.cybermalveillance.gouv.fr/";
  if (/comptab|gestion/.test(s)) return "https://www.economie.gouv.fr/entreprises";

  if (type === "pdf") {
    return `https://www.google.com/search?q=${recherche}+filetype%3Apdf`;
  }

  return `https://www.google.com/search?q=${recherche}`;
}

async function appelerGroq(prompt) {
  if (!GROQ_KEY) throw new Error("Clé GROQ_API_KEY absente");

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_KEY}`
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.65,
      max_tokens: 8000
    })
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(`Groq ${res.status}: ${data?.error?.message || "Erreur API"}`);
  }

  const texte = data?.choices?.[0]?.message?.content || "";

  if (!texte.trim()) throw new Error("Réponse Groq vide");

  return texte;
}

async function appelerPollinations(prompt) {
  const res = await fetch("https://text.pollinations.ai/openai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 8000
    })
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(`Pollinations ${res.status}`);
  }

  const texte = data?.choices?.[0]?.message?.content || "";

  if (!texte.trim()) throw new Error("Réponse Pollinations vide");

  return texte;
}

async function appelerGemini(prompt) {
  if (!GEMINI_KEY) throw new Error("Clé GEMINI_API_KEY absente");

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_KEY}`;

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.65,
        maxOutputTokens: 8000
      }
    })
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data.error) {
    throw new Error(data?.error?.message || `Gemini ${res.status}`);
  }

  const texte = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";

  if (!texte.trim()) throw new Error("Réponse Gemini vide");

  return texte;
}

async function appelerIA(prompt) {
  const erreurs = [];

  try {
    return await appelerGroq(prompt);
  } catch (e) {
    erreurs.push(`Groq: ${e.message}`);
  }

  try {
    return await appelerPollinations(prompt);
  } catch (e) {
    erreurs.push(`Pollinations: ${e.message}`);
  }

  try {
    return await appelerGemini(prompt);
  } catch (e) {
    erreurs.push(`Gemini: ${e.message}`);
  }

  throw new Error(`Tous les fournisseurs IA ont échoué. ${erreurs.join(" | ")}`);
}

function extraireJSON(texte) {
  const propre = String(texte || "")
    .replace(/```json/gi, "")
    .replace(/```javascript/gi, "")
    .replace(/```/g, "")
    .trim();

  try {
    return JSON.parse(propre);
  } catch {}

  for (let start = 0; start < propre.length; start++) {
    const premier = propre[start];

    if (premier !== "{" && premier !== "[") continue;

    const ouvrant = premier;
    const fermant = premier === "{" ? "}" : "]";
    let profondeur = 0;
    let dansChaine = false;
    let echappe = false;

    for (let i = start; i < propre.length; i++) {
      const c = propre[i];

      if (dansChaine) {
        if (echappe) {
          echappe = false;
        } else if (c === "\\") {
          echappe = true;
        } else if (c === '"') {
          dansChaine = false;
        }

        continue;
      }

      if (c === '"') {
        dansChaine = true;
        continue;
      }

      if (c === ouvrant) profondeur++;

      if (c === fermant) {
        profondeur--;

        if (profondeur === 0) {
          try {
            return JSON.parse(propre.slice(start, i + 1));
          } catch {
            break;
          }
        }
      }
    }
  }

  throw new Error("L'IA n'a pas retourné un JSON valide. Réessaie.");
}

function detecterIntention(message) {
  const m = String(message || "").toLowerCase();

  if (
    /conseil|advice|tips|torohevitra|consejo|que penses|what do you think|c'est bien|est-ce que ma|est ce que ma|améliorer ma formation|ameliorer ma|comment améliorer|how to improve|avis|évalue|evalue/.test(m)
  ) {
    return "conseil";
  }

  if (/quiz|question|qcm|évaluation|evaluation|examen|test/.test(m)) {
    return "generer_quiz";
  }

  if (/module|leçon|lecon|chapitre|pdf|vidéo|video|link|lien/.test(m)) {
    return "creer_module";
  }

  if (/formation|cours|programme|prépare|prepare|crée une|cree une|create a course/.test(m)) {
    return "creer_formation";
  }

  if (/amélior|amelior|corrige|reformule|improve|rewrite/.test(m)) {
    return "ameliorer";
  }

  if (/idée|idee|suggère|suggere|propose|inspiration|idea/.test(m)) {
    return "idee";
  }

  if (/parle|explique|c'est quoi|cest quoi|apprends|apprend|what is|explain/.test(m)) {
    return "expliquer";
  }

  if (/bonjour|salut|hello|salama|hola|coucou|yo/.test(m)) {
    return "salutation";
  }

  return "discuter";
}

function extraireNombreModules(message, defaut = 3) {
  const match = String(message || "").match(/(\d+)\s*(module|modules|chapitre|chapitres)/i);

  if (match) {
    return Math.min(Math.max(parseInt(match[1], 10), 1), 10);
  }

  return defaut;
}

function extraireNombreQuestions(message, defaut = 5) {
  const match =
    String(message || "").match(/(\d+)\s*(question|questions|qcm)/i) ||
    String(message || "").match(/quiz de (\d+)/i);

  if (match) {
    return Math.min(Math.max(parseInt(match[1], 10), 1), 10);
  }

  return defaut;
}

function extraireSujet(message) {
  let s = String(message || "");

  s = s
    .replace(/prepare (une |un )?/i, "")
    .replace(/crée (une |un )?/i, "")
    .replace(/cree (une |un )?/i, "")
    .replace(/donne[- ]moi (une )?/i, "")
    .replace(/une idée de /i, "")
    .replace(/une idee de /i, "")
    .replace(/formation (sur |de |en )?/i, "")
    .replace(/module (sur |de |en )?/i, "")
    .replace(/quiz (de \d+ questions )?(sur |de |en )?/i, "")
    .replace(/qui contient.*$/i, "")
    .replace(/avec \d+.*$/i, "")
    .replace(/ma description.*$/i, "")
    .replace(/parle moi de /i, "")
    .replace(/explique( moi)? /i, "")
    .replace(/conseil(s)? (pour|sur|pour ma|pour mon) /i, "")
    .replace(/donne moi (un |des )?conseil(s)? /i, "")
    .trim();

  s = s.replace(/^["'«]+|["'».?]+$/g, "").trim();

  return s.length >= 2 ? s.slice(0, 150) : "";
}

function extraireTexteAAmeliorer(message) {
  const match =
    String(message || "").match(/amélior\w* (ma |mon |la )?description (de formation )?(de |sur |:)?\s*(.+)/i) ||
    String(message || "").match(/amélior\w*.*?:\s*(.+)/i) ||
    String(message || "").match(/:\s*(.+)/);

  if (match && match[match.length - 1] && match[match.length - 1].length > 3) {
    return match[match.length - 1].trim();
  }

  return message;
}

function normaliserQuestions(brut) {
  const liste = Array.isArray(brut)
    ? brut
    : brut?.questions || brut?.quiz || [];

  return liste.filter(Boolean).map((q, i) => {
    const type = q.typeQuestion === "vrai_faux" ? "vrai_faux" : "choix_multiple";

    let reponses = Array.isArray(q.reponses) ? q.reponses : [];

    if (!reponses.length && Array.isArray(q.options)) {
      reponses = q.options.map(o => ({
        libelle: typeof o === "string" ? o : o.libelle || o.texte || "",
        esCorrect: !!o.esCorrect || !!o.correct || !!o.estCorrecte
      }));
    }

    reponses = reponses
      .filter(r => r && (r.libelle || r.texte))
      .map(r => ({
        libelle: couper(r.libelle || r.texte, 300),
        esCorrect: !!r.esCorrect || !!r.correct || !!r.estCorrecte
      }));

    if (type === "vrai_faux") {
      const vrai = reponses.find(r => /^vrai|true$/i.test(r.libelle));
      const faux = reponses.find(r => /^faux|false$/i.test(r.libelle));

      reponses = [
        { libelle: "Vrai", esCorrect: !!vrai?.esCorrect },
        { libelle: "Faux", esCorrect: !!faux?.esCorrect }
      ];
    } else {
      reponses = reponses.slice(0, 4);

      while (reponses.length < 4) {
        reponses.push({
          libelle: `Option ${reponses.length + 1}`,
          esCorrect: false
        });
      }
    }

    if (!reponses.some(r => r.esCorrect) && reponses.length) {
      reponses[0].esCorrect = true;
    }

    if (reponses.filter(r => r.esCorrect).length > 1) {
      let premiere = true;

      reponses = reponses.map(r => {
        if (!r.esCorrect) return r;

        if (premiere) {
          premiere = false;
          return r;
        }

        return { ...r, esCorrect: false };
      });
    }

    return {
      typeQuestion: type,
      enonce: couper(q.enonce || q.question || `Question ${i + 1}`, 500),
      points: Math.max(1, Number(q.points) || 1),
      explication: couper(q.explication || q.explanation || "Bonne réponse à retenir.", 500),
      reponses
    };
  }).filter(q => q.enonce && q.reponses.length >= 2);
}

function normaliserBloc(bloc, index) {
  if (typeof bloc === "string") {
    return {
      type: "texte",
      titre: `Partie ${index + 1}`,
      contenu: bloc
    };
  }

  const typeBrut = normaliserTexte(bloc?.type, "texte").toLowerCase();
  const types = ["texte", "code", "exercice", "resume"];
  const type = types.includes(typeBrut) ? typeBrut : "texte";

  return {
    type,
    titre: couper(bloc?.titre || bloc?.title || `Partie ${index + 1}`, 150),
    contenu: normaliserTexte(
      bloc?.contenu || bloc?.texte || bloc?.description || bloc?.enonce,
      ""
    ),
    langage: normaliserTexte(bloc?.langage || bloc?.language, "text"),
    solution: normaliserTexte(bloc?.solution || bloc?.correction, ""),
    consigne: normaliserTexte(bloc?.consigne, "")
  };
}

function normaliserContenuModule(brut, sujet) {
  if (typeof brut === "string") {
    try {
      brut = JSON.parse(brut);
    } catch {
      brut = { type: "texte", texte: brut };
    }
  }

  if (Array.isArray(brut)) {
    brut = {
      type: "texte",
      texte: "",
      blocs: brut
    };
  }

  const contenu = brut && typeof brut === "object" ? brut : {};

  const blocsBruts = Array.isArray(contenu.blocs) ? contenu.blocs : [];

  let blocs = blocsBruts
    .map(normaliserBloc)
    .filter(b => b.contenu || b.consigne || b.solution);

  if (!blocs.length && contenu.texte) {
    blocs = [{
      type: "texte",
      titre: "Cours",
      contenu: normaliserTexte(contenu.texte)
    }];
  }

  if (!blocs.length) {
    blocs = [{
      type: "texte",
      titre: "Introduction",
      contenu: `Introduction au sujet ${sujet}. Ce module présente les notions essentielles, les concepts fondamentaux et leur utilisation pratique.`
    }];
  }

  const quizBrut = Array.isArray(contenu.quizFin)
    ? contenu.quizFin
    : Array.isArray(contenu.questions)
      ? contenu.questions
      : [];

  const quizFin = normaliserQuestions(quizBrut);

  return {
    type: "texte",
    texte: normaliserTexte(contenu.texte, `Cours pédagogique sur ${sujet}`),
    blocs,
    quizFin
  };
}

function normaliserModulePourBDD(m, index, sujet) {
  const titreModule = couper(
    m?.titreModule || m?.titre || m?.nomModule || m?.nom || `Module ${index + 1}`,
    150
  );

  const descriptionModule = couper(
    m?.descriptionModule || m?.description || m?.resume || `Module consacré à ${sujet}.`,
    250
  );

  const ordre = Number(m?.ordre ?? m?.ordreModule ?? index + 1) || index + 1;

  let contenuBrut = m?.contenu;

  if (!contenuBrut && (m?.blocs || m?.quizFin || m?.texte)) {
    contenuBrut = {
      type: "texte",
      texte: m.texte || "",
      blocs: m.blocs || [],
      quizFin: m.quizFin || []
    };
  }

  const contenu = normaliserContenuModule(contenuBrut, titreModule);

  const contenus = Array.isArray(m?.contenus)
    ? m.contenus.map(c => {
        const type = String(c?.type || "link").toLowerCase();
        const typeNormalise = type === "lien" ? "link" : type === "vidéo" ? "video" : type;

        return {
          type: ["pdf", "video", "link"].includes(typeNormalise) ? typeNormalise : "link",
          titre: couper(c?.titre || `Ressource ${titreModule}`, 100),
          description: couper(c?.description || `Ressource complémentaire sur ${titreModule}.`, 250),
          lienSuggere: normaliserTexte(c?.lienSuggere || c?.lien || c?.url) || genererLienReel(typeNormalise, sujet, titreModule)
        };
      })
    : [];

  return {
    titreModule,
    descriptionModule,
    ordre,
    contenu,
    titre: titreModule,
    description: descriptionModule,
    ordreModule: ordre,
    contenus
  };
}

function normaliserModulesPourBDD(modules, sujet) {
  if (!Array.isArray(modules)) return [];

  return modules.map((m, i) => normaliserModulePourBDD(m, i, sujet));
}

function construirePromptFormation(message, sujet, nbModules, lang) {
  return `Tu es Learning Pro AI, expert en ingénierie pédagogique et création de formations professionnelles.

Demande du formateur : "${message}"
Sujet : "${sujet}"
Langue obligatoire : ${LANG_LABEL[lang] || LANG_LABEL.fr}
Nombre exact de modules : ${nbModules}.

Crée une formation complète, cohérente, progressive et réellement enseignable.
Ne produis pas une simple liste de liens ou de ressources. Chaque module doit contenir un véritable cours structuré.

Réponds UNIQUEMENT en JSON valide, sans Markdown.

Structure obligatoire :
{
  "titre": "Titre clair de la formation",
  "description": "Description courte et professionnelle",
  "objectifs": ["Objectif mesurable 1", "Objectif 2", "Objectif 3", "Objectif 4"],
  "niveau": "Débutant, intermédiaire ou avancé",
  "duree": "Durée estimée",
  "modules": [
    {
      "titreModule": "Titre du module",
      "descriptionModule": "Description courte",
      "ordre": 1,
      "contenu": {
        "type": "texte",
        "texte": "Présentation générale du module",
        "blocs": [
          {
            "type": "texte",
            "titre": "Introduction",
            "contenu": "Explication pédagogique détaillée, claire et progressive. Définir les termes importants et expliquer les concepts."
          },
          {
            "type": "texte",
            "titre": "Notions fondamentales",
            "contenu": "Cours détaillé avec des explications concrètes et des exemples."
          },
          {
            "type": "code",
            "titre": "Exemple pratique",
            "langage": "javascript",
            "contenu": "Exemple de code pertinent et exécutable si le sujet est informatique."
          },
          {
            "type": "exercice",
            "titre": "Exercice pratique",
            "consigne": "Travail concret à réaliser par l'apprenant.",
            "contenu": "Données ou indications utiles.",
            "solution": "Correction expliquée."
          },
          {
            "type": "resume",
            "titre": "À retenir",
            "contenu": "Synthèse des notions essentielles."
          }
        ],
        "quizFin": [
          {
            "typeQuestion": "choix_multiple",
            "enonce": "Question précise sur le cours",
            "points": 1,
            "explication": "Explication de la bonne réponse",
            "reponses": [
              {"libelle": "Réponse A", "esCorrect": true},
              {"libelle": "Réponse B", "esCorrect": false},
              {"libelle": "Réponse C", "esCorrect": false},
              {"libelle": "Réponse D", "esCorrect": false}
            ]
          }
        ]
      },
      "contenus": [
        {"type": "pdf", "titre": "Ressource documentaire", "description": "Documentation complémentaire", "lienSuggere": "URL"},
        {"type": "video", "titre": "Vidéo pédagogique", "description": "Vidéo de démonstration", "lienSuggere": "URL"},
        {"type": "link", "titre": "Documentation officielle", "description": "Documentation utile", "lienSuggere": "URL"}
      ]
    }
  ]
}

RÈGLES PÉDAGOGIQUES :
- Génère exactement ${nbModules} modules.
- Organise les modules du niveau débutant vers les notions avancées.
- Chaque module doit enseigner une partie différente du sujet.
- Chaque module doit contenir au minimum 4 blocs pédagogiques : explication, notions ou exemple, exercice et résumé.
- Le contenu doit être suffisamment détaillé pour apprendre sans devoir chercher immédiatement un autre cours.
- Les exemples doivent être cohérents avec le sujet.
- Pour un sujet informatique, fournis du code correct et pertinent.
- Pour les autres sujets, remplace l'exemple de code par une étude de cas, une démonstration ou une méthode pratique, en utilisant un bloc de type texte.
- Chaque module doit avoir 3 à 5 questions dans quizFin, avec des réponses et une seule bonne réponse par question.
- Mélange les questions à choix multiple et vrai/faux.
- Les questions doivent porter sur le contenu réellement expliqué.
- Ne donne pas les mêmes questions dans tous les modules.
- Les ressources externes sont complémentaires : elles ne remplacent jamais le cours.
- Ne crée pas de table Lecon.
- Respecte exactement les noms de propriétés du JSON.`;
}

async function specialisteFormation(message, sujet, nbModules, lang) {
  const prompt = construirePromptFormation(message, sujet, nbModules, lang);
  const texte = await appelerIA(prompt);
  const formation = extraireJSON(texte);

  formation.titre = couper(
    formation.titre || `Formation ${sujet}`,
    100
  );

  formation.description = couper(
    formation.description || `Formation complète pour apprendre ${sujet}.`,
    250
  );

  formation.objectifs = Array.isArray(formation.objectifs)
    ? formation.objectifs.map(o => couper(o, 250)).slice(0, 8)
    : [`Comprendre ${sujet}`, `Appliquer les notions de ${sujet}`];

  formation.modules = normaliserModulesPourBDD(
    formation.modules || [],
    sujet
  );

  while (formation.modules.length < nbModules) {
    const index = formation.modules.length;

    formation.modules.push(normaliserModulePourBDD({
      titreModule: `Module ${index + 1} : ${sujet}`,
      descriptionModule: `Découverte et application des notions de ${sujet}.`,
      ordre: index + 1,
      contenu: {
        type: "texte",
        texte: `Introduction au module ${sujet}.`,
        blocs: [
          {
            type: "texte",
            titre: "Introduction",
            contenu: `Présentation des notions fondamentales de ${sujet}.`
          },
          {
            type: "texte",
            titre: "Explication",
            contenu: `Étude des concepts essentiels et de leurs applications dans le domaine de ${sujet}.`
          },
          {
            type: "exercice",
            titre: "Exercice pratique",
            consigne: `Donner un exemple d'application de ${sujet}.`,
            solution: `Identifier les notions étudiées et expliquer leur utilisation.`
          },
          {
            type: "resume",
            titre: "À retenir",
            contenu: `Les notions principales de ce module concernent ${sujet}.`
          }
        ],
        quizFin: []
      },
      contenus: [
        {
          type: "pdf",
          titre: `Documentation ${sujet}`,
          description: `Documentation complémentaire`,
          lienSuggere: genererLienReel("pdf", sujet, sujet)
        },
        {
          type: "video",
          titre: `Vidéo ${sujet}`,
          description: `Recherche de vidéos pédagogiques`,
          lienSuggere: genererLienReel("video", sujet, sujet)
        },
        {
          type: "link",
          titre: `Documentation en ligne ${sujet}`,
          description: `Ressource complémentaire`,
          lienSuggere: genererLienReel("link", sujet, sujet)
        }
      ]
    }, index, sujet));
  }

  formation.modules = formation.modules.slice(0, nbModules);

  return formation;
}

async function specialisteModule(message, sujet, lang) {
  const prompt = `Tu es Learning Pro AI, spécialiste en ingénierie pédagogique.

Demande : "${message}"
Sujet : "${sujet}"
Langue obligatoire : ${LANG_LABEL[lang] || LANG_LABEL.fr}.

Crée un module pédagogique complet, pas une simple liste de ressources.
Le contenu sera affiché dans une page existante qui utilise les propriétés contenu.type, contenu.texte, contenu.blocs et contenu.quizFin.

Réponds UNIQUEMENT en JSON valide.

Format :
{
  "titreModule": "Titre du module",
  "descriptionModule": "Description professionnelle et courte",
  "ordre": 1,
  "duree": "Durée estimée",
  "objectifs": ["Objectif 1", "Objectif 2", "Objectif 3"],
  "contenu": {
    "type": "texte",
    "texte": "Présentation générale du module",
    "blocs": [
      {
        "type": "texte",
        "titre": "Introduction",
        "contenu": "Cours détaillé et pédagogique."
      },
      {
        "type": "texte",
        "titre": "Notions fondamentales",
        "contenu": "Explication des notions avec des exemples."
      },
      {
        "type": "code",
        "titre": "Exemple pratique",
        "langage": "javascript",
        "contenu": "Code pertinent si le sujet est informatique."
      },
      {
        "type": "exercice",
        "titre": "Exercice",
        "consigne": "Consigne pratique",
        "contenu": "Informations utiles",
        "solution": "Correction expliquée"
      },
      {
        "type": "resume",
        "titre": "À retenir",
        "contenu": "Résumé des points essentiels."
      }
    ],
    "quizFin": [
      {
        "typeQuestion": "choix_multiple",
        "enonce": "Question",
        "points": 1,
        "explication": "Explication",
        "reponses": [
          {"libelle": "A", "esCorrect": true},
          {"libelle": "B", "esCorrect": false},
          {"libelle": "C", "esCorrect": false},
          {"libelle": "D", "esCorrect": false}
        ]
      }
    ]
  },
  "contenus": [
    {"type": "pdf", "titre": "Documentation PDF", "description": "Description", "lienSuggere": "URL"},
    {"type": "video", "titre": "Vidéo", "description": "Description", "lienSuggere": "URL"},
    {"type": "link", "titre": "Documentation", "description": "Description", "lienSuggere": "URL"}
  ]
}

Règles :
- Fournis un cours réellement exploitable, avec des explications détaillées.
- Au minimum 4 blocs : explication, exemple ou étude de cas, exercice et résumé.
- Pour l'informatique, ajoute un exemple de code cohérent.
- Pour les autres domaines, utilise une démonstration ou une étude de cas.
- Ajoute 3 à 5 questions de quizFin avec une seule réponse correcte.
- Les questions doivent porter sur le cours.
- Les ressources externes sont complémentaires.
- Ne crée pas de table Lecon.
- Respecte exactement les noms des propriétés.`;

  const brut = extraireJSON(await appelerIA(prompt));
  const module = normaliserModulePourBDD(brut, 0, sujet);

  module.duree = brut.duree || "2 heures";
  module.objectifs = Array.isArray(brut.objectifs)
    ? brut.objectifs.map(o => couper(o, 250))
    : [`Comprendre ${sujet}`];

  return module;
}

async function specialisteQuiz(sujet, count, difficulty, lang, contexte = "") {
  const prompt = `Tu es Learning Pro AI, spécialiste en évaluation pédagogique.

Crée exactement ${count} questions en ${LANG_LABEL[lang] || "FRANÇAIS"}.
Sujet : "${sujet}".
Difficulté : ${difficulty}.
Contenu de référence : "${String(contexte || "").slice(0, 7000)}".

Règles :
- Les questions doivent vérifier la compréhension réelle du sujet.
- Ne répète pas la même question sous différentes formes.
- Mélange choix_multiple et vrai_faux.
- Une seule réponse correcte par question.
- Les mauvaises réponses doivent être plausibles.
- Ajoute une explication pédagogique.
- Chaque choix_multiple possède exactement 4 réponses.
- Chaque vrai_faux possède les réponses Vrai et Faux.

Réponds UNIQUEMENT avec un tableau JSON :
[
  {
    "typeQuestion": "choix_multiple",
    "enonce": "Question précise",
    "points": 1,
    "explication": "Pourquoi cette réponse est correcte",
    "reponses": [
      {"libelle": "Réponse A", "esCorrect": true},
      {"libelle": "Réponse B", "esCorrect": false},
      {"libelle": "Réponse C", "esCorrect": false},
      {"libelle": "Réponse D", "esCorrect": false}
    ]
  },
  {
    "typeQuestion": "vrai_faux",
    "enonce": "Affirmation à vérifier",
    "points": 1,
    "explication": "Explication",
    "reponses": [
      {"libelle": "Vrai", "esCorrect": true},
      {"libelle": "Faux", "esCorrect": false}
    ]
  }
]`;

  const brut = extraireJSON(await appelerIA(prompt));
  const questions = normaliserQuestions(brut);

  if (!questions.length) {
    throw new Error("L'IA n'a pas généré de questions valides.");
  }

  return questions.slice(0, count);
}

async function specialisteConseil(message, sujet, lang, contexte) {
  const langue = LANG_LABEL[lang] || LANG_LABEL.fr;
  const salutation = getSalutation(lang);

  const prompt = `Tu es Learning Pro AI, assistant pédagogique amical et professionnel.

Le formateur demande : "${message}".
Sujet : "${sujet}".
Contexte : "${String(contexte || "").slice(0, 3000)}".
Langue obligatoire : ${langue}.

Donne un conseil précis, honnête et directement applicable.
Structure :
1. ${salutation} et une courte phrase encourageante.
2. Ce qui est déjà bien.
3. Ce qui pourrait être amélioré.
4. Trois conseils concrets.
5. Une prochaine étape utile.

Sois clair, concis et bienveillant. Évite les conseils génériques.`;

  return appelerIA(prompt);
}

async function creerQuizEnBDD({
  titre,
  sujet,
  questions,
  difficulty,
  userId,
  numFormation,
  codeModule,
  typeQuiz
}) {
  if (!QuizModel || !QuestionModel || !ReponseModel) {
    throw new Error("Les modèles Quiz, Question et Reponse sont introuvables.");
  }

  if (!userId) {
    throw new Error("Utilisateur formateur non identifié.");
  }

  const transaction = await sequelize.transaction();

  try {
    const estFinal = !!numFormation || typeQuiz === "final";

    const quiz = await QuizModel.create({
      nomQuiz: couper(titre || `Quiz ${sujet}`, 150),
      descriptionQuiz: couper(`Quiz sur ${sujet} généré par Learning Pro AI.`, 250),
      duree: 10,
      seuilReussite: 70,
      typeQuiz: estFinal ? "final" : "module",
      codeModule: estFinal ? null : (codeModule || null),
      numFormation: estFinal ? numFormation : null,
      idFormateur: userId
    }, { transaction });

    for (const q of questions) {
      const questionCreee = await QuestionModel.create({
        codeQuiz: quiz.codeQuiz,
        enonce: q.enonce,
        typeQuestion: q.typeQuestion,
        points: q.points
      }, { transaction });

      for (const r of q.reponses) {
        await ReponseModel.create({
          numQuestion: questionCreee.numQuestion,
          libelle: r.libelle,
          estCorrecte: !!r.esCorrect
        }, { transaction });
      }
    }

    await transaction.commit();

    return quiz;
  } catch (e) {
    await transaction.rollback();
    throw e;
  }
}

exports.generateQuiz = async (req, res) => {
  try {
    const {
      topic,
      count = 5,
      difficulty = "moyen",
      lang: langForcee,
      creerDirect = false,
      numFormation,
      codeModule,
      titre,
      contexte = ""
    } = req.body || {};

    if (!topic) {
      return res.status(400).json({ message: "Topic requis" });
    }

    const lang = langForcee || detecterLangue(topic);
    const nombre = Math.min(Math.max(Number(count) || 5, 1), 10);

    const questions = await specialisteQuiz(
      topic,
      nombre,
      difficulty,
      lang,
      contexte
    );

    let quizCree = null;
    const direct = veutCreationDirecte(topic, creerDirect) || veutCreationDirecte(req.body?.message, creerDirect);

    if (direct) {
      quizCree = await creerQuizEnBDD({
        titre,
        sujet: topic,
        questions,
        difficulty,
        userId: req.user?.idUtilisateur,
        numFormation,
        codeModule
      });
    }

    return res.json({
      questions,
      quiz: quizCree,
      creeDirectement: !!quizCree,
      source: VERSION,
      lang,
      salutation: getSalutation(lang)
    });
  } catch (e) {
    console.error("generateQuiz:", e.message);
    return res.status(500).json({ message: "Erreur génération quiz : " + e.message });
  }
};

exports.generateFormation = async (req, res) => {
  try {
    const {
      topic,
      message = "",
      nbModules = 3,
      lang: langForcee
    } = req.body || {};

    const lang = langForcee || detecterLangue(message || topic || "");
    const sujet = topic || extraireSujet(message) || "sujet général";
    const nombre = Math.min(Math.max(Number(nbModules) || 3, 1), 10);

    const formation = await specialisteFormation(
      message || `Crée une formation sur ${sujet}`,
      sujet,
      nombre,
      lang
    );

    return res.json({
      formation,
      action: "creer_formation",
      source: VERSION,
      lang,
      salutation: getSalutation(lang)
    });
  } catch (e) {
    console.error("generateFormation:", e.message);
    return res.status(500).json({ message: "Erreur IA Formation : " + e.message });
  }
};

exports.generateModule = async (req, res) => {
  try {
    const {
      topic,
      message = "",
      lang: langForcee
    } = req.body || {};

    const lang = langForcee || detecterLangue(message || topic || "");
    const sujet = topic || extraireSujet(message) || "module général";

    const module = await specialisteModule(
      message || `Crée un module sur ${sujet}`,
      sujet,
      lang
    );

    return res.json({
      module,
      action: "creer_module",
      source: VERSION,
      lang,
      salutation: getSalutation(lang)
    });
  } catch (e) {
    console.error("generateModule:", e.message);
    return res.status(500).json({ message: "Erreur IA Module : " + e.message });
  }
};

exports.chatIA = async (req, res) => {
  try {
    const {
      message,
      topic = "",
      contexte = "",
      lang: langForcee,
      creerDirect = false,
      numFormation,
      codeModule
    } = req.body || {};

    if (!message) {
      return res.status(400).json({ message: "Message requis" });
    }

    const lang = langForcee || detecterLangue(message);
    const salutation = getSalutation(lang);
    const moment = getMomentLabel(lang);
    const intention = detecterIntention(message);
    const directDemande = veutCreationDirecte(message, creerDirect);

    console.log(`[${VERSION}] Lang=${lang} | Intention=${intention} | Direct=${directDemande}`);

    if (intention === "salutation") {
      const reponses = {
        fr: `${salutation} ! 😊 Contente de te voir ${moment}. Tu travailles sur quoi aujourd'hui ? Je peux créer une formation complète, un module pédagogique, un quiz ou te donner des conseils.`,
        en: `${salutation}! 😊 Happy to see you ${moment}. What are we working on today? I can create a complete course, a learning module, a quiz, or give you advice.`,
        mg: `${salutation} ! 😊 Faly mahita anao ${moment}. Inona no ataontsika androany? Afaka mamorona formation, module, quiz na manome torohevitra aho.`,
        es: `${salutation}! 😊 Me alegra verte ${moment}. Puedo crear una formación, un módulo, un cuestionario o darte consejos.`,
        pt: `${salutation}! 😊 Feliz em te ver ${moment}. Posso criar uma formação, um módulo, um questionário ou dar conselhos.`,
        de: `${salutation}! 😊 Schön, dich ${moment} zu sehen. Ich kann eine Weiterbildung, ein Modul oder ein Quiz erstellen und Tipps geben.`
      };

      return res.json({
        reponse: reponses[lang] || reponses.fr,
        action: "salutation",
        lang,
        salutation,
        source: VERSION
      });
    }

    if (intention === "conseil") {
      const sujet = extraireSujet(message) || topic || contexte || "ta formation ou ton quiz";
      const conseil = await specialisteConseil(message, sujet, lang, contexte);

      return res.json({
        reponse: conseil,
        action: "conseil",
        topic: sujet,
        lang,
        salutation,
        source: VERSION
      });
    }

    if (intention === "generer_quiz") {
      const count = extraireNombreQuestions(message, 5);
      const sujet = extraireSujet(message) || topic || contexte || "sujet général";

      const difficulty =
        /difficile|hard|avancé|avance/i.test(message) ? "difficile" :
        /facile|easy|débutant|debutant/i.test(message) ? "facile" :
        "moyen";

      const questions = await specialisteQuiz(
        sujet,
        count,
        difficulty,
        lang,
        contexte
      );

      let quizCree = null;

      if (directDemande) {
        quizCree = await creerQuizEnBDD({
          titre: `Quiz ${sujet}`,
          sujet,
          questions,
          difficulty,
          userId: req.user?.idUtilisateur,
          numFormation,
          codeModule
        });
      }

      const intro = quizCree
        ? `${salutation} ! Ton quiz a été créé directement dans LearningPro 😍`
        : `${salutation} ! J'ai préparé ton quiz 😍`;

      const outro = quizCree
        ? "Il est maintenant enregistré sur ta plateforme."
        : `Vérifie les questions et clique sur "Utiliser dans un quiz" pour l'ajouter. Tu restes le validateur final.`;

      return res.json({
        reponse: `${intro}\n\n${questions.length} questions sur "${sujet}" (${difficulty}).\n\n${outro}`,
        action: "generer_quiz",
        topic: sujet,
        questions,
        quiz: quizCree,
        creeDirectement: !!quizCree,
        lang,
        salutation,
        source: VERSION
      });
    }

    if (intention === "creer_formation") {
      const nbModules = extraireNombreModules(message, 3);
      const sujet = extraireSujet(message) || topic || "sujet général";

      const formation = await specialisteFormation(
        message,
        sujet,
        nbModules,
        lang
      );

      const modulesTexte = formation.modules.map(m => {
        const blocs = m.contenu?.blocs || [];
        return `• ${m.titreModule}\n${m.descriptionModule}\n${blocs.length} parties pédagogiques et ${(m.contenu?.quizFin || []).length} questions de fin de module.`;
      }).join("\n\n");

      return res.json({
        reponse: `${salutation} ! Voici ta formation complète : "${formation.titre}" 😊\n\n${formation.description}\n\nObjectifs :\n${formation.objectifs.map(o => `• ${o}`).join("\n")}\n\nModules proposés (${formation.modules.length}) :\n${modulesTexte}\n\nNiveau : ${formation.niveau || "À définir"} | Durée : ${formation.duree || "À définir"}\n\nClique sur "Utiliser cette formation" pour l'ajouter à LearningPro. Tu peux vérifier et modifier le contenu avant de l'utiliser.`,
        action: "creer_formation",
        topic: sujet,
        formation,
        lang,
        salutation,
        source: VERSION
      });
    }

    if (intention === "creer_module") {
      const sujet = extraireSujet(message) || topic || "module général";
      const module = await specialisteModule(message, sujet, lang);

      const blocsTexte = module.contenu.blocs.map(b =>
        `• ${b.titre} (${b.type})`
      ).join("\n");

      return res.json({
        reponse: `${salutation} ! Voici ton module "${module.titreModule}" 😊\n\n${module.descriptionModule}\n\nContenu pédagogique :\n${blocsTexte}\n\nQuestions de fin : ${module.contenu.quizFin.length}\nDurée : ${module.duree || "À définir"}\n\nClique sur "Utiliser ce module" pour l'ajouter à LearningPro.`,
        action: "creer_module",
        topic: sujet,
        module,
        lang,
        salutation,
        source: VERSION
      });
    }

    if (intention === "ameliorer") {
      const texteAAmeliorer = extraireTexteAAmeliorer(message);

      const texte = await appelerIA(
        `Tu es un expert en pédagogie. Améliore ce texte en ${LANG_LABEL[lang] || "FRANÇAIS"}. Garde le sens, améliore la clarté et le professionnalisme. Maximum 250 caractères. Réponds uniquement avec le texte amélioré : "${texteAAmeliorer}".`
      );

      const suggestion = couper(texte, 250);

      return res.json({
        reponse: `${salutation} ! Voici une version améliorée 😊\n\n${suggestion}`,
        action: "ameliorer",
        suggestion,
        lang,
        salutation,
        source: VERSION
      });
    }

    if (intention === "idee") {
      const sujet = extraireSujet(message) || topic || "sujet général";

      const texte = await appelerIA(
        `Tu es Learning Pro AI, expert en ingénierie pédagogique. En ${LANG_LABEL[lang] || "FRANÇAIS"}, propose trois idées concrètes et originales de formations sur "${sujet}". Pour chacune : titre, description courte, public cible et trois modules avec leurs objectifs. Réponds clairement avec des listes.`
      );

      return res.json({
        reponse: `${salutation} ! Voici trois idées pour toi 💡\n\n${texte}`,
        action: "idee",
        lang,
        salutation,
        source: VERSION
      });
    }

    if (intention === "expliquer") {
      const sujet = extraireSujet(message) || message;

      const texte = await appelerIA(
        `Tu es un professeur pédagogue. Explique "${sujet}" en ${LANG_LABEL[lang] || "FRANÇAIS"} simplement mais avec précision. Présente : définition, fonctionnement, exemple concret et utilité. Termine en proposant une formation, un module ou un quiz sur ce sujet.`
      );

      return res.json({
        reponse: texte,
        action: "expliquer",
        lang,
        salutation,
        source: VERSION
      });
    }

    const texte = await appelerIA(
      `Tu es Learning Pro AI, assistant expert des formateurs. Tu es amical, chaleureux, professionnel et pédagogique. Tu réponds obligatoirement en ${LANG_LABEL[lang] || "FRANÇAIS"}.

Tu peux aider à créer des formations complètes avec modules pédagogiques, créer des modules avec explications et exercices, créer des quiz, donner des conseils, expliquer des concepts, proposer des idées et améliorer des descriptions.

Commence naturellement par "${salutation}" si cela convient.
Réponds de manière utile et concise.

Message : "${message}"
Sujet actuel : "${topic}"
Contexte : "${String(contexte).slice(0, 2000)}"`
    );

    return res.json({
      reponse: texte,
      action: "discuter",
      lang,
      salutation,
      source: VERSION
    });
  } catch (e) {
    console.error("chatIA:", e.message);

    return res.status(500).json({
      message: "Erreur chat IA : " + e.message
    });
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const { enonce, lang: langForcee } = req.body || {};

    if (!enonce) {
      return res.status(400).json({ message: "Énoncé requis" });
    }

    const lang = langForcee || detecterLangue(enonce);

    const texte = await appelerIA(
      `Améliore cet énoncé en ${LANG_LABEL[lang] || "FRANÇAIS"}. Conserve le sens, rends-le plus clair et professionnel. Réponds uniquement avec l'énoncé amélioré : "${enonce}".`
    );

    return res.json({
      suggestion: couper(texte, 250),
      conseil: "Énoncé amélioré par Learning Pro AI.",
      lang
    });
  } catch (e) {
    return res.status(500).json({ message: "Erreur IA : " + e.message });
  }
};

exports.conseilIA = async (req, res) => {
  try {
    const {
      message,
      formation,
      quiz,
      questions,
      contexte,
      lang: langForcee
    } = req.body || {};

    const lang = langForcee || detecterLangue(message || "");

    const ctx = contexte || JSON.stringify({
      formation,
      quiz,
      questions
    }).slice(0, 3000);

    const conseil = await specialisteConseil(
      message || "Donne-moi un conseil pour ma formation ou mon quiz",
      formation?.titre || quiz?.titre || "",
      lang,
      ctx
    );

    return res.json({
      reponse: conseil,
      action: "conseil",
      lang,
      salutation: getSalutation(lang),
      source: VERSION
    });
  } catch (e) {
    return res.status(500).json({ message: "Erreur conseil IA : " + e.message });
  }
};

exports.debugIA = async (req, res) => {
  return res.json({
    version: VERSION,
    ia: "Groq openai/gpt-oss-120b + Pollinations + Gemini fallback",
    groqKeyPresente: !!GROQ_KEY,
    geminiKeyPresente: !!GEMINI_KEY,
    modelesDisponibles: {
      formation: !!FormationModel,
      module: !!ModuleModel,
      quiz: !!QuizModel,
      question: !!QuestionModel,
      reponse: !!ReponseModel
    },
    salutationActuelle: getSalutation("fr"),
    heureMadagascar: getHeureMadagascar()
  });
};

exports.chat = exports.chatIA;
exports.conseil = exports.conseilIA;
