const {
  sequelize,
  Quiz: QuizModel,
  Question: QuestionModel,
  Reponse: ReponseModel,
  Formation: FormationModel,
  Module: ModuleModel,
  Utilisateur: UtilisateurModel,
} = require("../models");

const VERSION = "Learning Pro AI v11.1";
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

const POINTS_PAR_DIFFICULTE = {
  facile: 1,
  moyen: 2,
  difficile: 3,
};

const sansAccent = (v) =>
  String(v || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/* ============================================================
   CRÉATRICE DE LEARNING PRO
   NE JAMAIS MODIFIER PAR L'IA. Toujours juste "Viridiana".
   ============================================================ */

const CREATRICE = {
  nom: "",
  prenom: "Viridiana",
  nomComplet: "Viridiana",
  nomPublic: "Viridiana",
  age: 19,
  ecole: "ENI Fianarantsoa — École Nationale d'Informatique",
  diplome: "Licence en Informatique Générale",
  role: "Développeuse Full-Stack & créatrice de Learning Pro",
  competences:
    "JavaScript, Node.js, Express, Next.js, React, MySQL, PostgreSQL, HTML, CSS, Sequelize, API REST, Git / GitHub, déploiement Render / Clever Cloud, PHP, Laravel, C++, C#, C, Python, Java, et d'autres frameworks",
  mobile: "applications mobiles / Android en Java",
  projetLaravel:
    "L'année dernière, elle a déjà réalisé un projet complet avec Laravel.",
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

/*
  ✅ FIX PRINCIPAL
  Avant : "creer une formation..." déclenchait la créatrice,
  parce que ton regex cherchait juste "qui / cree / createur".
  Maintenant : question EXPLICITE sur qui a créé Learning Pro,
  et JAMAIS si c'est une demande de création.
*/
const detecterQuestionCreatrice = (message = "") => {
  let t = sansAccent(message);
  t = t.replace(/learning[\s\-_]*pro/g, "learning pro");

  const demandeCreation =
    /(cree|creer|genere|generer|fais|faire|ajoute|ajouter|modifie|modifier)/.test(t) &&
    /(formation|module|quiz|question|cours)/.test(t);

  if (demandeCreation) {
    return false;
  }

  const patterns = [
    /qui (a|est).{0,25}(cree|concu|developpe|fonde|invent).{0,30}(learning pro|plateforme|site|application|app)/,
    /(qui est|c est qui|who is|quien es|quem e|wer ist|iza).{0,25}(creatrice|createur|creator|fondatrice|fondateur|auteur|author|founder)/,
    /(creatrice|createur|creator|fondatrice|fondateur|auteur) (de|du|of) (learning pro|la plateforme|ce site|cette application)/,
    /a qui appartient (learning pro|la plateforme|ce site|cette application)/,
    /(c est qui|who is).{0,20}(derriere|behind).{0,20}(learning pro|plateforme)/,
    /who (created|made|built|developed).{0,30}(learning pro|this platform|this site|this app)/,
  ];

  return patterns.some((regex) => regex.test(t));
};

const REGLE_CREATRICE = `RÈGLE SUR LA CRÉATRICE : seulement si on te demande explicitement qui a créé Learning Pro, tu réponds : Viridiana, développeuse Full-Stack experte. Jamais son nom complet, jamais son âge, jamais son école, jamais un autre nom. Si on ne te le demande pas, ne parle jamais de la créatrice.`;

/* ============================================================
   COMPTE FORMATEUR + HISTORIQUE CHAT
   ============================================================ */

const historiqueParFormateur = new Map();
const MAX_HISTORIQUE = 20;

const ajouterHistorique = (idFormateur, role, content) => {
  if (!idFormateur || !content) return;

  const liste = historiqueParFormateur.get(Number(idFormateur)) || [];

  liste.push({
    role,
    content: String(content).slice(0, 4000),
    date: new Date().toISOString(),
  });

  historiqueParFormateur.set(
    Number(idFormateur),
    liste.slice(-MAX_HISTORIQUE)
  );
};

const getHistorique = (idFormateur) => {
  if (!idFormateur) return [];
  return historiqueParFormateur.get(Number(idFormateur)) || [];
};

const getIdFormateur = (req) => {
  return (
    req.utilisateur?.idUtilisateur ||
    req.utilisateur?.id ||
    req.user?.idUtilisateur ||
    req.user?.id ||
    req.body?.idFormateur ||
    null
  );
};

const getCompteFormateur = async (req) => {
  const idFormateur = getIdFormateur(req);

  if (!idFormateur || !UtilisateurModel) {
    return {
      idFormateur: idFormateur || null,
      nom: "",
      prenom: "",
      email: "",
      role: "formateur",
    };
  }

  try {
    const u = await UtilisateurModel.findByPk(idFormateur);

    if (!u) {
      return { idFormateur, nom: "", prenom: "", email: "", role: "formateur" };
    }

    return {
      idFormateur: u.idUtilisateur ?? u.id ?? idFormateur,
      nom: u.nom || "",
      prenom: u.prenom || "",
      email: u.email || "",
      role: u.role || "formateur",
    };
  } catch (_) {
    return { idFormateur, nom: "", prenom: "", email: "", role: "formateur" };
  }
};

const texteCompteFormateur = (compte) => {
  if (!compte?.idFormateur) return "Formateur non identifié.";

  const nom =
    [compte.nom, compte.prenom].filter(Boolean).join(" ").trim() ||
    `Formateur #${compte.idFormateur}`;

  return `Tu parles à ${nom} (idUtilisateur=${compte.idFormateur}, email=${compte.email || "—"}, rôle=${compte.role}). C'est SON compte, SON historique, SES formations. Ne confonds jamais avec un autre formateur.`;
};

const obtenirHeureMadagascar = () => {
  const date = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const heures = String(date.getUTCHours()).padStart(2, "0");
  const minutes = String(date.getUTCMinutes()).padStart(2, "0");
  return `${heures}:${minutes}`;
};

const obtenirSalutation = () => {
  const heure = Number(obtenirHeureMadagascar().split(":")[0]);

  if (heure >= 5 && heure < 12) return "Bonjour";
  if (heure >= 12 && heure < 18) return "Bon après-midi";
  return "Bonsoir";
};

const detecterLangue = (texte = "") => {
  const t = texte.toLowerCase();

  if (/\b(manao ahoana|salama|azafady|misaotra|inona|ahoana)\b/.test(t)) return "mg";
  if (/\b(hello|hi|hey|please|thank you|create|generate|explain)\b/.test(t)) return "en";
  if (/\b(hola|gracias|crear|generar|explicar)\b/.test(t)) return "es";
  if (/\b(ola|obrigado|criar|gerar|explicar)\b/.test(t)) return "pt";
  if (/\b(hallo|danke|erstellen|generieren)\b/.test(t)) return "de";

  return "fr";
};

/* ============================================================
   APPELS IA : Groq -> Pollinations -> Gemini
   ============================================================ */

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

  if (debutObjet === -1 && debutTableau === -1) return null;

  let debut;
  let ouverture;
  let fermeture;

  if (debutObjet !== -1 && (debutTableau === -1 || debutObjet < debutTableau)) {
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

const appelerGroq = async (messages, temperature = 0.7, options = {}) => {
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
        max_tokens: options.maxTokens || 7000,
      }),
      signal: AbortSignal.timeout(options.timeout || 60000),
    });

    if (!response.ok) {
      console.error("Groq:", response.status, await response.text());
      return null;
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || null;
  } catch (error) {
    console.error("Erreur Groq:", error.message);
    return null;
  }
};

const appelerPollinations = async (messages, options = {}) => {
  try {
    const prompt = messages
      .map((m) => `${m.role}: ${m.content}`)
      .join("\n\n");

    const response = await fetch(
      `https://text.pollinations.ai/${encodeURIComponent(prompt)}`,
      { signal: AbortSignal.timeout(options.timeout || 60000) }
    );

    if (!response.ok) return null;
    return await response.text();
  } catch (error) {
    console.error("Erreur Pollinations:", error.message);
    return null;
  }
};

const appelerGemini = async (messages, options = {}) => {
  const cle = process.env.GEMINI_API_KEY;
  if (!cle) return null;

  try {
    const system = messages.find((m) => m.role === "system")?.content || "";

    const contents = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      }));

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${cle}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents,
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: options.maxTokens || 7000,
          },
        }),
        signal: AbortSignal.timeout(options.timeout || 60000),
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

const appelerIA = async (messages, temperature = 0.7, options = {}) => {
  const groq = await appelerGroq(messages, temperature, options);
  if (groq) return { texte: groq, source: "Groq" };

  const pollinations = await appelerPollinations(messages, options);
  if (pollinations) return { texte: pollinations, source: "Pollinations" };

  const gemini = await appelerGemini(messages, options);
  if (gemini) return { texte: gemini, source: "Gemini" };

  throw new Error(
    "Aucun fournisseur IA disponible. Vérifiez GROQ_API_KEY et GEMINI_API_KEY."
  );
};

const demanderJSON = async (system, prompt, temperature = 0.7, options = {}) => {
  const resultat = await appelerIA(
    [
      { role: "system", content: system },
      { role: "user", content: prompt },
    ],
    temperature,
    options
  );

  const json = extraireJSON(resultat.texte);

  if (!json) {
    throw new Error("L'IA n'a pas retourné un JSON valide.");
  }

  return { data: json, source: resultat.source };
};

/* ============================================================
   DÉTECTIONS : difficulté, nombre, seuil, durée
   ============================================================ */

const normaliserDifficulte = (d) => {
  const t = sansAccent(d);

  if (/facile|easy|debutant|simple/.test(t)) return "facile";
  if (/difficile|hard|avance|expert|complexe/.test(t)) return "difficile";

  return "moyen";
};

const detecterDifficulte = (message = "") => {
  const t = sansAccent(message);

  if (/\b(facile|easy|debutant)\b/.test(t)) return "facile";
  if (/\b(difficile|hard|avance|expert)\b/.test(t)) return "difficile";
  if (/\b(moyen|moyenne|intermediaire|medium)\b/.test(t)) return "moyen";

  return "mixte";
};

const detecterNombreQuestions = (message = "", defaut = 10) => {
  const m = String(message).match(/(\d{1,2})\s*questions?/i);
  const n = m ? Number(m[1]) : defaut;
  return Math.min(Math.max(n || defaut, 3), 30);
};

const detecterNombreModules = (message = "", defaut = 3) => {
  const m = sansAccent(message).match(/(\d{1,2})\s*modules?/);
  if (!m) return defaut;
  return Math.min(Math.max(Number(m[1]), 1), 10);
};

const detecterModeModificationQuiz = (message = "") => {
  const t = sansAccent(message);

  if (/(ajout|rajout|add)/.test(t)) return "ajouter";
  if (/(supprim|enlev|retir|effac|delete|remove)/.test(t)) return "supprimer";
  if (/(remplac|refais|refaire|recree|regenere|recommence)/.test(t)) return "remplacer";

  return "modifier";
};

const extraireSeuilDuree = (message = "") => {
  const t = sansAccent(message);
  let seuil = null;
  let duree = null;

  const mSeuil = t.match(/seuil(?:\s+de\s+reussite)?[^0-9]{0,20}(\d{1,3})\s*%?/);
  if (mSeuil) seuil = Number(mSeuil[1]);

  if (seuil === null) {
    const m2 = t.match(/(\d{1,3})\s*%\s*(?:de\s+)?reussite/);
    if (m2) seuil = Number(m2[1]);
  }

  const mDuree = t.match(/duree[^0-9]{0,20}(\d{1,3})/);
  if (mDuree) {
    duree = Number(mDuree[1]);
  } else {
    const m2 = t.match(/(\d{1,3})\s*(?:min|minutes?|mn)\b/);
    if (m2) duree = Number(m2[1]);
  }

  if (seuil !== null && (seuil < 0 || seuil > 100)) seuil = null;
  if (duree !== null && (duree < 1 || duree > 600)) duree = null;

  return { seuil, duree };
};

const demandeUniquementSeuilDuree = (message = "") => {
  const t = sansAccent(message);

  const parleParametres = /seuil|reussite|duree|minutes?/.test(t);
  const parleContenu =
    /(question|enonce|reponse|difficulte|ajout|supprim|remplac|refais)/.test(t);

  return parleParametres && !parleContenu;
};

const champDifficulte = (Model, valeur) => {
  if (!valeur) return {};

  const attrs = Model?.rawAttributes || {};
  const cible = valeur === "mixte" ? "mixte" : normaliserDifficulte(valeur);
  const noms = ["difficulte", "niveauDifficulte", "niveau"];

  for (const nom of noms) {
    const col = attrs[nom];
    if (!col || col.references) continue;

    if (col.type?.key === "ENUM") {
      const valeurs = col.values || col.type?.values || [];

      const trouve =
        valeurs.find((x) => sansAccent(x) === cible) ||
        (cible === "mixte"
          ? valeurs.find((x) => sansAccent(x) === "moyen")
          : undefined);

      return trouve ? { [nom]: trouve } : {};
    }

    if (col.type?.key === "STRING" || col.type?.key === "TEXT") {
      return { [nom]: cible };
    }
  }

  return {};
};

/* ============================================================
   NORMALISATION : questions, quiz de module, blocs, modules
   ============================================================ */

const normaliserQuestions = (questions = []) => {
  if (!Array.isArray(questions)) return [];

  return questions.map((q, index) => {
    const typeQuestion =
      q.typeQuestion === "vrai_faux" ? "vrai_faux" : "choix_multiple";

    let reponses = (Array.isArray(q.reponses) ? q.reponses : [])
      .map((r) => ({
        libelle: String(
          typeof r === "string" ? r : r.libelle || r.texte || ""
        ).trim(),
        esCorrect: Boolean(
          typeof r === "object" &&
            (r.esCorrect ?? r.estCorrecte ?? r.correct ?? r.isCorrect)
        ),
      }))
      .filter((r) => r.libelle);

    if (typeQuestion === "vrai_faux") {
      const bonne = reponses.find((r) => r.esCorrect);

      reponses = [
        {
          libelle: "Vrai",
          esCorrect: bonne ? /vrai|true/i.test(bonne.libelle) : true,
        },
        {
          libelle: "Faux",
          esCorrect: bonne ? /faux|false/i.test(bonne.libelle) : false,
        },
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

      let trouvee = false;

      reponses = reponses.map((r) => {
        if (r.esCorrect && !trouvee) {
          trouvee = true;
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
      difficulte: normaliserDifficulte(q.difficulte),
      reponses,
    };
  });
};

const lireIndexBonneReponse = (q, options) => {
  const brut = q.bonneReponse ?? q.indexBonneReponse ?? q.reponseCorrecte;

  if (typeof brut === "number" && Number.isInteger(brut)) return brut;

  if (typeof brut === "string" && brut.trim()) {
    const s = brut.trim();

    if (/^[A-Da-d]$/.test(s)) return s.toUpperCase().charCodeAt(0) - 65;
    if (/^\d+$/.test(s)) return Number(s);

    const idx = options.findIndex(
      (o) => o.toLowerCase() === s.toLowerCase()
    );

    if (idx >= 0) return idx;
  }

  return 0;
};

const normaliserQuizFinModule = (quizFin = []) => {
  let liste = quizFin;

  if (typeof liste === "string") {
    try {
      liste = JSON.parse(liste);
    } catch {
      return [];
    }
  }

  if (!Array.isArray(liste)) return [];

  return liste
    .map((q, index) => {
      const question = String(
        q.question || q.enonce || q.texte || `Question ${index + 1}`
      ).trim();

      let options = [];
      let bonneReponse = 0;

      if (Array.isArray(q.options)) {
        options = q.options
          .map((o) =>
            String(typeof o === "string" ? o : o.libelle || o.texte || "").trim()
          )
          .filter(Boolean);

        bonneReponse = lireIndexBonneReponse(q, options);
      } else if (Array.isArray(q.reponses)) {
        options = q.reponses
          .map((r) =>
            String(typeof r === "string" ? r : r.libelle || r.texte || "").trim()
          )
          .filter(Boolean);

        const idx = q.reponses.findIndex(
          (r) =>
            typeof r === "object" &&
            (r.esCorrect ?? r.estCorrecte ?? r.correct ?? r.isCorrect)
        );

        bonneReponse = idx >= 0 ? idx : 0;
      }

      while (options.length < 4) {
        options.push(`Option ${options.length + 1}`);
      }

      options = options.slice(0, 4);

      if (bonneReponse < 0 || bonneReponse > 3) bonneReponse = 0;

      return {
        question,
        enonce: question,
        options,
        bonneReponse,
        typeQuestion: q.typeQuestion || "choix_multiple",
        difficulte: normaliserDifficulte(q.difficulte),
        points: Number(q.points) > 0 ? Number(q.points) : 1,
        explication: String(q.explication || ""),
        reponses: options.map((libelle, i) => ({
          libelle,
          esCorrect: i === bonneReponse,
        })),
      };
    })
    .filter((q) => q.question);
};

const normaliserBloc = (bloc, index) => {
  const type = ["texte", "code", "exercice", "resume"].includes(bloc.type)
    ? bloc.type
    : "texte";

  const texteCommun = String(
    bloc.texte || bloc.contenu || bloc.description || bloc.explication || ""
  ).trim();

  const base = {
    type,
    titre: bloc.titre || `Partie ${index + 1}`,
    contenu: bloc.contenu || texteCommun,
    texte: texteCommun,
    code: String(bloc.code || ""),
    langage: String(bloc.langage || ""),
    consigne: "",
    codeAvant: String(bloc.codeAvant || ""),
    codeApres: String(bloc.codeApres || ""),
    options: [],
    bonneReponse: "",
    points: [],
    prochaineLecon: String(bloc.prochaineLecon || ""),
  };

  if (type === "code") {
    return {
      ...base,
      titre: bloc.titre || `Exemple de code ${index + 1}`,
      langage: bloc.langage || "javascript",
      code: bloc.code || bloc.contenu || "",
      explication: bloc.explication || "",
    };
  }

  if (type === "exercice") {
    let options = Array.isArray(bloc.options)
      ? bloc.options
          .map((o) =>
            String(typeof o === "string" ? o : o.libelle || o.texte || "").trim()
          )
          .filter(Boolean)
      : [];

    if (options.length < 2) options = ["Option A", "Option B"];

    let bonne = String(bloc.bonneReponse ?? bloc.solution ?? "").trim();

    if (!options.includes(bonne)) {
      bonne =
        options.find((o) => o.toLowerCase() === bonne.toLowerCase()) ||
        options[0];
    }

    return {
      ...base,
      titre: bloc.titre || `Exercice ${index + 1}`,
      consigne: bloc.consigne || bloc.contenu || "",
      solution: bloc.solution || "",
      options,
      bonneReponse: bonne,
    };
  }

  if (type === "resume") {
    let points = Array.isArray(bloc.points)
      ? bloc.points.map((p) => String(p).trim()).filter(Boolean)
      : [];

    if (!points.length && texteCommun) points = [texteCommun];

    return {
      ...base,
      titre: bloc.titre || "À retenir",
      points,
    };
  }

  return base;
};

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

const construireRessources = (module = {}) => {
  if (!Array.isArray(module.ressources)) return [];

  return module.ressources
    .map((r) => {
      const type = ["video", "pdf", "url"].includes(r?.type) ? r.type : "url";
      const titre = String(r?.titre || "").trim();

      if (!titre) return null;

      return {
        type,
        titre: titre.slice(0, 100),
        description: "",
        url: genererLienReel(String(r?.recherche || titre).trim(), type),
      };
    })
    .filter(Boolean)
    .slice(0, 5);
};

const normaliserModulePourBDD = (module = {}, index = 1) => {
  const titreModule = module.titreModule || module.titre || `Module ${index}`;
  const descriptionModule = module.descriptionModule || module.description || "";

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

  let blocs = (
    Array.isArray(contenuSource.blocs)
      ? contenuSource.blocs
      : Array.isArray(module.blocs)
        ? module.blocs
        : []
  ).map(normaliserBloc);

  if (blocs.length === 0) {
    const texte =
      contenuSource.texte || descriptionModule || titreModule;

    blocs = [normaliserBloc({ type: "texte", titre: "Introduction", texte }, 0)];
  }

  let quizFin = normaliserQuizFinModule(
    contenuSource.quizFin || module.quizFin || module.questions || []
  );

  if (quizFin.length === 0) {
    quizFin = normaliserQuizFinModule([
      {
        enonce: `Quel est l'objectif principal du module « ${titreModule} » ?`,
        difficulte: "facile",
        options: [
          descriptionModule || "Comprendre les notions abordées",
          "Ignorer les notions abordées",
          "Éviter la pratique",
          "Ne rien apprendre",
        ],
        bonneReponse: 0,
      },
    ]);
  }

  const ressources = construireRessources(module);
  const ordre = Number(module.ordre || module.ordreModule || index);

  return {
    titreModule,
    titre: titreModule,
    descriptionModule,
    description: descriptionModule,
    ordre,
    ordreModule: ordre,
    contenu: {
      type: "texte",
      texte: contenuSource.texte || descriptionModule,
      blocs,
      quizFin,
      quizFinOriginal: normaliserQuestions(quizFin),
    },
    contenus: ressources.length
      ? ressources
      : Array.isArray(module.contenus)
        ? module.contenus
        : [],
  };
};

const completerContenus = (module) => {
  if (Array.isArray(module.contenus) && module.contenus.length > 0) {
    return { ...module };
  }

  const titre = module.titreModule || module.titre || "Cours";

  return {
    ...module,
    contenus: [
      { type: "video", titre: `Vidéos sur ${titre}`, url: genererLienReel(titre, "video") },
      { type: "pdf", titre: `Documents sur ${titre}`, url: genererLienReel(titre, "pdf") },
      { type: "url", titre: `Ressources sur ${titre}`, url: genererLienReel(titre, "url") },
    ],
  };
};

const normaliserFormation = (formation = {}) => {
  return {
    titre: formation.titre || formation.nomFormation || "Nouvelle formation",
    description: formation.description || "",
    objectifs: Array.isArray(formation.objectifs) ? formation.objectifs : [],
    niveau: formation.niveau || "Débutant",
    duree: formation.duree || "",
    publie: false,
    actif: true,
    modules: Array.isArray(formation.modules)
      ? formation.modules.map((m, i) =>
          completerContenus(normaliserModulePourBDD(m, i + 1))
        )
      : [],
  };
};

/* ============================================================
   PROMPTS
   ✅ REGLE_CREATRICE retirée ici : elle faisait dérailler l'IA
   ============================================================ */

const REGLES_CONTENU = `
Règles de contenu (OBLIGATOIRES pour chaque module) :
- Chaque module contient AU MOINS 6 blocs, dans cet ordre : 1 "texte" (introduction), 1 "texte" (notions clés), 1 "code" (exemple concret), 1 "exercice" (à trou cliquable), 1 "texte" (cas pratique), 1 "resume".
- Bloc "code" : vrai code commenté si programmation, sinon formule / commande / modèle / exemple chiffré, avec le logiciel ou la langue dans "langage".
- Bloc "exercice" : "consigne", "codeAvant", "codeApres", "options" 3 ou 4, "bonneReponse" exactement une option, "solution".
- Bloc "resume" : "points" 3 à 5, "prochaineLecon".
- "ressources" : 3 par module (video, pdf, url) avec "titre" et "recherche". N'invente JAMAIS d'URL.
- "quizFin" : 3 questions, facile / moyen / difficile, 4 options, "bonneReponse" index 0 à 3.
- Structure : Formation -> Modules -> Quiz final -> Certificat. Pas de modèle Leçon.
- Formation TOUJOURS en BROUILLON (publie = false). Le formateur publie.
`;

const SCHEMA_MODULE = `{
  "titreModule": "...",
  "descriptionModule": "...",
  "ordre": 1,
  "contenu": {
    "type": "texte",
    "texte": "résumé du module",
    "blocs": [
      {"type":"texte","titre":"Introduction","texte":"..."},
      {"type":"texte","titre":"...","texte":"..."},
      {"type":"code","titre":"...","langage":"...","code":"...","texte":"explication"},
      {"type":"exercice","titre":"...","consigne":"...","codeAvant":"...","codeApres":"...","options":["...","...","..."],"bonneReponse":"...","solution":"..."},
      {"type":"texte","titre":"Cas pratique","texte":"..."},
      {"type":"resume","titre":"À retenir","points":["...","..."],"prochaineLecon":"..."}
    ],
    "quizFin": [
      {"enonce":"...","difficulte":"facile","options":["...","...","...","..."],"bonneReponse":0,"explication":"..."},
      {"enonce":"...","difficulte":"moyen","options":["...","...","...","..."],"bonneReponse":1,"explication":"..."},
      {"enonce":"...","difficulte":"difficile","options":["...","...","...","..."],"bonneReponse":2,"explication":"..."}
    ]
  },
  "ressources": [
    {"type":"video","titre":"...","recherche":"..."},
    {"type":"pdf","titre":"...","recherche":"..."},
    {"type":"url","titre":"...","recherche":"..."}
  ]
}`;

const systemeFormation = (langue, nbModules) => `
Tu es un ingénieur pédagogique expert de Learning Pro.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide, sans markdown.
Crée EXACTEMENT ${nbModules} module(s).
{
  "titre": "...",
  "description": "...",
  "objectifs": ["..."],
  "niveau": "Débutant",
  "duree": "...",
  "publie": false,
  "modules": [ ${SCHEMA_MODULE} ]
}
${REGLES_CONTENU}
`;

const systemeModule = (langue) => `
Tu es un formateur professionnel de Learning Pro.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide, sans markdown.
${SCHEMA_MODULE}
${REGLES_CONTENU}
`;

const systemeQuiz = (langue, difficulte = "mixte") => `
Tu es un expert en évaluations pédagogiques.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide :
{
  "nomQuiz": "...",
  "descriptionQuiz": "...",
  "duree": 20,
  "seuilReussite": 70,
  "difficulte": "${difficulte}",
  "questions": [
    {
      "typeQuestion": "choix_multiple",
      "enonce": "...",
      "points": 1,
      "difficulte": "facile",
      "explication": "...",
      "reponses": [
        {"libelle":"...","esCorrect":true},
        {"libelle":"...","esCorrect":false},
        {"libelle":"...","esCorrect":false},
        {"libelle":"...","esCorrect":false}
      ]
    }
  ]
}
Une seule bonne réponse. Niveau : ${difficulte === "mixte" ? "mixte 40% facile, 40% moyen, 20% difficile" : difficulte}.
`;

const systemeQuizFinal = (langue, nombre, difficulte) => `
Tu es un expert en évaluations finales et certifications.
Réponds exclusivement en ${langue}.
Retourne uniquement un JSON valide, même structure que le quiz.
Crée EXACTEMENT ${nombre} questions couvrant TOUS les modules.
choix_multiple = 4 réponses, 1 correcte. vrai_faux = max 20%.
Niveau : ${difficulte}.
`;

const systemeModifierQuiz = (langue, mode) => `
Tu MODIFIES un quiz existant, mode = ${mode}.
Réponds exclusivement en ${langue}.
Retourne uniquement le JSON complet du quiz modifié.
ajouter = garde tout + ajoute. supprimer = garde sauf demandées.
remplacer = recrée même sujet. modifier = corrige en gardant le sujet.
`;

/* ============================================================
   CONTEXTE FORMATION
   ============================================================ */

const erreurHttp = (message, status) => {
  const e = new Error(message);
  e.status = status;
  return e;
};

const numeroFormation = (f) => f?.numFormation ?? f?.id;

const chargerContexteFormation = async (numFormation, idFormateur) => {
  const formation = await FormationModel.findByPk(numFormation);

  if (!formation) throw erreurHttp("Formation introuvable.", 404);

  if (
    formation.idFormateur != null &&
    idFormateur &&
    Number(formation.idFormateur) !== Number(idFormateur)
  ) {
    throw erreurHttp("Cette formation ne t'appartient pas.", 403);
  }

  const modules = await ModuleModel.findAll({
    where: { numFormation },
    order: [["ordre", "ASC"]],
  });

  return { formation, modules };
};

const trouverFormationParNom = async (texte, idFormateur) => {
  const t = sansAccent(texte || "");

  const formations = await FormationModel.findAll({
    where: idFormateur ? { idFormateur } : {},
  });

  const exacte = formations.find((f) => {
    const titre = sansAccent(f.titre || "");
    return titre && t.includes(titre);
  });

  if (exacte) return exacte;

  return (
    formations.find((f) => {
      const titre = sansAccent(f.titre || "");
      return titre
        .split(" ")
        .filter((w) => w.length >= 4)
        .some((w) => t.includes(w));
    }) || null
  );
};

const prochainOrdre = (modules = []) => {
  return modules.reduce((max, m) => Math.max(max, Number(m.ordre) || 0), 0) + 1;
};

const resumerModulesPourPrompt = (modules = []) => {
  return modules
    .map((m, i) => {
      let titres = [];

      try {
        const c =
          typeof m.contenu === "string" ? JSON.parse(m.contenu) : m.contenu;
        titres = (c?.blocs || [])
          .map((b) => b?.titre)
          .filter(Boolean)
          .slice(0, 8);
      } catch (_) {}

      return `${m.ordre ?? i + 1}. ${m.titreModule}${m.descriptionModule ? ` — ${m.descriptionModule}` : ""}${titres.length ? ` (notions : ${titres.join(", ")})` : ""}`;
    })
    .join("\n");
};

const texteContexteFormation = ({ formation, modules }) => `
Formation concernée : « ${formation.titre} »
Description : ${formation.description || "—"}
Modules déjà existants :
${modules.length ? resumerModulesPourPrompt(modules) : "(aucun)"}
Le nouveau module doit COMPLÉTER cette formation, sans répéter.
`;

/* ============================================================
   QUIZ BDD : lire, créer, modifier, supprimer, final
   ============================================================ */

const chargerQuestionsQuiz = async (codeQuiz) => {
  const questionsBDD = await QuestionModel.findAll({
    where: { codeQuiz },
    order: [["numQuestion", "ASC"]],
  });

  const questions = [];

  for (const q of questionsBDD) {
    const reponses = await ReponseModel.findAll({
      where: { numQuestion: q.numQuestion },
    });

    questions.push({
      typeQuestion: q.typeQuestion,
      enonce: q.enonce,
      points: q.points,
      difficulte: q.difficulte || "moyen",
      explication: q.explication || "",
      reponses: reponses.map((r) => ({
        libelle: r.libelle,
        esCorrect: Boolean(r.estCorrecte ?? r.esCorrect),
      })),
    });
  }

  return questions;
};

const trouverQuizExistant = async ({ codeQuiz, numFormation, typeQuiz, idFormateur }) => {
  if (codeQuiz) {
    const quiz = await QuizModel.findByPk(codeQuiz);
    if (!quiz) throw erreurHttp("Quiz introuvable.", 404);

    if (
      quiz.idFormateur != null &&
      idFormateur &&
      Number(quiz.idFormateur) !== Number(idFormateur)
    ) {
      throw erreurHttp("Ce quiz ne t'appartient pas.", 403);
    }

    return quiz;
  }

  if (numFormation) {
    const where = { numFormation };
    if (typeQuiz) where.typeQuiz = typeQuiz;
    if (idFormateur) where.idFormateur = idFormateur;

    const quiz = await QuizModel.findOne({
      where,
      order: [["codeQuiz", "DESC"]],
    });

    if (!quiz) {
      throw erreurHttp("Aucun quiz trouvé pour cette formation.", 404);
    }

    return quiz;
  }

  throw erreurHttp("Envoie codeQuiz ou numFormation.", 400);
};

const creerQuizBDD = async ({
  questions,
  nomQuiz,
  descriptionQuiz,
  duree,
  seuilReussite,
  difficulte,
  codeModule,
  numFormation,
  idFormateur,
  lancerErreur = false,
}) => {
  if (!idFormateur || (!codeModule && !numFormation)) {
    if (lancerErreur) throw erreurHttp("Formateur ou formation non identifié.", 400);
    return null;
  }

  if (!Array.isArray(questions) || questions.length === 0) {
    if (lancerErreur) throw erreurHttp("Aucune question à enregistrer.", 400);
    return null;
  }

  const transaction = await sequelize.transaction();

  try {
    const quiz = await QuizModel.create(
      {
        nomQuiz: nomQuiz || "Quiz généré par IA",
        descriptionQuiz: descriptionQuiz || "",
        duree: Number(duree) || 20,
        seuilReussite: Number(seuilReussite) || 70,
        typeQuiz: codeModule ? "module" : "final",
        codeModule: codeModule || null,
        numFormation: numFormation || null,
        idFormateur,
        ...champDifficulte(QuizModel, difficulte),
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
          ...champDifficulte(QuestionModel, q.difficulte),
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
      difficulte: difficulte || null,
    };
  } catch (error) {
    await transaction.rollback();
    if (lancerErreur) throw error;
    return null;
  }
};

const remplacerQuestionsQuiz = async (quiz, nouvellesQuestions, meta = {}) => {
  const questions = normaliserQuestions(nouvellesQuestions);

  if (questions.length === 0) {
    throw erreurHttp("La modification n'a produit aucune question.", 502);
  }

  const transaction = await sequelize.transaction();

  try {
    const anciennes = await QuestionModel.findAll({
      where: { codeQuiz: quiz.codeQuiz },
      transaction,
    });

    for (const q of anciennes) {
      await ReponseModel.destroy({
        where: { numQuestion: q.numQuestion },
        transaction,
      });
    }

    await QuestionModel.destroy({
      where: { codeQuiz: quiz.codeQuiz },
      transaction,
    });

    if (meta.nomQuiz) quiz.nomQuiz = String(meta.nomQuiz).slice(0, 100);
    if (meta.descriptionQuiz !== undefined) quiz.descriptionQuiz = meta.descriptionQuiz;
    if (meta.duree) quiz.duree = Number(meta.duree);
    if (meta.seuilReussite) quiz.seuilReussite = Number(meta.seuilReussite);

    Object.assign(quiz, champDifficulte(QuizModel, meta.difficulte));
    await quiz.save({ transaction });

    for (const q of questions) {
      const question = await QuestionModel.create(
        {
          typeQuestion: q.typeQuestion,
          enonce: q.enonce,
          points: q.points,
          codeQuiz: quiz.codeQuiz,
          ...champDifficulte(QuestionModel, q.difficulte),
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
    return { quiz, questions };
  } catch (e) {
    await transaction.rollback();
    throw e;
  }
};

const supprimerQuizFinalExistant = async (numFormation) => {
  const existant = await QuizModel.findOne({
    where: { numFormation, typeQuiz: "final" },
  });

  if (!existant) return false;

  const questions = await QuestionModel.findAll({
    where: { codeQuiz: existant.codeQuiz },
  });

  for (const q of questions) {
    await ReponseModel.destroy({ where: { numQuestion: q.numQuestion } });
  }

  await QuestionModel.destroy({ where: { codeQuiz: existant.codeQuiz } });
  await existant.destroy();

  return true;
};

/* ✅ options.seuilReussite / options.duree : ceux demandés dans le chat */
const creerQuizFinalAutomatique = async (numFormation, idFormateur, options = {}) => {
  const contexte = await chargerContexteFormation(numFormation, idFormateur);

  if (!contexte.modules.length) {
    throw erreurHttp("Formation sans module.", 400);
  }

  const remplace = await supprimerQuizFinalExistant(numFormation);

  const nombre = Math.min(Math.max(Number(options.nombreQuestions) || 10, 3), 30);

  const difficulte = ["facile", "moyen", "difficile", "mixte"].includes(
    options.difficulte
  )
    ? options.difficulte
    : "mixte";

  const langue =
    LANGUES[detecterLangue(contexte.formation.titre)] || "français";

  const resultat = await demanderJSON(
    systemeQuizFinal(langue, nombre, difficulte),
    `Formation : ${contexte.formation.titre}
Description : ${contexte.formation.description || "—"}
Modules :
${resumerModulesPourPrompt(contexte.modules)}
Nombre de questions : ${nombre}`,
    0.6,
    { maxTokens: 9000, timeout: 90000 }
  );

  let questions = normaliserQuestions(resultat.data.questions || []).slice(0, nombre);

  if (!questions.length) {
    throw erreurHttp("Aucune question générée pour le quiz final.", 502);
  }

  questions = questions.map((q) => {
    const d = difficulte === "mixte" ? q.difficulte : difficulte;
    return { ...q, difficulte: d, points: POINTS_PAR_DIFFICULTE[d] || 1 };
  });

  const quiz = await creerQuizBDD({
    nomQuiz: String(
      resultat.data.nomQuiz ||
        `Évaluation finale – ${contexte.formation.titre}`
    ).slice(0, 100),
    descriptionQuiz: resultat.data.descriptionQuiz || "",
    duree: options.duree ?? resultat.data.duree ?? Math.max(10, nombre * 2),
    seuilReussite: options.seuilReussite ?? resultat.data.seuilReussite ?? 70,
    difficulte,
    questions,
    numFormation,
    idFormateur,
    lancerErreur: true,
  });

  return { quiz, questions, sourceIA: resultat.source, remplace };
};

const modifierQuizExistant = async ({
  codeQuiz,
  numFormation,
  typeQuiz,
  idFormateur,
  instruction,
  questionsFournies,
  mode,
  meta,
}) => {
  const quiz = await trouverQuizExistant({
    codeQuiz,
    numFormation,
    typeQuiz,
    idFormateur,
  });

  const modeFinal = mode || detecterModeModificationQuiz(instruction || "");

  const pasDeQuestions =
    !Array.isArray(questionsFournies) || questionsFournies.length === 0;

  if (pasDeQuestions && demandeUniquementSeuilDuree(instruction || "")) {
    const { seuil, duree } = extraireSeuilDuree(instruction || "");

    const nouveauSeuil =
      meta?.seuilReussite != null ? Number(meta.seuilReussite) : seuil;

    const nouvelleDuree = meta?.duree != null ? Number(meta.duree) : duree;

    if (nouveauSeuil == null && nouvelleDuree == null) {
      throw erreurHttp(
        "Valeur introuvable. Ex : « mets le seuil à 70% ».",
        400
      );
    }

    const parametres = {
      ancienSeuil: Number(quiz.seuilReussite),
      ancienneDuree: Number(quiz.duree),
      seuilChange: nouveauSeuil != null,
      dureeChange: nouvelleDuree != null,
    };

    if (nouveauSeuil != null) quiz.seuilReussite = nouveauSeuil;
    if (nouvelleDuree != null) quiz.duree = nouvelleDuree;

    await quiz.save();

    parametres.nouveauSeuil = Number(quiz.seuilReussite);
    parametres.nouvelleDuree = Number(quiz.duree);

    return {
      quiz,
      questions: await chargerQuestionsQuiz(quiz.codeQuiz),
      mode: "parametres",
      sourceIA: null,
      parametres,
    };
  }

  if (!pasDeQuestions) {
    const resultat = await remplacerQuestionsQuiz(
      quiz,
      questionsFournies,
      meta || {}
    );

    return {
      quiz: resultat.quiz,
      questions: resultat.questions,
      mode: modeFinal,
      sourceIA: null,
    };
  }

  const anciennesQuestions = await chargerQuestionsQuiz(quiz.codeQuiz);

  if (!anciennesQuestions.length) {
    throw erreurHttp("Ce quiz n'a aucune question à modifier.", 400);
  }

  const langue =
    LANGUES[detecterLangue(instruction || quiz.nomQuiz)] || "français";

  const listeAncienne = anciennesQuestions
    .map((q, i) => {
      const reponses = q.reponses
        .map(
          (r, j) =>
            `${String.fromCharCode(65 + j)}. ${r.libelle}${r.esCorrect ? " ✅" : ""}`
        )
        .join("\n");

      return `Question ${i + 1} [${q.difficulte}] : ${q.enonce}\n${reponses}`;
    })
    .join("\n\n");

  const resultat = await demanderJSON(
    systemeModifierQuiz(langue, modeFinal),
    `Quiz : « ${quiz.nomQuiz} » durée ${quiz.duree} seuil ${quiz.seuilReussite}%
Mode : ${modeFinal}
Demande : ${instruction}

ANCIEN QUIZ :
${listeAncienne}

Renvoie le quiz complet après modification.`,
    0.6,
    { maxTokens: 9000, timeout: 90000 }
  );

  const nouvellesQuestions = normaliserQuestions(resultat.data.questions || []);

  if (!nouvellesQuestions.length) {
    throw erreurHttp("Aucune question retournée.", 502);
  }

  const remplace = await remplacerQuestionsQuiz(quiz, nouvellesQuestions, {
    nomQuiz: resultat.data.nomQuiz,
    descriptionQuiz: resultat.data.descriptionQuiz,
    duree: resultat.data.duree,
    seuilReussite: resultat.data.seuilReussite,
    difficulte: resultat.data.difficulte,
  });

  return {
    quiz: remplace.quiz,
    questions: remplace.questions,
    mode: modeFinal,
    sourceIA: resultat.source,
    anciennesCount: anciennesQuestions.length,
  };
};

const phraseConfirmationParametres = (quiz, parametres) => {
  const lignes = [];

  if (parametres?.seuilChange) {
    lignes.push(
      `• Seuil de réussite : ${parametres.ancienSeuil}% → ${parametres.nouveauSeuil}%`
    );
  }

  if (parametres?.dureeChange) {
    lignes.push(
      `• Durée : ${parametres.ancienneDuree} min → ${parametres.nouvelleDuree} min`
    );
  }

  return `✅ C'est modifié pour « ${quiz.nomQuiz} » :\n${lignes.join("\n")}\nLes questions n'ont pas changé.`;
};

/* ============================================================
   DÉTECTION D'ACTION
   ✅ formation + modules testé AVANT quiz
   ============================================================ */

const detecterAction = (message = "", numFormation = null) => {
  if (detecterQuestionCreatrice(message)) return "createur";

  const t = sansAccent(message);

  if (/^(salut|bonjour|bonsoir|hello|hi|hey|salama|manao ahoana)\b/.test(t)) {
    return "salutation";
  }

  const veutCreer = /(cree|creer|genere|generer|fais|faire)/.test(t);

  if (!numFormation && veutCreer && /formation/.test(t) && /modules?/.test(t)) {
    return "creer_formation";
  }

  const veutModifierQuiz =
    /(modif|chang|corrige|ajout|supprim|remplac|refais|mets|met|passe|augmente|diminue).{0,40}(quiz|question|evaluation|seuil|duree)/.test(t) ||
    /(quiz|evaluation|seuil|duree).{0,40}(modif|chang|ajout|supprim|remplac)/.test(t);

  if (veutModifierQuiz) return "modifier_quiz";

  if (
    /(quiz|evaluation|examen|qcm).{0,30}(final|finale|certificat)/.test(t) ||
    /(final|finale|certificat).{0,30}(quiz|evaluation|examen)/.test(t)
  ) {
    return "quiz_final";
  }

  if (!numFormation && veutCreer && /formation/.test(t)) {
    return "creer_formation";
  }

  if (/(amelior|corrig|reformul)/.test(t)) return "ameliorer";
  if (/(conseil|recommand|comment faire|aide-moi)/.test(t)) return "conseil";
  if (/(idee|proposition de sujet|sujet de formation)/.test(t)) return "idee";
  if (/(explique|definition|qu'est-ce que|c'est quoi)/.test(t)) return "expliquer";
  if (/(quiz|questionnaire|evaluation|qcm|questions)/.test(t)) return "generer_quiz";
  if (/(module|chapitre|cours)/.test(t)) return "creer_module";
  if (/(formation|parcours)/.test(t)) return "creer_formation";

  return "discuter";
};

const creerFormationCompleteBDD = async (formationNormalisee, idFormateur) => {
  if (!idFormateur) {
    throw new Error("Formateur non identifié. Reconnecte-toi.");
  }

  if (!formationNormalisee.modules?.length) {
    throw new Error("La formation IA n'a aucun module.");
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
        publie: false,
      },
      { transaction }
    );

    const numFormation = numeroFormation(formationCreee);
    const modulesCrees = [];
    const modulesEnEchec = [];

    for (const m of formationNormalisee.modules) {
      try {
        const cree = await ModuleModel.create(
          {
            titreModule: m.titreModule,
            descriptionModule: m.descriptionModule,
            ordre: m.ordre,
            numFormation,
            idFormateur,
            contenu: JSON.stringify({
              ...m.contenu,
              contenus: m.contenus || [],
            }),
          },
          { transaction }
        );

        modulesCrees.push(cree);
      } catch (e) {
        modulesEnEchec.push({ titre: m.titreModule, erreur: e.message });
      }
    }

    if (modulesCrees.length === 0) {
      throw new Error(
        "0 module créé : " +
          modulesEnEchec.map((x) => x.erreur).join(" | ")
      );
    }

    await transaction.commit();
    formationCreee.publie = false;

    return { formation: formationCreee, modulesCrees, modulesEnEchec };
  } catch (e) {
    await transaction.rollback();
    throw e;
  }
};

const ajouterQuizFinalSiDemande = async (body, cree, idFormateur, params = {}) => {
  const demande =
    body?.genererQuizFinal === true || params.demandeDansMessage === true;

  if (!demande) return {};

  try {
    const qf = await creerQuizFinalAutomatique(
      numeroFormation(cree.formation),
      idFormateur,
      {
        nombreQuestions: params.nombreQuestions ?? body?.nombreQuestionsFinal,
        difficulte: params.difficulte ?? body?.difficulteFinal,
        seuilReussite: params.seuilReussite ?? body?.seuilReussiteFinal,
        duree: params.duree ?? body?.dureeFinal,
      }
    );

    return { quizFinal: qf.quiz, quizFinalQuestions: qf.questions.length };
  } catch (e) {
    return { quizFinalErreur: e.message };
  }
};

const envoyerErreur = (res, error, prefixe = "") => {
  const status = Number.isInteger(error?.status) ? error.status : 500;
  return res.status(status).json({ message: prefixe + error.message });
};

/* ============================================================
   CHAT IA
   ============================================================ */

exports.chatIA = async (req, res) => {
  try {
    const message = String(req.body?.message || "").trim();

    if (!message) {
      return res.status(400).json({ message: "Veuillez saisir un message." });
    }

    const langue = detecterLangue(message);
    const langueComplete = LANGUES[langue] || "français";

    let numFormation = Number(req.body?.numFormation) || null;
    const codeQuiz = Number(req.body?.codeQuiz) || null;

    const action = detecterAction(message, numFormation);

    const compte = await getCompteFormateur(req);
    const idFormateur = compte.idFormateur || getIdFormateur(req);
    const contexteCompte = texteCompteFormateur(compte);

    const historique = getHistorique(idFormateur);
    ajouterHistorique(idFormateur, "user", message);

    const messagesHistorique = historique.map((h) => ({
      role: h.role === "assistant" ? "assistant" : "user",
      content: h.content,
    }));

    const finir = (texteReponse, actionFinale, extras = {}) => {
      ajouterHistorique(idFormateur, "assistant", texteReponse);

      return res.json({
        reponse: texteReponse,
        action: actionFinale,
        source: VERSION,
        ...extras,
        compte: {
          idFormateur,
          nom: compte.nom,
          prenom: compte.prenom,
          email: compte.email,
          role: compte.role,
        },
      });
    };

    if (action === "createur") {
      return finir(reponseCreatrice(langue), "createur", {
        createur: { nomPublic: CREATRICE.nomPublic, role: CREATRICE.role },
      });
    }

    if (action === "salutation") {
      return finir(
        `${obtenirSalutation()} ! Je suis l'assistant IA de Learning Pro. Je peux créer des formations, des modules, des quiz et le quiz final de certification. Que souhaitez-vous faire ?`,
        "salutation"
      );
    }

    if (action === "modifier_quiz") {
      if (!codeQuiz && !numFormation) {
        const trouvee = await trouverFormationParNom(message, idFormateur);
        if (trouvee) numFormation = numeroFormation(trouvee);
      }

      if (!codeQuiz && !numFormation) {
        return finir(
          "Choisis la formation dans « Formation concernée » ou écris son nom, ex : « modifie le quiz final de ma formation Vue.js ».",
          "modifier_quiz"
        );
      }

      const resultat = await modifierQuizExistant({
        codeQuiz: codeQuiz || null,
        numFormation: numFormation || null,
        typeQuiz: codeQuiz
          ? null
          : /final|certificat/i.test(message)
            ? "final"
            : null,
        idFormateur,
        instruction: message,
        mode: detecterModeModificationQuiz(message),
      });

      if (resultat.mode === "parametres") {
        return finir(
          phraseConfirmationParametres(resultat.quiz, resultat.parametres),
          "modifier_quiz",
          {
            quiz: resultat.quiz,
            questions: resultat.questions,
            mode: resultat.mode,
            parametres: resultat.parametres,
          }
        );
      }

      return finir(
        `Quiz « ${resultat.quiz.nomQuiz} » modifié ✅ ${resultat.questions.length} question(s). Vérifie dans Quiz et évaluations.`,
        "modifier_quiz",
        {
          quiz: resultat.quiz,
          questions: resultat.questions,
          mode: resultat.mode,
          sourceIA: resultat.sourceIA,
        }
      );
    }

    if (action === "quiz_final") {
      if (!numFormation) {
        const trouvee = await trouverFormationParNom(message, idFormateur);
        if (trouvee) numFormation = numeroFormation(trouvee);
      }

      if (!numFormation) {
        return finir(
          "Choisis la formation ou écris son nom, ex : « crée un quiz final pour ma formation Vue.js ».",
          "quiz_final"
        );
      }

      const { seuil, duree } = extraireSeuilDuree(message);

      const cree = await creerQuizFinalAutomatique(numFormation, idFormateur, {
        nombreQuestions: detecterNombreQuestions(message, 10),
        difficulte: detecterDifficulte(message),
        seuilReussite: seuil ?? undefined,
        duree: duree ?? undefined,
      });

      const contexte = await chargerContexteFormation(numFormation, idFormateur);

      return finir(
        `Quiz final ${cree.remplace ? "remplacé" : "créé"} pour « ${contexte.formation.titre} » : ${cree.questions.length} questions, seuil ${cree.quiz.seuilReussite}%, durée ${cree.quiz.duree} min. Formation en ${contexte.formation.publie ? "PUBLIÉ" : "BROUILLON"}.`,
        "quiz_final",
        {
          quizFinal: {
            numFormation,
            quiz: cree.quiz,
            questions: cree.questions,
          },
          sourceIA: cree.sourceIA,
        }
      );
    }

    if (action === "creer_formation") {
      const nbModules = detecterNombreModules(message, 3);
      const veutQuiz = /quiz/.test(sansAccent(message));
      const { seuil, duree } = extraireSeuilDuree(message);

      const paramsQuiz = {
        demandeDansMessage: veutQuiz,
        nombreQuestions: detecterNombreQuestions(message, 10),
        difficulte: detecterDifficulte(message),
        seuilReussite: seuil ?? undefined,
        duree: duree ?? undefined,
      };

      const resultat = await demanderJSON(
        systemeFormation(langueComplete, nbModules) +
          `\nContexte compte : ${contexteCompte}`,
        `Crée une formation complète avec EXACTEMENT ${nbModules} modules.
Demande du formateur : ${message}`,
        0.7,
        { maxTokens: 12000, timeout: 90000 }
      );

      const formation = normaliserFormation(resultat.data);
      formation.publie = false;
      formation.modules = formation.modules.slice(0, nbModules);

      const creerDirectement =
        req.body?.creerDirectement === true ||
        req.body?.creeDirectement === true ||
        req.body?.creerEnBDD === true;

      if (creerDirectement) {
        const cree = await creerFormationCompleteBDD(formation, idFormateur);

        const extra = await ajouterQuizFinalSiDemande(
          req.body,
          cree,
          idFormateur,
          paramsQuiz
        );

        let texte = `Formation « ${formation.titre} » créée avec ${cree.modulesCrees.length} module(s), en BROUILLON. Vérifie-la puis publie-la.`;

        if (extra.quizFinal) {
          texte += ` Quiz final créé : ${extra.quizFinalQuestions} questions, seuil ${extra.quizFinal.seuilReussite}%, durée ${extra.quizFinal.duree} min.`;
        }

        if (extra.quizFinalErreur) {
          texte += ` Quiz final non créé : ${extra.quizFinalErreur}`;
        }

        return finir(texte, "creer_formation", {
          formation: cree.formation,
          modulesCrees: cree.modulesCrees.length,
          modulesEnEchec: cree.modulesEnEchec,
          ...extra,
          sourceIA: resultat.source,
        });
      }

      let texte = `Proposition : « ${formation.titre} », ${formation.modules.length} module(s), en BROUILLON.`;

      if (veutQuiz) {
        texte += ` Quiz final demandé : ${paramsQuiz.nombreQuestions} questions`;
        if (seuil) texte += `, seuil ${seuil}%`;
        if (duree) texte += `, durée ${duree} min`;
        texte += ".";
      }

      return finir(texte, "creer_formation", {
        formation,
        quizFinalParams: veutQuiz ? paramsQuiz : null,
        sourceIA: resultat.source,
      });
    }

    if (action === "creer_module") {
      const contexte = numFormation
        ? await chargerContexteFormation(numFormation, idFormateur)
        : null;

      const prompt = contexte
        ? `Crée un module complet : ${message}\n${texteContexteFormation(contexte)}`
        : `Crée un module complet : ${message}`;

      const resultat = await demanderJSON(
        systemeModule(langueComplete) +
          `\nContexte compte : ${contexteCompte}`,
        prompt,
        0.7,
        { maxTokens: 8000, timeout: 90000 }
      );

      const module = completerContenus(
        normaliserModulePourBDD(resultat.data, 1)
      );

      if (contexte) {
        module.ordre = prochainOrdre(contexte.modules);
        module.ordreModule = module.ordre;
      }

      return finir(
        `Module « ${module.titreModule} » prêt${contexte ? ` pour « ${contexte.formation.titre} »` : ""}.`,
        "creer_module",
        { module, numFormation, sourceIA: resultat.source }
      );
    }

    if (action === "generer_quiz") {
      const difficulte = detecterDifficulte(message);
      const { seuil, duree } = extraireSeuilDuree(message);

      const resultat = await demanderJSON(
        systemeQuiz(langueComplete, difficulte) +
          `\nContexte compte : ${contexteCompte}`,
        `Crée un quiz de ${detecterNombreQuestions(message, 10)} questions.
Demande : ${message}`
      );

      const questions = normaliserQuestions(resultat.data.questions || []).map(
        (q) => ({
          ...q,
          difficulte: difficulte === "mixte" ? q.difficulte : difficulte,
        })
      );

      const quiz = {
        nomQuiz: resultat.data.nomQuiz || "Quiz généré par IA",
        descriptionQuiz: resultat.data.descriptionQuiz || "",
        duree: duree ?? Number(resultat.data.duree) ?? 20,
        seuilReussite: seuil ?? Number(resultat.data.seuilReussite) ?? 70,
        difficulte,
      };

      let quizBDD = null;

      if (req.body?.creerDirectement === true) {
        quizBDD = await creerQuizBDD({
          ...quiz,
          questions,
          codeModule: req.body?.codeModule,
          numFormation: req.body?.numFormation,
          idFormateur,
        });
      }

      return finir(
        quizBDD
          ? "Quiz généré et enregistré."
          : "Quiz prêt, vérifie les questions.",
        "generer_quiz",
        {
          quiz: quizBDD || quiz,
          questions,
          creeDirectement: Boolean(quizBDD),
          sourceIA: resultat.source,
        }
      );
    }

    const promptsSimples = {
      ameliorer: `Expert pédagogie. Améliore le texte en ${langueComplete}, retourne uniquement le texte amélioré.`,
      conseil: `Conseiller pédagogique Learning Pro. Conseils pratiques en ${langueComplete}.`,
      idee: `Expert ingénierie de formation. Idées structurées en ${langueComplete}.`,
      expliquer: `Enseignant expert. Explique clairement en ${langueComplete} avec exemples.`,
    };

    if (promptsSimples[action]) {
      const resultat = await appelerIA([
        {
          role: "system",
          content: `${promptsSimples[action]}\n${contexteCompte}\n${REGLE_CREATRICE}`,
        },
        ...messagesHistorique,
        { role: "user", content: message },
      ]);

      return finir(resultat.texte, action, { sourceIA: resultat.source });
    }

    const resultat = await appelerIA([
      {
        role: "system",
        content: `Assistant Learning Pro (formations, modules, évaluations, certificats). Réponds en ${langueComplete}, uniquement à la demande.\n${contexteCompte}\n${REGLE_CREATRICE}`,
      },
      ...messagesHistorique,
      { role: "user", content: message },
    ]);

    return finir(resultat.texte, "discuter", { sourceIA: resultat.source });
  } catch (error) {
    console.error("Erreur chat IA:", error);

    if (error?.status && error.status !== 500) {
      return res.status(error.status).json({ message: error.message });
    }

    return res.json({
      reponse: "Désolé, petit souci 😅 Réessaie dans quelques secondes.",
      action: "erreur",
      source: VERSION,
      erreurTechnique: error.message,
    });
  }
};

exports.getHistoriqueChat = async (req, res) => {
  const compte = await getCompteFormateur(req);

  return res.json({
    success: true,
    historique: getHistorique(compte.idFormateur),
    compte,
  });
};

exports.effacerHistoriqueChat = async (req, res) => {
  const idFormateur = getIdFormateur(req);

  if (idFormateur) {
    historiqueParFormateur.delete(Number(idFormateur));
  }

  return res.json({ success: true, message: "Historique effacé." });
};

/* ============================================================
   ENDPOINTS DIRECTS
   ============================================================ */

exports.generateQuiz = async (req, res) => {
  try {
    const difficulte = ["facile", "moyen", "difficile", "mixte"].includes(
      req.body?.difficulte
    )
      ? req.body.difficulte
      : "mixte";

    const langue =
      LANGUES[
        detecterLangue(req.body?.description || req.body?.sujet || "")
      ] || "français";

    const resultat = await demanderJSON(
      systemeQuiz(langue, difficulte),
      `Sujet : ${req.body?.sujet || req.body?.nomQuiz || "Formation"}
Description : ${req.body?.description || ""}
Questions : ${Number(req.body?.nombreQuestions) || 10}
Niveau : ${req.body?.niveau || "Intermédiaire"}`
    );

    const questions = normaliserQuestions(resultat.data.questions || []);

    const quiz = {
      nomQuiz: resultat.data.nomQuiz || req.body?.nomQuiz || "Quiz IA",
      descriptionQuiz: resultat.data.descriptionQuiz || "",
      duree: Number(req.body?.duree || resultat.data.duree) || 20,
      seuilReussite:
        Number(req.body?.seuilReussite || resultat.data.seuilReussite) || 70,
      difficulte,
    };

    let quizBDD = null;

    if (req.body?.creerDirectement === true) {
      quizBDD = await creerQuizBDD({
        ...quiz,
        questions,
        codeModule: req.body?.codeModule,
        numFormation: req.body?.numFormation,
        idFormateur: getIdFormateur(req),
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
    return res
      .status(500)
      .json({ message: "Erreur génération quiz : " + error.message });
  }
};

exports.generateFormation = async (req, res) => {
  try {
    const nbModules =
      Number(req.body?.nombreModules) ||
      detecterNombreModules(req.body?.prompt || "", 4);

    const langue =
      LANGUES[
        detecterLangue(
          req.body?.description || req.body?.titre || req.body?.prompt || ""
        )
      ] || "français";

    const resultat = await demanderJSON(
      systemeFormation(langue, nbModules),
      `Demande : ${req.body?.prompt || req.body?.description || ""}
Titre : ${req.body?.titre || ""}
Modules : ${nbModules}
Niveau : ${req.body?.niveau || "Débutant"}`,
      0.7,
      { maxTokens: 12000, timeout: 90000 }
    );

    const formation = normaliserFormation(resultat.data);
    formation.publie = false;
    formation.modules = formation.modules.slice(0, nbModules);

    if (
      req.body?.creerDirectement === true ||
      req.body?.creerEnBDD === true
    ) {
      const cree = await creerFormationCompleteBDD(
        formation,
        getIdFormateur(req)
      );

      const extra = await ajouterQuizFinalSiDemande(
        req.body,
        cree,
        getIdFormateur(req)
      );

      return res.json({
        success: true,
        formation: cree.formation,
        modulesCrees: cree.modulesCrees.length,
        modulesEnEchec: cree.modulesEnEchec,
        ...extra,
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
    return res
      .status(500)
      .json({ message: "Erreur génération formation : " + error.message });
  }
};

exports.generateModule = async (req, res) => {
  try {
    const numFormation = Number(req.body?.numFormation) || null;

    const contexte = numFormation
      ? await chargerContexteFormation(numFormation, getIdFormateur(req))
      : null;

    const langue =
      LANGUES[
        detecterLangue(
          req.body?.description || req.body?.titre || req.body?.prompt || ""
        )
      ] || "français";

    const resultat = await demanderJSON(
      systemeModule(langue),
      `Demande : ${req.body?.prompt || ""}
Titre : ${req.body?.titre || req.body?.titreModule || ""}
Description : ${req.body?.description || ""}
Niveau : ${req.body?.niveau || "Débutant"}
${contexte ? texteContexteFormation(contexte) : ""}`,
      0.7,
      { maxTokens: 8000, timeout: 90000 }
    );

    const module = completerContenus(
      normaliserModulePourBDD(resultat.data, 1)
    );

    if (contexte) {
      module.ordre = prochainOrdre(contexte.modules);
      module.ordreModule = module.ordre;
    }

    return res.json({
      success: true,
      module,
      numFormation,
      action: "creer_module",
      source: VERSION,
      sourceIA: resultat.source,
    });
  } catch (error) {
    return envoyerErreur(res, error, "Erreur génération module : ");
  }
};

exports.creerFormationIA = async (req, res) => {
  try {
    const formation = normaliserFormation(req.body?.formation || req.body || {});
    formation.publie = false;

    const cree = await creerFormationCompleteBDD(
      formation,
      getIdFormateur(req)
    );

    const extra = await ajouterQuizFinalSiDemande(
      req.body,
      cree,
      getIdFormateur(req),
      {
        demandeDansMessage: req.body?.quizFinalParams != null,
        nombreQuestions: req.body?.quizFinalParams?.nombreQuestions,
        difficulte: req.body?.quizFinalParams?.difficulte,
        seuilReussite: req.body?.quizFinalParams?.seuilReussite,
        duree: req.body?.quizFinalParams?.duree,
      }
    );

    return res.json({
      success: true,
      formation: cree.formation,
      modulesCrees: cree.modulesCrees.length,
      modulesEnEchec: cree.modulesEnEchec,
      ...extra,
      message: `Formation créée en BROUILLON avec ${cree.modulesCrees.length} module(s).`,
    });
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};

exports.creerQuizFinalIA = async (req, res) => {
  try {
    const idFormateur = getIdFormateur(req);
    let numFormation = Number(req.body?.numFormation) || null;

    if (!numFormation && (req.body?.titreFormation || req.body?.titre)) {
      const trouvee = await trouverFormationParNom(
        req.body.titreFormation || req.body.titre,
        idFormateur
      );
      if (trouvee) numFormation = numeroFormation(trouvee);
    }

    if (!idFormateur) {
      return res.status(401).json({ message: "Formateur non identifié." });
    }

    if (!numFormation) {
      return res.status(400).json({ message: "numFormation obligatoire." });
    }

    const questionsFournies = Array.isArray(req.body?.questions)
      ? req.body.questions
      : [];

    if (!questionsFournies.length) {
      const cree = await creerQuizFinalAutomatique(numFormation, idFormateur, {
        nombreQuestions: req.body?.nombreQuestions,
        difficulte: req.body?.difficulte,
        seuilReussite: req.body?.seuilReussite,
        duree: req.body?.duree,
      });

      return res.json({
        success: true,
        quiz: cree.quiz,
        questions: cree.questions,
        remplace: cree.remplace,
        source: VERSION,
        sourceIA: cree.sourceIA,
      });
    }

    await chargerContexteFormation(numFormation, idFormateur);
    await supprimerQuizFinalExistant(numFormation);

    const q = req.body?.quiz || {};
    const questions = normaliserQuestions(questionsFournies);

    const quiz = await creerQuizBDD({
      nomQuiz: String(q.nomQuiz || "Évaluation finale").slice(0, 100),
      descriptionQuiz: q.descriptionQuiz || "",
      duree: q.duree,
      seuilReussite: q.seuilReussite,
      difficulte: q.difficulte,
      questions,
      numFormation,
      idFormateur,
      lancerErreur: true,
    });

    return res.json({ success: true, quiz, questions, source: VERSION });
  } catch (e) {
    return envoyerErreur(res, e);
  }
};

exports.modifierQuizIA = async (req, res) => {
  try {
    const idFormateur = getIdFormateur(req);

    if (!idFormateur) {
      return res.status(401).json({ message: "Formateur non identifié." });
    }

    let numFormation = Number(req.body?.numFormation) || null;

    if (!numFormation && (req.body?.titreFormation || req.body?.titre)) {
      const trouvee = await trouverFormationParNom(
        req.body.titreFormation || req.body.titre,
        idFormateur
      );
      if (trouvee) numFormation = numeroFormation(trouvee);
    }

    const instruction = String(
      req.body?.instruction || req.body?.message || req.body?.prompt || ""
    );

    const questions = Array.isArray(req.body?.questions)
      ? req.body.questions
      : [];

    if (!req.body?.codeQuiz && !numFormation) {
      return res
        .status(400)
        .json({ message: "codeQuiz ou numFormation obligatoire." });
    }

    if (!instruction && !questions.length) {
      return res
        .status(400)
        .json({ message: "Dis ce que tu veux modifier." });
    }

    const resultat = await modifierQuizExistant({
      codeQuiz: Number(req.body?.codeQuiz) || null,
      numFormation,
      typeQuiz: req.body?.typeQuiz || null,
      idFormateur,
      instruction,
      questionsFournies: questions,
      mode: req.body?.mode || null,
      meta: req.body?.quiz || null,
    });

    return res.json({
      success: true,
      quiz: resultat.quiz,
      questions: resultat.questions,
      mode: resultat.mode,
      parametres: resultat.parametres || null,
      message:
        resultat.mode === "parametres"
          ? phraseConfirmationParametres(resultat.quiz, resultat.parametres)
          : `Quiz modifié (${resultat.questions.length} questions).`,
      source: VERSION,
      sourceIA: resultat.sourceIA,
    });
  } catch (e) {
    return envoyerErreur(res, e);
  }
};

exports.ameliorerQuestion = async (req, res) => {
  try {
    const texte = req.body?.texte || req.body?.question || req.body?.enonce || "";

    if (!texte.trim()) {
      return res.status(400).json({ message: "Texte obligatoire." });
    }

    const resultat = await appelerIA([
      {
        role: "system",
        content: `Améliore cette question en ${LANGUES[detecterLangue(texte)]}, retourne uniquement la question corrigée.`,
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
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};

exports.conseilIA = async (req, res) => {
  try {
    const message =
      req.body?.message || req.body?.question || req.body?.sujet || "";

    if (!message.trim()) {
      return res.status(400).json({ message: "Précise ta demande." });
    }

    if (detecterQuestionCreatrice(message)) {
      const texte = reponseCreatrice(detecterLangue(message));

      return res.json({
        success: true,
        conseil: texte,
        reponse: texte,
        source: VERSION,
      });
    }

    const resultat = await appelerIA([
      {
        role: "system",
        content: `Conseiller pédagogique Learning Pro, réponds en ${LANGUES[detecterLangue(message)]}.\n${REGLE_CREATRICE}`,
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
  } catch (e) {
    return res.status(500).json({ message: e.message });
  }
};

/* ============================================================
   ANALYSE DE TENTATIVE IA
   ============================================================ */

const nombreValide = (v) => {
  if (v === null || v === undefined || v === "") return null;

  const n = Number(String(v).replace(",", ".").replace("%", "").trim());
  return Number.isFinite(n) ? n : null;
};

const extraireScoreTentative = (contexte) => {
  const officiel = nombreValide(contexte?.tentative?.score);
  if (officiel !== null && officiel > 0) return officiel;

  const calcule = nombreValide(contexte?.scoreCalcule);
  if (calcule !== null && calcule > 0) return calcule;

  const details = Array.isArray(contexte?.details) ? contexte.details : [];

  if (details.length > 0) {
    const correctes = details.filter(
      (d) => d.correct === true || d.correct === 1
    ).length;

    return Math.round((correctes / details.length) * 10000) / 100;
  }

  return officiel ?? calcule;
};

const extraireSeuilTentative = (contexte) => {
  const candidats = [
    contexte?.quiz?.seuilReussite,
    contexte?.quiz?.seuil,
    contexte?.seuilReussite,
    contexte?.tentative?.seuilReussite,
  ];

  for (const c of candidats) {
    const n = nombreValide(c);
    if (n !== null) return n;
  }

  return null;
};

const estReussi = (ligne, seuilActuel) => {
  const r = sansAccent(ligne?.resultat || "");

  if (r === "reussi") return true;
  if (r === "echoue") return false;
  if (ligne?.reussi === true || ligne?.reussi === 1) return true;
  if (ligne?.reussi === false || ligne?.reussi === 0) return false;

  const s = nombreValide(ligne?.score);

  return seuilActuel !== null && s !== null ? s >= seuilActuel : false;
};

const compterQuizFinisAvantCertificat = (historique, seuil, idTentative) => {
  const trie = [...(historique || [])].sort(
    (a, b) => Number(a.idTentative) - Number(b.idTentative)
  );

  const finis = [];

  for (const h of trie) {
    if (String(h.statut || "").toLowerCase() !== "terminee") continue;

    finis.push(h);

    if (estReussi(h, seuil)) break;
  }

  const rang =
    finis.findIndex((h) => Number(h.idTentative) === Number(idTentative)) + 1;

  return {
    finis,
    nbQuizFinis: finis.length,
    numeroTentative: rang > 0 ? rang : null,
    trie,
  };
};

const TYPES_SORTIE_IA = [
  "sortie_onglet",
  "sortie_fenetre",
  "page_quittee",
  "sortie",
  "hors_ecran",
  "hidden",
  "blur",
];

const calculerSurveillanceEffective = (contexte) => {
  const activites = Array.isArray(contexte?.activites)
    ? contexte.activites
    : [];

  const nbSorties = Math.max(
    Number(contexte?.tentative?.nbSortiesEcran || 0),
    activites.filter((a) => TYPES_SORTIE_IA.includes(a.type)).length
  );

  const tempsHorsEcran = Math.max(
    Number(contexte?.tentative?.tempsHorsEcran || 0),
    activites
      .filter((a) => a.type === "retour")
      .reduce((total, a) => total + Number(a.dureeSecondes || 0), 0)
  );

  return { nbSorties, tempsHorsEcran };
};

const appliquerLogiqueSeuil = (
  analyse,
  score,
  seuilActuel,
  seuilAtteintReel = null
) => {
  const seuil = nombreValide(seuilActuel);
  const scoreNum = nombreValide(score);

  if (!analyse || scoreNum === null) return analyse;

  const atteint =
    seuilAtteintReel !== null
      ? seuilAtteintReel
      : seuil !== null
        ? scoreNum >= seuil
        : null;

  if (atteint === null) return analyse;

  if (!atteint) {
    analyse.recommandation = "refaire";

    analyse.justification =
      `Score ${scoreNum}% inférieur au seuil (${seuil}%) : certificat impossible. ` +
      String(analyse.justification || "");

    if (!analyse.actionsFormateur?.some((a) => /refaire|repasser/i.test(a))) {
      analyse.actionsFormateur = [
        "Faire refaire l'évaluation à l'apprenant",
        ...(analyse.actionsFormateur || []),
      ];
    }
  } else {
    analyse.recommandation =
      analyse.niveauRisque === "faible"
        ? "valider"
        : analyse.niveauRisque === "moyen"
          ? "a_verifier"
          : "invalider";

    const prefixe =
      seuil !== null && scoreNum >= seuil
        ? `Seuil atteint (${scoreNum}% >= ${seuil}%), risque ${analyse.niveauRisque}. `
        : `Réussi avec ${scoreNum}% (seuil actuel ${seuil}% modifié depuis), risque ${analyse.niveauRisque}. `;

    analyse.justification = prefixe + String(analyse.justification || "");

    analyse.actionsFormateur = (analyse.actionsFormateur || []).filter(
      (a) => !/refaire|repasser/i.test(a)
    );
  }

  return analyse;
};

const nettoyerTexteAnalyse = (
  texte,
  { score, seuil, numeroTentative, nbSorties, tempsHorsEcran, seuilAtteint }
) => {
  let t = String(texte || "");

  if (seuilAtteint === true) {
    t = t
      .replace(/[^.]*en dessous du seuil[^.]*\.\s*/gi, "")
      .replace(/[^.]*inferieur au seuil[^.]*\.\s*/gi, "")
      .replace(/[^.]*n'a pas atteint le seuil[^.]*\.\s*/gi, "");
  }

  if (tempsHorsEcran > 0) {
    t = t
      .replace(/aucun temps hors ecran/gi, `${tempsHorsEcran}s hors écran`)
      .replace(/pas de temps hors ecran/gi, `${tempsHorsEcran}s hors écran`);
  }

  if (nbSorties > 0) {
    t = t.replace(
      /aucune sortie( d'ecran)?/gi,
      `${nbSorties} sortie(s) d'écran`
    );
  }

  return t
    .replace(/(\d+(?:[.,]\d+)?)\s*%/g, (m, n) => {
      const v = Number(String(n).replace(",", "."));
      return v === score || v === seuil ? m : `${score}%`;
    })
    .replace(/[^.]*erreur de calcul[^.]*\.\s*/gi, "");
};

const cacheAnalyseTentative = new Map();

exports.analyserTentativeIA = async (req, res) => {
  try {
    const idFormateur = getIdFormateur(req);

    if (!idFormateur) {
      return res.status(401).json({ message: "Formateur non identifié." });
    }

    const idTentative = Number(req.params?.id || req.body?.idTentative);

    if (!Number.isInteger(idTentative) || idTentative < 1) {
      return res.status(400).json({ message: "Tentative invalide." });
    }

    const forcer =
      req.body?.forcer === true || req.query?.forcer === "true";

    const cleCache = `${idTentative}:v11`;

    if (!forcer && cacheAnalyseTentative.has(cleCache)) {
      return res.json({
        success: true,
        ...cacheAnalyseTentative.get(cleCache),
        cache: true,
      });
    }

    const { obtenirContexteTentativeIA } = require("./tentativeQuizController");

    const contexte = await obtenirContexteTentativeIA(
      idTentative,
      idFormateur
    );

    if (contexte?.erreur) {
      return res.status(contexte.erreur).json({ message: contexte.message });
    }

    const seuilReussite = extraireSeuilTentative(contexte);
    const scoreCalcule = extraireScoreTentative(contexte);

    const resultatStocke = sansAccent(
      contexte.resultat || contexte.tentative?.resultat || ""
    );

    const seuilAtteint =
      resultatStocke === "reussi"
        ? true
        : resultatStocke === "echoue"
          ? false
          : contexte.tentative?.reussi === true ||
              contexte.tentative?.reussi === 1
            ? true
            : contexte.tentative?.reussi === false ||
                contexte.tentative?.reussi === 0
              ? false
              : seuilReussite !== null && scoreCalcule !== null
                ? scoreCalcule >= seuilReussite
                : null;

    const resultatReel =
      seuilAtteint === null
        ? contexte.resultat
        : seuilAtteint
          ? "reussi"
          : "echoue";

    const seuilModifieDepuis =
      seuilAtteint === true &&
      seuilReussite !== null &&
      scoreCalcule < seuilReussite;

    const details = Array.isArray(contexte.details) ? contexte.details : [];

    const nbCorrectes = details.filter(
      (d) => d.correct === true || d.correct === 1
    ).length;

    const scoreDetails = details.length
      ? Math.round((nbCorrectes / details.length) * 100)
      : null;

    const detailsFiables =
      scoreDetails !== null &&
      scoreCalcule !== null &&
      Math.abs(scoreDetails - scoreCalcule) <= 1;

    const { finis, nbQuizFinis, numeroTentative, trie } =
      compterQuizFinisAvantCertificat(
        contexte.historique,
        seuilReussite,
        idTentative
      );

    const { nbSorties, tempsHorsEcran } =
      calculerSurveillanceEffective(contexte);

    const system = `Expert évaluation et surveillance Learning Pro.
Analyse UNE tentative réelle, n'invente rien.
JSON uniquement :
{
  "resume": "3-4 phrases",
  "niveauRisque": "faible | moyen | eleve",
  "scoreRisque": 0,
  "integrite": "...",
  "pointsForts": [],
  "pointsFaibles": [],
  "recommandation": "valider | a_verifier | invalider | refaire",
  "justification": "...",
  "actionsFormateur": []
}
1. Résultat enregistré d'abord : Échoué => refaire. Réussi => refaire INTERDIT.
2. Si Réussi : risque faible => valider, moyen => a_verifier, eleve => invalider.
Score officiel incontestable.`;

    const prompt = `Score officiel : ${scoreCalcule}%
Résultat : ${resultatReel}
Seuil atteint : ${seuilAtteint ? "OUI" : "NON"}
${seuilModifieDepuis ? `Seuil actuel ${seuilReussite}% modifié APRÈS, interdit de dire en dessous du seuil.` : `Seuil : ${seuilReussite}%`}

Apprenant : ${contexte.apprenant ? `${contexte.apprenant.nom || ""} ${contexte.apprenant.prenom || ""}` : "inconnu"}
Quiz : ${contexte.quiz.nomQuiz}
Formation : ${contexte.formation?.titre || "—"}
Tentative : ${numeroTentative ? `n°${numeroTentative}/${nbQuizFinis}` : "non comptée"}
Statut : ${contexte.tentative.statut}
Surveillance : ${contexte.tentative.statutSurveillance}
Durée : ${contexte.dureeSecondes ?? "inconnue"}s
Sorties : ${nbSorties}
Temps hors écran : ${tempsHorsEcran}s

Historique :
${trie.map((h) => `- score ${h.score}% ${h.resultat || ""} ${h.statut} sorties ${h.nbSortiesEcran} hors ${h.tempsHorsEcran}s`).join("\n")}

Activités :
${(contexte.activites || []).slice(-30).map((a) => `- ${a.type} ${a.dateActivite}`).join("\n") || "- aucune"}

${detailsFiables ? `Questions ${nbCorrectes}/${details.length} :\n${details.map((d, i) => `${i + 1}. [${d.correct ? "✅" : "❌"}] ${d.enonce}`).join("\n")}` : "Détail non fiable : pointsFaibles = []."}`;

    const resultat = await demanderJSON(system, prompt, 0.4, {
      maxTokens: 3000,
      timeout: 90000,
    });

    const a = resultat.data || {};

    const nettoyer = (t) =>
      nettoyerTexteAnalyse(t, {
        score: scoreCalcule,
        seuil: seuilReussite,
        numeroTentative,
        nbSorties,
        tempsHorsEcran,
        seuilAtteint,
      });

    const analyse = {
      resume: nettoyer(a.resume),
      niveauRisque: "moyen",
      scoreRisque: Math.max(0, Math.min(100, Number(a.scoreRisque) || 0)),
      integrite: nettoyer(a.integrite),
      pointsForts: Array.isArray(a.pointsForts)
        ? a.pointsForts.map(nettoyer)
        : [],
      pointsFaibles:
        detailsFiables && Array.isArray(a.pointsFaibles)
          ? a.pointsFaibles.map(nettoyer)
          : [],
      recommandation: "a_verifier",
      justification: nettoyer(a.justification),
      actionsFormateur: Array.isArray(a.actionsFormateur)
        ? a.actionsFormateur.map(nettoyer)
        : [],
    };

    const risqueMinimum = Math.min(
      100,
      nbSorties * 10 + Math.min(30, Math.floor(tempsHorsEcran / 5))
    );

    if (analyse.scoreRisque < risqueMinimum) {
      analyse.scoreRisque = risqueMinimum;
    }

    analyse.niveauRisque =
      analyse.scoreRisque >= 60
        ? "eleve"
        : analyse.scoreRisque >= 30
          ? "moyen"
          : "faible";

    appliquerLogiqueSeuil(
      analyse,
      scoreCalcule,
      seuilReussite,
      seuilAtteint
    );

    const reponse = {
      analyse,
      idTentative,
      apprenant: contexte.apprenant,
      quiz: contexte.quiz,
      score: scoreCalcule,
      seuilReussite,
      seuilAtteint,
      seuilModifieDepuis,
      resultat: resultatReel,
      nbQuizFinisAvantCertificat: nbQuizFinis,
      numeroTentative,
      nbSorties,
      tempsHorsEcran,
      source: VERSION,
      sourceIA: resultat.source,
    };

    cacheAnalyseTentative.set(cleCache, reponse);

    return res.json({ success: true, ...reponse, cache: false });
  } catch (error) {
    console.error("analyserTentativeIA:", error);

    return res.status(502).json({
      message: "Analyse IA impossible : " + error.message,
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
  });
};

exports.chat = exports.chatIA;
exports.conseil = exports.conseilIA;