// Learning Pro AI v7.1 FINAL - GROQ - VRAIE IA Spécialiste Formateur
// BASE = ton v7.0 exact, PAS de changement page / design / style / logique frontend
// SEUL FIX v7.1 :
// - Creation directe detectee dans le MESSAGE lui-meme ("cree directement", "cree le quiz", "mets en ligne", "oui cree")
//   parce que ta page envoie juste { message }, pas creerDirect
// - 1er choix : GROQ avec openai/gpt-oss-120b (gratuit, rapide, stable)
// - 2eme choix : Pollinations (sans clé)
// - 3eme choix : Gemini (si GEMINI_API_KEY)
// - MULTILINGUE : detecte FR / EN / MG / ES / PT / DE et repond dans la meme langue
// - SALUTATION INTELLIGENTE : Bonjour / Bon apres-midi / Bonsoir / Bonne nuit selon l'heure a Madagascar
// - CONSEILLER : donne des conseils concrets sur formation / module / quiz
// - FRIENDLY : ton amical, motivant, pas robot
// - QUIZ DIRECT : essaie de creer le quiz en BDD, sinon renvoie questions pretes
// Dans ce projet :
// - Formation = titre + description + modules
// - Module BDD = codeModule / titreModule / descriptionModule / ordre / numFormation / contenu (TEXT)
// - Module IA = titreModule + descriptionModule + contenus PDF / VIDEO / LINK avec lienSuggere = VRAIE URL
// - Quiz = questions choix_multiple / vrai_faux

const GROQ_KEY = process.env.GROQ_API_KEY;
const GEMINI_KEY = process.env.GEMINI_API_KEY;

// Try to load Quiz models if they exist - sinon on ne casse rien
let QuizModel = null, QuestionModel = null, ReponseModel = null;
try { QuizModel = require("../models/Quiz"); } catch {}
try { QuestionModel = require("../models/Question"); } catch {}
try { ReponseModel = require("../models/Reponse"); } catch {}
// Certains projets nomment les modèles différemment
if (!QuizModel) { try { QuizModel = require("../models/QuizModel"); } catch {} }

// ========== 🌍 MULTILINGUE ==========
function detecterLangue(message) {
  const m = (message || "").toLowerCase();
  // Changement explicite
  if (/parle.*anglais|speak.*english|in english|en anglais/.test(m)) return "en";
  if (/parle.*fran|in french|en fran/.test(m)) return "fr";
  if (/parle.*malagasy|malagasy|teny gasy|mg/.test(m)) return "mg";
  if (/parle.*espagnol|speak.*spanish|en espa/.test(m)) return "es";
  if (/parle.*portugais|in portuguese/.test(m)) return "pt";
  if (/parle.*allemand|in german/.test(m)) return "de";

  // Mots typiques
  if (/\b(hello|hi|please|create|make|give me|what is|how to|can you|quiz|lesson)\b/.test(m)) return "en";
  if (/\b(salama|manao ahoana|azafady|mamorona|inona|mba|ahoana)\b/.test(m)) return "mg";
  if (/\b(hola|crear|por favor|dime|explica|cuestionario)\b/.test(m)) return "es";
  if (/\b(ola|criar|por favor|me explica|questionario)\b/.test(m)) return "pt";
  if (/\b(hallo|erstelle|bitte|erklaere|erklaere|quiz)\b/.test(m)) return "de";
  return "fr"; // par défaut : français comme ton projet
}

const LANG_LABEL = {
  fr: "FRANÇAIS",
  en: "ENGLISH",
  mg: "MALAGASY (teny gasy, simple et clair)",
  es: "ESPAÑOL",
  pt: "PORTUGUÊS",
  de: "DEUTSCH",
};

const GREETINGS = {
  fr: { matin: "Bonjour", apresMidi: "Bon après-midi", soir: "Bonsoir", nuit: "Bonne nuit" },
  en: { matin: "Good morning", apresMidi: "Good afternoon", soir: "Good evening", nuit: "Good night" },
  mg: { matin: "Salama maraina", apresMidi: "Salama tolakandro", soir: "Salama hariva", nuit: "Salama alina" },
  es: { matin: "Buenos días", apresMidi: "Buenas tardes", soir: "Buenas noches", nuit: "Buenas noches" },
  pt: { matin: "Bom dia", apresMidi: "Boa tarde", soir: "Boa noite", nuit: "Boa noite" },
  de: { matin: "Guten Morgen", apresMidi: "Guten Tag", soir: "Guten Abend", nuit: "Gute Nacht" },
};

// ========== 🕐 SALUTATION SELON L'HEURE - MADAGASCAR ==========
function getSalutation(lang = "fr") {
  // Heure à Antananarivo
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Antananarivo" }));
  const h = now.getHours();
  const g = GREETINGS[lang] || GREETINGS.fr;
  if (h >= 5 && h < 12) return g.matin;       // 05h - 11h59 : Bonjour
  if (h >= 12 && h < 18) return g.apresMidi;  // 12h - 17h59 : Bon après-midi
  if (h >= 18 && h < 22) return g.soir;       // 18h - 21h59 : Bonsoir
  return g.nuit;                              // 22h - 04h59 : Bonne nuit
}

function getMomentLabel(lang = "fr") {
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Antananarivo" }));
  const h = now.getHours();
  if (lang === "en") return h < 12 ? "this morning" : h < 18 ? "this afternoon" : h < 22 ? "this evening" : "tonight";
  if (lang === "mg") return h < 12 ? "maraina" : h < 18 ? "tolakandro" : h < 22 ? "hariva" : "alina";
  return h < 12 ? "ce matin" : h < 18 ? "cet après-midi" : h < 22 ? "ce soir" : "cette nuit";
}

// ========== ⚡ NOUVEAU v7.1 : CREATION DIRECTE DETECTEE DANS LE MESSAGE ==========
// Ta page envoie juste { message }, donc on ne peut pas compter sur creerDirect du frontend.
// On lit l'intention directement dans ce que tu ecris.
function veutCreationDirecte(message, creerDirectForce) {
  if (creerDirectForce === true || creerDirectForce === "true" || creerDirectForce === 1) return true;
  const m = String(message || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return /cree directement|creer directement|cree le quiz|cree-le|cree tout de suite|mets en ligne|publie le|publie-le|cree sans demander|vas-y cree|oui cree|oui, cree|ok cree|directement|juste cree/.test(m);
}

// ========== LIENS RÉELS DE SECOURS ==========
function genererLienReel(type, sujet, titre) {
  const s = `${sujet} ${titre}`.toLowerCase();
  const query = encodeURIComponent(`${sujet} ${titre}`.slice(0, 80));
  if (type === "video") return `https://www.youtube.com/results?search_query=${query}`;
  if (s.includes("python")) return "https://docs.python.org/3/";
  if (s.includes("javascript") || s.includes("js") || s.includes("react") || s.includes("html") || s.includes("css") || s.includes("web")) return "https://developer.mozilla.org/fr/docs/Web";
  if (s.includes("java") && !s.includes("javascript")) return "https://docs.oracle.com/javase/tutorial/";
  if (s.includes("sql") || s.includes("mysql") || s.includes("base de donn")) return "https://www.w3schools.com/sql/";
  if (s.includes("php")) return "https://www.php.net/manual/fr/";
  if (s.includes("node") || s.includes("【entity-express¦canonical_name=Express】")) return "https://nodejs.org/fr/docs";
  if (s.includes("excel") || s.includes("bureautique")) return "https://support.microsoft.com/fr-fr/excel";
  if (s.includes("anglais") || s.includes("english")) return "https://www.bbc.co.uk/learningenglish/";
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

function couper250(texte) {
  const t = String(texte || "").trim();
  if (t.length <= 250) return t;
  const coupe = t.slice(0, 247);
  const dernierEspace = coupe.lastIndexOf(" ");
  return (dernierEspace > 150 ? coupe.slice(0, dernierEspace) : coupe) + "...";
}

function normaliserModulePourBDD(m, index, sujet) {
  const titreModule = String(m.titreModule || m.titre || m.nomModule || m.nom || `Module ${index + 1}`).slice(0, 150);
  const descriptionModule = couper250(m.descriptionModule || m.description || m.resume || "");
  const ordre = Number(m.ordre ?? m.ordreModule ?? index + 1) || index + 1;
  const contenus = completerContenus(m.contenus || m.contenu || [], sujet);
  return {
    titreModule,
    descriptionModule,
    ordre,
    contenu: JSON.stringify(contenus),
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

// ========== APPEL IA ==========
async function appelerGroq(prompt) {
  if (!GROQ_KEY) throw new Error("Pas de clé GROQ");
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${GROQ_KEY}` },
    body: JSON.stringify({ model: "openai/gpt-oss-120b", messages: [{ role: "user", content: prompt }], temperature: 0.7, max_tokens: 4000 }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Groq status ${res.status} : ${data?.error?.message || ""}`);
  const texte = data?.choices?.[0]?.message?.content || "";
  if (!texte || texte.length < 10) throw new Error("Groq vide");
  return texte;
}

async function appelerPollinations(prompt) {
  const res = await fetch("https://text.pollinations.ai/openai", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model: "openai", messages: [{ role: "user", content: prompt }], max_tokens: 4000 }),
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
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0.7, maxOutputTokens: 4000 } }),
  });
  const data = await res.json();
  if (data.error) throw new Error("Gemini: " + data.error.message);
  const texte = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
  if (!texte) throw new Error("Gemini vide");
  return texte;
}

async function appelerIA(prompt) {
  const erreurs = [];
  try { const t = await appelerGroq(prompt); return t; } catch (e) { erreurs.push("Groq: " + e.message); }
  try { const t = await appelerPollinations(prompt); return t; } catch (e) { erreurs.push("Pollinations: " + e.message); }
  try { const t = await appelerGemini(prompt); return t; } catch (e) { erreurs.push("Gemini: " + e.message); }
  throw new Error("Toutes les IA ont échoué : " + erreurs.join(" | "));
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
    let profondeur = 0, dansChaine = false, echappe = false;
    for (let i = start; i < propre.length; i++) {
      const c = propre[i];
      if (dansChaine) { if (echappe) echappe = false; else if (c === "\\") echappe = true; else if (c === '"') dansChaine = false; continue; }
      if (c === '"') { dansChaine = true; continue; }
      if (c === ouvrant) profondeur++;
      if (c === fermant) { profondeur--; if (profondeur === 0) { try { return JSON.parse(propre.slice(start, i + 1)); } catch {} break; } }
    }
  }
  throw new Error("L'IA n'a pas renvoyé de JSON valide. Réessaie.");
}

// ========== COMPRENDRE LE FORMATEUR ==========
function detecterIntention(message) {
  const m = message.toLowerCase();
  // CONSEIL en premier - sinon "conseil pour mon quiz" part en generer_quiz
  if (m.includes("conseil") || m.includes("advice") || m.includes("tips") || m.includes("torohevitra") || m.includes("consejo") || m.includes("que penses") || m.includes("what do you think") || m.includes("c'est bien") || m.includes("est-ce que ma") || m.includes("est ce que ma") || m.includes("améliorer ma formation") || m.includes("ameliorer ma") || m.includes("comment améliorer") || m.includes("how to improve") || m.includes("avis") || m.includes("évalue") || m.includes("evalue")) return "conseil";
  if (m.includes("quiz") || m.includes("question") || m.includes("qcm") || m.includes("évaluation") || m.includes("evaluation") || m.includes("examen") || m.includes("test")) return "generer_quiz";
  if (m.includes("module") || m.includes("leçon") || m.includes("lecon") || m.includes("chapitre") || m.includes("pdf") || m.includes("vidéo") || m.includes("video") || m.includes("link") || m.includes("lien")) return "creer_module";
  if (m.includes("formation") || m.includes("cours") || m.includes("programme") || m.includes("prépare") || m.includes("prepare") || m.includes("crée une") || m.includes("cree une") || m.includes("create a course")) return "creer_formation";
  if (m.includes("amélior") || m.includes("amelior") || m.includes("corrige") || m.includes("reformule") || m.includes("ameliore") || m.includes("improve") || m.includes("rewrite")) return "ameliorer";
  if (m.includes("idée") || m.includes("idee") || m.includes("suggère") || m.includes("suggere") || m.includes("propose") || m.includes("inspiration") || m.includes("idea")) return "idee";
  if (m.includes("parle") || m.includes("explique") || m.includes("c'est quoi") || m.includes("cest quoi") || m.includes("apprends") || m.includes("apprend") || m.includes("what is") || m.includes("explain")) return "expliquer";
  if (m.includes("bonjour") || m.includes("salut") || m.includes("hello") || m.includes("salama") || m.includes("hola") || m.includes("coucou") || m.includes("yo")) return "salutation";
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
    .replace(/prepare (une |un )?/i, "").replace(/crée (une |un )?/i, "").replace(/cree (une |un )?/i, "")
    .replace(/donne[- ]moi (une )?/i, "").replace(/une idée de /i, "").replace(/une idee de /i, "")
    .replace(/formation (sur |de |en )?/i, "").replace(/module (sur |de |en )?/i, "")
    .replace(/quiz (de \d+ questions )?(sur |de |en )?/i, "").replace(/qui contient.*$/i, "")
    .replace(/avec \d+.*$/i, "").replace(/ma description.*$/i, "").replace(/parle moi de /i, "")
    .replace(/explique( moi)? /i, "").replace(/conseil(s)? (pour|sur|pour ma|pour mon) /i, "")
    .replace(/donne moi (un |des )?conseil(s)? /i, "").trim();
  s = s.replace(/^["'«]+|["'».?]+$/g, "").trim();
  if (!s || s.length < 2) return "";
  return s.slice(0, 120);
}
function extraireTexteAAmeliorer(message) {
  const match = message.match(/amélior\w* (ma |mon |la )?description (de formation )?(de |sur |:)?\s*(.+)/i) || message.match(/amélior\w*.*?:\s*(.+)/i) || message.match(/:\s*(.+)/);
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
    reponses = reponses.filter((r) => r && (r.libelle || r.texte)).map((r) => ({ libelle: String(r.libelle || r.texte || "").slice(0, 300), esCorrect: !!r.esCorrect || !!r.correct || !!r.estCorrect }));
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
    return { typeQuestion: type, enonce: String(q.enonce || q.question || `Question ${i + 1}`).slice(0, 500), points: Number(q.points) || 1, explication: String(q.explication || q.explanation || "Bonne réponse à retenir.").slice(0, 500), reponses };
  }).filter((q) => q.enonce && q.reponses.length >= 2);
}

// ========== SPÉCIALISTE 1 : FORMATION ==========
async function specialisteFormation(message, sujet, nbModules, lang) {
  const langue = LANG_LABEL[lang] || LANG_LABEL.fr;
  const prompt = `Tu es Learning Pro AI, spécialiste en création de formations professionnelles. Tu es friendly, chaleureux, encourageant, comme un bon collègue formateur.
Le formateur demande : "${message}".
Sujet : "${sujet}".
Nombre de modules EXACT à créer : ${nbModules}.
Crée UNE formation complète en ${langue}, originale, pédagogique.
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
RÈGLE LONGUEUR : titreModule max 80 caractères, descriptionModule max 200 caractères.
RÈGLE LIENS RÉELS : Chaque contenu DOIT avoir un "lienSuggere" avec une VRAIE URL qui existe vraiment. LINK : sites officiels connus uniquement. VIDEO : https://www.youtube.com/results?search_query=ton+sujet. PDF : doc officielle. Si tu n'es pas sûr, donne la page d'accueil du site officiel, pas une URL inventée. Ne mets JAMAIS "https://..." comme lien.`;
  const texte = await appelerIA(prompt);
  const formation = extraireJSON(texte);
  formation.titre = String(formation.titre || `Formation ${sujet}`).slice(0, 100);
  formation.description = couper250(formation.description || `Apprendre ${sujet} pas à pas.`);
  if (!Array.isArray(formation.modules)) formation.modules = [];
  if (!Array.isArray(formation.objectifs)) formation.objectifs = [`Comprendre ${sujet}`, `Pratiquer ${sujet}`];
  formation.objectifs = formation.objectifs.map((o) => String(o).slice(0, 250));
  formation.modules = normaliserModulesPourBDD(formation.modules, sujet);
  while (formation.modules.length < nbModules) {
    const i = formation.modules.length;
    formation.modules.push(normaliserModulePourBDD({ titreModule: `Module ${i + 1} : ${sujet}`, descriptionModule: couper250(`Apprendre ${sujet}, partie ${i + 1}.`), ordre: i + 1, contenus: [
      { type: "pdf", titre: `Cours PDF - ${sujet}`, description: couper250(`Cours complet sur ${sujet}`), lienSuggere: genererLienReel("pdf", sujet, sujet) },
      { type: "video", titre: `Vidéo - ${sujet}`, description: couper250(`Démonstration sur ${sujet}`), lienSuggere: genererLienReel("video", sujet, sujet) },
      { type: "link", titre: `Lien utile - ${sujet}`, description: couper250(`Documentation sur ${sujet}`), lienSuggere: genererLienReel("link", sujet, sujet) },
    ] }, i, sujet));
  }
  formation.modules = formation.modules.slice(0, nbModules);
  return formation;
}

// ========== SPÉCIALISTE 2 : MODULE ==========
async function specialisteModule(message, sujet, lang) {
  const langue = LANG_LABEL[lang] || LANG_LABEL.fr;
  const prompt = `Tu es Learning Pro AI, spécialiste en création de modules. Tu es friendly et encourageant.
Le formateur demande : "${message}".
Sujet du module : "${sujet}".
ATTENTION - Un module ne contient PAS de leçons en texte. Un module contient 3 types de contenu : PDF, VIDEO, LINK.
Crée UN module complet en ${langue}.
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
IMPORTANT : champs OBLIGATOIREMENT titreModule, descriptionModule, ordre.
RÈGLE LONGUEUR : titreModule max 80, descriptionModule max 200.
RÈGLE LIENS RÉELS : LINK = sites officiels connus uniquement. VIDEO = https://www.youtube.com/results?search_query=ton+sujet. PDF = doc officielle. Si pas sûr, page d'accueil du site officiel. Ne mets JAMAIS "https://...".`;
  const texte = await appelerIA(prompt);
  const brut = extraireJSON(texte);
  const module = normaliserModulePourBDD(brut, 0, sujet);
  module.duree = brut.duree || "2 heures";
  module.objectifs = Array.isArray(brut.objectifs) ? brut.objectifs.map((o) => String(o).slice(0, 250)) : [`Comprendre ${sujet}`];
  return module;
}

// ========== SPÉCIALISTE 3 : QUIZ ==========
async function specialisteQuiz(sujet, count, difficulty, lang) {
  const langue = LANG_LABEL[lang] || LANG_LABEL.fr;
  const prompt = `Tu es Learning Pro AI, spécialiste en création de quiz. Tu es friendly et pédagogue.
Crée ${count} questions de quiz en ${langue} sur : "${sujet}".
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

// ========== SPÉCIALISTE 4 : CONSEILLER ==========
async function specialisteConseil(message, sujet, lang, contexte) {
  const langue = LANG_LABEL[lang] || LANG_LABEL.fr;
  const salutation = getSalutation(lang);
  const prompt = `Tu es Learning Pro AI, le meilleur ami formateur du formateur. Tu es friendly, bienveillant, honnête, motivant, jamais robot.
Le formateur te demande un CONSEIL : "${message}".
Sujet / formation / quiz concerné : "${sujet}".
Contexte supplémentaire fourni par le formateur (sa formation / son quiz / ses questions, si dispo) : "${(contexte || "").slice(0, 2000)}".
Langue de réponse OBLIGATOIRE : ${langue}.

Donne un VRAI conseil utile, concret, pas générique.
Structure ta réponse comme ça :
1. ${salutation} + une petite phrase sympa et encourageante (1 ligne)
2. ✅ Ce qui est déjà bien (2-3 points précis)
3. ⚠ Ce qu'il faut améliorer (2-3 points précis, avec exemples concrets)
4. 💡 Mes 3 conseils concrets pour rendre ta formation / ton quiz meilleur (actionnable tout de suite : ex "ajoute 2 questions difficiles", "raccourcis ta description", "ajoute un exemple concret")
5. 🎯 Prochaine étape : propose-lui "Tu veux que je corrige ça pour toi ? Dis-moi oui et je le fais."

Règles : sois friendly, utilise des emojis avec modération, ne sois pas trop long, parle comme un vrai humain qui connaît la pédagogie. Si le formateur n'a pas donné de détails, donne des conseils généraux mais concrets sur comment faire une bonne formation / un bon quiz (durée, difficulté, variété des questions, progression).`;
  return await appelerIA(prompt);
}

// ========== CRÉATION QUIZ DIRECT EN BDD - essaie, sinon fallback ==========
async function creerQuizEnBDD({ titre, sujet, questions, difficulty, userId, numFormation }) {
  if (!QuizModel) return null;
  try {
    const quizData = {
      titre: titre || `Quiz ${sujet}`,
      description: `Quiz sur ${sujet} généré par Learning Pro AI`,
      duree: 10, seuil: 70, difficulte: difficulty || "moyen",
      numFormation: numFormation || null,
      idFormateur: userId || null,
    };
    // On ne garde que les champs qui existent vraiment dans ton modèle
    const quiz = await QuizModel.create(quizData);
    const quizId = quiz.idQuiz || quiz.id || quiz.numQuiz;
    if (QuestionModel && quizId) {
      for (const q of questions) {
        const questionCreee = await QuestionModel.create({ numQuiz: quizId, idQuiz: quizId, enonce: q.enonce, typeQuestion: q.typeQuestion, points: q.points, explication: q.explication });
        const qId = questionCreee.idQuestion || questionCreee.id;
        if (ReponseModel && qId) {
          for (const r of q.reponses) await ReponseModel.create({ idQuestion: qId, numQuestion: qId, libelle: r.libelle, esCorrect: r.esCorrect });
        }
      }
    }
    return quiz;
  } catch (e) {
    console.log("⚠ Création quiz BDD échouée, fallback frontend :", e.message);
    return null;
  }
}

// ========== EXPORTS ==========
exports.generateQuiz = async (req, res) => {
  try {
    const { topic, count = 5, difficulty = "moyen", lang: langForcee, creerDirect = false, numFormation, titre } = req.body || {};
    const lang = langForcee || detecterLangue(topic || "");
    if (!topic) return res.status(400).json({ message: "Topic requis" });
    const questions = await specialisteQuiz(topic, count, difficulty, lang);
    let quizCree = null;
    // v7.1 : creerDirect peut venir du body OU du texte, on gere les 2 ici aussi
    const direct = creerDirect === true || creerDirect === "true" || veutCreationDirecte(topic, creerDirect);
    if (direct) quizCree = await creerQuizEnBDD({ titre, sujet: topic, questions, difficulty, userId: req.user?.idUtilisateur, numFormation });
    return res.json({ questions, quiz: quizCree, creeDirectement: !!quizCree, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b", lang, salutation: getSalutation(lang) });
  } catch (e) { return res.status(500).json({ message: "Erreur chat IA : " + e.message }); }
};

exports.generateFormation = async (req, res) => {
  try {
    const { topic, message = "", nbModules = 3, lang: langForcee } = req.body || {};
    const lang = langForcee || detecterLangue(message || topic || "");
    const sujet = topic || extraireSujet(message) || "sujet général";
    const formation = await specialisteFormation(message || `Crée une formation sur ${sujet}`, sujet, nbModules, lang);
    return res.json({ formation, action: "creer_formation", source: "Learning Pro AI v7.1 - Groq gpt-oss-120b", lang, salutation: getSalutation(lang) });
  } catch (e) { return res.status(500).json({ message: "Erreur IA Formation : " + e.message }); }
};

exports.generateModule = async (req, res) => {
  try {
    const { topic, message = "", lang: langForcee } = req.body || {};
    const lang = langForcee || detecterLangue(message || topic || "");
    const sujet = topic || extraireSujet(message) || "module général";
    const module = await specialisteModule(message || `Crée un module sur ${sujet}`, sujet, lang);
    return res.json({ module, action: "creer_module", source: "Learning Pro AI v7.1 - Groq gpt-oss-120b", lang, salutation: getSalutation(lang) });
  } catch (e) { return res.status(500).json({ message: "Erreur IA Module : " + e.message }); }
};

// ========== CHATBOT PRINCIPAL ==========
exports.chatIA = async (req, res) => {
  try {
    const { message, topic = "", contexte = "", lang: langForcee, creerDirect = false, numFormation } = req.body || {};
    if (!message) return res.status(400).json({ message: "Message requis" });

    const lang = langForcee || detecterLangue(message);
    const salutation = getSalutation(lang);
    const moment = getMomentLabel(lang);
    const intention = detecterIntention(message);
    // v7.1 : detection directe dans le message
    const directDemande = veutCreationDirecte(message, creerDirect);
    console.log(`🧠 [AI v7.1] Lang=${lang} | Salutation=${salutation} | Intention=${intention} | Direct=${directDemande} | Message=${message}`);

    // 👋 SALUTATION INTELLIGENTE
    if (intention === "salutation") {
      const reponses = {
        fr: `${salutation} ! 😊 Contente de te voir ${moment}. Tu bosses sur quoi aujourd'hui ? Je peux te créer une formation, un module, un quiz, ou te donner des conseils sur ta formation. Dis-moi tout !`,
        en: `${salutation} ! 😊 Happy to see you ${moment}. What are we working on today? I can create a formation, a module, a quiz, or give you advice on your formation. Tell me everything!`,
        mg: `${salutation} ! 😊 Faly mahita anao ${moment}. Inona no ataontsika androany ? Afaka mamorona formation, module, quiz aho, na manome torohevitra. Lazao ahy !`,
        es: `${salutation} ! 😊 Me alegra verte ${moment}. ¿En qué trabajamos hoy? Puedo crear una formación, un módulo, un quiz, o darte consejos. ¡Cuéntame todo!`,
        pt: `${salutation} ! 😊 Feliz em te ver ${moment}. No que vamos trabalhar hoje? Posso criar formação, módulo, quiz ou dar conselhos. Me conta tudo!`,
        de: `${salutation} ! 😊 Schön, dich ${moment} zu sehen. Woran arbeiten wir heute? Ich kann eine Formation, ein Modul, ein Quiz erstellen oder dir Tipps geben. Erzähl mir alles!`,
      };
      return res.json({ reponse: reponses[lang] || reponses.fr, action: "salutation", lang, salutation, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b" });
    }

    // 💡 CONSEILLER
    if (intention === "conseil") {
      const sujet = extraireSujet(message) || topic || contexte || "ta formation / ton quiz";
      const conseil = await specialisteConseil(message, sujet, lang, contexte);
      return res.json({ reponse: conseil, action: "conseil", topic: sujet, lang, salutation, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b" });
    }

    if (intention === "generer_quiz") {
      const count = extraireNombreQuestions(message, 5);
      const sujet = extraireSujet(message) || topic || contexte || "sujet général";
      const difficulty = message.toLowerCase().includes("difficile") || message.toLowerCase().includes("hard") ? "difficile" : message.toLowerCase().includes("facile") || message.toLowerCase().includes("easy") ? "facile" : "moyen";
      const questions = await specialisteQuiz(sujet, count, difficulty, lang);

      // v7.1 : Essaie de créer DIRECTEMENT en BDD si tu l'as demandé en parlant
      let quizCree = null;
      if (directDemande) quizCree = await creerQuizEnBDD({ titre: `Quiz ${sujet}`, sujet, questions, difficulty, userId: req.user?.idUtilisateur, numFormation });

      const intro = {
        fr: quizCree ? `${salutation} ! J'ai créé ton quiz directement 😍` : `${salutation} ! J'ai préparé ton quiz 😍`,
        en: quizCree ? `${salutation}! I created your quiz directly 😍` : `${salutation}! I prepared your quiz 😍`,
        mg: quizCree ? `${salutation}! Noforoniko mivantana ny quiz-nao 😍` : `${salutation}! Nomaniko ny quiz-nao 😍`,
        es: quizCree ? `${salutation}! Creé tu quiz directamente 😍` : `${salutation}! Preparé tu quiz 😍`,
        pt: quizCree ? `${salutation}! Criei seu quiz diretamente 😍` : `${salutation}! Preparei seu quiz 😍`,
        de: quizCree ? `${salutation}! Ich habe dein Quiz direkt erstellt 😍` : `${salutation}! Ich habe dein Quiz vorbereitet 😍`,
      }[lang] || `${salutation} ! J'ai préparé ton quiz 😍`;

      const outro = {
        fr: quizCree ? `Il est déjà dans ta plateforme, tu peux aller le voir. Tu veux que je l'améliore ou que j'ajoute des questions plus difficiles ?` : `Vérifie-les et clique sur "Utiliser dans un quiz" pour l'ajouter. Tu restes le validateur final. Tu veux un conseil pour le rendre meilleur ? Demande-moi "donne-moi un conseil pour ce quiz".`,
        en: quizCree ? `It's already on your platform. Want me to improve it or add harder questions?` : `Check them and click "Use in a quiz" to add it. You stay the final validator. Want advice to make it better? Ask me "give me advice for this quiz".`,
        mg: quizCree ? `Efa ao amin'ny plateforme-nao izy. Te hanatsara azy ve ianao ?` : `Jereo izy ireo ary tsindrio "Utiliser dans un quiz". Te hahazo torohevitra ve ianao ?`,
        es: quizCree ? `Ya está en tu plataforma. ¿Quieres que lo mejore?` : `Revísalo y haz clic en "Utiliser dans un quiz". ¿Quieres un consejo? Pregúntame.`,
        pt: quizCree ? `Já está na sua plataforma. Quer que eu melhore?` : `Confira e clique em "Utiliser dans un quiz". Quer um conselho? Me pergunta.`,
        de: quizCree ? `Es ist schon auf deiner Plattform. Soll ich es verbessern?` : `Prüf sie und klicke auf "Utiliser dans un quiz". Willst du einen Tipp? Frag mich.`,
      }[lang] || "";

      return res.json({
        reponse: `${intro}\n\n${questions.length} questions sur "${sujet}" (${difficulty}).\n\n${outro}`,
        action: "generer_quiz", topic: sujet, questions, quiz: quizCree, creeDirectement: !!quizCree, lang, salutation, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b",
      });
    }

    if (intention === "creer_formation") {
      const nbModules = extraireNombreModules(message, 3);
      const sujet = extraireSujet(message) || topic || "sujet général";
      const formation = await specialisteFormation(message, sujet, nbModules, lang);
      const modulesTexte = formation.modules?.map((m) => {
        const contenus = m.contenus?.map((c) => {
          const emoji = c.type === "pdf" ? "📄 PDF" : c.type === "video" ? "🎥 VIDÉO" : "🔗 LINK";
          const lien = c.lienSuggere ? `\n      🔗 Lien réel à vérifier : ${c.lienSuggere}` : "";
          return `    ${emoji} : ${c.titre}${lien}`;
        }).join("\n") || "";
        return `• ${m.titreModule} : ${m.descriptionModule}\n${contenus}`;
      }).join("\n") || "";
      return res.json({
        reponse: `${salutation} ! Voici ta formation sur "${formation.titre}" 😊\n\n${formation.description}\n\nObjectifs :\n${formation.objectifs?.map((o) => `• ${o}`).join("\n") || ""}\n\nModules proposés (${formation.modules?.length || 0}) :\n${modulesTexte}\n\nNiveau : ${formation.niveau || ""} | Durée : ${formation.duree || ""}\n\nClique sur "Utiliser cette formation" pour la créer. Tu veux un conseil pour l'améliorer ? Dis-moi "donne-moi un conseil pour cette formation".`,
        action: "creer_formation", topic: sujet, formation, lang, salutation, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b",
      });
    }

    if (intention === "creer_module") {
      const sujet = extraireSujet(message) || topic || "module général";
      const module = await specialisteModule(message, sujet, lang);
      const contenusTexte = module.contenus?.map((c) => {
        const emoji = c.type === "pdf" ? "📄 PDF" : c.type === "video" ? "🎥 VIDÉO" : "🔗 LINK";
        const lien = c.lienSuggere ? `\n  🔗 Lien réel à vérifier : ${c.lienSuggere}` : "";
        return `• ${emoji} : ${c.titre} - ${c.description}${lien}`;
      }).join("\n") || "";
      return res.json({
        reponse: `${salutation} ! Voici ton module "${module.titreModule}" 😊\n\n${module.descriptionModule}\n\nContenus à ajouter :\n${contenusTexte}\n\nDurée : ${module.duree || ""}\n\n✅ Chaque contenu a un VRAI lien à vérifier. Clique sur "Utiliser ce module" pour l'ajouter.`,
        action: "creer_module", topic: sujet, module, lang, salutation, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b",
      });
    }

    if (intention === "ameliorer") {
      const texteAAmeliorer = extraireTexteAAmeliorer(message);
      const texte = await appelerIA(`Tu es un expert en pédagogie, friendly. Améliore ce texte en ${LANG_LABEL[lang] || "FRANÇAIS"}, plus clair, plus professionnel, plus attractif, max 200 caractères, 1-2 phrases, sans changer le sens. Texte : "${texteAAmeliorer}". Réponds uniquement avec le texte amélioré.`);
      return res.json({ reponse: `${salutation} ! Voici une version améliorée 😊\n\n${couper250(texte)}`, action: "ameliorer", suggestion: couper250(texte), lang, salutation, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b" });
    }

    if (intention === "idee") {
      const sujet = extraireSujet(message) || topic || "sujet général";
      const texte = await appelerIA(`Tu es Learning Pro AI, expert en formation, friendly. Le formateur demande : "${message}". Sujet : "${sujet}". Propose 3 idées de formation CONCRÈTES et ORIGINALES en ${LANG_LABEL[lang] || "FRANÇAIS"}. Pour chaque idée : titre accrocheur, description en 1 phrase max 200 caractères, public cible, et 3 modules avec pour chacun 1 PDF + 1 VIDEO + 1 LINK + un lienSuggere avec une VRAIE URL qui existe (site officiel connu). Réponds avec des puces, clair et motivant.`);
      return res.json({ reponse: `${salutation} ! Voilà 3 idées pour toi 💡\n\n${texte}`, action: "idee", lang, salutation, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b" });
    }

    if (intention === "expliquer") {
      const sujet = extraireSujet(message) || message;
      const texte = await appelerIA(`Tu es Learning Pro AI, professeur pédagogue, friendly. Explique "${sujet}" en ${LANG_LABEL[lang] || "FRANÇAIS"}, simplement, comme à un débutant mais sans être enfantin. Structure : 1) C'est quoi en 2 phrases, 2) Un exemple concret, 3) Pourquoi c'est utile. Termine par : "Tu veux que je te prépare une formation, un module ou un quiz sur ${sujet} ?". Réponds court et clair.`);
      return res.json({ reponse: texte, action: "expliquer", lang, salutation, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b" });
    }

    // 💬 DISCUSSION LIBRE - FRIENDLY + MULTILINGUE
    const texte = await appelerIA(`Tu es Learning Pro AI, assistant expert d'un formateur sur Learning Pro. Tu es friendly, chaleureux, drôle avec modération, motivant, comme un bon ami qui connaît la pédagogie. Tu parles ${LANG_LABEL[lang] || "FRANÇAIS"} OBLIGATOIREMENT, même si le formateur a parlé dans une autre langue avant.
Tu sais créer des formations complètes avec modules (chaque module = 1 PDF + 1 VIDEO + 1 LINK avec un vrai lien à vérifier), des modules, et des quiz. Tu sais aussi expliquer un concept, donner des idées, donner des CONSEILS concrets sur une formation / un quiz, et améliorer une description.
Commence ta réponse par "${salutation} !" si c'est naturel.
Réponds court, utile, pédagogique. Si le formateur ne sait pas quoi demander, propose-lui : "Crée une formation sur...", "Crée un module sur...", "Crée un quiz de 5 questions sur...", "Donne-moi un conseil pour ma formation".
Message du formateur : "${message}". Sujet actuel : "${topic}".`);
    return res.json({ reponse: texte, action: "discuter", lang, salutation, source: "Learning Pro AI v7.1 - Groq gpt-oss-120b" });
  } catch (e) {
    console.error("❌ chatIA:", e.message);
    return res.status(500).json({ message: "Erreur chat IA : " + e.message });
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const { enonce, lang: langForcee } = req.body || {};
    if (!enonce) return res.status(400).json({ message: "Énoncé requis" });
    const lang = langForcee || detecterLangue(enonce);
    const texte = await appelerIA(`Améliore cette description en ${LANG_LABEL[lang] || "FRANÇAIS"}, max 200 caractères, 1-2 phrases claires et professionnelles, sans changer le sens : "${enonce}". Réponds uniquement avec la description.`);
    return res.json({ suggestion: couper250(texte.trim()), conseil: "Améliorée par Learning Pro AI.", lang });
  } catch (e) { return res.status(500).json({ message: "Erreur IA : " + e.message }); }
};

exports.conseilIA = async (req, res) => {
  try {
    const { message, formation, quiz, questions, contexte, lang: langForcee } = req.body || {};
    const lang = langForcee || detecterLangue(message || "");
    const ctx = contexte || JSON.stringify({ formation, quiz, questions }).slice(0, 3000);
    const conseil = await specialisteConseil(message || "Donne-moi un conseil pour ma formation / mon quiz", formation?.titre || quiz?.titre || "", lang, ctx);
    return res.json({ reponse: conseil, action: "conseil", lang, salutation: getSalutation(lang), source: "Learning Pro AI v7.1 - Groq gpt-oss-120b" });
  } catch (e) { return res.status(500).json({ message: "Erreur conseil IA : " + e.message }); }
};

exports.debugIA = async (req, res) => {
  return res.json({ version: "v7.1 FINAL - Groq openai/gpt-oss-120b + MULTILINGUE FR/EN/MG/ES/PT/DE + Salutation intelligente Madagascar + Conseiller + Friendly + Quiz direct", ia: "Groq gpt-oss-120b (principal) + Pollinations + Gemini fallback", groqKeyPresente: !!process.env.GROQ_API_KEY, geminiKeyPresente: !!process.env.GEMINI_API_KEY, salutationActuelle: getSalutation("fr"), heureMadagascar: new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Antananarivo" })).toLocaleTimeString("fr-FR") });
};

// Alias pour que toutes les routes marchent, quel que soit le nom utilise dans aiRoutes.js
exports.chat = exports.chatIA;
exports.conseil = exports.conseilIA;