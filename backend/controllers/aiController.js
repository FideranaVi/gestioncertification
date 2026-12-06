// Learning Pro AI v2 - VRAIE IA avec Gemini (gratuit)
// Chatbot intelligent pour dashboard formateur
// AUCUN require de middleware ici

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${GEMINI_KEY}`;

async function appelerGemini(prompt) {
  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 4000 },
    }),
  });
  const data = await res.json();
  const texte = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  if (!texte) throw new Error("Gemini n'a rien renvoyé. Vérifie ta clé GEMINI_API_KEY sur Render.");
  return texte;
}

function extraireJSON(texte) {
  const match = texte.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("Gemini n'a pas renvoyé de JSON");
  return JSON.parse(match[0]);
}

// Détecte ce que le formateur veut vraiment
function detecterIntention(message) {
  const m = message.toLowerCase();
  if (m.includes("quiz") || m.includes("question") || m.includes("qcm") || m.includes("évaluation") || m.includes("evaluation")) return "generer_quiz";
  if (m.includes("formation") || m.includes("cours") || m.includes("module") || m.includes("leçon") || m.includes("lecon")) return "idee_formation";
  if (m.includes("amélior") || m.includes("amelior") || m.includes("corrige") || m.includes("reformule")) return "ameliorer";
  if (m.includes("idée") || m.includes("idee") || m.includes("suggère") || m.includes("suggere") || m.includes("propose")) return "idee";
  return "discuter";
}

function extraireNombre(message, defaut = 5) {
  const match = message.match(/(\d+)\s*(question|qcm)/i) || message.match(/(\d+)/);
  if (match) return Math.min(Math.max(parseInt(match[1], 10), 1), 10);
  return defaut;
}

function extraireSujet(message) {
  // "Crée un quiz sur JavaScript" -> "JavaScript"
  const match = message.match(/sur\s+(.+)/i) || message.match(/de\s+(.+)/i) || message.match(/pour\s+(.+)/i);
  if (match) return match[1].replace(/['".?]/g, "").trim().slice(0, 100);
  return "";
}

// --- Générer un quiz avec vraie IA ---
exports.generateQuiz = async (req, res) => {
  try {
    const { topic, contexte = "", count = 5, difficulty = "moyen", type = "mixte" } = req.body || {};
    if (!topic) return res.status(400).json({ message: "Topic requis" });
    if (!GEMINI_KEY) return res.status(500).json({ message: "Clé GEMINI_API_KEY manquante sur Render. Ajoute-la dans Environment." });

    const prompt = `
Tu es Learning Pro AI, assistant pédagogique expert.
Crée ${count} questions de quiz en FRANÇAIS sur : "${topic}".
Contexte : "${contexte}".
Difficulté : ${difficulty}. Type : ${type}.

Règles :
- Questions originales, intelligentes, pas génériques.
- choix_multiple : 4 réponses, 1 seule correcte.
- vrai_faux : Vrai / Faux, 1 seule correcte.
- Explication courte pour chaque question.
- Réponds UNIQUEMENT avec un tableau JSON, sans texte autour.

Format :
[
  { "typeQuestion": "choix_multiple", "enonce": "...", "points": 1, "explication": "...", "reponses": [{ "libelle": "...", "esCorrect": true }, { "libelle": "...", "esCorrect": false }] }
]
`;
    const texte = await appelerGemini(prompt);
    const questions = extraireJSON(texte);
    return res.json({ questions, source: "Learning Pro AI v2 - Gemini" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "Erreur IA Gemini : " + e.message });
  }
};

// --- CHATBOT PRINCIPAL pour dashboard formateur ---
// C'est celui que ton chatbot du dashboard va appeler
exports.chatIA = async (req, res) => {
  try {
    const { message, topic = "", contexte = "" } = req.body || {};
    if (!message) return res.status(400).json({ message: "Message requis" });
    if (!GEMINI_KEY) return res.status(500).json({ message: "Clé GEMINI_API_KEY manquante sur Render." });

    const intention = detecterIntention(message);

    // CAS 1 : Le formateur demande un quiz -> on génère VRAIMENT le quiz
    if (intention === "generer_quiz") {
      const count = extraireNombre(message, 5);
      const sujet = extraireSujet(message) || topic || contexte || "sujet général";
      const difficulty = message.toLowerCase().includes("difficile") ? "difficile" : message.toLowerCase().includes("facile") ? "facile" : "moyen";

      const promptQuiz = `
Tu es Learning Pro AI. Crée ${count} questions de quiz en FRANÇAIS sur : "${sujet}".
Difficulté : ${difficulty}.
Règles : questions originales, choix_multiple = 4 réponses 1 correcte, vrai_faux = Vrai/Faux 1 correcte, explication courte.
Réponds UNIQUEMENT avec un tableau JSON.
Format : [{ "typeQuestion": "choix_multiple", "enonce": "...", "points": 1, "explication": "...", "reponses": [{ "libelle": "...", "esCorrect": true }] }]
`;
      const texteQuiz = await appelerGemini(promptQuiz);
      const questions = extraireJSON(texteQuiz);

      return res.json({
        reponse: `J'ai créé ${questions.length} questions sur "${sujet}" (${difficulty}). Tu peux les voir ci-dessous et cliquer sur "Utiliser dans un quiz" pour les ajouter à ton quiz.`,
        action: "generer_quiz",
        topic: sujet,
        questions,
        source: "Learning Pro AI v2 - Gemini",
      });
    }

    // CAS 2 : Le formateur demande une idée de formation
    if (intention === "idee_formation" || intention === "idee") {
      const promptIdee = `Tu es Learning Pro AI. Le formateur dit : "${message}". Sujet : "${topic || extraireSujet(message) || "général"}". Propose 3 idées de formation concrètes en français : titre, description en 1 phrase, et 3 modules. Réponds en français, clair, avec des puces.`;
      const texte = await appelerGemini(promptIdee);
      return res.json({ reponse: texte, action: "idee_formation", source: "Learning Pro AI v2" });
    }

    // CAS 3 : Améliorer un texte
    if (intention === "ameliorer") {
      const promptAmeliorer = `Tu es Learning Pro AI. Améliore ce texte de formateur en français, en gardant le sens, plus clair et professionnel, en 2-3 phrases : "${message}". Réponds uniquement avec le texte amélioré.`;
      const texte = await appelerGemini(promptAmeliorer);
      return res.json({ reponse: `Voici une version améliorée :\n\n${texte}`, action: "ameliorer", source: "Learning Pro AI v2" });
    }

    // CAS 4 : Discussion libre
    const promptChat = `Tu es Learning Pro AI, assistant d'un formateur sur Learning Pro. Tu aides à créer formations, modules, quiz. Réponds en français, court, utile, pédagogique. Si le formateur veut un quiz, dis-lui de dire "Crée un quiz sur [sujet]". Message : "${message}". Sujet actuel : "${topic}".`;
    const texte = await appelerGemini(promptChat);
    return res.json({ reponse: texte, action: "discuter", source: "Learning Pro AI v2" });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: "Erreur chat IA : " + e.message });
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const { enonce } = req.body || {};
    if (!enonce) return res.status(400).json({ message: "Énoncé requis" });
    if (!GEMINI_KEY) return res.status(500).json({ message: "Clé GEMINI_API_KEY manquante" });
    const texte = await appelerGemini(`Améliore cette description de quiz en français, 2 phrases claires et professionnelles, sans changer le sens : "${enonce}". Réponds uniquement avec la description.`);
    return res.json({ suggestion: texte.trim().slice(0, 255), conseil: "Description améliorée par Learning Pro AI (Gemini)." });
  } catch (e) {
    return res.status(500).json({ message: "Erreur IA" });
  }
};