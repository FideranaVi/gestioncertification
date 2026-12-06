// Learning Pro AI v4 - VRAIE IA Spécialiste
// Spécialiste : Créer Formation / Créer Module / Générer Quiz / Discuter
// 1er choix : Pollinations (gratuit, sans clé) - VRAIE IA LLM
// 2ème choix : Gemini (si GEMINI_API_KEY valide)

const GEMINI_KEY = process.env.GEMINI_API_KEY;

// ========== APPEL IA ==========
async function appelerPollinations(prompt) {
  // POST OpenAI-compatible - version qui marche en 2026
  const res = await fetch("https://text.pollinations.ai/openai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "openai",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 4000,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.log("❌ [AI] Pollinations status", res.status, JSON.stringify(data).slice(0, 500));
    throw new Error(`Pollinations status ${res.status}`);
  }
  const texte = data?.choices?.[0]?.message?.content || "";
  if (!texte || texte.length < 10) throw new Error("Pollinations vide");
  return texte;
}

async function appelerPollinationsGET(prompt) {
  // Fallback GET si POST échoue
  const res = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, { method: "GET" });
  if (!res.ok) throw new Error(`Pollinations GET ${res.status}`);
  const texte = await res.text();
  if (!texte || texte.length < 10) throw new Error("Pollinations GET vide");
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
      generationConfig: { temperature: 0.7, maxOutputTokens: 4000 },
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
    console.log("🤖 [AI] Pollinations POST...");
    return await appelerPollinations(prompt);
  } catch (e1) {
    console.log("⚠️ [AI] POST échoué:", e1.message, "- Essai GET...");
    try {
      return await appelerPollinationsGET(prompt);
    } catch (e2) {
      console.log("⚠️ [AI] GET échoué:", e2.message, "- Essai Gemini...");
      return await appelerGemini(prompt);
    }
  }
}

// ========== UTILS ==========
function extraireJSON(texte) {
  // Enlève les ```json ... ``` si l'IA en met
  let propre = texte.replace(/```json/gi, "").replace(/```/g, "").trim();
  // Cherche un tableau [...]
  const matchTableau = propre.match(/\[[\s\S]*\]/);
  if (matchTableau) return JSON.parse(matchTableau[0]);
  // Sinon cherche un objet {...}
  const matchObjet = propre.match(/\{[\s\S]*\}/);
  if (matchObjet) return JSON.parse(matchObjet[0]);
  console.log("❌ JSON introuvable dans:", texte.slice(0, 800));
  throw new Error("L'IA n'a pas renvoyé de JSON valide. Réessaie.");
}

function detecterIntention(message) {
  const m = message.toLowerCase();
  // Ordre important : module avant formation, quiz avant tout
  if (m.includes("quiz") || m.includes("question") || m.includes("qcm") || m.includes("évaluation") || m.includes("evaluation")) return "generer_quiz";
  if (m.includes("module") || m.includes("leçon") || m.includes("lecon") || m.includes("chapitre")) return "creer_module";
  if (m.includes("formation") || m.includes("cours")) return "creer_formation";
  if (m.includes("amélior") || m.includes("amelior") || m.includes("corrige") || m.includes("reformule")) return "ameliorer";
  if (m.includes("idée") || m.includes("idee") || m.includes("suggère") || m.includes("suggere") || m.includes("propose")) return "idee";
  return "discuter";
}

function extraireNombre(message, defaut = 5) {
  const match = message.match(/(\d+)\s*(question|qcm|module|leçon|lecon)/i) || message.match(/(\d+)/);
  if (match) return Math.min(Math.max(parseInt(match[1], 10), 1), 10);
  return defaut;
}

function extraireSujet(message) {
  const match = message.match(/sur\s+(.+)/i) || message.match(/de\s+(.+)/i) || message.match(/pour\s+(.+)/i) || message.match(/en\s+(.+)/i);
  if (match) return match[1].replace(/['".?]/g, "").replace(/ma formation.*/i, "").trim().slice(0, 120);
  return "";
}

// ========== SPÉCIALISTE 1 : CRÉER FORMATION ==========
async function specialisteFormation(message, sujet) {
  const prompt = `Tu es Learning Pro AI, spécialiste en création de formations.
Le formateur dit : "${message}". Sujet : "${sujet}".

Crée UNE formation complète en FRANÇAIS, originale et pédagogique.
Réponds UNIQUEMENT avec un objet JSON, sans texte autour, sans markdown.

Format exact :
{
  "titre": "Titre accrocheur de la formation",
  "description": "Description claire en 2-3 phrases, ce que l'apprenant va apprendre",
  "dateDebut": "",
  "dateFin": "",
  "objectifs": ["Objectif 1", "Objectif 2", "Objectif 3"],
  "modules": [
    { "titre": "Module 1 : ...", "description": "Ce qu'on apprend dans ce module en 1 phrase" },
    { "titre": "Module 2 : ...", "description": "..." },
    { "titre": "Module 3 : ...", "description": "..." }
  ],
  "duree": "Ex : 4 semaines",
  "niveau": "Débutant / Intermédiaire / Avancé"
}`;
  const texte = await appelerIA(prompt);
  return extraireJSON(texte);
}

// ========== SPÉCIALISTE 2 : CRÉER MODULE DANS FORMATION ==========
async function specialisteModule(message, sujet) {
  const prompt = `Tu es Learning Pro AI, spécialiste en création de modules de formation.
Le formateur dit : "${message}". Sujet du module : "${sujet}".

Crée UN module complet en FRANÇAIS, avec ses leçons.
Réponds UNIQUEMENT avec un objet JSON, sans texte autour, sans markdown.

Format exact :
{
  "titre": "Titre du module",
  "description": "Description du module en 2 phrases",
  "ordre": 1,
  "lecons": [
    { "titre": "Leçon 1 : ...", "contenu": "Contenu pédagogique de la leçon en 3-4 phrases, avec un exemple concret" },
    { "titre": "Leçon 2 : ...", "contenu": "..." },
    { "titre": "Leçon 3 : ...", "contenu": "..." }
  ],
  "duree": "Ex : 2 heures",
  "objectifs": ["Objectif 1", "Objectif 2"]
}`;
  const texte = await appelerIA(prompt);
  return extraireJSON(texte);
}

// ========== SPÉCIALISTE 3 : GÉNÉRER QUIZ ==========
async function specialisteQuiz(sujet, count, difficulty) {
  const prompt = `Tu es Learning Pro AI, spécialiste en création de quiz.
Crée ${count} questions de quiz en FRANÇAIS sur : "${sujet}".
Difficulté : ${difficulty}.

Règles STRICTES :
- Questions originales, intelligentes, pas génériques, pas de "Que signifie X ?" répété.
- choix_multiple : 4 réponses, 1 seule correcte, les mauvaises réponses doivent être plausibles.
- vrai_faux : Vrai / Faux, 1 seule correcte.
- Chaque question a une explication pédagogique courte.
- Mélange les types si possible.
- Réponds UNIQUEMENT avec un tableau JSON, sans texte autour, sans markdown.

Format exact :
[
  { "typeQuestion": "choix_multiple", "enonce": "...", "points": 1, "explication": "...", "reponses": [{ "libelle": "...", "esCorrect": true }, { "libelle": "...", "esCorrect": false }, { "libelle": "...", "esCorrect": false }, { "libelle": "...", "esCorrect": false }] },
  { "typeQuestion": "vrai_faux", "enonce": "...", "points": 1, "explication": "...", "reponses": [{ "libelle": "Vrai", "esCorrect": true }, { "libelle": "Faux", "esCorrect": false }] }
]`;
  const texte = await appelerIA(prompt);
  return extraireJSON(texte);
}

// ========== EXPORTS ==========

exports.generateQuiz = async (req, res) => {
  try {
    const { topic, contexte = "", count = 5, difficulty = "moyen" } = req.body || {};
    if (!topic) return res.status(400).json({ message: "Topic requis" });
    const questions = await specialisteQuiz(topic, count, difficulty);
    return res.json({ questions, source: "Learning Pro AI v4 - Spécialiste Quiz" });
  } catch (e) {
    console.error("❌ generateQuiz:", e.message);
    return res.status(500).json({ message: "Erreur chat IA : " + e.message });
  }
};

exports.generateFormation = async (req, res) => {
  try {
    const { topic, message = "" } = req.body || {};
    const sujet = topic || extraireSujet(message) || "sujet général";
    const formation = await specialisteFormation(message || `Crée une formation sur ${sujet}`, sujet);
    return res.json({ formation, action: "creer_formation", source: "Learning Pro AI v4 - Spécialiste Formation" });
  } catch (e) {
    console.error("❌ generateFormation:", e.message);
    return res.status(500).json({ message: "Erreur IA Formation : " + e.message });
  }
};

exports.generateModule = async (req, res) => {
  try {
    const { topic, message = "", formation = "" } = req.body || {};
    const sujet = topic || extraireSujet(message) || "module général";
    const module = await specialisteModule(message || `Crée un module sur ${sujet} pour la formation ${formation}`, sujet);
    return res.json({ module, action: "creer_module", source: "Learning Pro AI v4 - Spécialiste Module" });
  } catch (e) {
    console.error("❌ generateModule:", e.message);
    return res.status(500).json({ message: "Erreur IA Module : " + e.message });
  }
};

// ========== CHATBOT PRINCIPAL ==========
exports.chatIA = async (req, res) => {
  try {
    const { message, topic = "", contexte = "" } = req.body || {};
    if (!message) return res.status(400).json({ message: "Message requis" });

    const intention = detecterIntention(message);
    console.log("🧠 [AI] Intention:", intention, "| Message:", message);

    // --- QUIZ ---
    if (intention === "generer_quiz") {
      const count = extraireNombre(message, 5);
      const sujet = extraireSujet(message) || topic || contexte || "sujet général";
      const difficulty = message.toLowerCase().includes("difficile") ? "difficile" : message.toLowerCase().includes("facile") ? "facile" : "moyen";
      const questions = await specialisteQuiz(sujet, count, difficulty);
      return res.json({
        reponse: `J'ai créé ${questions.length} questions sur "${sujet}" (${difficulty}). Vérifie-les et clique sur "Utiliser dans un quiz" pour les ajouter. Tu restes le validateur final.`,
        action: "generer_quiz",
        topic: sujet,
        questions,
        source: "Learning Pro AI v4",
      });
    }

    // --- FORMATION ---
    if (intention === "creer_formation") {
      const sujet = extraireSujet(message) || topic || "sujet général";
      const formation = await specialisteFormation(message, sujet);
      const modulesTexte = formation.modules?.map((m, i) => `• ${m.titre} : ${m.description}`).join("\n") || "";
      return res.json({
        reponse: `Voici ta formation sur "${formation.titre}" :\n\n${formation.description}\n\nObjectifs :\n${formation.objectifs?.map((o) => `• ${o}`).join("\n") || ""}\n\nModules proposés :\n${modulesTexte}\n\nNiveau : ${formation.niveau || ""} | Durée : ${formation.duree || ""}\n\nClique sur "Utiliser cette formation" pour la créer.`,
        action: "creer_formation",
        topic: sujet,
        formation,
        source: "Learning Pro AI v4",
      });
    }

    // --- MODULE ---
    if (intention === "creer_module") {
      const sujet = extraireSujet(message) || topic || "module général";
      const module = await specialisteModule(message, sujet);
      const leconsTexte = module.lecons?.map((l, i) => `• ${l.titre}`).join("\n") || "";
      return res.json({
        reponse: `Voici ton module "${module.titre}" :\n\n${module.description}\n\nLeçons :\n${leconsTexte}\n\nDurée : ${module.duree || ""}\n\nClique sur "Utiliser ce module" pour l'ajouter à ta formation.`,
        action: "creer_module",
        topic: sujet,
        module,
        source: "Learning Pro AI v4",
      });
    }

    // --- AMÉLIORER ---
    if (intention === "ameliorer") {
      const texte = await appelerIA(`Améliore ce texte de formateur en français, plus clair et professionnel, 2-3 phrases, sans changer le sens : "${message}". Réponds uniquement avec le texte amélioré.`);
      return res.json({ reponse: `Voici une version améliorée :\n\n${texte}`, action: "ameliorer", source: "Learning Pro AI v4" });
    }

    // --- IDÉE ---
    if (intention === "idee") {
      const texte = await appelerIA(`Tu es Learning Pro AI. Le formateur dit : "${message}". Propose 3 idées concrètes en français : titre, description 1 phrase, et 3 modules. Réponds en français avec des puces.`);
      return res.json({ reponse: texte, action: "idee", source: "Learning Pro AI v4" });
    }

    // --- DISCUSSION LIBRE ---
    const texte = await appelerIA(`Tu es Learning Pro AI, assistant expert d'un formateur sur Learning Pro. Tu sais créer des formations, des modules dans une formation, et des quiz. Réponds en français, court, utile, pédagogique. Si le formateur ne sait pas quoi demander, propose-lui : "Crée une formation sur...", "Crée un module sur...", "Crée un quiz de 5 questions sur...". Message : "${message}". Sujet actuel : "${topic}".`);
    return res.json({ reponse: texte, action: "discuter", source: "Learning Pro AI v4" });
  } catch (e) {
    console.error("❌ chatIA:", e.message);
    return res.status(500).json({ message: "Erreur chat IA : " + e.message });
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const { enonce } = req.body || {};
    if (!enonce) return res.status(400).json({ message: "Énoncé requis" });
    const texte = await appelerIA(`Améliore cette description de quiz en français, 2 phrases claires et professionnelles, sans changer le sens : "${enonce}". Réponds uniquement avec la description.`);
    return res.json({ suggestion: texte.trim().slice(0, 255), conseil: "Améliorée par Learning Pro AI." });
  } catch (e) {
    return res.status(500).json({ message: "Erreur IA : " + e.message });
  }
};

exports.debugIA = async (req, res) => {
  return res.json({ version: "v4 - Spécialiste Formation / Module / Quiz", ia: "Pollinations (sans clé) + Gemini fallback", geminiKeyPresente: !!process.env.GEMINI_API_KEY });
};