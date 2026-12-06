// Learning Pro AI v2 - avec DIAGNOSTIC complet
const GEMINI_KEY = process.env.GEMINI_API_KEY;

console.log("🔑 [AI] GEMINI_KEY présente ?", !!GEMINI_KEY, GEMINI_KEY ? `longueur=${GEMINI_KEY.length} début=${GEMINI_KEY.slice(0,4)}...` : "ABSENTE");

async function appelerGemini(prompt) {
  if (!GEMINI_KEY) {
    throw new Error("GEMINI_API_KEY ABSENTE sur Render. Render > backend > Environment > Add GEMINI_API_KEY");
  }

  const modeles = ["gemini-1.5-flash", "gemini-1.5-flash-latest", "gemini-2.0-flash"];

  for (const modele of modeles) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modele}:generateContent?key=${GEMINI_KEY}`;
    console.log(`🤖 [AI] Test modèle: ${modele}`);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 3000 },
        }),
      });
      const data = await res.json();
      console.log(`📩 [AI] ${modele} status=${res.status} réponse:`, JSON.stringify(data).slice(0, 800));

      if (data.error) {
        console.log(`❌ [AI] ${modele} erreur Google:`, data.error.message);
        continue;
      }
      const texte = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (texte) {
        console.log(`✅ [AI] ${modele} OK, ${texte.length} caractères`);
        return texte;
      }
      console.log(`⚠️ [AI] ${modele} a renvoyé vide, on essaie le suivant`);
    } catch (e) {
      console.log(`❌ [AI] ${modele} fetch error:`, e.message);
    }
  }
  throw new Error("Gemini a échoué sur tous les modèles. Regarde les logs Render juste au-dessus pour la vraie erreur Google (API key not valid / Quota / 404).");
}

function extraireJSON(texte) {
  const match = texte.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("Gemini n'a pas renvoyé de JSON");
  return JSON.parse(match[0]);
}

function detecterIntention(message) {
  const m = message.toLowerCase();
  if (m.includes("quiz") || m.includes("question") || m.includes("qcm") || m.includes("évaluation") || m.includes("evaluation")) return "generer_quiz";
  if (m.includes("formation") || m.includes("cours") || m.includes("module")) return "idee_formation";
  if (m.includes("amélior") || m.includes("amelior") || m.includes("corrige") || m.includes("reformule")) return "ameliorer";
  return "discuter";
}
function extraireNombre(message, defaut = 5) {
  const match = message.match(/(\d+)\s*(question|qcm)/i) || message.match(/(\d+)/);
  if (match) return Math.min(Math.max(parseInt(match[1], 10), 1), 10);
  return defaut;
}
function extraireSujet(message) {
  const match = message.match(/sur\s+(.+)/i) || message.match(/de\s+(.+)/i) || message.match(/pour\s+(.+)/i);
  if (match) return match[1].replace(/['".?]/g, "").trim().slice(0, 100);
  return "";
}

exports.generateQuiz = async (req, res) => {
  try {
    const { topic, contexte = "", count = 5, difficulty = "moyen", type = "mixte" } = req.body || {};
    if (!topic) return res.status(400).json({ message: "Topic requis" });
    const prompt = `Tu es Learning Pro AI. Crée ${count} questions de quiz en FRANÇAIS sur : "${topic}". Contexte : "${contexte}". Difficulté : ${difficulty}. Type : ${type}. Règles : questions originales, choix_multiple = 4 réponses 1 correcte, vrai_faux = Vrai/Faux 1 correcte, explication courte. Réponds UNIQUEMENT avec un tableau JSON. Format : [{ "typeQuestion": "choix_multiple", "enonce": "...", "points": 1, "explication": "...", "reponses": [{ "libelle": "...", "esCorrect": true }] }]`;
    const texte = await appelerGemini(prompt);
    const questions = extraireJSON(texte);
    return res.json({ questions, source: "Learning Pro AI v2 - Gemini" });
  } catch (e) {
    console.error("❌ generateQuiz:", e.message);
    return res.status(500).json({ message: "Erreur chat IA : " + e.message });
  }
};

exports.chatIA = async (req, res) => {
  try {
    const { message, topic = "", contexte = "" } = req.body || {};
    if (!message) return res.status(400).json({ message: "Message requis" });
    const intention = detecterIntention(message);

    if (intention === "generer_quiz") {
      const count = extraireNombre(message, 5);
      const sujet = extraireSujet(message) || topic || contexte || "sujet général";
      const difficulty = message.toLowerCase().includes("difficile") ? "difficile" : message.toLowerCase().includes("facile") ? "facile" : "moyen";
      const promptQuiz = `Tu es Learning Pro AI. Crée ${count} questions de quiz en FRANÇAIS sur : "${sujet}". Difficulté : ${difficulty}. Règles : questions originales, choix_multiple = 4 réponses 1 correcte, vrai_faux = Vrai/Faux 1 correcte, explication courte. Réponds UNIQUEMENT avec un tableau JSON. Format : [{ "typeQuestion": "choix_multiple", "enonce": "...", "points": 1, "explication": "...", "reponses": [{ "libelle": "...", "esCorrect": true }] }]`;
      const texteQuiz = await appelerGemini(promptQuiz);
      const questions = extraireJSON(texteQuiz);
      return res.json({ reponse: `J'ai créé ${questions.length} questions sur "${sujet}" (${difficulty}). Clique sur "Utiliser dans un quiz" pour les ajouter.`, action: "generer_quiz", topic: sujet, questions, source: "Learning Pro AI v2 - Gemini" });
    }
    if (intention === "idee_formation") {
      const texte = await appelerGemini(`Tu es Learning Pro AI. Le formateur dit : "${message}". Propose 3 idées de formation concrètes en français : titre, description 1 phrase, et 3 modules. Réponds en français avec des puces.`);
      return res.json({ reponse: texte, action: "idee_formation", source: "Learning Pro AI v2" });
    }
    if (intention === "ameliorer") {
      const texte = await appelerGemini(`Améliore ce texte en français, plus clair et professionnel, 2-3 phrases : "${message}". Réponds uniquement avec le texte amélioré.`);
      return res.json({ reponse: `Voici une version améliorée :\n\n${texte}`, action: "ameliorer", source: "Learning Pro AI v2" });
    }
    const texte = await appelerGemini(`Tu es Learning Pro AI, assistant d'un formateur sur Learning Pro. Aide à créer formations, modules, quiz. Réponds en français, court, utile. Message : "${message}". Sujet : "${topic}".`);
    return res.json({ reponse: texte, action: "discuter", source: "Learning Pro AI v2" });
  } catch (e) {
    console.error("❌ chatIA:", e.message);
    return res.status(500).json({ message: "Erreur chat IA : " + e.message });
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const { enonce } = req.body || {};
    if (!enonce) return res.status(400).json({ message: "Énoncé requis" });
    const texte = await appelerGemini(`Améliore cette description en français, 2 phrases claires, sans changer le sens : "${enonce}". Réponds uniquement avec la description.`);
    return res.json({ suggestion: texte.trim().slice(0, 255), conseil: "Améliorée par Learning Pro AI." });
  } catch (e) {
    return res.status(500).json({ message: "Erreur IA : " + e.message });
  }
};

// 👉 ROUTE DIAGNOSTIC - à ajouter dans aiRoutes.js
exports.debugIA = async (req, res) => {
  const key = process.env.GEMINI_API_KEY;
  return res.json({
    keyPresente: !!key,
    keyLongueur: key ? key.length : 0,
    keyDebut: key ? key.slice(0, 4) + "..." : null,
    conseil: !key ? "Clé ABSENTE sur Render. Ajoute GEMINI_API_KEY dans Environment." : "Clé présente. Teste le chat et regarde les logs Render pour la vraie erreur Google.",
  });
};