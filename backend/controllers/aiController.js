const { sequelize, Quiz: QuizModel, Question: QuestionModel, Reponse: ReponseModel, Formation: FormationModel, Module: ModuleModel, Utilisateur: UtilisateurModel } = require("../models");
const VERSION = "Learning Pro AI v11.0";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL = "openai/gpt-oss-120b";
const LANGUES = { fr: "français", en: "anglais", mg: "malgache", es: "espagnol", pt: "portugais", de: "allemand" };
const POINTS_PAR_DIFFICULTE = { facile: 1, moyen: 2, difficile: 3 };
const sansAccent = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/* CRÉATRICE DE LEARNING PRO — toujours juste "Viridiana" */
const CREATRICE = {
  nom: "", prenom: "Viridiana", nomComplet: "Viridiana", nomPublic: "Viridiana", age: 19,
  ecole: "ENI Fianarantsoa — École Nationale d'Informatique", diplome: "Licence en Informatique Générale",
  role: "Développeuse Full-Stack & créatrice de Learning Pro",
  competences: "JavaScript, Node.js, Express, Next.js, React, MySQL, PostgreSQL, HTML, CSS, Sequelize, API REST, Git / GitHub, déploiement Render / Clever Cloud, PHP, Laravel, C++, C#, C, Python, Java, et d'autres frameworks",
  mobile: "applications mobiles / Android en Java",
  projetLaravel: "L'année dernière, elle a déjà réalisé un projet complet avec Laravel.",
};
const reponseCreatrice = (langue = "fr") => {
  const textes = {
    fr: `Learning Pro a été créée par ${CREATRICE.nomPublic} 👩💻\n\nC'est une développeuse Full-Stack experte et très douée. Elle maîtrise : ${CREATRICE.competences}.\n\nElle peut aussi créer des ${CREATRICE.mobile} 📱\n\n${CREATRICE.projetLaravel} 💪\n\nElle a conçu Learning Pro toute seule : formations, modules, quiz, évaluations, certificats, tableau de bord formateur / apprenant / admin, et même moi, son assistant IA. Bref, une vraie experte 😎`,
    en: `Learning Pro was created by ${CREATRICE.nomPublic} 👩💻\n\nShe is an expert and very skilled Full-Stack developer. She masters : ${CREATRICE.competences}.\n\nShe can also build mobile / Android apps in Java 📱\n\nLast year, she already completed a full project with Laravel 💪\n\nShe built Learning Pro all by herself: formations, modules, quizzes, evaluations, certificates, formateur / apprenant / admin dashboards, and even me, her AI assistant. A real expert 😎`,
    mg: `Learning Pro dia noforonin'i ${CREATRICE.nomPublic} 👩💻\n\nDéveloppeuse Full-Stack experte sy mahay be izy. Mahafehy izy : ${CREATRICE.competences}.\n\nAfaka mamorona application mobile / Android amin'ny Java koa izy 📱\n\nTamin'ny taona lasa, efa nahavita tetikasa feno tamin'ny Laravel izy 💪\n\nIzy irery no namorona an'i Learning Pro : formations, modules, quiz, évaluations, certificats, tableau de bord formateur / apprenant / admin, ary na izaho aza, ilay mpanampy AI-ny 😎`,
    es: `Learning Pro fue creada por ${CREATRICE.nomPublic} 👩💻\n\nEs una desarrolladora Full-Stack experta y muy talentosa. Domina : ${CREATRICE.competences}.\n\nTambién puede crear aplicaciones móviles / Android en Java 📱\n\nEl año pasado, ya completó un proyecto completo con Laravel 💪\n\nElla sola creó Learning Pro: formaciones, módulos, cuestionarios, evaluaciones, certificados, paneles de formateur / apprenant / admin, e incluso yo, su asistente IA 😎`,
    pt: `O Learning Pro foi criado por ${CREATRICE.nomPublic} 👩💻\n\nÉ uma desenvolvedora Full-Stack especialista e muito talentosa. Domina : ${CREATRICE.competences}.\n\nTambém pode criar aplicações móveis / Android em Java 📱\n\nNo ano passado, ela já concluiu um projeto completo com Laravel 💪\n\nEla criou o Learning Pro sozinha: formações, módulos, questionários, avaliações, certificados, painéis de formateur / apprenant / admin, e até eu, o seu assistente IA 😎`,
    de: `Learning Pro wurde von ${CREATRICE.nomPublic} erstellt 👩💻\n\nSie ist eine expertin und sehr talentierte Full-Stack-Entwicklerin. Sie beherrscht : ${CREATRICE.competences}.\n\nSie kann auch mobile / Android-Apps in Java erstellen 📱\n\nLetztes Jahr hat sie bereits ein komplettes Projekt mit Laravel abgeschlossen 💪\n\nSie hat Learning Pro ganz allein gebaut: Formationen, Module, Quiz, Evaluierungen, Zertifikate, Formateur- / Apprenant- / Admin-Dashboards und sogar mich, ihren KI-Assistenten 😎`,
  };
  return textes[langue] || textes.fr;
};
const detecterQuestionCreatrice = (message = "") => {
  let t = sansAccent(message);
  t = t.replace(/learning[\s\-_]*pro/g, "learning pro");
  /* FIX : une demande de création n'est JAMAIS une question sur la créatrice */
  if (/(cree|creer|creez|generate|generer|fais|faire|ajoute|ajouter|build|make)/.test(t) && /(formation|module|quiz|questionnaire|evaluation|cours)/.test(t)) return false;
  const parleCreateur = /(qui|who|quien|quem|wer|iza).{0,40}(cree|created|creado|criou|create|made|concu|developpe|fonde|invent)/.test(t) || /(createur|creator|creador|criador|createuse|creatrice|auteur|author|founder|fondateur|developpeur|developer|inventeur)/.test(t) || /(learning pro|plateforme|platform|plataforma|site|app|application).{0,40}(cree|created|appartient|belongs|a qui|whose)/.test(t) || /(c est qui|ces qui|who is).{0,30}(derriere|behind|learning pro)/.test(t) || /qui.{0,20}cree/.test(t);
  const parlePlateforme = /(learning pro|plateforme|platform|plataforma|site|app|application|projet|project)/.test(t);
  return parleCreateur && (parlePlateforme || /(qui|who|quien|quem|wer|iza)/.test(t));
};
const REGLE_CREATRICE = `RÈGLE ABSOLUE SUR LA CRÉATRICE : Si on te demande qui a créé Learning Pro / la plateforme / le site / l'application, tu réponds UNIQUEMENT : Viridiana, développeuse Full-Stack experte. Tu ne dois JAMAIS donner son nom complet, jamais son nom de famille, jamais son âge, jamais son école. Tu ne dois JAMAIS inventer un autre nom (jamais Alexandre Durand, jamais une équipe, jamais une société). Jamais.`;

/* COMPTE FORMATEUR + HISTORIQUE CHAT */
const historiqueParFormateur = new Map();
const MAX_HISTORIQUE = 20;
const ajouterHistorique = (idFormateur, role, content) => { if (!idFormateur || !content) return; const liste = historiqueParFormateur.get(Number(idFormateur)) || []; liste.push({ role, content: String(content).slice(0, 4000), date: new Date().toISOString() }); historiqueParFormateur.set(Number(idFormateur), liste.slice(-MAX_HISTORIQUE)); };
const getHistorique = (idFormateur) => !idFormateur ? [] : historiqueParFormateur.get(Number(idFormateur)) || [];
const getIdFormateur = (req) => req.utilisateur?.idUtilisateur || req.utilisateur?.id || req.user?.idUtilisateur || req.user?.id || req.body?.idFormateur || null;
const getCompteFormateur = async (req) => {
  const idFormateur = getIdFormateur(req);
  if (!idFormateur) return { idFormateur: null, nom: "", prenom: "", email: "", role: "formateur" };
  try {
    if (!UtilisateurModel) return { idFormateur, nom: "", prenom: "", email: "", role: "formateur" };
    const u = await UtilisateurModel.findByPk(idFormateur);
    if (!u) return { idFormateur, nom: "", prenom: "", email: "", role: "formateur" };
    return { idFormateur: u.idUtilisateur ?? u.id ?? idFormateur, nom: u.nom || "", prenom: u.prenom || "", email: u.email || "", role: u.role || "formateur" };
  } catch (_) { return { idFormateur, nom: "", prenom: "", email: "", role: "formateur" }; }
};
const texteCompteFormateur = (compte) => { if (!compte?.idFormateur) return "Formateur non identifié."; const nom = [compte.nom, compte.prenom].filter(Boolean).join(" ").trim() || `Formateur #${compte.idFormateur}`; return `Tu parles à ${nom} (idUtilisateur=${compte.idFormateur}, email=${compte.email || "—"}, rôle=${compte.role}). C'est SON compte, SON historique, SES formations. Ne confonds jamais avec un autre formateur.`; };
const obtenirHeureMadagascar = () => { const date = new Date(Date.now() + 3 * 60 * 60 * 1000); return `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`; };
const obtenirSalutation = () => { const heure = Number(obtenirHeureMadagascar().split(":")[0]); if (heure >= 5 && heure < 12) return "Bonjour"; if (heure >= 12 && heure < 18) return "Bon après-midi"; return "Bonsoir"; };
const detecterLangue = (texte = "") => {
  const t = sansAccent(texte);
  if (/\b(manao ahoana|salama|azafady|misaotra|fomba|inona|ahoana|mamorona|fampianarana)\b/.test(t)) return "mg";
  /* FIX : quiz/module seuls ne veulent pas dire anglais, "creer/formation/contient" = français */
  if (/\b(creer|cree|formation|contient|avec|aussi|question|reussite|duree|seuil|suil|minutes?)\b/.test(t)) return "fr";
  if (/\b(hello|hi|hey|please|thank you|create|generate|explain|course|training|with|contains)\b/.test(t)) return "en";
  if (/\b(hola|buenos|gracias|crear|generar|explicar|curso|modulo|evaluacion)\b/.test(t)) return "es";
  if (/\b(ola|obrigado|criar|gerar|explicar|curso|modulo|avaliacao)\b/.test(t)) return "pt";
  if (/\b(hallo|danke|erstellen|generieren|erklaren|kurs|modul|prufung)\b/.test(t)) return "de";
  return "fr";
};
const extraireJSON = (texte) => {
  if (!texte) return null;
  if (typeof texte === "object") return texte;
  let contenu = String(texte).replace(/```json/gi, "").replace(/```/g, "").trim();
  try { return JSON.parse(contenu); } catch (_) {}
  const debutObjet = contenu.indexOf("{"), debutTableau = contenu.indexOf("[");
  let debut = -1, ouverture = "", fermeture = "";
  if (debutObjet === -1 && debutTableau === -1) return null;
  if (debutObjet !== -1 && (debutTableau === -1 || debutObjet < debutTableau)) { debut = debutObjet; ouverture = "{"; fermeture = "}"; } else { debut = debutTableau; ouverture = "["; fermeture = "]"; }
  let profondeur = 0, dansChaine = false, echappe = false;
  for (let i = debut; i < contenu.length; i++) {
    const caractere = contenu[i];
    if (echappe) { echappe = false; continue; }
    if (caractere === "\\" && dansChaine) { echappe = true; continue; }
    if (caractere === '"') { dansChaine = !dansChaine; continue; }
    if (dansChaine) continue;
    if (caractere === ouverture) profondeur++;
    if (caractere === fermeture) profondeur--;
    if (profondeur === 0) { try { return JSON.parse(contenu.slice(debut, i + 1)); } catch (_) { return null; } }
  }
  return null;
};
const appelerGroq = async (messages, temperature = 0.7, options = {}) => {
  if (!process.env.GROQ_API_KEY) return null;
  try {
    const response = await fetch(GROQ_URL, { method: "POST", headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: GROQ_MODEL, messages, temperature, max_tokens: options.maxTokens || 7000 }), signal: AbortSignal.timeout(options.timeout || 60000) });
    if (!response.ok) { console.error("Groq:", response.status, await response.text()); return null; }
    const data = await response.json();
    return data.choices?.[0]?.message?.content || null;
  } catch (error) { console.error("Erreur Groq:", error.message); return null; }
};
const appelerPollinations = async (messages, options = {}) => {
  try {
    const prompt = messages.map((m) => `${m.role}: ${m.content}`).join("\n\n");
    const response = await fetch(`https://text.pollinations.ai/${encodeURIComponent(prompt)}`, { signal: AbortSignal.timeout(options.timeout || 60000) });
    if (!response.ok) return null;
    return await response.text();
  } catch (error) { console.error("Erreur Pollinations:", error.message); return null; }
};
const appelerGemini = async (messages, options = {}) => {
  const cle = process.env.GEMINI_API_KEY;
  if (!cle) return null;
  try {
    const contents = messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
    const system = messages.find((m) => m.role === "system")?.content || "";
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${cle}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents, generationConfig: { temperature: 0.7, maxOutputTokens: options.maxTokens || 7000 } }), signal: AbortSignal.timeout(options.timeout || 60000) });
    if (!response.ok) { console.error("Gemini:", response.status, await response.text()); return null; }
    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || null;
  } catch (error) { console.error("Erreur Gemini:", error.message); return null; }
};
const appelerIA = async (messages, temperature = 0.7, options = {}) => {
  const groq = await appelerGroq(messages, temperature, options);
  if (groq) return { texte: groq, source: "Groq" };
  const pollinations = await appelerPollinations(messages, options);
  if (pollinations) return { texte: pollinations, source: "Pollinations" };
  const gemini = await appelerGemini(messages, options);
  if (gemini) return { texte: gemini, source: "Gemini" };
  throw new Error("Aucun fournisseur IA disponible. Vérifiez les clés API GROQ_API_KEY et GEMINI_API_KEY.");
};
const demanderJSON = async (system, prompt, temperature = 0.7, options = {}) => {
  const resultat = await appelerIA([{ role: "system", content: system }, { role: "user", content: prompt }], temperature, options);
  const json = extraireJSON(resultat.texte);
  if (!json) throw new Error("L'IA n'a pas retourné un JSON valide.");
  return { data: json, source: resultat.source };
};

/* DIFFICULTÉ */
const normaliserDifficulte = (d) => { const t = sansAccent(d); if (/facile|easy|debutant|simple/.test(t)) return "facile"; if (/difficile|hard|avance|expert|complexe/.test(t)) return "difficile"; return "moyen"; };
const detecterDifficulte = (message = "") => { const t = sansAccent(message); if (/\b(facile|facilite|easy|debutant)\b/.test(t)) return "facile"; if (/\b(difficile|hard|avance|expert)\b/.test(t)) return "difficile"; if (/\b(moyen|moyenne|intermediaire|medium)\b/.test(t)) return "moyen"; return "mixte"; };
const detecterNombreQuestions = (message = "", defaut = 10) => { const m = String(message).match(/(\d{1,2})\s*questions?/i); const n = m ? Number(m[1]) : defaut; return Math.min(Math.max(n || defaut, 1), 30); };
const detecterModeModificationQuiz = (message = "") => { const t = sansAccent(message); if (/(ajout|ajoute|rajout|ajouter|add)/.test(t)) return "ajouter"; if (/(supprim|supprime|enlev|retir|effac|delete|remove)/.test(t)) return "supprimer"; if (/(remplac|refais|refaire|recree|recreer|regenere|regenerer|recommence)/.test(t)) return "remplacer"; if (/(modif|chang|corrige|ameliore|update|edit)/.test(t)) return "modifier"; return "modifier"; };
const extraireSeuilDuree = (message = "") => {
  const t = sansAccent(String(message || "")); let seuil = null, duree = null;
  /* FIX : suil / seuill acceptés, duréé devient duree après sansAccent */
  const mSeuil = t.match(/(?:seuil|suil|seuill)(?:\s+de\s+reussite)?[^0-9]{0,20}(\d{1,3})\s*%?/);
  if (mSeuil) seuil = Number(mSeuil[1]);
  if (seuil === null) { const m2 = t.match(/(\d{1,3})\s*%\s*(?:de\s+)?reussite/); if (m2) seuil = Number(m2[1]); }
  const mDuree = t.match(/duree[^0-9]{0,20}(\d{1,3})\s*(?:min|minutes?|mn)?/);
  if (mDuree) duree = Number(mDuree[1]); else { const m2 = t.match(/(\d{1,3})\s*(?:min|minutes?|mn)\b/); if (m2) duree = Number(m2[1]); }
  if (seuil !== null && (seuil < 0 || seuil > 100)) seuil = null;
  if (duree !== null && (duree < 1 || duree > 600)) duree = null;
  return { seuil, duree };
};
const demandeUniquementSeuilDuree = (message = "") => {
  const t = sansAccent(String(message || ""));
  if (!/seuil|suil|reussite/.test(t) && !/duree|minutes?|\bmin\b/.test(t)) return false;
  if (/(question|enonce|reponse|exercice|contenu|difficulte|facile|moyen|difficile|ajout|supprim|remplac|refais|recree)/.test(t)) return false;
  return true;
};
const NOMS_COLONNE_DIFFICULTE = ["difficulte", "niveauDifficulte", "niveau"];
const champDifficulte = (Model, valeur) => {
  if (!valeur) return {};
  const attrs = Model?.rawAttributes || {};
  const cible = valeur === "mixte" ? "mixte" : normaliserDifficulte(valeur);
  for (const nom of NOMS_COLONNE_DIFFICULTE) {
    const col = attrs[nom];
    if (!col || col.references) continue;
    const cle = col.type?.key;
    if (cle === "ENUM") { const valeurs = col.values || col.type?.values || []; const trouve = valeurs.find((x) => sansAccent(x) === cible) ?? (cible === "mixte" ? valeurs.find((x) => sansAccent(x) === "moyen") : undefined); return trouve ? { [nom]: trouve } : {}; }
    if (cle === "STRING" || cle === "TEXT") return { [nom]: cible };
  }
  return {};
};
const normaliserQuestions = (questions = []) => {
  if (!Array.isArray(questions)) return [];
  return questions.map((q, index) => {
    const typeQuestion = q.typeQuestion === "vrai_faux" ? "vrai_faux" : "choix_multiple";
    let reponses = (Array.isArray(q.reponses) ? q.reponses : []).map((r) => ({ libelle: String(typeof r === "string" ? r : r.libelle || r.texte || "").trim(), esCorrect: Boolean(typeof r === "object" && (r.esCorrect ?? r.estCorrecte ?? r.correct ?? r.isCorrect)) })).filter((r) => r.libelle);
    if (typeQuestion === "vrai_faux") {
      const bonne = reponses.find((r) => r.esCorrect);
      reponses = [{ libelle: "Vrai", esCorrect: bonne ? /vrai|true/i.test(bonne.libelle) : true }, { libelle: "Faux", esCorrect: bonne ? /faux|false/i.test(bonne.libelle) : false }];
      if (!reponses.some((r) => r.esCorrect)) reponses[0].esCorrect = true;
    } else {
      if (reponses.length < 2) reponses = [{ libelle: "Réponse A", esCorrect: true }, { libelle: "Réponse B", esCorrect: false }, { libelle: "Réponse C", esCorrect: false }];
      if (!reponses.some((r) => r.esCorrect)) reponses[0].esCorrect = true;
      let trouvee = false;
      reponses = reponses.map((r) => { if (r.esCorrect && !trouvee) { trouvee = true; return r; } return { ...r, esCorrect: false }; });
    }
    return { typeQuestion, enonce: String(q.enonce || q.question || `Question ${index + 1}`).trim(), points: Number(q.points) > 0 ? Number(q.points) : 1, explication: String(q.explication || ""), difficulte: normaliserDifficulte(q.difficulte), reponses };
  });
};
const lireIndexBonneReponse = (q, options) => {
  const brut = q.bonneReponse ?? q.indexBonneReponse ?? q.reponseCorrecte;
  if (typeof brut === "number" && Number.isInteger(brut)) return brut;
  if (typeof brut === "string" && brut.trim()) { const s = brut.trim(); if (/^[A-Da-d]$/.test(s)) return s.toUpperCase().charCodeAt(0) - 65; if (/^\d+$/.test(s)) return Number(s); const idx = options.findIndex((o) => o.toLowerCase() === s.toLowerCase()); if (idx >= 0) return idx; }
  return 0;
};
const normaliserQuizFinModule = (quizFin = []) => {
  let liste = quizFin;
  if (typeof liste === "string") { try { liste = JSON.parse(liste); } catch { return []; } }
  if (!Array.isArray(liste)) return [];
  return liste.map((q, index) => {
    const question = String(q.question || q.enonce || q.texte || `Question ${index + 1}`).trim();
    let options = [], bonneReponse = 0;
    if (Array.isArray(q.options)) { options = q.options.map((o) => String(typeof o === "string" ? o : o.libelle || o.texte || "").trim()).filter(Boolean); bonneReponse = lireIndexBonneReponse(q, options); }
    else if (Array.isArray(q.reponses)) { options = q.reponses.map((r) => String(typeof r === "string" ? r : r.libelle || r.texte || "").trim()).filter(Boolean); const idx = q.reponses.findIndex((r) => typeof r === "object" && (r.esCorrect ?? r.estCorrecte ?? r.correct ?? r.isCorrect)); bonneReponse = idx >= 0 ? idx : 0; }
    while (options.length < 4) options.push(`Option ${options.length + 1}`);
    options = options.slice(0, 4);
    if (bonneReponse < 0 || bonneReponse > 3) bonneReponse = 0;
    return { question, enonce: question, options, bonneReponse, typeQuestion: q.typeQuestion || "choix_multiple", difficulte: normaliserDifficulte(q.difficulte), points: Number(q.points) > 0 ? Number(q.points) : 1, explication: String(q.explication || ""), reponses: options.map((libelle, i) => ({ libelle, esCorrect: i === bonneReponse })) };
  }).filter((q) => q.question);
};
const normaliserBloc = (bloc, index) => {
  const type = ["texte", "code", "exercice", "resume"].includes(bloc.type) ? bloc.type : "texte";
  const texteCommun = String(bloc.texte || bloc.contenu || bloc.description || bloc.explication || "").trim();
  if (type === "code") return { type: "code", titre: bloc.titre || `Exemple de code ${index + 1}`, langage: bloc.langage || "javascript", code: bloc.code || bloc.contenu || "", explication: bloc.explication || "", contenu: bloc.contenu || bloc.code || texteCommun, texte: texteCommun, consigne: "", codeAvant: String(bloc.codeAvant || ""), codeApres: String(bloc.codeApres || ""), options: [], bonneReponse: "", points: [], prochaineLecon: String(bloc.prochaineLecon || "") };
  if (type === "exercice") {
    const options = Array.isArray(bloc.options) ? bloc.options.map((o) => String(typeof o === "string" ? o : o.libelle || o.texte || "").trim()).filter(Boolean) : [];
    const optionsFinales = options.length >= 2 ? options : ["Option A", "Option B"];
    let bonne = String(bloc.bonneReponse ?? bloc.solution ?? "").trim();
    if (!optionsFinales.includes(bonne)) { const proche = optionsFinales.find((o) => o.toLowerCase() === bonne.toLowerCase()); bonne = proche || optionsFinales[0]; }
    return { type: "exercice", titre: bloc.titre || `Exercice ${index + 1}`, consigne: bloc.consigne || bloc.contenu || "", solution: bloc.solution || "", contenu: bloc.contenu || bloc.consigne || texteCommun, texte: texteCommun, code: String(bloc.code || ""), langage: String(bloc.langage || ""), codeAvant: String(bloc.codeAvant || ""), codeApres: String(bloc.codeApres || ""), options: optionsFinales, bonneReponse: bonne, points: [], prochaineLecon: String(bloc.prochaineLecon || "") };
  }
  if (type === "resume") {
    let points = Array.isArray(bloc.points) ? bloc.points.map((p) => String(p).trim()).filter(Boolean) : [];
    if (!points.length && texteCommun) points = [texteCommun];
    return { type: "resume", titre: bloc.titre || `À retenir ${index + 1}`, contenu: bloc.contenu || texteCommun, texte: texteCommun, code: "", langage: "", consigne: "", codeAvant: "", codeApres: "", options: [], bonneReponse: "", points, prochaineLecon: String(bloc.prochaineLecon || "") };
  }
  return { type, titre: bloc.titre || `Partie ${index + 1}`, contenu: bloc.contenu || bloc.texte || "", texte: texteCommun, code: String(bloc.code || ""), langage: String(bloc.langage || ""), consigne: "", codeAvant: "", codeApres: "", options: [], bonneReponse: "", points: [], prochaineLecon: String(bloc.prochaineLecon || "") };
};
const genererLienReel = (terme, type = "video") => { const recherche = encodeURIComponent(terme || "formation"); if (type === "video") return `https://www.youtube.com/results?search_query=${recherche}`; if (type === "pdf") return `https://www.google.com/search?q=${recherche}+filetype%3Apdf`; return `https://www.google.com/search?q=${recherche}`; };
const construireRessources = (module = {}) => (Array.isArray(module.ressources) ? module.ressources : []).map((r) => { const type = ["video", "pdf", "url"].includes(r?.type) ? r.type : "url"; const titre = String(r?.titre || "").trim(); if (!titre) return null; return { type, titre: titre.slice(0, 100), description: "", url: genererLienReel(String(r?.recherche || titre).trim(), type) }; }).filter(Boolean).slice(0, 5);
const normaliserModulePourBDD = (module = {}, index = 1) => {
  const titreModule = module.titreModule || module.titre || `Module ${index}`;
  const descriptionModule = module.descriptionModule || module.description || "";
  let contenuSource = module.contenu;
  if (typeof contenuSource === "string") { try { contenuSource = JSON.parse(contenuSource); } catch (_) { contenuSource = { type: "texte", texte: contenuSource }; } }
  if (!contenuSource || typeof contenuSource !== "object") contenuSource = {};
  let blocs = (Array.isArray(contenuSource.blocs) ? contenuSource.blocs : Array.isArray(module.blocs) ? module.blocs : []).map(normaliserBloc);
  if (blocs.length === 0) { const texte = contenuSource.texte || module.texte || module.contenuPedagogique || descriptionModule || titreModule; blocs = [{ type: "texte", titre: "Introduction", contenu: texte, texte: String(texte), code: "", langage: "", consigne: "", codeAvant: "", codeApres: "", options: [], bonneReponse: "", points: [], prochaineLecon: "" }]; }
  let quizFinModule = normaliserQuizFinModule(contenuSource.quizFin || module.quizFin || module.questions || []);
  if (quizFinModule.length === 0) quizFinModule = normaliserQuizFinModule([{ enonce: `Quel est l'objectif principal du module « ${titreModule} » ?`, difficulte: "facile", options: [descriptionModule || "Comprendre les notions abordées", "Ignorer les notions abordées", "Éviter la pratique", "Ne rien apprendre"], bonneReponse: 0 }]);
  const ressources = construireRessources(module);
  return { titreModule, titre: titreModule, descriptionModule, description: descriptionModule, ordre: Number(module.ordre || module.ordreModule || index), ordreModule: Number(module.ordre || module.ordreModule || index), contenu: { type: "texte", texte: contenuSource.texte || descriptionModule, blocs, quizFin: quizFinModule, quizFinOriginal: normaliserQuestions(quizFinModule) }, contenus: ressources.length ? ressources : Array.isArray(module.contenus) ? module.contenus : [] };
};
const completerContenus = (module) => { const titre = module.titreModule || module.titre || "Cours"; if (Array.isArray(module.contenus) && module.contenus.length > 0) return { ...module }; return { ...module, contenus: [{ type: "video", titre: `Vidéos sur ${titre}`, url: genererLienReel(titre, "video") }, { type: "pdf", titre: `Documents sur ${titre}`, url: genererLienReel(titre, "pdf") }, { type: "url", titre: `Ressources complémentaires sur ${titre}`, url: genererLienReel(titre, "url") }] }; };
const normaliserFormation = (formation = {}) => ({ titre: formation.titre || formation.nomFormation || "Nouvelle formation", description: formation.description || "", objectifs: Array.isArray(formation.objectifs) ? formation.objectifs : [], niveau: formation.niveau || "Débutant", duree: formation.duree || "", publie: false, actif: true, modules: Array.isArray(formation.modules) ? formation.modules.map((m, i) => completerContenus(normaliserModulePourBDD(m, i + 1))) : [] });

/* PROMPTS */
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
- RÈGLE PUBLICATION : La formation est TOUJOURS créée en BROUILLON (publie = false). Tu ne dois JAMAIS la publier toi-même. C'est le formateur qui vérifie puis publie.
`;
const SCHEMA_MODULE = `{
  "titreModule": "...", "descriptionModule": "...", "ordre": 1,
  "contenu": { "type": "texte", "texte": "résumé du module en 2 phrases",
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
    ] },
  "ressources": [ {"type":"video","titre":"...","recherche":"..."}, {"type":"pdf","titre":"...","recherche":"..."}, {"type":"url","titre":"...","recherche":"..."} ]
}`;
const systemeFormation = (langue) => `\nTu es un ingénieur pédagogique expert de Learning Pro.\nTu crées des formations professionnelles, structurées et complètes.\nRéponds exclusivement en ${langue}.\nRetourne uniquement un JSON valide, sans markdown.\n${REGLE_CREATRICE}\nStructure obligatoire :\n{\n  "titre": "...", "description": "...", "objectifs": ["..."],\n  "niveau": "Débutant, Intermédiaire ou Avancé", "duree": "...", "publie": false,\n  "modules": [ ${SCHEMA_MODULE} ]\n}\n${REGLES_CONTENU}\n`;
const systemeModule = (langue) => `\nTu es un formateur professionnel et ingénieur pédagogique de Learning Pro.\nRéponds exclusivement en ${langue}.\nRetourne uniquement un JSON valide, sans markdown.\n${REGLE_CREATRICE}\nStructure d'UN module :\n${SCHEMA_MODULE}\n${REGLES_CONTENU}\n- Fournis un véritable cours, pas seulement une liste de ressources.\n`;
const systemeQuiz = (langue, difficulte = "mixte") => `\nTu es un expert en conception d'évaluations pédagogiques.\nRéponds exclusivement en ${langue}.\nRetourne uniquement un JSON valide :\n{ "nomQuiz":"...", "descriptionQuiz":"...", "duree":20, "seuilReussite":70, "difficulte":"${difficulte}",\n  "questions":[ { "typeQuestion":"choix_multiple", "enonce":"...", "points":1, "difficulte":"facile", "explication":"...", "reponses":[ {"libelle":"...","esCorrect":true}, {"libelle":"...","esCorrect":false}, {"libelle":"...","esCorrect":false} ] } ] }\nRègles :\n- Crée des questions précises et sans ambiguïté.\n- Une seule bonne réponse pour chaque choix multiple.\n- Utilise aussi le type vrai_faux lorsque pertinent.\n- Ne donne pas des réponses identiques ou absurdes.\n- Chaque question a un champ "difficulte" : "facile", "moyen" ou "difficile".\n- Niveau demandé : ${difficulte === "mixte" ? "mixte (environ 40 % facile, 40 % moyen, 20 % difficile)" : `toutes les questions sont de difficulté "${difficulte}"`}.\n`;
const systemeQuizFinal = (langue, nombre, difficulte) => `\nTu es un expert en conception d'évaluations finales et de certifications.\nRéponds exclusivement en ${langue}.\nRetourne uniquement un JSON valide :\n{ "nomQuiz":"Évaluation finale – ...", "descriptionQuiz":"...", "duree":30, "seuilReussite":70, "difficulte":"${difficulte}",\n  "questions":[ { "typeQuestion":"choix_multiple", "enonce":"...", "points":1, "difficulte":"facile", "explication":"...", "reponses":[ {"libelle":"...","esCorrect":true}, {"libelle":"...","esCorrect":false}, {"libelle":"...","esCorrect":false}, {"libelle":"...","esCorrect":false} ] } ] }\nRègles :\n- Crée EXACTEMENT ${nombre} questions qui couvrent TOUS les modules de la formation, de façon équilibrée.\n- Cette évaluation décide du certificat : questions précises, sans ambiguïté, qui vérifient une vraie compréhension.\n- "choix_multiple" : exactement 4 réponses dont UNE seule correcte. "vrai_faux" : 2 réponses (Vrai / Faux), au maximum 20 % des questions.\n- Chaque question a un champ "difficulte" : "facile", "moyen" ou "difficile".\n- Niveau demandé : ${difficulte === "mixte" ? "mixte (environ 40 % facile, 40 % moyen, 20 % difficile)" : `toutes les questions sont de difficulté "${difficulte}"`}.\n- Mélange la position de la bonne réponse. Pas de réponses absurdes ou identiques.\n- Ne copie pas mot pour mot les questions des quiz de modules : reformule ou approfondis.\n`;
const systemeModifierQuiz = (langue, mode) => `\nTu es un expert en conception d'évaluations pédagogiques.\nTu dois MODIFIER un quiz qui existe déjà, pas en créer un nouveau.\nRéponds exclusivement en ${langue}.\nRetourne uniquement un JSON valide :\n{ "nomQuiz":"...", "descriptionQuiz":"...", "duree":20, "seuilReussite":70, "difficulte":"mixte",\n  "questions":[ { "typeQuestion":"choix_multiple", "enonce":"...", "points":1, "difficulte":"facile", "explication":"...", "reponses":[ {"libelle":"...","esCorrect":true}, {"libelle":"...","esCorrect":false}, {"libelle":"...","esCorrect":false}, {"libelle":"...","esCorrect":false} ] } ] }\nRègles de modification (mode = ${mode}) :\n- mode "modifier" : garde les questions qui sont bonnes, corrige / reformule / rends plus difficiles celles que le formateur critique. Ne change pas le sujet du quiz.\n- mode "ajouter" : garde TOUTES les anciennes questions telles quelles (même énoncé, même réponses), et AJOUTE les nouvelles questions demandées à la fin. Ne supprime rien.\n- mode "supprimer" : garde toutes les questions SAUF celles que le formateur veut supprimer (par numéro ou par sujet). Ne rajoute pas de nouvelles questions sauf si demandé.\n- mode "remplacer" : ignore les anciennes questions, recrée un quiz complet sur le même sujet, avec le même nombre de questions sauf si le formateur en demande un autre.\n- Chaque question : "choix_multiple" = exactement 4 réponses dont UNE seule correcte. "vrai_faux" = Vrai / Faux.\n- Chaque question a "difficulte" : "facile", "moyen" ou "difficile".\n- Pas de réponses absurdes, identiques ou ambiguës.\n`;

/* CONTEXTE FORMATION */
const erreurHttp = (message, status) => { const e = new Error(message); e.status = status; return e; };
const numeroFormation = (f) => f?.numFormation ?? f?.id ?? f?.numformation;
const chargerContexteFormation = async (numFormation, idFormateur) => {
  if (!FormationModel || !ModuleModel) throw erreurHttp("Modèles Formation / Module introuvables dans ../models/index.", 500);
  const formation = await FormationModel.findByPk(numFormation);
  if (!formation) throw erreurHttp("Formation introuvable.", 404);
  if (formation.idFormateur != null && idFormateur && Number(formation.idFormateur) !== Number(idFormateur)) throw erreurHttp("Cette formation ne t'appartient pas.", 403);
  const modules = await ModuleModel.findAll({ where: { numFormation }, order: [["ordre", "ASC"]] });
  return { formation, modules };
};
const trouverFormationParNom = async (texte, idFormateur) => {
  const t = sansAccent(texte || "");
  let candidat = "";
  const m = t.match(/(?:formation|pour|de|du|sur)\s+(.+)/);
  if (m) candidat = m[1].trim();
  candidat = candidat.replace(/^(quiz|questionnaire|evaluation|examen|qcm)\s+(final|finale|de|pour)?\s*/g, "").replace(/\b(quiz|questionnaire|evaluation|examen|qcm|final|finale|certificat|cree|creer|generer|faire|pour|ma|mon|la|le|les|de|du|des|sur|modifie|modifier|change|changer|ajoute|ajouter|supprime|supprimer)\b/g, " ").replace(/\s+/g, " ").trim();
  if (candidat.length < 3) return null;
  const formations = await FormationModel.findAll({ where: idFormateur ? { idFormateur } : {} });
  let trouve = formations.find((f) => sansAccent(f.titre || f.nomFormation || "") === candidat);
  if (trouve) return trouve;
  trouve = formations.find((f) => { const titre = sansAccent(f.titre || f.nomFormation || ""); return titre && (t.includes(titre) || candidat.includes(titre) || titre.includes(candidat)); });
  if (trouve) return trouve;
  const mots = candidat.split(" ").filter((w) => w.length >= 3);
  return formations.find((f) => { const titre = sansAccent(f.titre || f.nomFormation || ""); return mots.some((w) => titre.includes(w)); }) || null;
};
const prochainOrdre = (modules = []) => modules.reduce((max, m) => Math.max(max, Number(m.ordre) || 0), 0) + 1;
const resumerModulesPourPrompt = (modules = []) => modules.map((m, i) => { let titres = []; try { const c = typeof m.contenu === "string" ? JSON.parse(m.contenu) : m.contenu; titres = (c?.blocs || []).map((b) => b?.titre).filter(Boolean).slice(0, 8); } catch (_) {} return `${m.ordre ?? i + 1}. ${m.titreModule}${m.descriptionModule ? ` — ${m.descriptionModule}` : ""}${titres.length ? ` (notions : ${titres.join(", ")})` : ""}`; }).join("\n");
const texteContexteFormation = ({ formation, modules }) => `\nFormation concernée : « ${formation.titre} »\nDescription : ${formation.description || "—"}\nModules déjà existants :\n${modules.length ? resumerModulesPourPrompt(modules) : "(aucun)"}\nLe nouveau module doit COMPLÉTER cette formation : ne répète pas les modules existants, et poursuis la progression.`;

/* QUIZ — LIRE / CRÉER / MODIFIER / SUPPRIMER */
const chargerQuestionsQuiz = async (codeQuiz) => {
  const questionsBDD = await QuestionModel.findAll({ where: { codeQuiz }, order: [["numQuestion", "ASC"]] });
  const questions = [];
  for (const q of questionsBDD) {
    const reponses = await ReponseModel.findAll({ where: { numQuestion: q.numQuestion }, order: [["id", "ASC"]] }).catch(() => ReponseModel.findAll({ where: { numQuestion: q.numQuestion } }));
    questions.push({ typeQuestion: q.typeQuestion, enonce: q.enonce, points: q.points, difficulte: q.difficulte || q.niveauDifficulte || q.niveau || "moyen", explication: q.explication || "", reponses: reponses.map((r) => ({ libelle: r.libelle, esCorrect: Boolean(r.estCorrecte ?? r.esCorrect ?? r.correct) })) });
  }
  return questions;
};
const trouverQuizExistant = async ({ codeQuiz, numFormation, typeQuiz, idFormateur }) => {
  if (codeQuiz) { const quiz = await QuizModel.findByPk(codeQuiz); if (!quiz) throw erreurHttp("Quiz introuvable.", 404); if (quiz.idFormateur != null && idFormateur && Number(quiz.idFormateur) !== Number(idFormateur)) throw erreurHttp("Ce quiz ne t'appartient pas.", 403); return quiz; }
  if (numFormation) { const where = { numFormation }; if (typeQuiz) where.typeQuiz = typeQuiz; if (idFormateur) where.idFormateur = idFormateur; const quiz = await QuizModel.findOne({ where, order: [["codeQuiz", "DESC"]] }); if (!quiz) throw erreurHttp("Aucun quiz trouvé pour cette formation. Crée-en un d'abord.", 404); return quiz; }
  throw erreurHttp("Quiz introuvable : envoie codeQuiz ou numFormation.", 400);
};
const remplacerQuestionsQuiz = async (quiz, nouvellesQuestions, meta = {}) => {
  const questions = normaliserQuestions(nouvellesQuestions);
  if (questions.length === 0) throw erreurHttp("La modification n'a produit aucune question.", 502);
  const transaction = await sequelize.transaction();
  try {
    const anciennes = await QuestionModel.findAll({ where: { codeQuiz: quiz.codeQuiz }, transaction });
    for (const q of anciennes) await ReponseModel.destroy({ where: { numQuestion: q.numQuestion }, transaction });
    await QuestionModel.destroy({ where: { codeQuiz: quiz.codeQuiz }, transaction });
    if (meta.nomQuiz) quiz.nomQuiz = String(meta.nomQuiz).slice(0, 100);
    if (meta.descriptionQuiz !== undefined) quiz.descriptionQuiz = meta.descriptionQuiz;
    if (meta.duree) quiz.duree = Number(meta.duree);
    if (meta.seuilReussite) quiz.seuilReussite = Number(meta.seuilReussite);
    Object.assign(quiz, champDifficulte(QuizModel, meta.difficulte));
    await quiz.save({ transaction });
    for (const q of questions) { const question = await QuestionModel.create({ typeQuestion: q.typeQuestion, enonce: q.enonce, points: q.points, codeQuiz: quiz.codeQuiz, ...champDifficulte(QuestionModel, q.difficulte) }, { transaction }); for (const r of q.reponses) await ReponseModel.create({ libelle: r.libelle, estCorrecte: r.esCorrect, numQuestion: question.numQuestion }, { transaction }); }
    await transaction.commit();
    return { quiz, questions };
  } catch (e) { await transaction.rollback(); throw e; }
};
const genererQuizFinalPourFormation = async ({ formation, modules, nombreQuestions, difficulte }) => {
  if (!modules || modules.length === 0) throw erreurHttp("Cette formation n'a encore aucun module : ajoute d'abord des modules, puis génère le quiz final.", 400);
  const n = Math.min(Math.max(Number(nombreQuestions) || 10, 1), 30);
  const niveau = ["facile", "moyen", "difficile", "mixte"].includes(difficulte) ? difficulte : "mixte";
  const langue = LANGUES[detecterLangue(`${formation.titre} ${formation.description || ""}`)] || "français";
  const prompt = `Formation : ${formation.titre}\nDescription : ${formation.description || "—"}\nModules :\n${resumerModulesPourPrompt(modules)}\n\nNombre de questions : ${n}\nDifficulté : ${niveau}`;
  const resultat = await demanderJSON(systemeQuizFinal(langue, n, niveau), prompt, 0.6, { maxTokens: 9000, timeout: 90000 });
  let questions = normaliserQuestions(resultat.data.questions || []);
  if (questions.length === 0) throw erreurHttp("L'IA n'a généré aucune question pour le quiz final.", 502);
  questions = questions.slice(0, n).map((q) => { const d = niveau === "mixte" ? q.difficulte : niveau; return { ...q, difficulte: d, points: POINTS_PAR_DIFFICULTE[d] || 1 }; });
  const quiz = { nomQuiz: String(resultat.data.nomQuiz || `Évaluation finale – ${formation.titre}`).slice(0, 100), descriptionQuiz: String(resultat.data.descriptionQuiz || ""), duree: Number(resultat.data.duree) || Math.max(10, n * 2), seuilReussite: Number(resultat.data.seuilReussite) || 70, difficulte: niveau };
  return { quiz, questions, sourceIA: resultat.source };
};
const creerQuizBDD = async ({ questions, nomQuiz, descriptionQuiz, duree, seuilReussite, difficulte, codeModule, numFormation, idFormateur, lancerErreur = false }) => {
  if (!idFormateur || (!codeModule && !numFormation)) { if (lancerErreur) throw erreurHttp("Formateur ou formation non identifié.", 400); return null; }
  if (!Array.isArray(questions) || questions.length === 0) { if (lancerErreur) throw erreurHttp("Aucune question à enregistrer.", 400); return null; }
  const typeQuiz = codeModule ? "module" : "final";
  const transaction = await sequelize.transaction();
  try {
    const quiz = await QuizModel.create({ nomQuiz: nomQuiz || "Quiz généré par IA", descriptionQuiz: descriptionQuiz || "", duree: Number(duree) || 20, seuilReussite: Number(seuilReussite) || 70, typeQuiz, codeModule: codeModule || null, numFormation: numFormation || null, idFormateur, ...champDifficulte(QuizModel, difficulte) }, { transaction });
    for (const q of normaliserQuestions(questions)) { const question = await QuestionModel.create({ typeQuestion: q.typeQuestion, enonce: q.enonce, points: q.points, codeQuiz: quiz.codeQuiz, ...champDifficulte(QuestionModel, q.difficulte) }, { transaction }); for (const r of q.reponses) await ReponseModel.create({ libelle: r.libelle, estCorrecte: r.esCorrect, numQuestion: question.numQuestion }, { transaction }); }
    await transaction.commit();
    return { codeQuiz: quiz.codeQuiz, nomQuiz: quiz.nomQuiz, descriptionQuiz: quiz.descriptionQuiz, duree: quiz.duree, seuilReussite: quiz.seuilReussite, typeQuiz: quiz.typeQuiz, difficulte: difficulte || null };
  } catch (error) { await transaction.rollback(); console.error("Erreur création quiz BDD:", error.message); if (lancerErreur) throw error; return null; }
};
const supprimerQuizFinalExistant = async (numFormation) => {
  const existant = await QuizModel.findOne({ where: { numFormation, typeQuiz: "final" } });
  if (!existant) return false;
  const questions = await QuestionModel.findAll({ where: { codeQuiz: existant.codeQuiz } });
  for (const q of questions) await ReponseModel.destroy({ where: { numQuestion: q.numQuestion } });
  await QuestionModel.destroy({ where: { codeQuiz: existant.codeQuiz } });
  await existant.destroy();
  return true;
};
const creerQuizFinalAutomatique = async (numFormation, idFormateur, options = {}) => {
  const contexte = await chargerContexteFormation(numFormation, idFormateur);
  const remplace = await supprimerQuizFinalExistant(numFormation);
  const gen = await genererQuizFinalPourFormation({ formation: contexte.formation, modules: contexte.modules, nombreQuestions: options.nombreQuestions, difficulte: options.difficulte });
  if (options.seuilReussite != null) gen.quiz.seuilReussite = Number(options.seuilReussite);
  if (options.duree != null) gen.quiz.duree = Number(options.duree);
  const enregistre = await creerQuizBDD({ ...gen.quiz, questions: gen.questions, numFormation, idFormateur, lancerErreur: true });
  return { quiz: enregistre, questions: gen.questions, sourceIA: gen.sourceIA, remplace };
};
const modifierQuizExistant = async ({ codeQuiz, numFormation, typeQuiz, idFormateur, instruction, questionsFournies, mode, meta }) => {
  const quiz = await trouverQuizExistant({ codeQuiz, numFormation, typeQuiz, idFormateur });
  const modeFinal = mode || detecterModeModificationQuiz(instruction || "");
  if ((!questionsFournies || questionsFournies.length === 0) && demandeUniquementSeuilDuree(instruction || "")) {
    const { seuil, duree } = extraireSeuilDuree(instruction || "");
    const seuilMeta = meta?.seuilReussite != null ? Number(meta.seuilReussite) : seuil;
    const dureeMeta = meta?.duree != null ? Number(meta.duree) : duree;
    if (seuilMeta == null && dureeMeta == null) throw erreurHttp("Je n'ai pas trouvé la nouvelle valeur. Ex : « mets le seuil à 70% » ou « mets la durée à 30 min ».", 400);
    const ancienSeuil = Number(quiz.seuilReussite), ancienneDuree = Number(quiz.duree);
    if (seuilMeta != null) quiz.seuilReussite = seuilMeta;
    if (dureeMeta != null) quiz.duree = dureeMeta;
    await quiz.save();
    const questions = await chargerQuestionsQuiz(quiz.codeQuiz);
    return { quiz, questions, mode: "parametres", sourceIA: null, parametres: { ancienSeuil, nouveauSeuil: Number(quiz.seuilReussite), ancienneDuree, nouvelleDuree: Number(quiz.duree), seuilChange: seuilMeta != null, dureeChange: dureeMeta != null } };
  }
  if (Array.isArray(questionsFournies) && questionsFournies.length > 0) { const resultat = await remplacerQuestionsQuiz(quiz, questionsFournies, meta || {}); return { quiz: resultat.quiz, questions: resultat.questions, mode: modeFinal, sourceIA: null }; }
  const anciennesQuestions = await chargerQuestionsQuiz(quiz.codeQuiz);
  if (anciennesQuestions.length === 0) throw erreurHttp("Ce quiz n'a aucune question à modifier.", 400);
  const langue = LANGUES[detecterLangue(instruction || quiz.nomQuiz || "")] || "français";
  const listeAncienne = anciennesQuestions.map((q, i) => `Question ${i + 1} [${q.difficulte}] : ${q.enonce}\n${q.reponses.map((r, j) => `${String.fromCharCode(65 + j)}. ${r.libelle}${r.esCorrect ? " ✅ (bonne réponse)" : ""}`).join("\n")}`).join("\n\n");
  const prompt = `Quiz à modifier : « ${quiz.nomQuiz} » (type : ${quiz.typeQuiz}, durée : ${quiz.duree} min, seuil : ${quiz.seuilReussite}%)\nMode de modification : ${modeFinal}\nDemande du formateur : ${instruction}\n\nANCIEN QUIZ (à modifier) :\n${listeAncienne}\n\nConsigne : renvoie le QUIZ COMPLET après modification (toutes les questions finales, pas seulement les nouvelles).`;
  const resultat = await demanderJSON(systemeModifierQuiz(langue, modeFinal), prompt, 0.6, { maxTokens: 9000, timeout: 90000 });
  const nouvellesQuestions = normaliserQuestions(resultat.data.questions || []);
  if (nouvellesQuestions.length === 0) throw erreurHttp("L'IA n'a retourné aucune question pour la modification.", 502);
  const remplace = await remplacerQuestionsQuiz(quiz, nouvellesQuestions, { nomQuiz: resultat.data.nomQuiz, descriptionQuiz: resultat.data.descriptionQuiz, duree: resultat.data.duree, seuilReussite: resultat.data.seuilReussite, difficulte: resultat.data.difficulte });
  return { quiz: remplace.quiz, questions: remplace.questions, mode: modeFinal, sourceIA: resultat.source, anciennesCount: anciennesQuestions.length };
};
const phraseConfirmationParametres = (quiz, parametres) => {
  const lignes = [];
  if (parametres?.seuilChange) lignes.push(`• Seuil de réussite : ${parametres.ancienSeuil}% → ${parametres.nouveauSeuil}%`);
  if (parametres?.dureeChange) lignes.push(`• Durée de l'évaluation : ${parametres.ancienneDuree} min → ${parametres.nouvelleDuree} min`);
  return `✅ C'est modifié pour le quiz « ${quiz.nomQuiz} » :\n${lignes.join("\n")}\nLes questions n'ont pas changé, va dans Quiz et évaluations pour vérifier.`;
};
/* FIX PRINCIPAL : création formation testée AVANT quiz/question/créatrice */
const detecterAction = (message = "", numFormation = null) => {
  const t = sansAccent(message);
  const veutCreer = /(cree|creer|creez|generate|generer|fais|faire|build|make|ajoute|ajouter)/.test(t);
  if (veutCreer && /formation|parcours/.test(t)) return "creer_formation";
  if (!numFormation && /formation|parcours/.test(t) && /\bmodules?\b/.test(t)) return "creer_formation";
  if (detecterQuestionCreatrice(message)) return "createur";
  if (/^(salut|bonjour|bonsoir|hello|hi|hey|salama|manao ahoana)\b/.test(t)) return "salutation";
  const veutModifierQuiz = !veutCreer && (/(modif|chang|corrige|ameliore|ajout|rajout|supprim|enlev|retir|remplac|refais|refaire|recree|mets|met|passe|augmente|diminue|baisse).{0,40}(quiz|question|questionnaire|evaluation|examen|qcm|seuil|suil|duree)|(quiz|questionnaire|evaluation|examen|qcm|seuil|suil|duree).{0,40}(modif|chang|corrige|ameliore|ajout|supprim|remplac)/.test(t));
  if (veutModifierQuiz) return "modifier_quiz";
  if (/(quiz|questionnaire|evaluation|examen|qcm).{0,30}(final|finale|certificat)|(final|finale|certificat).{0,30}(quiz|questionnaire|evaluation|examen|qcm)/.test(t)) return "quiz_final";
  if (/(amelior|corrig|reformul)/.test(t)) return "ameliorer";
  if (/(conseil|recommand|comment faire|comment reussir|aide-moi|aidez-moi)/.test(t)) return "conseil";
  if (/(idee|proposition de sujet|sujet de formation|theme de formation)/.test(t)) return "idee";
  if (/(explique|expliquer|definition|qu'est-ce que|c'est quoi)/.test(t)) return "expliquer";
  if (veutCreer && /(module|chapitre|cours)/.test(t) && !/quiz|question/.test(t)) return "creer_module";
  if (/(quiz|questionnaire|evaluation|qcm|questions?)/.test(t)) return "generer_quiz";
  if (/(module|chapitre|cours|contenu pedagogique)/.test(t)) return "creer_module";
  if (/(formation|programme de formation|parcours pedagogique)/.test(t)) return "creer_formation";
  return "discuter";
};
const reponseChat = (reponse, action, extras = {}) => ({ reponse, action, source: VERSION, ...extras });
const creerFormationCompleteBDD = async (formationNormalisee, idFormateur) => {
  if (!FormationModel || !ModuleModel) throw new Error("Modèles Formation / Module introuvables dans ../models/index.");
  if (!idFormateur) throw new Error("Formateur non identifié. Reconnecte-toi puis réessaie.");
  if (!formationNormalisee.modules || formationNormalisee.modules.length === 0) throw new Error("La formation IA n'a aucun module à créer.");
  const transaction = await sequelize.transaction();
  try {
    const formationCreee = await FormationModel.create({ titre: formationNormalisee.titre, description: formationNormalisee.description, dateDebut: new Date(), dateFin: null, idFormateur, actif: true, publie: false }, { transaction });
    const numFormation = numeroFormation(formationCreee);
    const modulesCrees = [], modulesEnEchec = [];
    for (let i = 0; i < formationNormalisee.modules.length; i++) {
      const m = formationNormalisee.modules[i];
      try { modulesCrees.push(await ModuleModel.create({ titreModule: m.titreModule, descriptionModule: m.descriptionModule, ordre: m.ordre, numFormation, idFormateur, contenu: JSON.stringify({ ...m.contenu, contenus: m.contenus || [] }) }, { transaction })); }
      catch (e) { modulesEnEchec.push({ titre: m.titreModule, erreur: e.message }); }
    }
    if (modulesCrees.length === 0) throw new Error("Formation créée, mais 0 module créé : " + modulesEnEchec.map((x) => x.erreur).join(" | "));
    await transaction.commit();
    if (formationCreee) formationCreee.publie = false;
    return { formation: formationCreee, modulesCrees, modulesEnEchec };
  } catch (e) { await transaction.rollback(); throw e; }
};
const ajouterQuizFinalSiDemande = async (body, cree, idFormateur) => {
  if (body?.genererQuizFinal !== true) return {};
  try { const qf = await creerQuizFinalAutomatique(numeroFormation(cree.formation), idFormateur, { nombreQuestions: body?.nombreQuestionsFinal, difficulte: body?.difficulteFinal }); return { quizFinal: qf.quiz, quizFinalQuestions: qf.questions.length }; }
  catch (e) { return { quizFinalErreur: e.message }; }
};
const envoyerErreur = (res, error, prefixe = "") => res.status(Number.isInteger(error?.status) ? error.status : 500).json({ message: prefixe + error.message });

exports.chatIA = async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();
    if (!message) return res.status(400).json({ message: "Veuillez saisir un message." });
    const langue = detecterLangue(message), langueComplete = LANGUES[langue] || "français";
    let numFormation = Number(req.body?.numFormation) || null;
    const codeQuiz = Number(req.body?.codeQuiz) || null;
    const action = detecterAction(message, numFormation);
    const compte = await getCompteFormateur(req);
    const idFormateur = compte.idFormateur || getIdFormateur(req);
    const contexteCompte = texteCompteFormateur(compte);
    const historique = getHistorique(idFormateur);
    ajouterHistorique(idFormateur, "user", message);
    const messagesHistorique = historique.map((h) => ({ role: h.role === "assistant" ? "assistant" : "user", content: h.content }));
    const finir = (texteReponse, actionFinale, extras = {}) => { ajouterHistorique(idFormateur, "assistant", texteReponse); return res.json(reponseChat(texteReponse, actionFinale, { ...extras, compte: { idFormateur, nom: compte.nom, prenom: compte.prenom, email: compte.email, role: compte.role } })); };
    if (action === "createur") return finir(reponseCreatrice(langue), "createur", { createur: { nomPublic: CREATRICE.nomPublic, role: CREATRICE.role } });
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
    if (action === "modifier_quiz") {
      if (!codeQuiz && !numFormation) { const trouvee = await trouverFormationParNom(message, idFormateur); if (trouvee) numFormation = numeroFormation(trouvee); }
      if (!codeQuiz && !numFormation) return finir("Pour modifier un quiz, choisis d'abord la formation concernée dans la liste « Formation concernée » en haut du chat, ou écris son nom, ex : « modifie le quiz final de ma formation Vue.js ».", "modifier_quiz");
      const estFinal = /(final|finale|certificat)/i.test(message);
      const resultat = await modifierQuizExistant({ codeQuiz: codeQuiz || null, numFormation: numFormation || null, typeQuiz: codeQuiz ? null : (estFinal ? "final" : null), idFormateur, instruction: message, mode: detecterModeModificationQuiz(message) });
      if (resultat.mode === "parametres" && resultat.parametres) return finir(phraseConfirmationParametres(resultat.quiz, resultat.parametres), "modifier_quiz", { quiz: resultat.quiz, questions: resultat.questions, mode: resultat.mode, parametres: resultat.parametres, sourceIA: resultat.sourceIA });
      return finir(`Quiz « ${resultat.quiz.nomQuiz} » modifié ✅ Mode : ${resultat.mode}. Il a maintenant ${resultat.questions.length} question(s)${resultat.anciennesCount ? ` (avant : ${resultat.anciennesCount})` : ""}. Va dans Quiz et évaluations pour vérifier, il garde le même codeQuiz.`, "modifier_quiz", { quiz: resultat.quiz, questions: resultat.questions, mode: resultat.mode, sourceIA: resultat.sourceIA });
    }
    if (action === "quiz_final") {
      if (!numFormation) { const trouvee = await trouverFormationParNom(message, idFormateur); if (trouvee) numFormation = numeroFormation(trouvee); }
      if (!numFormation) return finir("Pour créer le quiz final, choisis d'abord la formation concernée dans la liste « Formation concernée » en haut du chat, ou écris son nom, ex : « crée un quiz final pour ma formation Vue.js ».", "quiz_final");
      const sd = extraireSeuilDuree(message);
      const cree = await creerQuizFinalAutomatique(numFormation, idFormateur, { nombreQuestions: detecterNombreQuestions(message, 10), difficulte: detecterDifficulte(message), seuilReussite: sd.seuil, duree: sd.duree });
      const contexte = await chargerContexteFormation(numFormation, idFormateur);
      return finir(`Quiz final ${cree.remplace ? "remplacé" : "créé"} pour « ${contexte.formation.titre} » : ${cree.questions.length} question(s), seuil ${cree.quiz.seuilReussite}%, durée ${cree.quiz.duree} min, difficulté ${cree.quiz.difficulte}. Il est déjà enregistré, tu peux le voir dans Quiz et évaluations. La formation reste en ${contexte.formation.publie ? "PUBLIÉ" : "BROUILLON"} — publie-la quand tu es prêt.`, "quiz_final", { quizFinal: { numFormation, quiz: cree.quiz, questions: cree.questions }, sourceIA: cree.sourceIA });
    }
    if (action === "creer_formation") {
      /* FIX : "creer une formation en data analyst qui contient 3 modules, creer aussi le quiz de 5 question avec suil de réuissite 80% et de duréé 5 minutes" */
      const tMsg = sansAccent(message);
      const mModules = tMsg.match(/(\d{1,2})\s*modules?/);
      const nbModules = mModules ? Math.min(Math.max(Number(mModules[1]), 1), 10) : null;
      const veutQuiz = /quiz|questionnaire|evaluation|qcm/.test(tMsg);
      const nbQuestions = veutQuiz ? detecterNombreQuestions(message, 10) : null;
      const sd = extraireSeuilDuree(message);
      const consigne = [
        nbModules ? `La formation doit contenir EXACTEMENT ${nbModules} module(s), ni plus ni moins.` : "",
        veutQuiz ? `Un quiz final de ${nbQuestions} question(s) sera créé séparément après, ne le mets pas dans les modules.` : "",
      ].filter(Boolean).join("\n");
      const resultat = await demanderJSON(systemeFormation(langueComplete) + `\nContexte compte : ${contexteCompte}\n${consigne}`, `Crée une formation complète à partir de cette demande : ${message}\n${consigne}`, 0.7, { maxTokens: 12000, timeout: 90000 });
      const formation = normaliserFormation(resultat.data); formation.publie = false;
      if (nbModules && formation.modules.length > nbModules) formation.modules = formation.modules.slice(0, nbModules);
      const veutCreerDirect = /(cree|creer|creez|generate|generer|fais|faire)/.test(tMsg) || req.body?.creerDirectement === true || req.body?.creeDirectement === true || req.body?.creerEnBDD === true;
      if (veutCreerDirect) {
        const cree = await creerFormationCompleteBDD(formation, idFormateur);
        let extra = await ajouterQuizFinalSiDemande(req.body, cree, idFormateur);
        if (veutQuiz && !extra.quizFinal) {
          try {
            const qf = await creerQuizFinalAutomatique(numeroFormation(cree.formation), idFormateur, { nombreQuestions: nbQuestions, difficulte: detecterDifficulte(message), seuilReussite: sd.seuil, duree: sd.duree });
            extra = { quizFinal: qf.quiz, quizFinalQuestions: qf.questions.length };
          } catch (e) { extra = { quizFinalErreur: e.message }; }
        }
        return finir(`Formation « ${formation.titre} » créée avec ${cree.modulesCrees.length} module(s). Elle est en BROUILLON — vérifie-la puis publie-la pour que les apprenants la voient.${cree.modulesEnEchec.length ? ` ${cree.modulesEnEchec.length} module(s) en échec : ` + cree.modulesEnEchec.map((m) => m.titre + " -> " + m.erreur).join(" | ") : ""}${extra.quizFinal ? ` Quiz final créé : ${extra.quizFinalQuestions} question(s), seuil ${extra.quizFinal.seuilReussite}%, durée ${extra.quizFinal.duree} min.` : ""}${extra.quizFinalErreur ? ` Quiz final non créé : ${extra.quizFinalErreur}` : ""}`, "creer_formation", { formation: cree.formation, modulesCrees: cree.modulesCrees.length, modulesEnEchec: cree.modulesEnEchec, ...extra, sourceIA: resultat.source });
      }
      return finir(`Voici une proposition de formation complète : ${formation.titre}. Elle contient ${formation.modules.length} module(s) avec leçons variées (texte, code, exercices, résumé), ressources et quiz par module. Elle sera créée en BROUILLON. Vous pouvez maintenant l'utiliser dans Learning Pro.`, "creer_formation", { formation, sourceIA: resultat.source });
    }
    if (action === "creer_module") {
      let contexte = null;
      if (numFormation) contexte = await chargerContexteFormation(numFormation, idFormateur);
      const promptModule = contexte ? `Crée un module pédagogique complet à partir de cette demande : ${message}\n${texteContexteFormation(contexte)}` : `Crée un module pédagogique complet à partir de cette demande : ${message}`;
      const resultat = await demanderJSON(systemeModule(langueComplete) + `\nContexte compte : ${contexteCompte}`, promptModule, 0.7, { maxTokens: 8000, timeout: 90000 });
      const module = completerContenus(normaliserModulePourBDD(resultat.data, 1));
      if (contexte) { const ordre = prochainOrdre(contexte.modules); module.ordre = ordre; module.ordreModule = ordre; }
      return finir(contexte ? `Voici le module « ${module.titreModule} » pour la formation « ${contexte.formation.titre} » (ordre ${module.ordre}). Il comprend un cours varié (texte, code, exercice, résumé), des ressources et un quiz de fin.` : `Voici le module « ${module.titreModule} ». Il comprend un cours structuré, des exemples, un exercice et un quiz de fin.`, "creer_module", { module, numFormation: numFormation || null, sourceIA: resultat.source });
    }
    if (action === "generer_quiz") {
      const difficulteDemandee = detecterDifficulte(message);
      const sd = extraireSeuilDuree(message);
      const resultat = await demanderJSON(systemeQuiz(langueComplete, difficulteDemandee) + `\nContexte compte : ${contexteCompte}`, `Crée un quiz adapté à cette demande : ${message}\nNombre de questions : ${detecterNombreQuestions(message, 10)}`);
      const questions = normaliserQuestions(resultat.data.questions || []).slice(0, detecterNombreQuestions(message, 10)).map((q) => ({ ...q, difficulte: difficulteDemandee === "mixte" ? q.difficulte : difficulteDemandee }));
      const quiz = { nomQuiz: resultat.data.nomQuiz || "Quiz généré par IA", descriptionQuiz: resultat.data.descriptionQuiz || "", duree: sd.duree ?? (Number(resultat.data.duree) || 20), seuilReussite: sd.seuil ?? (Number(resultat.data.seuilReussite) || 70), difficulte: difficulteDemandee };
      let quizBDD = null;
      if (req.body?.creerDirectement === true || req.body?.creeDirectement === true) quizBDD = await creerQuizBDD({ ...quiz, questions, codeModule: req.body?.codeModule, numFormation: req.body?.numFormation, idFormateur });
      return finir(quizBDD ? "Le quiz a été généré et enregistré dans votre espace." : "Votre quiz est prêt. Vous pouvez vérifier les questions et utiliser le bouton prévu pour l'ajouter dans Learning Pro.", "generer_quiz", { quiz: quizBDD || quiz, questions, creeDirectement: Boolean(quizBDD), sourceIA: resultat.source });
    }
    if (action === "ameliorer") { const resultat = await appelerIA([{ role: "system", content: `Tu es un expert en pédagogie et en rédaction. Améliore le texte demandé en ${langueComplete}. Conserve son sens, corrige les erreurs et rends-le clair et professionnel. Retourne uniquement le texte amélioré.\nContexte compte : ${contexteCompte}\n${REGLE_CREATRICE}` }, ...messagesHistorique, { role: "user", content: message }]); return finir(resultat.texte, "ameliorer", { sourceIA: resultat.source }); }
    if (action === "conseil") { const resultat = await appelerIA([{ role: "system", content: `Tu es un conseiller pédagogique expert de Learning Pro. Donne des conseils pratiques, précis et structurés en ${langueComplete}.\nContexte compte : ${contexteCompte}\n${REGLE_CREATRICE}` }, ...messagesHistorique, { role: "user", content: message }]); return finir(resultat.texte, "conseil", { sourceIA: resultat.source }); }
    if (action === "idee") { const resultat = await appelerIA([{ role: "system", content: `Tu es un expert en ingénierie de formation. Propose des idées pertinentes, réalisables et structurées en ${langueComplete}.\nContexte compte : ${contexteCompte}\n${REGLE_CREATRICE}` }, ...messagesHistorique, { role: "user", content: message }]); return finir(resultat.texte, "idee", { sourceIA: resultat.source }); }
    if (action === "expliquer") { const resultat = await appelerIA([{ role: "system", content: `Tu es un enseignant expert. Explique clairement le sujet demandé en ${langueComplete}, avec des exemples simples et adaptés au niveau de l'apprenant.\nContexte compte : ${contexteCompte}\n${REGLE_CREATRICE}` }, ...messagesHistorique, { role: "user", content: message }]); return finir(resultat.texte, "expliquer", { sourceIA: resultat.source }); }
    const resultat = await appelerIA([{ role: "system", content: `Tu es l'assistant intelligent de Learning Pro, une plateforme de gestion de formations, modules, évaluations et certifications. Réponds naturellement, utilement et exclusivement en ${langueComplete}. Tu peux discuter de pédagogie, de développement informatique, de formation et d'évaluation. Si l'utilisateur demande une création précise, propose-lui de demander explicitement une formation, un module ou un quiz.\nContexte compte : ${contexteCompte}\n${REGLE_CREATRICE}` }, ...messagesHistorique, { role: "user", content: message }]);
    return finir(resultat.texte, "discuter", { sourceIA: resultat.source });
  } catch (error) {
    console.error("Erreur chat IA:", error);
    if (error?.status && error.status !== 500) return res.status(error.status).json({ message: error.message });
    const msgFallback = "Désolé, j'ai eu un petit souci 😅 Réessaie dans quelques secondes. Si ça persiste, vérifie que le backend est bien redémarré et que GROQ_API_KEY est bien définie.";
    try { ajouterHistorique(getIdFormateur(req), "assistant", msgFallback); } catch (_) {}
    return res.json(reponseChat(msgFallback, "erreur", { erreurTechnique: error.message }));
  }
};
exports.getHistoriqueChat = async (req, res) => { try { const compte = await getCompteFormateur(req); const idFormateur = compte.idFormateur || getIdFormateur(req); return res.json({ success: true, historique: getHistorique(idFormateur), compte: { idFormateur, nom: compte.nom, prenom: compte.prenom, email: compte.email, role: compte.role } }); } catch (e) { return res.status(500).json({ message: e.message }); } };
exports.effacerHistoriqueChat = async (req, res) => { try { const idFormateur = getIdFormateur(req); if (idFormateur) historiqueParFormateur.delete(Number(idFormateur)); return res.json({ success: true, message: "Historique effacé." }); } catch (e) { return res.status(500).json({ message: e.message }); } };
exports.generateQuiz = async (req, res) => {
  try {
    const langue = detecterLangue(req.body?.description || req.body?.sujet || req.body?.nomQuiz || "");
    const difficulteDemandee = ["facile", "moyen", "difficile", "mixte"].includes(req.body?.difficulte) ? req.body.difficulte : "mixte";
    const prompt = `Sujet : ${req.body?.sujet || req.body?.nomQuiz || "Formation générale"}\nDescription : ${req.body?.description || ""}\nNombre de questions : ${Number(req.body?.nombreQuestions) || 10}\nType : ${req.body?.typeQuiz || "choix_multiple"}\nNiveau : ${req.body?.niveau || "Intermédiaire"}\nDifficulté : ${difficulteDemandee}`;
    const resultat = await demanderJSON(systemeQuiz(LANGUES[langue], difficulteDemandee), prompt);
    const questions = normaliserQuestions(resultat.data.questions || []).map((q) => ({ ...q, difficulte: difficulteDemandee === "mixte" ? q.difficulte : difficulteDemandee }));
    const quiz = { nomQuiz: resultat.data.nomQuiz || req.body?.nomQuiz || "Quiz IA", descriptionQuiz: resultat.data.descriptionQuiz || "", duree: Number(req.body?.duree || resultat.data.duree) || 20, seuilReussite: Number(req.body?.seuilReussite || resultat.data.seuilReussite) || 70, difficulte: difficulteDemandee };
    let quizBDD = null;
    if (req.body?.creerDirectement === true) quizBDD = await creerQuizBDD({ ...quiz, questions, codeModule: req.body?.codeModule, numFormation: req.body?.numFormation, idFormateur: getIdFormateur(req) });
    return res.json({ success: true, quiz: quizBDD || quiz, questions, creeDirectement: Boolean(quizBDD), source: VERSION, sourceIA: resultat.source });
  } catch (error) { console.error("Erreur generateQuiz:", error); return res.status(500).json({ message: "Erreur génération quiz : " + error.message }); }
};
exports.generateFormation = async (req, res) => {
  try {
    const langue = detecterLangue(req.body?.description || req.body?.titre || req.body?.prompt || "");
    const prompt = `Demande : ${req.body?.prompt || req.body?.description || ""}\nTitre souhaité : ${req.body?.titre || ""}\nNombre de modules : ${Number(req.body?.nombreModules) || 4}\nNiveau : ${req.body?.niveau || "Débutant"}\nDurée : ${req.body?.duree || "À définir"}`;
    const resultat = await demanderJSON(systemeFormation(LANGUES[langue]), prompt, 0.7, { maxTokens: 12000, timeout: 90000 });
    const formation = normaliserFormation(resultat.data); formation.publie = false;
    if (req.body?.creerDirectement === true || req.body?.creeDirectement === true || req.body?.creerEnBDD === true) {
      const idFormateur = getIdFormateur(req);
      const cree = await creerFormationCompleteBDD(formation, idFormateur);
      const extra = await ajouterQuizFinalSiDemande(req.body, cree, idFormateur);
      return res.json({ success: true, formation: cree.formation, modulesCrees: cree.modulesCrees.length, modulesEnEchec: cree.modulesEnEchec, ...extra, action: "creer_formation", source: VERSION, sourceIA: resultat.source });
    }
    return res.json({ success: true, formation, action: "creer_formation", source: VERSION, sourceIA: resultat.source });
  } catch (error) { console.error("Erreur generateFormation:", error); return res.status(500).json({ message: "Erreur génération formation : " + error.message }); }
};
exports.generateModule = async (req, res) => {
  try {
    const langue = detecterLangue(req.body?.description || req.body?.titre || req.body?.prompt || "");
    const numFormation = Number(req.body?.numFormation) || null;
    const contexte = numFormation ? await chargerContexteFormation(numFormation, getIdFormateur(req)) : null;
    const prompt = `Demande : ${req.body?.prompt || ""}\nTitre : ${req.body?.titre || req.body?.titreModule || ""}\nDescription : ${req.body?.description || req.body?.descriptionModule || ""}\nOrdre : ${contexte ? prochainOrdre(contexte.modules) : Number(req.body?.ordre) || 1}\nFormation : ${req.body?.formation || ""}\nNiveau : ${req.body?.niveau || "Débutant"}\n${contexte ? texteContexteFormation(contexte) : ""}`;
    const resultat = await demanderJSON(systemeModule(LANGUES[langue]), prompt, 0.7, { maxTokens: 8000, timeout: 90000 });
    const module = completerContenus(normaliserModulePourBDD(resultat.data, 1));
    if (contexte) { const ordre = prochainOrdre(contexte.modules); module.ordre = ordre; module.ordreModule = ordre; }
    return res.json({ success: true, module, numFormation, action: "creer_module", source: VERSION, sourceIA: resultat.source });
  } catch (error) { console.error("Erreur generateModule:", error); return envoyerErreur(res, error, "Erreur génération module : "); }
};
exports.creerFormationIA = async (req, res) => {
  try {
    const formation = normaliserFormation(req.body?.formation || req.body || {}); formation.publie = false;
    const idFormateur = getIdFormateur(req);
    const cree = await creerFormationCompleteBDD(formation, idFormateur);
    const extra = await ajouterQuizFinalSiDemande(req.body, cree, idFormateur);
    return res.json({ success: true, formation: cree.formation, modulesCrees: cree.modulesCrees.length, modulesEnEchec: cree.modulesEnEchec, ...extra, message: `Formation créée en BROUILLON avec ${cree.modulesCrees.length} module(s). Vérifie-la puis publie-la pour que les apprenants la voient.` });
  } catch (e) { console.error("creerFormationIA:", e); return res.status(500).json({ message: e.message }); }
};
exports.creerQuizFinalIA = async (req, res) => {
  try {
    const idFormateur = getIdFormateur(req);
    let numFormation = Number(req.body?.numFormation);
    if (!numFormation && (req.body?.titreFormation || req.body?.titre || req.body?.formation)) { const trouvee = await trouverFormationParNom(String(req.body?.titreFormation || req.body?.titre || req.body?.formation), idFormateur); if (trouvee) numFormation = numeroFormation(trouvee); }
    if (!idFormateur) return res.status(401).json({ message: "Formateur non identifié. Reconnecte-toi puis réessaie." });
    if (!numFormation) return res.status(400).json({ message: "numFormation est obligatoire. Sélectionne la formation ou envoie son titre." });
    const questionsFournies = Array.isArray(req.body?.questions) ? req.body.questions : [];
    if (questionsFournies.length === 0) { const cree = await creerQuizFinalAutomatique(numFormation, idFormateur, { nombreQuestions: req.body?.nombreQuestions, difficulte: req.body?.difficulte, seuilReussite: req.body?.seuilReussite, duree: req.body?.duree }); return res.json({ success: true, quiz: cree.quiz, questions: cree.questions, remplace: cree.remplace, message: `Quiz final ${cree.remplace ? "remplacé" : "créé"} (${cree.questions.length} questions).`, source: VERSION, sourceIA: cree.sourceIA }); }
    await chargerContexteFormation(numFormation, idFormateur);
    await supprimerQuizFinalExistant(numFormation);
    const q = req.body?.quiz || {};
    const questions = normaliserQuestions(questionsFournies).map((x) => ({ ...x, points: Number(questionsFournies[0]?.points) > 0 ? x.points : POINTS_PAR_DIFFICULTE[x.difficulte] || 1 }));
    const enregistre = await creerQuizBDD({ nomQuiz: String(q.nomQuiz || "Évaluation finale").slice(0, 100), descriptionQuiz: q.descriptionQuiz || "", duree: q.duree, seuilReussite: q.seuilReussite, difficulte: q.difficulte, questions, numFormation, idFormateur, lancerErreur: true });
    return res.json({ success: true, quiz: enregistre, questions, message: `Quiz final enregistré (${questions.length} questions).`, source: VERSION });
  } catch (e) { console.error("creerQuizFinalIA:", e); return envoyerErreur(res, e); }
};
exports.modifierQuizIA = async (req, res) => {
  try {
    const idFormateur = getIdFormateur(req);
    if (!idFormateur) return res.status(401).json({ message: "Formateur non identifié. Reconnecte-toi puis réessaie." });
    let numFormation = Number(req.body?.numFormation) || null;
    if (!numFormation && (req.body?.titreFormation || req.body?.titre || req.body?.formation)) { const trouvee = await trouverFormationParNom(String(req.body?.titreFormation || req.body?.titre || req.body?.formation), idFormateur); if (trouvee) numFormation = numeroFormation(trouvee); }
    const instruction = String(req.body?.instruction || req.body?.message || req.body?.prompt || "");
    const questionsFournies = Array.isArray(req.body?.questions) ? req.body.questions : [];
    if (!req.body?.codeQuiz && !numFormation) return res.status(400).json({ message: "codeQuiz ou numFormation est obligatoire." });
    if (!instruction && questionsFournies.length === 0) return res.status(400).json({ message: "Dis ce que tu veux modifier, ex : « ajoute 3 questions sur les props » ou envoie les nouvelles questions." });
    const resultat = await modifierQuizExistant({ codeQuiz: Number(req.body?.codeQuiz) || null, numFormation, typeQuiz: req.body?.typeQuiz || null, idFormateur, instruction, questionsFournies, mode: req.body?.mode || null, meta: req.body?.quiz || null });
    if (resultat.mode === "parametres" && resultat.parametres) return res.json({ success: true, quiz: resultat.quiz, questions: resultat.questions, mode: resultat.mode, parametres: resultat.parametres, message: phraseConfirmationParametres(resultat.quiz, resultat.parametres), source: VERSION, sourceIA: resultat.sourceIA });
    return res.json({ success: true, quiz: resultat.quiz, questions: resultat.questions, mode: resultat.mode, message: `Quiz modifié (${resultat.questions.length} questions).`, source: VERSION, sourceIA: resultat.sourceIA });
  } catch (e) { console.error("modifierQuizIA:", e); return envoyerErreur(res, e); }
};
exports.ameliorerQuestion = async (req, res) => {
  try {
    const texte = req.body?.texte || req.body?.question || req.body?.enonce || "";
    if (!texte.trim()) return res.status(400).json({ message: "Le texte à améliorer est obligatoire." });
    const langue = detecterLangue(texte);
    const resultat = await appelerIA([{ role: "system", content: `Tu es un expert en pédagogie. Améliore cette question en ${LANGUES[langue]}. Corrige la grammaire, clarifie la formulation et conserve le sens. Retourne uniquement la question corrigée.\n${REGLE_CREATRICE}` }, { role: "user", content: texte }]);
    return res.json({ success: true, texte: resultat.texte, question: resultat.texte, source: VERSION, sourceIA: resultat.source });
  } catch (error) { console.error("Erreur ameliorerQuestion:", error); return res.status(500).json({ message: "Erreur amélioration : " + error.message }); }
};
exports.conseilIA = async (req, res) => {
  try {
    const message = req.body?.message || req.body?.question || req.body?.sujet || "";
    if (!message.trim()) return res.status(400).json({ message: "Veuillez préciser votre demande." });
    if (detecterQuestionCreatrice(message)) { const texte = reponseCreatrice(detecterLangue(message)); return res.json({ success: true, conseil: texte, reponse: texte, createur: { nomPublic: CREATRICE.nomPublic, role: CREATRICE.role }, source: VERSION }); }
    const langue = detecterLangue(message);
    const resultat = await appelerIA([{ role: "system", content: `Tu es un conseiller pédagogique et informatique de Learning Pro. Réponds en ${LANGUES[langue]}. Donne des conseils pratiques, clairs et adaptés à la demande.\n${REGLE_CREATRICE}` }, { role: "user", content: message }]);
    return res.json({ success: true, conseil: resultat.texte, reponse: resultat.texte, source: VERSION, sourceIA: resultat.source });
  } catch (error) { console.error("Erreur conseilIA:", error); return res.status(500).json({ message: "Erreur conseil IA : " + error.message }); }
};

/* ANALYSE DE TENTATIVE IA */
const nombreValide = (v) => { if (v === null || v === undefined || v === "") return null; const n = Number(String(v).replace(",", ".").replace("%", "").trim()); return Number.isFinite(n) ? n : null; };
const formaterDuree = (secondes) => { const s = nombreValide(secondes); if (s === null) return null; const total = Math.round(s); if (total < 60) return `${total} s`; return `${Math.floor(total / 60)} min ${String(total % 60).padStart(2, "0")} s`; };
const extraireScoreTentative = (contexte) => {
  const officiel = nombreValide(contexte?.tentative?.score);
  if (officiel !== null && officiel > 0) return officiel;
  const calcule = nombreValide(contexte?.scoreCalcule);
  if (calcule !== null && calcule > 0) return calcule;
  const pointsObtenus = nombreValide(contexte?.pointsObtenus);
  const pointsTotal = nombreValide(contexte?.pointsTotal);
  if (pointsObtenus !== null && pointsTotal !== null && pointsTotal > 0) return Math.round((pointsObtenus / pointsTotal) * 10000) / 100;
  const details = Array.isArray(contexte?.details) ? contexte.details : [];
  if (details.length > 0) { const correctes = details.filter((d) => d.correct === true || d.correct === 1).length; return Math.round((correctes / details.length) * 10000) / 100; }
  return officiel ?? calcule;
};
const extraireSeuilTentative = (contexte) => { const candidats = [contexte?.quiz?.seuilReussite, contexte?.quiz?.seuil, contexte?.seuilReussite, contexte?.tentative?.seuilReussite]; for (const c of candidats) { const n = nombreValide(c); if (n !== null) return n; } return null; };
const estReussi = (ligne, seuilActuel) => {
  const r = sansAccent(ligne?.resultat || "");
  const s = nombreValide(ligne?.score);
  if (r === "reussi" || ligne?.reussi === true || ligne?.reussi === 1) return true;
  if (seuilActuel !== null && s !== null && s >= seuilActuel) return true;
  return false;
};
const compterQuizFinisAvantCertificat = (historique, seuil, idTentative) => {
  const trie = [...(historique || [])].sort((a, b) => Number(a.idTentative) - Number(b.idTentative));
  const finis = [];
  for (const h of trie) { if (String(h.statut || "").toLowerCase() !== "terminee") continue; finis.push(h); if (estReussi(h, seuil)) break; }
  const rang = finis.findIndex((h) => Number(h.idTentative) === Number(idTentative)) + 1;
  return { finis, nbQuizFinis: finis.length, numeroTentative: rang > 0 ? rang : null, trie };
};
const TYPES_SORTIE_IA = ["sortie_onglet", "sortie_fenetre", "page_quittee", "sortie", "hors_ecran", "hidden", "blur"];
const calculerSurveillanceEffective = (contexte) => {
  const activites = Array.isArray(contexte?.activites) ? contexte.activites : [];
  const nbSorties = Math.max(Number(contexte?.tentative?.nbSortiesEcran || 0), activites.filter((a) => TYPES_SORTIE_IA.includes(a.type)).length);
  const tempsHorsEcran = Math.max(Number(contexte?.tentative?.tempsHorsEcran || 0), activites.filter((a) => a.type === "retour").reduce((total, a) => total + Number(a.dureeSecondes || 0), 0));
  return { nbSorties, tempsHorsEcran };
};
const appliquerLogiqueSeuil = (analyse, score, seuilActuel, seuilAtteintReel = null) => {
  const seuil = nombreValide(seuilActuel), scoreNum = nombreValide(score);
  if (!analyse || scoreNum === null) return analyse;
  const atteint = seuilAtteintReel !== null ? seuilAtteintReel : seuil !== null ? scoreNum >= seuil : null;
  if (atteint === null) return analyse;
  if (!atteint) {
    analyse.recommandation = "refaire";
    const prefixe = `Score ${scoreNum}% inférieur au seuil de réussite fixé par le formateur (${seuil}%) : le certificat ne peut pas être validé, même avec un risque ${analyse.niveauRisque}. `;
    if (!String(analyse.justification || "").startsWith(prefixe)) analyse.justification = prefixe + String(analyse.justification || "");
    if (!analyse.actionsFormateur?.some((a) => /refaire|repasser/i.test(a))) analyse.actionsFormateur = ["Faire refaire l'évaluation à l'apprenant", ...(analyse.actionsFormateur || [])];
  } else {
    analyse.recommandation = analyse.niveauRisque === "faible" ? "valider" : analyse.niveauRisque === "moyen" ? "a_verifier" : "invalider";
    const prefixe = seuil !== null && scoreNum >= seuil ? `Seuil atteint (${scoreNum}% >= ${seuil}%) et risque ${analyse.niveauRisque} : recommandation ${analyse.recommandation}. ` : `Tentative enregistrée Réussi avec ${scoreNum}% (seuil actuel du quiz : ${seuil}%, modifié depuis par le formateur) et risque ${analyse.niveauRisque} : recommandation ${analyse.recommandation}. `;
    if (!String(analyse.justification || "").startsWith(prefixe)) analyse.justification = prefixe + String(analyse.justification || "");
    analyse.actionsFormateur = (analyse.actionsFormateur || []).filter((a) => !/refaire|repasser/i.test(a));
  }
  return analyse;
};
const nettoyerTexteAnalyse = (texte, { score, seuil, numeroTentative, nbSorties, tempsHorsEcran, seuilAtteint, dureeSecondes }) => {
  let t = String(texte || "");
  if (seuilAtteint === true) t = t.replace(/[^.]*en dessous du seuil[^.]*\.\s*/gi, "").replace(/[^.]*inf[ée]rieur au seuil[^.]*\.\s*/gi, "").replace(/[^.]*n'a pas atteint le seuil[^.]*\.\s*/gi, "");
  if (tempsHorsEcran > 0) t = t.replace(/aucun temps hors [ée]cran/gi, `${tempsHorsEcran} s de temps hors écran`).replace(/pas de temps hors [ée]cran/gi, `${tempsHorsEcran} s de temps hors écran`).replace(/temps hors [ée]cran\s*:\s*0\s*s/gi, `temps hors écran : ${tempsHorsEcran} s`).replace(/\b0\s*s\s*(de\s*)?hors [ée]cran/gi, `${tempsHorsEcran} s hors écran`);
  if (nbSorties > 0) t = t.replace(/aucune sortie( d'[ée]cran)?/gi, `${nbSorties} sortie(s) d'écran`).replace(/pas de sortie( d'[ée]cran)?/gi, `${nbSorties} sortie(s) d'écran`);
  const duree = nombreValide(dureeSecondes);
  if (duree !== null) {
    const dureeFormatee = formaterDuree(duree);
    t = t.replace(/(\d+)\s*(?:s|secondes?)\s*(?:<|>|<=|>=|≤|≥)\s*\d+\s*(?:min|minutes?)/gi, dureeFormatee).replace(/\(\s*([^)]*?(?:<|>|≤|≥)[^)]*?)\)/g, (m, dedans) => /\d+\s*(?:s|min)/i.test(dedans) ? `(${dureeFormatee})` : m);
    if (duree >= 60) t = t.replace(/en moins d['’]une minute/gi, `en ${dureeFormatee}`).replace(/moins d['’]une minute/gi, dureeFormatee).replace(/inf[ée]rieure? à (?:1|une) minute/gi, `de ${dureeFormatee}`);
    if (duree < 60) t = t.replace(/plus d['’]une minute/gi, dureeFormatee);
  }
  t = t.replace(/(\d+)\s*s\s+sur\s+(\d+)\s*s\s*\(\d+(?:[.,]\d+)?\s*%\s*du temps\)/gi, (m, a, b) => `${a}s sur ${b}s (${Math.round((Number(a) / Number(b)) * 100)}% du temps)`);
  return t.replace(/(\d+(?:[.,]\d+)?)\s*%(\s*du temps)?/g, (m, n, duTemps) => { if (duTemps) return m; const v = Number(String(n).replace(",", ".")); return v === score || v === seuil ? m : `${score}%`; })
    .replace(/(\d+)\s*(?:e|ème|eme)?\s*(fois|tentative)/gi, (m, n, mot) => numeroTentative === null ? (mot === "fois" ? "cette fois" : "cette tentative") : Number(n) === numeroTentative ? m : `${numeroTentative}e ${mot}`)
    .replace(/[^.]*erreur de calcul[^.]*\.\s*/gi, "");
};
const cacheAnalyseTentative = new Map();
exports.analyserTentativeIA = async (req, res) => {
  try {
    const idFormateur = getIdFormateur(req);
    if (!idFormateur) return res.status(401).json({ message: "Formateur non identifié. Reconnecte-toi puis réessaie." });
    const idTentative = Number(req.params?.id || req.body?.idTentative);
    if (!Number.isInteger(idTentative) || idTentative < 1) return res.status(400).json({ message: "Identifiant de tentative invalide." });
    const forcer = req.body?.forcer === true || req.query?.forcer === "true";
    const cleCache = `${idTentative}:final-v10`;
    if (!forcer && cacheAnalyseTentative.has(cleCache)) return res.json({ success: true, ...cacheAnalyseTentative.get(cleCache), cache: true });
    const { obtenirContexteTentativeIA } = require("./tentativeQuizController");
    const contexte = await obtenirContexteTentativeIA(idTentative, idFormateur);
    if (contexte?.erreur) return res.status(contexte.erreur).json({ message: contexte.message });
    const seuilReussite = extraireSeuilTentative(contexte);
    const scoreCalcule = extraireScoreTentative(contexte);
    const resultatStocke = sansAccent(contexte.resultat || contexte.tentative?.resultat || "");
    const seuilAtteint = resultatStocke === "reussi" || contexte.tentative?.reussi === true || contexte.tentative?.reussi === 1 || (seuilReussite !== null && scoreCalcule !== null && scoreCalcule >= seuilReussite) ? true : resultatStocke === "echoue" || contexte.tentative?.reussi === false || contexte.tentative?.reussi === 0 || (seuilReussite !== null && scoreCalcule !== null && scoreCalcule < seuilReussite) ? false : null;
    const resultatReel = seuilAtteint === null ? contexte.resultat : seuilAtteint ? "reussi" : "echoue";
    const seuilModifieDepuis = seuilAtteint === true && seuilReussite !== null && scoreCalcule < seuilReussite;
    const details = Array.isArray(contexte.details) ? contexte.details : [];
    const nbCorrectes = details.filter((d) => d.correct === true || d.correct === 1).length;
    const scoreDetails = details.length ? Math.round((nbCorrectes / details.length) * 100) : null;
    const detailsFiables = scoreDetails !== null && scoreCalcule !== null && Math.abs(scoreDetails - scoreCalcule) <= 1;
    const { finis, nbQuizFinis, numeroTentative, trie: historiqueTrie } = compterQuizFinisAvantCertificat(contexte.historique, seuilReussite, idTentative);
    const { nbSorties: nbSortiesEffectif, tempsHorsEcran: tempsHorsEcranEffectif } = calculerSurveillanceEffective(contexte);
    console.log("[analyserTentativeIA]", { idTentative, scoreOfficiel: contexte.tentative?.score, scoreCalcule, scoreDetails, detailsFiables, seuilActuel: seuilReussite, resultatStocke, seuilAtteint, seuilModifieDepuis, nbQuizFinis, numeroTentative, nbSortiesEffectif, tempsHorsEcranEffectif });
    const langue = LANGUES[detecterLangue(req.body?.langue || "fr")] || "français";
    const system = `Tu es un expert en évaluation pédagogique et en surveillance d'examen de Learning Pro.
Tu analyses UNE tentative réelle, à partir des données fournies. Tu ne dois rien inventer.
Réponds exclusivement en ${langue}. Retourne uniquement un JSON valide, sans markdown :
{ "resume":"3-4 phrases", "niveauRisque":"faible | moyen | eleve", "scoreRisque":0,
  "integrite":"sorties d'écran, temps hors écran, durée, historique",
  "pointsForts":["..."], "pointsFaibles":["notions ratées"],
  "recommandation":"valider | a_verifier | invalider | refaire",
  "justification":"avec les chiffres", "actionsFormateur":["..."] }
LOGIQUE OBLIGATOIRE, DANS CET ORDRE :
1. RÉUSSITE D'ABORD : le résultat fourni est DÉJÀ tranché (enregistré Réussi OU score >= seuil actuel, le seuil a pu changer après la tentative). Échoué => "refaire", STOP, jamais "valider" même risque 0. Réussi => "refaire" INTERDIT, même si un ancien enregistrement disait Échoué. Un score ÉGAL au seuil atteint le seuil, jamais écrire "inférieur au seuil".
2. INTÉGRITÉ, seulement si Réussi : risque faible => "valider" directement, risque moyen => "a_verifier", risque eleve => "invalider".
3. PÉDAGOGIE : points forts, notions ratées, actions.
- Le score donné est le score officiel. INTERDICTION de le contester, de parler d'erreur de calcul, ou de donner un autre pourcentage de réussite.
- Le temps hors écran EST la durée totale des sorties d'écran : mêmes événements. INTERDICTION d'écrire une sortie de X secondes puis "aucun temps hors écran".
- DURÉE : écris-la exactement comme fournie, ex "1 min 04 s". INTERDICTION d'écrire une comparaison ou inégalité de durée du type "64s < 1min", ni "en moins d'une minute" si ce n'est pas fourni tel quel.
- pointsForts : uniquement des faits vrais et POSITIFS. Une sortie d'écran ou du temps hors écran n'est JAMAIS un point fort. Si sorties > 0, jamais "pas de sortie" ni "pas de temps hors écran".
- scoreRisque = entier 0 à 100. Une sortie d'écran seule ne prouve pas une triche, croise tout.
- Tu recommandes, le formateur décide.
${REGLE_CREATRICE}`;
    const prompt = `ÉTAPE 1 - RÉUSSITE, EN PREMIER :
- Score officiel de l'apprenant : ${scoreCalcule}%
- Résultat enregistré à la soumission : ${resultatReel} | seuil atteint ? ${seuilAtteint === null ? "inconnu" : seuilAtteint ? "OUI" : "NON"}
${seuilModifieDepuis ? `- ATTENTION : seuil actuel du quiz = ${seuilReussite}%, mais le formateur l'a modifié APRÈS cette tentative. Au moment du passage, ${scoreCalcule}% suffisait, résultat Réussi. INTERDICTION de dire "en dessous du seuil", INTERDICTION de recommander "refaire" pour cette raison.` : `- Seuil fixé par le formateur : ${seuilReussite}%`}
${seuilAtteint === false ? `- Échoué donc recommandation OBLIGATOIRE = "refaire", même intégrité parfaite.` : ""}
${seuilAtteint === true ? `- Réussi donc "refaire" INTERDIT. Risque faible = "valider" direct.` : ""}
ÉTAPE 2 - INTÉGRITÉ. ÉTAPE 3 - PÉDAGOGIE.

APPRENANT : ${contexte.apprenant ? `${contexte.apprenant.nom || ""} ${contexte.apprenant.prenom || ""}`.trim() : "inconnu"}
QUIZ : ${contexte.quiz.nomQuiz} (type : ${contexte.quiz.typeQuiz}, seuil actuel : ${seuilReussite}%, durée prévue : ${contexte.quiz.duree} min)
FORMATION : ${contexte.formation?.titre || "—"} / MODULE : ${contexte.moduleInfo?.titreModule || "—"}

TENTATIVE ANALYSÉE ${numeroTentative ? `(quiz terminé n°${numeroTentative} sur ${nbQuizFinis} avant l'obtention du certificat)` : "(non comptée dans les quiz finis avant le certificat, ne lui donne aucun numéro de fois)"}
- Statut : ${contexte.tentative.statut} / surveillance : ${contexte.tentative.statutSurveillance}
- Score officiel : ${scoreCalcule}% | résultat : ${resultatReel}
- Durée réelle : ${contexte.dureeSecondes !== null ? `${contexte.dureeSecondes} secondes, soit ${formaterDuree(contexte.dureeSecondes)}` : "inconnue"}
- Sorties d'écran : ${nbSortiesEffectif} | temps hors écran TOTAL : ${tempsHorsEcranEffectif} secondes (durée de ces sorties, mêmes événements)
- Début : ${contexte.tentative.dateDebut || "—"} | Fin : ${contexte.tentative.dateFin || "—"}

HISTORIQUE (${historiqueTrie.length} ligne(s) en base, seulement ${nbQuizFinis} quiz terminé(s) avant le certificat, c'est CE chiffre qui compte) :
${historiqueTrie.map((h) => { const r = finis.findIndex((x) => Number(x.idTentative) === Number(h.idTentative)) + 1; const estCelleCi = Number(h.idTentative) === idTentative; return `- ${r > 0 ? `quiz fini n°${r}` : "non comptée"} : score ${h.score}%, résultat ${h.resultat || (estReussi(h, seuilReussite) ? "reussi" : "echoue")}, statut ${h.statut}, surveillance ${h.statutSurveillance}, sorties ${estCelleCi ? nbSortiesEffectif : h.nbSortiesEcran}, hors écran ${estCelleCi ? tempsHorsEcranEffectif : h.tempsHorsEcran}s${estCelleCi ? " <- CELLE ANALYSÉE" : ""}`; }).join("\n") || "- aucune"}

ACTIVITÉS (${contexte.activites.length}) :
${contexte.activites.slice(-30).map((a) => `- ${a.type} à ${a.dateActivite}${a.dureeSecondes ? ` (${a.dureeSecondes}s)` : ""}`).join("\n") || "- aucune"}

${detailsFiables ? `DÉTAIL DES QUESTIONS (${nbCorrectes}/${details.length} correctes) :
${details.map((d, i) => `${i + 1}. [${d.correct ? "✅" : "❌"}] ${d.enonce}\n   Réponse apprenant : ${(d.reponsesSelectionneesLibelles || []).join(", ") || "(aucune)"}\n   Bonne réponse : ${(d.reponsesCorrectesLibelles || []).join(", ")}`).join("\n")}` : `DÉTAIL DES QUESTIONS : non fiable pour cette tentative. Ne liste AUCUNE notion ratée, pointsFaibles = [].`}`;
    const resultat = await demanderJSON(system, prompt, 0.4, { maxTokens: 3000, timeout: 90000 });
    const a = resultat.data || {};
    const nettoyer = (t) => nettoyerTexteAnalyse(t, { score: scoreCalcule, seuil: seuilReussite, numeroTentative, nbSorties: nbSortiesEffectif, tempsHorsEcran: tempsHorsEcranEffectif, seuilAtteint, dureeSecondes: contexte.dureeSecondes });
    const analyse = {
      resume: nettoyer(a.resume),
      niveauRisque: ["faible", "moyen", "eleve"].includes(sansAccent(a.niveauRisque)) ? sansAccent(a.niveauRisque) : "moyen",
      scoreRisque: Math.max(0, Math.min(100, Number(a.scoreRisque) || 0)),
      integrite: nettoyer(a.integrite),
      pointsForts: Array.isArray(a.pointsForts) ? a.pointsForts.map(nettoyer).filter((x) => !(nbSortiesEffectif > 0 && /sortie|hors [ée]cran/i.test(x))) : [],
      pointsFaibles: detailsFiables && Array.isArray(a.pointsFaibles) ? a.pointsFaibles.map(nettoyer) : [],
      recommandation: ["valider", "a_verifier", "invalider", "refaire"].includes(sansAccent(a.recommandation).replace(/\s/g, "_")) ? sansAccent(a.recommandation).replace(/\s/g, "_") : "a_verifier",
      justification: nettoyer(a.justification),
      actionsFormateur: Array.isArray(a.actionsFormateur) ? a.actionsFormateur.map(nettoyer) : [],
    };
    const risqueMinimum = Math.min(100, nbSortiesEffectif * 10 + Math.min(30, Math.floor(tempsHorsEcranEffectif / 5)));
    if (analyse.scoreRisque < risqueMinimum) analyse.scoreRisque = risqueMinimum;
    analyse.niveauRisque = analyse.scoreRisque >= 60 ? "eleve" : analyse.scoreRisque >= 30 ? "moyen" : "faible";
    appliquerLogiqueSeuil(analyse, scoreCalcule, seuilReussite, seuilAtteint);
    const reponse = { analyse, idTentative, apprenant: contexte.apprenant, quiz: contexte.quiz, score: scoreCalcule, seuilReussite, seuilAtteint, seuilModifieDepuis, resultat: resultatReel, nbQuizFinisAvantCertificat: nbQuizFinis, numeroTentative, nbSorties: nbSortiesEffectif, tempsHorsEcran: tempsHorsEcranEffectif, source: VERSION, sourceIA: resultat.source };
    cacheAnalyseTentative.set(cleCache, reponse);
    return res.json({ success: true, ...reponse, cache: false });
  } catch (error) {
    console.error("Erreur analyserTentativeIA:", error);
    return res.status(502).json({ message: "Analyse IA impossible pour le moment : " + error.message });
  }
};
exports.debugIA = async (req, res) => {
  return res.json({ ok: true, version: VERSION, heureMadagascar: obtenirHeureMadagascar(), fournisseurs: { groq: Boolean(process.env.GROQ_API_KEY), pollinations: true, gemini: Boolean(process.env.GEMINI_API_KEY) }, timezone: "UTC+3", message: "Service IA opérationnel." });
};
exports.chat = exports.chatIA;
exports.conseil = exports.conseilIA;