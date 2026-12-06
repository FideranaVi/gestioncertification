// Learning Pro AI v3 - Marche SANS clé Gemini
// 1er choix : Pollinations (gratuit, sans clé) - VRAIE IA
// 2ème choix : Gemini (si clé valide)

const GEMINI_KEY = process.env.GEMINI_API_KEY;

async function appelerPollinations(prompt) {
  const url = `https://text.pollinations.ai/${encodeURIComponent(prompt)}?model=openai`;
  const res = await fetch(url, { method: "GET" });
  if (!res.ok) throw new Error(`Pollinations status ${res.status}`);
  const texte = await res.text();
  if (!texte || texte.length < 10) throw new Error("Pollinations vide");
  return texte;
}

async function appelerGemini(prompt) {
  if (!GEMINI_KEY) throw new Error("Pas de clé Gemini");
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 3000 },
    }),
  });
  const data = await res.json();
  if (data.error) throw new Error("Gemini: " + data.error.message);
  const texte = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  if (!texte) throw new Error("Gemini vide");
  return texte;
}

async function appelerIA(prompt) {
  try {
    console.log("🤖 [AI] Essai Pollinations (sans clé)...");
    const texte = await appelerPollinations(prompt);
    console.log("✅ [AI] Pollinations OK");
    return texte;
  } catch (e) {
    console.log("⚠️ [AI] Pollinations échoué:", e.message, "- Essai Gemini...");
    const texte = await appelerGemini(prompt);
    console.log("✅ [AI] Gemini OK");
    return texte;
  }
}

function extraireJSON(texte) {
  const match = texte.match(/\[[\s\S]*\]/);
  if (!match) throw new Error("L'IA n'a pas renvoyé de JSON. Réessaie.");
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
    const prompt = `Tu es Learning Pro AI. Crée ${count} questions de quiz en FRANÇAIS sur : "${topic}". Contexte : "${contexte}". Difficulté : ${difficulty}. Règles : questions originales, choix_multiple = 4 réponses 1 correcte, vrai_faux = Vrai/Faux 1 correcte, explication courte. Réponds UNIQUEMENT avec un tableau JSON. Format : [{ "typeQuestion": "choix_multiple", "enonce": "...", "points": 1, "explication": "...", "reponses": [{ "libelle": "...", "esCorrect": true }] }]`;
    const texte = await appelerIA(prompt);
    const questions = extraireJSON(texte);
    return res.json({ questions, source: "Learning Pro AI v3" });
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
      const texteQuiz = await appelerIA(promptQuiz);
      const questions = extraireJSON(texteQuiz);
      return res.json({ reponse: `J'ai créé ${questions.length} questions sur "${sujet}" (${difficulty}). Clique sur "Utiliser dans un quiz" pour les ajouter.`, action: "generer_quiz", topic: sujet, questions, source: "Learning Pro AI v3" });
    }
    if (intention === "idee_formation") {
      const texte = await appelerIA(`Tu es Learning Pro AI. Le formateur dit : "${message}". Propose 3 idées de formation concrètes en français : titre, description 1 phrase, et 3 modules. Réponds en français avec des puces.`);
      return res.json({ reponse: texte, action: "idee_formation", source: "Learning Pro AI v3" });
    }
    if (intention === "ameliorer") {
      const texte = await appelerIA(`Améliore ce texte en français, plus clair et professionnel, 2-3 phrases : "${message}". Réponds uniquement avec le texte amélioré.`);
      return res.json({ reponse: `Voici une version améliorée :\n\n${texte}`, action: "ameliorer", source: "Learning Pro AI v3" });
    }
    const texte = await appelerIA(`Tu es Learning Pro AI, assistant d'un formateur sur Learning Pro. Aide à créer formations, modules, quiz. Réponds en français, court, utile. Message : "${message}". Sujet : "${topic}".`);
    return res.json({ reponse: texte, action: "discuter", source: "Learning Pro AI v3" });
  } catch (e) {
    console.error("❌ chatIA:", e.message);
    return res.status(500).json({ message: "Erreur chat IA : " + e.message });
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const { enonce } = req.body || {};
    if (!enonce) return res.status(400).json({ message: "Énoncé requis" });
    const texte = await appelerIA(`Améliore cette description en français, 2 phrases claires, sans changer le sens : "${enonce}". Réponds uniquement avec la description.`);
    return res.json({ suggestion: texte.trim().slice(0, 255), conseil: "Améliorée par Learning Pro AI." });
  } catch (e) {
    return res.status(500).json({ message: "Erreur IA : " + e.message });
  }
};

exports.debugIA = async (req, res) => {
  return res.json({ version: "v3 - Pollinations (sans clé) + Gemini (fallback)", geminiKeyPresente: !!process.env.GEMINI_API_KEY });
};