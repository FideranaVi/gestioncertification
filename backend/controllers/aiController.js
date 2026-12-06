// Learning Pro AI v6.4 FINAL - GROQ - VRAIE IA Spécialiste Formateur
// 1er choix : GROQ avec openai/gpt-oss-120b (gratuit, rapide, stable)
// 2ème choix : Pollinations (sans clé)
// 3ème choix : Gemini (si GEMINI_API_KEY)
// Dans ce projet :
// - Formation = titre + description + modules
// - Module BDD = codeModule / titreModule / descriptionModule / ordre / numFormation / contenu (TEXT)
// - Module IA = titreModule + descriptionModule + contenus PDF / VIDEO / LINK avec lienSuggere = VRAIE URL
// - Quiz = questions choix_multiple / vrai_faux
// FIX v6.4 : modules alignés sur le modèle Module (titreModule / descriptionModule / contenu)
// FIX v6.3 : description max 250 caractères (MySQL = 255 max), titre max 100

const GROQ_KEY = process.env.GROQ_API_KEY;
const GEMINI_KEY = process.env.GEMINI_API_KEY;

// ========== LIENS RÉELS DE SECOURS - SI L'IA OUBLIE LE LIEN ==========
function genererLienReel(type, sujet, titre) {
  const s = `${sujet} ${titre}`.toLowerCase();
  const query = encodeURIComponent(`${sujet} ${titre}`.slice(0, 80));
  if (type === "video") return `https://www.youtube.com/results?search_query=${query}`;
  if (s.includes("python")) return "https://docs.python.org/3/";
  if (s.includes("javascript") || s.includes("js") || s.includes("react") || s.includes("html") || s.includes("css") || s.includes("web")) return "https://developer.mozilla.org/fr/docs/Web";
  if (s.includes("java") && !s.includes("javascript")) return "https://docs.oracle.com/javase/tutorial/";
  if (s.includes("sql") || s.includes("mysql") || s.includes("base de donn")) return "https://www.w3schools.com/sql/";
  if (s.includes("php")) return "https://www.php.net/manual/fr/";
  if (s.includes("node") || s.includes("express")) return "https://nodejs.org/fr/docs";
  if (s.includes("excel") || s.includes("bureautique")) return "https://support.microsoft.com/fr-fr/excel";
  if (s.includes("anglais")) return "https://www.bbc.co.uk/learningenglish/";
  if (s.includes("comptab") || s.includes("gestion")) return "https://www.economie.gouv.fr/entreprises";
  if (type === "pdf") return "https://www.w3schools.com/";
  return "https://developer.mozilla.org/fr/docs/Web";
}

function completerContenus(contenus, sujet) {
  if (!Array.isArray(contenus)) contenus = [];
  return contenus.map((c) => {
    const type = (c.type || "link").toLowerCase();
    const typeNormalise = type === "lien" ? "link" : type === "vidéo" ? "video" : type;
    let lien = c.lienSuggere || c.lien || c.url || "";
    if (!lien || !lien.startsWith("http") || lien.includes("exemple") || lien.includes("...") || lien === "https://...") {
      lien = genererLienReel(typeNormalise, sujet, c.titre || sujet);
    }
    return {
      type: typeNormalise,
      titre: String(c.titre || `Contenu ${typeNormalise}`).slice(0, 100),
      description: String(c.description || `Ressource sur ${sujet}`).slice(0, 250),
      lienSuggere: lien,
    };
  });
}

// Coupe proprement à 250 sans couper un mot au milieu si possible
function couper250(texte) {
  const t = String(texte || "").trim();
  if (t.length <= 250) return t;
  const coupe = t.slice(0, 247);
  const dernierEspace = coupe.lastIndexOf(" ");
  return (dernierEspace > 150 ? coupe.slice(0, dernierEspace) : coupe) + "...";
}

// ========== FIX MODULE BDD : aligne le module IA sur ton modèle Module ==========
// Ton modèle : titreModule / descriptionModule / ordre / numFormation / contenu (TEXT)
// On renvoie LES DEUX : les vrais noms BDD + les alias, pour que :
// - ton backend qui lit titreModule / descriptionModule trouve ses champs
// - ton frontend qui lit titre / description trouve aussi les siens
// - contenu = JSON string des contenus (parce que ta colonne contenu est TEXT)
function normaliserModulePourBDD(m, index, sujet) {
  const titreModule = String(m.titreModule || m.titre || m.nomModule || m.nom || `Module ${index + 1}`).slice(0, 150);
  const descriptionModule = couper250(m.descriptionModule || m.description || m.resume || "");
  const ordre = Number(m.ordre ?? m.ordreModule ?? index + 1) || index + 1;
  const contenus = completerContenus(m.contenus || m.contenu || [], sujet);
  return {
    // Vrais noms BDD - CE QUE TON BACKEND ATTEND
    titreModule,
    descriptionModule,
    ordre,
    contenu: JSON.stringify(contenus),
    // Alias pour ton frontend / ton ancien code
    titre: titreModule.slice(0, 100),
    description: descriptionModule,
    ordreModule: ordre,
    contenus,
  };
}

function normaliserModulesPourBDD(modules, sujet) {
  if (!Array.isArray(modules)) return [];
  return modules.map((m, i) => normaliserModulePourBDD(m, i, sujet));
}

// ========== APPEL IA - GROQ EN PREMIER ==========
async function appelerGroq(prompt) {
  if (!GROQ_KEY) throw new Error("Pas de clé GROQ");
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${GROQ_KEY}`,
    },
    body: JSON.stringify({
      model: "openai/gpt-oss-120b",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
      max_tokens: 4000,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.log("❌ [AI] Groq status", res.status, JSON.stringify(data).slice(0, 500));
    throw new Error(`Groq status ${res.status} : ${data?.error?.message || ""}`);
  }
  const texte = data?.choices?.[0]?.message?.content || "";
  if (!texte || texte.length < 10) throw new Error("Groq vide");
  return texte;
}

async function appelerPollinations(prompt) {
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
  if (!res.ok) throw new Error(`Pollinations status ${res.status}`);
  const texte = data?.choices?.[0]?.message?.content || "";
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
  const erreurs = [];
  try {
    console.log("🤖 [AI] Groq...");
    const t = await appelerGroq(prompt);
    console.log("✅ [AI] Groq OK");
    return t;
  } catch (e) { console.log("⚠ Groq échoué:", e.message); erreurs.push("Groq: " + e.message); }
  try {
    console.log("🤖 [AI] Pollinations...");
    const t = await appelerPollinations(prompt);
    console.log("✅ [AI] Pollinations OK");
    return t;
  } catch (e) { console.log("⚠ Pollinations échoué:", e.message); erreurs.push("Pollinations: " + e.message); }
  try {
    console.log("🤖 [AI] Gemini...");
    const t = await appelerGemini(prompt);
    console.log("✅ [AI] Gemini OK");
    return t;
  } catch (e) { console.log("⚠ Gemini échoué:", e.message); erreurs.push("Gemini: " + e.message); }
  throw new Error("Toutes les IA ont échoué : " + erreurs.join(" | ") + " | Vérifie que GROQ_API_KEY est bien dans Render > backend > Environment et que le backend est Live.");
}

// ========== EXTRAIRE JSON ROBUSTE ==========
function extraireJSON(texte) {
  let propre = texte.replace(/```json/gi, "").replace(/```/g, "").trim();
  try { return JSON.parse(propre); } catch {}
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
        if (echappe) echappe = false;
        else if (c === "\\") echappe = true;
        else if (c === '"') dansChaine = false;
        continue;
      }
      if (c === '"') { dansChaine = true; continue; }
      if (c === ouvrant) profondeur++;
      if (c === fermant) {
        profondeur--;
        if (profondeur === 0) {
          const candidat = propre.slice(start, i + 1);
          try { return JSON.parse(candidat); } catch {}
          break;
        }
      }
    }
  }
  console.log("❌ JSON introuvable dans:", texte.slice(0, 1000));
  throw new Error("L'IA n'a pas renvoyé de JSON valide. Réessaie.");
}

// ========== COMPRENDRE LE FORMATEUR ==========
function detecterIntention(message) {
  const m = message.toLowerCase();
  if (m.includes("quiz") || m.includes("question") || m.includes("qcm") || m.includes("évaluation") || m.includes("evaluation") || m.includes("examen")) return "generer_quiz";
  if (m.includes("module") || m.includes("leçon") || m.includes("lecon") || m.includes("chapitre") || m.includes("pdf") || m.includes("vidéo") || m.includes("video") || m.includes("link") || m.includes("lien")) return "creer_module";
  if (m.includes("formation") || m.includes("cours") || m.includes("programme") || m.includes("prépare") || m.includes("prepare") || m.includes("crée une") || m.includes("cree une")) return "creer_formation";
  if (m.includes("amélior") || m.includes("amelior") || m.includes("corrige") || m.includes("reformule") || m.includes("ameliore")) return "ameliorer";
  if (m.includes("idée") || m.includes("idee") || m.includes("suggère") || m.includes("suggere") || m.includes("propose") || m.includes("inspiration")) return "idee";
  if (m.includes("parle") || m.includes("explique") || m.includes("c'est quoi") || m.includes("cest quoi") || m.includes("apprends") || m.includes("apprend")) return "expliquer";
  return "discuter";
}
function extraireNombreModules(message, defaut = 3) {
  const match = message.match(/(\d+)\s*(module|chapitre)/i);
  if (match) return Math.min(Math.max(parseInt(match[1], 10), 1), 15);
  return defaut;
}
function extraireNombreQuestions(message, defaut = 5) {
  const match = message.match(/(\d+)\s*(question|qcm)/i) || message.match(/quiz de (\d+)/i);
  if (match) return Math.min(Math.max(parseInt(match[1], 10), 1), 10);
  return defaut;
}
function extraireSujet(message) {
  let s = message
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
    .trim();
  s = s.replace(/^["'«]+|["'».?]+$/g, "").trim();
  if (!s || s.length < 2) return "";
  return s.slice(0, 120);
}
function extraireTexteAAmeliorer(message) {
  const match = message.match(/amélior\w* (ma |mon |la )?description (de formation )?(de |sur |:)?\s*(.+)/i)
    || message.match(/amélior\w*.*?:\s*(.+)/i)
    || message.match(/:\s*(.+)/);
  if (match && match[match.length - 1] && match[match.length - 1].length > 3) return match[match.length - 1].trim();
  return message;
}

// ========== NORMALISATION QUIZ ==========
function normaliserQuestions(brut) {
  const liste = Array.isArray(brut) ? brut : brut.questions || brut.quiz || [];
  return liste.filter(Boolean).map((q, i) => {
    const type = q.typeQuestion === "vrai_faux" ? "vrai_faux" : "choix_multiple";
    let reponses = Array.isArray(q.reponses) ? q.reponses : [];
    if (!reponses.length && Array.isArray(q.options)) reponses = q.options.map((o) => ({ libelle: typeof o === "string" ? o : o.libelle || o.texte || "", esCorrect: !!o.esCorrect || !!o.correct }));
    reponses = reponses.filter((r) => r && (r.libelle || r.texte)).map((r) => ({
      libelle: String(r.libelle || r.texte || "").slice(0, 300),
      esCorrect: !!r.esCorrect || !!r.correct || !!r.estCorrect,
    }));
    if (!reponses.some((r) => r.esCorrect) && reponses.length) reponses[0].esCorrect = true;
    if (type === "vrai_faux") {
      reponses = [
        { libelle: "Vrai", esCorrect: reponses.find((r) => /vrai/i.test(r.libelle))?.esCorrect || false },
        { libelle: "Faux", esCorrect: reponses.find((r) => /faux/i.test(r.libelle))?.esCorrect || false },
      ];
      if (!reponses.some((r) => r.esCorrect)) reponses[0].esCorrect = true;
    }
    while (type === "choix_multiple" && reponses.length < 4) reponses.push({ libelle: `Option ${reponses.length + 1}`, esCorrect: false });
    if (type === "choix_multiple") reponses = reponses.slice(0, 4);
    return {
      typeQuestion: type,
      enonce: String(q.enonce || q.question || `Question ${i + 1}`).slice(0, 500),
      points: Number(q.points) || 1,
      explication: String(q.explication || q.explanation || "Bonne réponse à retenir.").slice(0, 500),
      reponses,
    };
  }).filter((q) => q.enonce && q.reponses.length >= 2);
}

// ========== SPÉCIALISTE 1 : FORMATION - VRAIS LIENS + 250 CARACTÈRES ==========
async function specialisteFormation(message, sujet, nbModules) {
  const prompt = `Tu es Learning Pro AI, spécialiste en création de formations professionnelles.
Le formateur demande : "${message}".
Sujet : "${sujet}".
Nombre de modules EXACT à créer : ${nbModules}.
Crée UNE formation complète en FRANÇAIS, originale, pédagogique.
Réponds UNIQUEMENT avec un objet JSON, sans texte avant ou après, sans markdown, sans \`\`\`.
Format exact :
{
  "titre": "Titre accrocheur et clair, max 80 caractères",
  "description": "Description COURTE, max 200 caractères, 1-2 phrases max : ce que l'apprenant va apprendre",
  "objectifs": ["Objectif concret 1", "Objectif concret 2", "Objectif concret 3", "Objectif concret 4"],
  "modules": [
    { "titreModule": "Module 1 : ...", "descriptionModule": "Description COURTE max 200 caractères, 1 phrase", "ordre": 1, "contenus": [
      { "type": "pdf", "titre": "...", "description": "Max 200 caractères", "lienSuggere": "https://..." },
      { "type": "video", "titre": "...", "description": "Max 200 caractères", "lienSuggere": "https://..." },
      { "type": "link", "titre": "...", "description": "Max 200 caractères", "lienSuggere": "https://..." }
    ] }
  ],
  "duree": "Ex : 4 semaines",
  "niveau": "Débutant"
}
Règles : ${nbModules} modules exactement, numérotés Module 1 à Module ${nbModules}, progression logique. Chaque module a 3 contenus : 1 PDF + 1 VIDEO + 1 LINK.
IMPORTANT : les champs du module s'appellent OBLIGATOIREMENT titreModule, descriptionModule, ordre.
RÈGLE LONGUEUR - OBLIGATOIRE : titreModule max 80 caractères, descriptionModule max 200 caractères. Si tu dépasses, la base de données refuse.
RÈGLE LIENS RÉELS - TRÈS IMPORTANT :
Chaque contenu DOIT avoir un "lienSuggere" avec une VRAIE URL qui existe vraiment.
- Pour LINK : utilise uniquement des sites officiels connus : docs.python.org, developer.mozilla.org, w3schools.com, openclassrooms.com, docs.oracle.com, nodejs.org, php.net, etc. N'invente JAMAIS un domaine.
- Pour VIDEO : donne un lien de recherche YouTube réel : https://www.youtube.com/results?search_query=ton+sujet
- Pour PDF : donne un lien vers la doc officielle ou un cours connu.
Si tu n'es pas sûr d'une URL exacte, donne la page d'accueil du site officiel (ex: https://docs.python.org/3/), pas une URL inventée.
Ne mets JAMAIS "https://..." ou "Ex : https://..." comme lien.`;
  const texte = await appelerIA(prompt);
  const formation = extraireJSON(texte);
  formation.titre = String(formation.titre || `Formation ${sujet}`).slice(0, 100);
  formation.description = couper250(formation.description || `Apprendre ${sujet} pas à pas.`);
  if (!Array.isArray(formation.modules)) formation.modules = [];
  if (!Array.isArray(formation.objectifs)) formation.objectifs = [`Comprendre ${sujet}`, `Pratiquer ${sujet}`];
  formation.objectifs = formation.objectifs.map((o) => String(o).slice(0, 250));
  // ✅ FIX BDD : chaque module est normalisé vers titreModule / descriptionModule / ordre / contenu
  formation.modules = normaliserModulesPourBDD(formation.modules, sujet);
  // Si l'IA a oublié des modules, on complète avec des modules par défaut alignés BDD
  while (formation.modules.length < nbModules) {
    const i = formation.modules.length;
    formation.modules.push(normaliserModulePourBDD({
      titreModule: `Module ${i + 1} : ${sujet}`,
      descriptionModule: couper250(`Apprendre ${sujet}, partie ${i + 1}.`),
      ordre: i + 1,
      contenus: [
        { type: "pdf", titre: `Cours PDF - ${sujet}`, description: couper250(`Cours complet à télécharger sur ${sujet}`), lienSuggere: genererLienReel("pdf", sujet, sujet) },
        { type: "video", titre: `Vidéo - ${sujet}`, description: couper250(`Démonstration en vidéo sur ${sujet}`), lienSuggere: genererLienReel("video", sujet, sujet) },
        { type: "link", titre: `Lien utile - ${sujet}`, description: couper250(`Documentation sur ${sujet}`), lienSuggere: genererLienReel("link", sujet, sujet) },
      ],
    }, i, sujet));
  }
  formation.modules = formation.modules.slice(0, nbModules);
  return formation;
}

// ========== SPÉCIALISTE 2 : MODULE - PDF / VIDEO / LINK - VRAIS LIENS + 250 ==========
async function specialisteModule(message, sujet) {
  const prompt = `Tu es Learning Pro AI, spécialiste en création de modules pour Learning Pro.
Le formateur demande : "${message}".
Sujet du module : "${sujet}".
ATTENTION - Dans ce projet, un module ne contient PAS de leçons en texte.
Un module contient 3 types de contenu : PDF (document à télécharger), VIDEO (vidéo à regarder), LINK (lien externe utile).
Crée UN module complet en FRANÇAIS.
Réponds UNIQUEMENT avec un objet JSON, sans texte avant ou après, sans markdown, sans \`\`\`.
Format exact :
{
  "titreModule": "Titre clair du module, max 80 caractères",
  "descriptionModule": "Description COURTE max 200 caractères, 1-2 phrases",
  "ordre": 1,
  "duree": "Ex : 2 heures",
  "objectifs": ["Objectif 1", "Objectif 2"],
  "contenus": [
    { "type": "pdf", "titre": "Titre du PDF", "description": "Max 200 caractères", "lienSuggere": "https://..." },
    { "type": "video", "titre": "Titre de la vidéo", "description": "Max 200 caractères", "lienSuggere": "https://..." },
    { "type": "link", "titre": "Titre du lien utile", "description": "Max 200 caractères", "lienSuggere": "https://..." }
  ]
}
Règles : contenus = exactement 1 PDF + 1 VIDEO + 1 LINK, titres concrets et différents.
IMPORTANT : les champs du module s'appellent OBLIGATOIREMENT titreModule, descriptionModule, ordre.
RÈGLE LONGUEUR - OBLIGATOIRE : titreModule max 80 caractères, descriptionModule max 200 caractères.
RÈGLE LIENS RÉELS - TRÈS IMPORTANT :
Chaque contenu DOIT avoir un "lienSuggere" avec une VRAIE URL qui existe.
- LINK : uniquement sites officiels connus : docs.python.org, developer.mozilla.org, w3schools.com, openclassrooms.com, etc. N'invente JAMAIS un domaine.
- VIDEO : https://www.youtube.com/results?search_query=ton+sujet
- PDF : lien vers doc officielle ou cours connu.
Si tu n'es pas sûr, donne la page d'accueil du site officiel, pas une URL inventée. Ne mets JAMAIS "https://..." ou "Ex : https://...".`;
  const texte = await appelerIA(prompt);
  const brut = extraireJSON(texte);
  const module = normaliserModulePourBDD(brut, 0, sujet);
  module.duree = brut.duree || "2 heures";
  module.objectifs = Array.isArray(brut.objectifs) ? brut.objectifs.map((o) => String(o).slice(0, 250)) : [`Comprendre ${sujet}`];
  return module;
}

// ========== SPÉCIALISTE 3 : QUIZ ==========
async function specialisteQuiz(sujet, count, difficulty) {
  const prompt = `Tu es Learning Pro AI, spécialiste en création de quiz.
Crée ${count} questions de quiz en FRANÇAIS sur : "${sujet}".
Difficulté : ${difficulty}.
Règles STRICTES :
- Questions originales, intelligentes, concrètes, pas génériques.
- Ne répète pas "Que signifie..." à chaque question.
- choix_multiple : 4 réponses, 1 seule correcte, les mauvaises doivent être plausibles.
- vrai_faux : Vrai / Faux, 1 seule correcte.
- Chaque question a une explication pédagogique courte.
- Mélange les types.
- Réponds UNIQUEMENT avec un tableau JSON, sans texte avant ou après, sans markdown, sans \`\`\`.
Format exact :
[
  { "typeQuestion": "choix_multiple", "enonce": "...", "points": 1, "explication": "...", "reponses": [{ "libelle": "...", "esCorrect": true }, { "libelle": "...", "esCorrect": false }, { "libelle": "...", "esCorrect": false }, { "libelle": "...", "esCorrect": false }] },
  { "typeQuestion": "vrai_faux", "enonce": "...", "points": 1, "explication": "...", "reponses": [{ "libelle": "Vrai", "esCorrect": true }, { "libelle": "Faux", "esCorrect": false }] }
]`;
  const texte = await appelerIA(prompt);
  const brut = extraireJSON(texte);
  const questions = normaliserQuestions(brut);
  if (!questions.length) throw new Error("L'IA n'a pas généré de questions valides. Réessaie.");
  return questions;
}

// ========== EXPORTS ==========
exports.generateQuiz = async (req, res) => {
  try {
    const { topic, count = 5, difficulty = "moyen" } = req.body || {};
    if (!topic) return res.status(400).json({ message: "Topic requis" });
    const questions = await specialisteQuiz(topic, count, difficulty);
    return res.json({ questions, source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b" });
  } catch (e) {
    console.error("❌ generateQuiz:", e.message);
    return res.status(500).json({ message: "Erreur chat IA : " + e.message });
  }
};
exports.generateFormation = async (req, res) => {
  try {
    const { topic, message = "", nbModules = 3 } = req.body || {};
    const sujet = topic || extraireSujet(message) || "sujet général";
    const formation = await specialisteFormation(message || `Crée une formation sur ${sujet}`, sujet, nbModules);
    return res.json({ formation, action: "creer_formation", source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b" });
  } catch (e) {
    console.error("❌ generateFormation:", e.message);
    return res.status(500).json({ message: "Erreur IA Formation : " + e.message });
  }
};
exports.generateModule = async (req, res) => {
  try {
    const { topic, message = "", formation = "" } = req.body || {};
    const sujet = topic || extraireSujet(message) || "module général";
    const module = await specialisteModule(message || `Crée un module sur ${sujet}`, sujet);
    return res.json({ module, action: "creer_module", source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b" });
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
    console.log("🧠 [AI v6.4 FINAL Groq] Intention:", intention, "| Message:", message);
    if (intention === "generer_quiz") {
      const count = extraireNombreQuestions(message, 5);
      const sujet = extraireSujet(message) || topic || contexte || "sujet général";
      const difficulty = message.toLowerCase().includes("difficile") ? "difficile" : message.toLowerCase().includes("facile") ? "facile" : "moyen";
      const questions = await specialisteQuiz(sujet, count, difficulty);
      return res.json({
        reponse: `J'ai créé ${questions.length} questions sur "${sujet}" (${difficulty}). Vérifie-les et clique sur "Utiliser dans un quiz" pour les ajouter. Tu restes le validateur final.`,
        action: "generer_quiz", topic: sujet, questions, source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b",
      });
    }
    if (intention === "creer_formation") {
      const nbModules = extraireNombreModules(message, 3);
      const sujet = extraireSujet(message) || topic || "sujet général";
      const formation = await specialisteFormation(message, sujet, nbModules);
      const modulesTexte = formation.modules?.map((m) => {
        const contenus = m.contenus?.map((c) => {
          const emoji = c.type === "pdf" ? "📄 PDF" : c.type === "video" ? "🎥 VIDÉO" : "🔗 LINK";
          const lien = c.lienSuggere ? `\n      🔗 Lien réel à vérifier : ${c.lienSuggere}` : "";
          return `    ${emoji} : ${c.titre}${lien}`;
        }).join("\n") || "";
        return `• ${m.titreModule} : ${m.descriptionModule}\n${contenus}`;
      }).join("\n") || "";
      return res.json({
        reponse: `Voici ta formation sur "${formation.titre}" :\n\n${formation.description}\n\nObjectifs :\n${formation.objectifs?.map((o) => `• ${o}`).join("\n") || ""}\n\nModules proposés (${formation.modules?.length || 0}) :\n${modulesTexte}\n\nNiveau : ${formation.niveau || ""} | Durée : ${formation.duree || ""}\n\nClique sur "Utiliser cette formation" pour la créer. Vérifie chaque lien avant de le donner aux apprenants.`,
        action: "creer_formation", topic: sujet, formation, source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b",
      });
    }
    if (intention === "creer_module") {
      const sujet = extraireSujet(message) || topic || "module général";
      const module = await specialisteModule(message, sujet);
      const contenusTexte = module.contenus?.map((c) => {
        const emoji = c.type === "pdf" ? "📄 PDF" : c.type === "video" ? "🎥 VIDÉO" : "🔗 LINK";
        const lien = c.lienSuggere ? `\n  🔗 Lien réel à vérifier : ${c.lienSuggere}` : "";
        return `• ${emoji} : ${c.titre} - ${c.description}${lien}`;
      }).join("\n") || "";
      return res.json({
        reponse: `Voici ton module "${module.titreModule}" :\n\n${module.descriptionModule}\n\nContenus à ajouter (comme dans ton projet) :\n${contenusTexte}\n\nDurée : ${module.duree || ""}\n\n✅ Chaque contenu a maintenant un VRAI lien à vérifier. Clique dessus, vérifie que ça marche, puis colle-le dans ton module.\n\nClique sur "Utiliser ce module" pour l'ajouter à ta formation.`,
        action: "creer_module", topic: sujet, module, source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b",
      });
    }
    if (intention === "ameliorer") {
      const texteAAmeliorer = extraireTexteAAmeliorer(message);
      const texte = await appelerIA(`Tu es un expert en pédagogie. Améliore ce texte de formateur en français, plus clair, plus professionnel, plus attractif pour les apprenants, max 200 caractères, 1-2 phrases, sans changer le sens. Texte à améliorer : "${texteAAmeliorer}". Réponds uniquement avec le texte amélioré, sans introduction.`);
      return res.json({ reponse: `Voici une version améliorée :\n\n${couper250(texte)}`, action: "ameliorer", suggestion: couper250(texte), source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b" });
    }
    if (intention === "idee") {
      const sujet = extraireSujet(message) || topic || "sujet général";
      const texte = await appelerIA(`Tu es Learning Pro AI, expert en formation. Le formateur demande : "${message}". Sujet : "${sujet}". Propose 3 idées de formation CONCRÈTES et ORIGINALES en français. Pour chaque idée : titre accrocheur, description en 1 phrase max 200 caractères, public cible, et 3 modules avec pour chacun 1 PDF + 1 VIDEO + 1 LINK + un lienSuggere avec une VRAIE URL qui existe (site officiel connu). Réponds en français avec des puces, clair et motivant.`);
      return res.json({ reponse: texte, action: "idee", source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b" });
    }
    if (intention === "expliquer") {
      const sujet = extraireSujet(message) || message;
      const texte = await appelerIA(`Tu es Learning Pro AI, professeur pédagogue. Explique "${sujet}" en français, simplement, comme à un débutant mais sans être enfantin. Structure : 1) C'est quoi en 2 phrases, 2) Un exemple concret, 3) Pourquoi c'est utile. Termine par : "Tu veux que je te prépare une formation, un module ou un quiz sur ${sujet} ?". Réponds en français, court et clair.`);
      return res.json({ reponse: texte, action: "expliquer", source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b" });
    }
    const texte = await appelerIA(`Tu es Learning Pro AI, assistant expert d'un formateur sur Learning Pro. Tu sais créer des formations complètes avec modules (chaque module = 1 PDF + 1 VIDEO + 1 LINK avec un vrai lien à vérifier), des modules, et des quiz. Tu sais aussi expliquer un concept, donner des idées, et améliorer une description. Réponds en français, court, utile, pédagogique, comme un vrai assistant. Si le formateur ne sait pas quoi demander, propose-lui : "Crée une formation sur...", "Crée un module sur...", "Crée un quiz de 5 questions sur...". Message du formateur : "${message}". Sujet actuel : "${topic}".`);
    return res.json({ reponse: texte, action: "discuter", source: "Learning Pro AI v6.4 FINAL - Groq gpt-oss-120b" });
  } catch (e) {
    console.error("❌ chatIA:", e.message);
    return res.status(500).json({ message: "Erreur chat IA : " + e.message });
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const { enonce } = req.body || {};
    if (!enonce) return res.status(400).json({ message: "Énoncé requis" });
    const texte = await appelerIA(`Améliore cette description en français, max 200 caractères, 1-2 phrases claires et professionnelles, sans changer le sens : "${enonce}". Réponds uniquement avec la description.`);
    return res.json({ suggestion: couper250(texte.trim()), conseil: "Améliorée par Learning Pro AI." });
  } catch (e) {
    return res.status(500).json({ message: "Erreur IA : " + e.message });
  }
};

exports.debugIA = async (req, res) => {
  return res.json({ version: "v6.4 FINAL - Groq openai/gpt-oss-120b + VRAIS LIENS + 250 caracteres + Module BDD titreModule/descriptionModule/ordre/contenu + Spécialiste Formation / Module PDF-VIDEO-LINK / Quiz", ia: "Groq gpt-oss-120b (principal) + Pollinations + Gemini fallback", groqKeyPresente: !!process.env.GROQ_API_KEY, geminiKeyPresente: !!process.env.GEMINI_API_KEY });
};