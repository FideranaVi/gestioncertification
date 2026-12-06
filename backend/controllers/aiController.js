// Learning Pro AI - Assistant créé pour Learning Pro
// Pas d'API externe, pas de clé, fonctionne offline
// AUCUN require de middleware ici - sinon Render crash avec MODULE_NOT_FOUND

const PATTERNS = {
  definition: [
    (kw) => `Que signifie ${kw} ?`,
    (kw) => `Quelle est la définition correcte de ${kw} ?`,
    (kw) => `À quoi sert ${kw} ?`,
  ],
  usage: [
    (kw) => `Dans quel cas utilise-t-on ${kw} ?`,
    (kw) => `Quel est le principal usage de ${kw} ?`,
    (kw) => `Pourquoi utilise-t-on ${kw} ?`,
  ],
  vrai_faux: [
    (kw) => `${kw} est utilisé uniquement pour le design.`,
    (kw) => `${kw} permet de structurer et d'organiser le contenu.`,
    (kw) => `On peut utiliser ${kw} sans aucune règle.`,
  ],
  choix: [
    (kw) => `Quelle proposition décrit le mieux ${kw} ?`,
  ],
};

function extraireMotsCles(texte) {
  if (!texte) return [];
  const stop = ["le","la","les","de","des","du","un","une","et","ou","pour","avec","dans","sur","les","aux","en","à","est","sont","que","qui"];
  return [...new Set(
    texte.toLowerCase()
      .replace(/[^a-zà-ÿ0-9\s]/gi, " ")
      .split(/\s+/)
      .filter(w => w.length > 3 && !stop.includes(w))
  )].slice(0, 8);
}

function genererDistracteurs(motCle, topic) {
  return [
    `Une fonctionnalité sans rapport avec ${motCle}`,
    `Un ancien concept remplacé par ${topic}`,
    `Une erreur fréquente liée à ${motCle}`,
  ];
}

function genererQuestions({ topic, contexte = "", count = 5, difficulty = "moyen", type = "mixte" }) {
  const motsCles = extraireMotsCles(`${topic} ${contexte}`);
  const base = motsCles.length ? motsCles : [topic];
  const questions = [];

  for (let i = 0; i < Number(count); i++) {
    const kw = base[i % base.length];
    const isVraiFaux = type === "vrai_faux" || (type === "mixte" && i % 3 === 2);

    if (isVraiFaux) {
      const enonce = PATTERNS.vrai_faux[i % PATTERNS.vrai_faux.length](kw);
      const correctIsVrai = i % 2 === 0;
      questions.push({
        typeQuestion: "vrai_faux",
        enonce,
        points: difficulty === "difficile" ? 2 : 1,
        explication: correctIsVrai
          ? `${kw} : affirmation correcte dans le contexte de ${topic}.`
          : `${kw} : affirmation fausse, à vérifier dans le cours sur ${topic}.`,
        reponses: [
          { libelle: "Vrai", esCorrect: correctIsVrai },
          { libelle: "Faux", esCorrect: !correctIsVrai },
        ],
      });
    } else {
      const pattern = i % 2 === 0 ? PATTERNS.definition : PATTERNS.usage;
      const enonce = pattern[i % pattern.length](kw);
      const bonne = `La bonne définition / le bon usage de ${kw} dans ${topic}`;
      const distracteurs = genererDistracteurs(kw, topic);
      // Mélange pour que la bonne réponse ne soit pas toujours en 1ère position
      const options = [bonne, ...distracteurs];
      const correctIndex = i % 4;
      // rotation simple
      const rotated = [...options.slice(correctIndex), ...options.slice(0, correctIndex)];
      // On remet la bonne à la bonne place après rotation - plus simple: on reconstruit
      const reponsesShuffled = rotated.map((libelle) => ({
        libelle,
        esCorrect: libelle === bonne,
      }));

      questions.push({
        typeQuestion: "choix_multiple",
        enonce,
        points: difficulty === "difficile" ? 2 : 1,
        explication: `${kw} est un concept clé de ${topic}. Relis la leçon sur ${kw} pour valider.`,
        reponses: reponsesShuffled,
      });
    }
  }
  return questions;
}

// Chat de l'assistant - il répond comme un assistant pédagogique
function reponseChat(message, contexte) {
  const m = message.toLowerCase();
  if (m.includes("exemple")) return `Voici un exemple pour "${contexte.topic || "ton sujet"}" : imagine une situation réelle où tu dois appliquer le concept, puis pose une question dessus. Veux-tu que je génère une question avec cet exemple ?`;
  if (m.includes("difficile") || m.includes("facile")) return `Je te conseille de mélanger : 40% facile, 40% moyen, 20% difficile. Comme ça le quiz teste la mémorisation ET la compréhension. Je peux régénérer avec ce mélange si tu veux.`;
  if (m.includes("idée") || m.includes("idée") || m.includes("sujet")) return `Pour "${contexte.topic || "ce quiz"}", voici 3 angles : 1) Définitions, 2) Cas pratique, 3) Erreurs à éviter. Dis-moi "génère cas pratique" et je le fais.`;
  if (m.includes("amélior") || m.includes("améliorer")) return `Pour améliorer ton quiz : vérifie que chaque question a une seule bonne réponse claire, évite les "toutes les réponses", et ajoute une explication. Je peux vérifier tes questions actuelles si tu me dis "vérifie".`;
  return `J'ai compris : "${message}". Pour "${contexte.topic || "ton quiz"}", je peux : 1) Générer des questions, 2) Proposer des idées, 3) Vérifier la qualité, 4) Rendre une question plus difficile. Dis-moi ce que tu veux, par exemple "génère 5 questions difficiles".`;
}

exports.generateQuiz = async (req, res) => {
  try {
    const { topic, contexte, count = 5, difficulty = "moyen", type = "mixte" } = req.body || {};
    if (!topic) return res.status(400).json({ message: "Topic requis" });
    const questions = genererQuestions({ topic, contexte, count, difficulty, type });
    return res.json({ questions, source: "Learning Pro AI v1" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "Erreur IA Learning Pro" });
  }
};

exports.chatIA = async (req, res) => {
  try {
    const { message, topic, contexte } = req.body || {};
    if (!message) return res.status(400).json({ message: "Message requis" });
    return res.json({ reponse: reponseChat(message, { topic, contexte }), source: "Learning Pro AI v1" });
  } catch (e) {
    return res.status(500).json({ message: "Erreur chat IA" });
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const { enonce } = req.body || {};
    if (!enonce) return res.status(400).json({ message: "Énoncé requis" });
    const ameliore = enonce.trim().endsWith("?") ? enonce.trim() : `${enonce.trim()} ?`;
    return res.json({
      suggestion: ameliore,
      conseil: "Énoncé clarifié. Ajoute un contexte concret et une seule bonne réponse évidente pour un apprenant qui a suivi le cours.",
    });
  } catch (e) {
    return res.status(500).json({ message: "Erreur IA" });
  }
};