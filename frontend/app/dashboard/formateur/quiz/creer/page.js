"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./creer.module.css";

import { obtenirApiFormateur } from "@/lib/api";
const API = obtenirApiFormateur();

function obtenirToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token") || sessionStorage.getItem("token");
}

async function requete(url, options = {}) {
  const token = obtenirToken();
  if (!token) {
    throw new Error("Session expirée. Veuillez vous reconnecter.");
  }
  const response = await fetch(`${API}${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...options.headers,
    },
    cache: "no-store",
  });
  const texte = await response.text().catch(() => "");
  let data = {};
  if (texte) {
    try {
      data = JSON.parse(texte);
    } catch {
      data = { message: texte };
    }
  }
  if (!response.ok) {
    throw new Error(data.message || data.erreur || `Erreur HTTP ${response.status}`);
  }
  return data;
}

function extraireListe(data, noms = []) {
  if (Array.isArray(data)) return data;
  if (!data || typeof data !== "object") return [];
  for (const nom of noms) {
    if (Array.isArray(data[nom])) return data[nom];
  }
  if (Array.isArray(data.donnees)) return data.donnees;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

function nouvelleQuestion(clientId = "question-initiale") {
  return {
    clientId,
    typeQuestion: "choix_multiple",
    enonce: "",
    points: 1,
    reponses: [
      { clientId: `${clientId}-r1`, libelle: "", esCorrect: false },
      { clientId: `${clientId}-r2`, libelle: "", esCorrect: false },
    ],
  };
}

function nouvelleQuestionVraiFaux(clientId) {
  return {
    clientId,
    typeQuestion: "vrai_faux",
    enonce: "",
    points: 1,
    reponses: [
      { clientId: `${clientId}-vrai`, libelle: "Vrai", esCorrect: false },
      { clientId: `${clientId}-faux`, libelle: "Faux", esCorrect: false },
    ],
  };
}

function extraireIdentifiant(data, champs) {
  const sources = [data, data?.quiz, data?.question, data?.donnees, data?.data];
  for (const source of sources) {
    if (!source || typeof source !== "object") continue;
    for (const champ of champs) {
      if (source[champ] !== undefined && source[champ] !== null) {
        return source[champ];
      }
    }
  }
  return null;
}

/* ---------- Learning Pro AI : moteur local, sans API externe ---------- */
function extraireMotsCles(texte) {
  if (!texte) return [];
  const stop = ["le", "la", "les", "de", "des", "du", "un", "une", "et", "ou", "pour", "avec", "dans", "sur", "aux", "en", "est", "sont", "que", "qui", "les"];
  const mots = texte
    .toLowerCase()
    .replace(/[^a-zà-ÿ0-9\s]/gi, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !stop.includes(w));
  return [...new Set(mots)].slice(0, 8);
}

function genererQuestionsIA({ topic, contexte, count, difficulty, type }) {
  const mots = extraireMotsCles(`${topic} ${contexte || ""}`);
  const base = mots.length ? mots : [topic];
  const questions = [];
  for (let i = 0; i < count; i += 1) {
    const kw = base[i % base.length];
    const estVraiFaux = type === "vrai_faux" || (type === "mixte" && i % 3 === 2);
    if (estVraiFaux) {
      const vrai = i % 2 === 0;
      questions.push({
        typeQuestion: "vrai_faux",
        enonce: vrai ? `${kw} est un concept important de ${topic}.` : `${kw} ne sert à rien dans ${topic}.`,
        points: difficulty === "difficile" ? 2 : 1,
        explication: vrai ? `Oui, ${kw} fait partie de ${topic}.` : `Non, ${kw} est bien lié à ${topic}.`,
        reponses: [
          { libelle: "Vrai", esCorrect: vrai },
          { libelle: "Faux", esCorrect: !vrai },
        ],
      });
    } else {
      const modeles = [
        `Que signifie ${kw} dans le contexte de ${topic} ?`,
        `À quoi sert ${kw} dans ${topic} ?`,
        `Dans quel cas utilise-t-on ${kw} en ${topic} ?`,
        `Quelle proposition décrit le mieux ${kw} ?`,
      ];
      const enonce = modeles[i % modeles.length];
      const bonne = `La bonne définition / le bon usage de ${kw} dans ${topic}`;
      const options = [
        bonne,
        `Une fonctionnalité sans rapport avec ${kw}`,
        `Un ancien concept remplacé par ${topic}`,
        `Une erreur fréquente liée à ${kw}`,
      ];
      // Décaler pour que la bonne réponse ne soit pas toujours en 1ère position
      const decalage = i % 4;
      const melangees = [...options.slice(decalage), ...options.slice(0, decalage)];
      questions.push({
        typeQuestion: "choix_multiple",
        enonce,
        points: difficulty === "difficile" ? 2 : 1,
        explication: `${kw} est un concept clé de ${topic}. Relis la leçon sur ${kw}.`,
        reponses: melangees.map((libelle) => ({ libelle, esCorrect: libelle === bonne })),
      });
    }
  }
  return questions;
}

function Icon({ name, size = 20 }) {
  const icons = {
    back: (<g><path d="m15 18-6-6 6-6" /><path d="M20 12H9" /></g>),
    plus: (<g><path d="M12 5v14M5 12h14" /></g>),
    book: (<g><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></g>),
    clock: (<g><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></g>),
    target: (<g><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></g>),
    trash: (<g><path d="M3 6h18M8 6V4h8v2" /><path d="m19 6-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></g>),
    check: (<g><path d="m5 12 4 4L19 6" /></g>),
    alert: (<g><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></g>),
    quiz: (<g><path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8l-5-5H8Z" /><path d="M14 3v6h7M8 13h8M8 17h6" /></g>),
    info: (<g><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></g>),
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {icons[name] || icons.quiz}
    </svg>
  );
}

export default function CreerQuizPage() {
  const router = useRouter();
  const compteur = useRef(1);
  const chatRef = useRef(null);

  const [formations, setFormations] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);

  const [nomQuiz, setNomQuiz] = useState("");
  const [descriptionQuiz, setDescriptionQuiz] = useState("");
  const [duree, setDuree] = useState("30");
  const [seuilReussite, setSeuilReussite] = useState("50");
  const [numFormation, setNumFormation] = useState("");

  const [questions, setQuestions] = useState([nouvelleQuestion("question-1")]);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");

  // ---------- Learning Pro AI : states ----------
  const [aiOuvert, setAiOuvert] = useState(true);
  const [aiTopic, setAiTopic] = useState("");
  const [aiCount, setAiCount] = useState("5");
  const [aiDifficulty, setAiDifficulty] = useState("moyen");
  const [aiType, setAiType] = useState("mixte");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiQuestions, setAiQuestions] = useState([]);
  const [aiMessage, setAiMessage] = useState("");
  const [aiChat, setAiChat] = useState([
    { role: "ia", texte: "Bonjour ! Je suis Learning Pro AI. Dis-moi un sujet et je génère ton quiz. Ex : Génère 5 questions sur JavaScript." },
  ]);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [aiChat]);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    let ignore = false;
    async function chargerFormations() {
      await Promise.resolve();
      if (signal.aborted || ignore) return;
      if (!obtenirToken()) {
        if (!ignore) setChargement(false);
        router.replace("/connexion");
        return;
      }
      try {
        const data = await requete("/formations", { signal });
        if (signal.aborted || ignore) return;
        const liste = extraireListe(data, ["formations", "formation"]);
        setFormations(liste);
        setErreur("");
      } catch (error) {
        if (error?.name === "AbortError" || signal.aborted || ignore) return;
        setErreur(error.message || "Impossible de charger les formations.");
      } finally {
        if (!signal.aborted && !ignore) setChargement(false);
      }
    }
    chargerFormations();
    return () => { ignore = true; controller.abort(); };
  }, [router]);

  const formationSelectionnee = formations.find(
    (formation) => String(formation.numFormation) === String(numFormation)
  );
  const nombreQuestions = questions.length;
  const nombreReponses = questions.reduce((total, question) => total + question.reponses.length, 0);
  const nombreBonnesReponses = questions.reduce(
    (total, question) => total + question.reponses.filter((reponse) => reponse.esCorrect).length,
    0
  );

  function ajouterQuestion() {
    compteur.current += 1;
    const clientId = `question-${compteur.current}`;
    setQuestions((anciennes) => [...anciennes, nouvelleQuestion(clientId)]);
    setErreur("");
  }

  function supprimerQuestion(index) {
    if (questions.length <= 1) {
      setErreur("Le quiz doit contenir au moins une question.");
      return;
    }
    setQuestions((anciennes) => anciennes.filter((_, i) => i !== index));
    setErreur("");
  }

  function modifierQuestion(index, champ, valeur) {
    setQuestions((anciennes) =>
      anciennes.map((question, i) => (i === index ? { ...question, [champ]: valeur } : question))
    );
  }

  function changerTypeQuestion(indexQuestion, nouveauType) {
    setQuestions((anciennes) =>
      anciennes.map((question, index) => {
        if (index !== indexQuestion) return question;
        if (nouveauType === "vrai_faux") {
          const ancienneCorrecte = question.reponses.find((reponse) => reponse.esCorrect);
          return {
            ...question,
            typeQuestion: "vrai_faux",
            reponses: [
              { clientId: `${question.clientId}-vrai`, libelle: "Vrai", esCorrect: ancienneCorrecte ? ancienneCorrecte.libelle.toLowerCase() === "vrai" : false },
              { clientId: `${question.clientId}-faux`, libelle: "Faux", esCorrect: ancienneCorrecte ? ancienneCorrecte.libelle.toLowerCase() === "faux" : false },
            ],
          };
        }
        return {
          ...question,
          typeQuestion: "choix_multiple",
          reponses: [
            { clientId: `${question.clientId}-r-${Date.now()}-1`, libelle: "", esCorrect: false },
            { clientId: `${question.clientId}-r-${Date.now()}-2`, libelle: "", esCorrect: false },
          ],
        };
      })
    );
    setErreur("");
  }

  function ajouterReponse(indexQuestion) {
    setQuestions((anciennes) =>
      anciennes.map((question, index) => {
        if (index !== indexQuestion) return question;
        if (question.typeQuestion === "vrai_faux") return question;
        const clientId = `${question.clientId}-r-${question.reponses.length + 1}-${Date.now()}`;
        return { ...question, reponses: [...question.reponses, { clientId, libelle: "", esCorrect: false }] };
      })
    );
  }

  function modifierReponse(indexQuestion, indexReponse, champ, valeur) {
    setQuestions((anciennes) =>
      anciennes.map((question, index) => {
        if (index !== indexQuestion) return question;
        if (question.typeQuestion === "vrai_faux" && champ !== "esCorrect") return question;
        if (question.typeQuestion === "vrai_faux" && champ === "esCorrect") {
          return { ...question, reponses: question.reponses.map((reponse, i) => ({ ...reponse, esCorrect: i === indexReponse ? valeur : false })) };
        }
        return { ...question, reponses: question.reponses.map((reponse, i) => (i === indexReponse ? { ...reponse, [champ]: valeur } : reponse)) };
      })
    );
    setErreur("");
  }

  function supprimerReponse(indexQuestion, indexReponse) {
    setQuestions((anciennes) =>
      anciennes.map((question, index) => {
        if (index !== indexQuestion) return question;
        if (question.typeQuestion === "vrai_faux") return question;
        if (question.reponses.length <= 2) return question;
        return { ...question, reponses: question.reponses.filter((_, i) => i !== indexReponse) };
      })
    );
  }

  /* ---------- Learning Pro AI : fonctions (aucun appel backend) ---------- */
  function topicIA() {
    return aiTopic.trim() || nomQuiz.trim() || formationSelectionnee?.titre || formationSelectionnee?.titreFormation || "";
  }

  function genererAvecIA() {
    const topic = topicIA();
    if (!topic) {
      setErreur("Dis à l'IA un sujet pour générer le quiz. Ex : JavaScript, Bases de données.");
      return;
    }
    setAiLoading(true);
    setErreur("");
    setSucces("");
    try {
      const liste = genererQuestionsIA({ topic, contexte: descriptionQuiz, count: Number(aiCount), difficulty: aiDifficulty, type: aiType });
      const avecId = liste.map((q, i) => ({ ...q, _selected: true, _id: `ia-${Date.now()}-${i}` }));
      setAiQuestions(avecId);
      setAiChat((p) => [...p, { role: "ia", texte: `J'ai généré ${avecId.length} question(s) sur "${topic}" (${aiDifficulty}). Elles sont déjà cochées — vérifie-les et clique sur Ajouter la sélection.` }]);
    } catch (e) {
      setErreur("Erreur IA, réessaie.");
    }
    setAiLoading(false);
  }

  function toggleAiQuestion(id) {
    setAiQuestions((p) => p.map((q) => (q._id === id ? { ...q, _selected: !q._selected } : q)));
  }

  function ajouterQuestionsIA() {
    const selectionnees = aiQuestions.filter((q) => q._selected);
    if (!selectionnees.length) {
      setErreur("Coche au moins une question IA à ajouter.");
      return;
    }
    const nouvelles = selectionnees.map((q) => {
      compteur.current += 1;
      const clientId = `question-ia-${compteur.current}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      return {
        clientId,
        typeQuestion: q.typeQuestion === "vrai_faux" ? "vrai_faux" : "choix_multiple",
        enonce: q.enonce,
        points: q.points || 1,
        reponses: q.reponses.map((r, idx) => ({ clientId: `${clientId}-r${idx}`, libelle: r.libelle, esCorrect: Boolean(r.esCorrect) })),
      };
    });
    setQuestions((anciennes) => {
      if (anciennes.length === 1 && !anciennes[0].enonce.trim()) return nouvelles;
      return [...anciennes, ...nouvelles];
    });
    setAiQuestions([]);
    setSucces(`${nouvelles.length} question(s) IA ajoutées. Tu peux les modifier avant d'enregistrer.`);
  }

  function envoyerMessageIA(e) {
    if (e) e.preventDefault();
    const msg = aiMessage.trim();
    if (!msg) return;
    const topic = topicIA();
    setAiChat((p) => [...p, { role: "formateur", texte: msg }]);
    setAiMessage("");
    const lower = msg.toLowerCase();
    if (lower.includes("génère") || lower.includes("genere") || lower.includes("crée") || lower.includes("cree")) {
      genererAvecIA();
      return;
    }
    if (lower.includes("vérifie") || lower.includes("verifie") || lower.includes("contrôle") || lower.includes("controle")) {
      const sansEnonce = questions.filter((q) => !q.enonce.trim()).length;
      const sansBonne = questions.filter((q) => !q.reponses.some((r) => r.esCorrect)).length;
      const texte = `Vérification : ${questions.length} question(s), ${sansEnonce} sans énoncé, ${sansBonne} sans bonne réponse. ${sansBonne > 0 ? "Corrige les questions sans bonne réponse avant d'enregistrer." : "Ton quiz a l'air cohérent, tu peux l'enregistrer."}`;
      setAiChat((p) => [...p, { role: "ia", texte }]);
      return;
    }
    if (lower.includes("idée") || lower.includes("idee") || lower.includes("sujet")) {
      setAiChat((p) => [...p, { role: "ia", texte: `Pour "${topic || "ce quiz"}", voici 3 angles : 1) Définitions, 2) Cas pratique, 3) Erreurs à éviter. Dis-moi "Génère 5 questions" et je le fais.` }]);
      return;
    }
    if (lower.includes("difficile") || lower.includes("facile")) {
      setAiChat((p) => [...p, { role: "ia", texte: "Je te conseille : 40% facile, 40% moyen, 20% difficile. Change la difficulté en haut et régénère." }]);
      return;
    }
    setAiChat((p) => [...p, { role: "ia", texte: `J'ai compris : "${msg}". Pour "${topic || "ton quiz"}", je peux : 1) Générer des questions, 2) Vérifier ton quiz, 3) Proposer des idées. Essaie "Génère 5 questions" ou "Vérifie mon quiz".` }]);
  }

  function ameliorerDescriptionIA() {
    const base = descriptionQuiz.trim() || topicIA();
    if (!base) {
      setErreur("Écris d'abord un sujet ou une description pour que l'IA l'améliore.");
      return;
    }
    const amelioree = `Évaluation sur ${base}. Ce quiz vérifie la compréhension des concepts clés, avec des questions claires et des propositions pertinentes.`;
    setDescriptionQuiz(amelioree.slice(0, 255));
    setSucces("Description améliorée par Learning Pro AI.");
  }

  function validerFormulaire() {
    if (!numFormation) return "Veuillez sélectionner une formation.";
    if (!nomQuiz.trim()) return "Veuillez saisir le nom du quiz.";
    if (!duree || Number(duree) <= 0) return "La durée doit être supérieure à zéro.";
    if (seuilReussite === "" || Number(seuilReussite) < 0 || Number(seuilReussite) > 100) return "Le seuil de réussite doit être compris entre 0 et 100.";
    if (questions.length === 0) return "Ajoutez au moins une question.";
    for (let i = 0; i < questions.length; i += 1) {
      const question = questions[i];
      if (!question.enonce.trim()) return `Veuillez saisir l'énoncé de la question ${i + 1}.`;
      if (Number(question.points) <= 0) return `Le nombre de points de la question ${i + 1} doit être positif.`;
      if (question.typeQuestion === "vrai_faux") {
        if (question.reponses.length !== 2) return `La question ${i + 1} de type Vrai/Faux doit contenir exactement deux propositions.`;
        const labelsCorrects = question.reponses.map((reponse) => reponse.libelle.trim().toLowerCase());
        if (labelsCorrects[0] !== "vrai" || labelsCorrects[1] !== "faux") return `Les propositions de la question ${i + 1} doivent être Vrai et Faux.`;
        if (question.reponses.filter((reponse) => reponse.esCorrect).length !== 1) return `Sélectionnez une seule bonne réponse pour la question Vrai/Faux ${i + 1}.`;
      } else {
        if (question.reponses.length < 2) return `La question ${i + 1} doit avoir au moins deux réponses.`;
        if (question.reponses.some((reponse) => !reponse.libelle.trim())) return `Veuillez compléter toutes les réponses de la question ${i + 1}.`;
        if (!question.reponses.some((reponse) => reponse.esCorrect)) return `Sélectionnez au moins une bonne réponse pour la question ${i + 1}.`;
      }
    }
    return "";
  }

  async function enregistrerQuiz(event) {
    event.preventDefault();
    if (enregistrement) return;
    setErreur("");
    setSucces("");
    const messageErreur = validerFormulaire();
    if (messageErreur) {
      setErreur(messageErreur);
      return;
    }
    try {
      setEnregistrement(true);
      const quizCree = await requete("/quiz", {
        method: "POST",
        body: JSON.stringify({
          nomQuiz: nomQuiz.trim(),
          descriptionQuiz: descriptionQuiz.trim(),
          duree: Number(duree),
          seuilReussite: Number(seuilReussite),
          numFormation: Number(numFormation),
          typeQuiz: "final",
        }),
      });
      const codeQuiz = extraireIdentifiant(quizCree, ["codeQuiz"]);
      if (codeQuiz === null) {
        throw new Error("Le quiz a été envoyé, mais son identifiant est introuvable dans la réponse du serveur. Vérifiez le contrôleur POST /quiz.");
      }
      for (let i = 0; i < questions.length; i += 1) {
        const question = questions[i];
        const questionCreee = await requete("/questions", {
          method: "POST",
          body: JSON.stringify({ codeQuiz, typeQuestion: question.typeQuestion, enonce: question.enonce.trim(), points: Number(question.points) }),
        });
        const numQuestion = extraireIdentifiant(questionCreee, ["numQuestion", "idQuestion"]);
        if (numQuestion === null) {
          throw new Error(`La question ${i + 1} a été créée, mais son identifiant est introuvable. Vérifiez le contrôleur POST /questions.`);
        }
        for (const reponse of question.reponses) {
          await requete(`/questions/${encodeURIComponent(numQuestion)}/reponses`, {
            method: "POST",
            body: JSON.stringify({ libelle: reponse.libelle.trim(), esCorrect: Boolean(reponse.esCorrect) }),
          });
        }
      }
      setSucces("Le quiz final et toutes ses questions ont été enregistrés avec succès.");
      setTimeout(() => router.push("/dashboard/formateur/quiz"), 1200);
    } catch (error) {
      setErreur(error.message || "Une erreur est survenue pendant l'enregistrement du quiz.");
    } finally {
      setEnregistrement(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/dashboard/formateur/quiz" className={styles.backLink}>
          <Icon name="back" size={18} />
          Retour à la gestion des quiz
        </Link>

        <header className={styles.header}>
          <div className={styles.headerContent}>
            <div className={styles.eyebrow}>
              <span className={styles.eyebrowDot} />
              ESPACE FORMATEUR
            </div>
            <h1 className={styles.title}>Créer un quiz</h1>
            <p className={styles.subtitle}>
              Préparez une évaluation pour vérifier les connaissances acquises à la fin d&apos;une formation.
            </p>
          </div>
          <div className={styles.headerIcon}>
            <Icon name="quiz" size={35} />
          </div>
        </header>

        {erreur && (
          <div className={styles.alertError} role="alert">
            <Icon name="alert" size={20} />
            <span>{erreur}</span>
            <button type="button" onClick={() => setErreur("")} aria-label="Fermer le message">×</button>
          </div>
        )}

        {succes && (
          <div className={styles.alertSuccess} role="status">
            <Icon name="check" size={20} />
            <span>{succes}</span>
          </div>
        )}

        <div className={styles.layout}>
          <form className={styles.form} onSubmit={enregistrerQuiz}>
            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <div className={styles.sectionNumber}>01</div>
                <div>
                  <h2>Informations du quiz</h2>
                  <p>Définissez les informations générales de l&apos;évaluation.</p>
                </div>
              </div>

              <div className={styles.field}>
                <label htmlFor="formation">Formation concernée <span>*</span></label>
                <select id="formation" value={numFormation} onChange={(e) => setNumFormation(e.target.value)} disabled={chargement || enregistrement} required>
                  <option value="">{chargement ? "Chargement des formations..." : "Sélectionner une formation"}</option>
                  {formations.map((formation) => (
                    <option key={formation.numFormation ?? formation.id ?? formation.titre} value={formation.numFormation}>
                      {formation.titre || formation.titreFormation || `Formation ${formation.numFormation}`}
                    </option>
                  ))}
                </select>
                {!chargement && formations.length === 0 && (
                  <small className={styles.fieldHint}>Aucune formation disponible. Vérifiez votre API /formations.</small>
                )}
                {formationSelectionnee && (
                  <div className={styles.selectedFormation}>
                    <Icon name="book" size={17} />
                    <span>Formation sélectionnée : <strong>{formationSelectionnee.titre || formationSelectionnee.titreFormation}</strong></span>
                  </div>
                )}
              </div>

              <div className={styles.field}>
                <label htmlFor="nomQuiz">Nom du quiz <span>*</span></label>
                <input id="nomQuiz" type="text" value={nomQuiz} onChange={(e) => setNomQuiz(e.target.value)} placeholder="Ex : Évaluation finale - Développement Web" maxLength={150} required disabled={enregistrement} />
              </div>

              <div className={styles.field}>
                <label htmlFor="descriptionQuiz">Description</label>
                <textarea id="descriptionQuiz" value={descriptionQuiz} onChange={(e) => setDescriptionQuiz(e.target.value)} placeholder="Présentez brièvement cette évaluation..." rows={4} maxLength={255} disabled={enregistrement} />
                <small className={styles.characterCount}>{descriptionQuiz.length}/255 caractères</small>
                <button type="button" onClick={ameliorerDescriptionIA} disabled={enregistrement} className={styles.addAnswerButton}>
                  <Icon name="info" size={16} /> Améliorer la description avec Learning Pro AI
                </button>
              </div>

              <div className={styles.twoColumns}>
                <div className={styles.field}>
                  <label htmlFor="duree"><Icon name="clock" size={16} /> Durée (minutes) <span>*</span></label>
                  <input id="duree" type="number" min="1" value={duree} onChange={(e) => setDuree(e.target.value)} required disabled={enregistrement} />
                </div>
                <div className={styles.field}>
                  <label htmlFor="seuil"><Icon name="target" size={16} /> Seuil de réussite (%) <span>*</span></label>
                  <input id="seuil" type="number" min="0" max="100" value={seuilReussite} onChange={(e) => setSeuilReussite(e.target.value)} required disabled={enregistrement} />
                </div>
              </div>
            </section>

            {/* ===== LEARNING PRO AI ===== */}
            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <div className={styles.sectionNumber}>IA</div>
                <div>
                  <h2>Learning Pro AI - Assistant Formateur</h2>
                  <p>Ton assistant IA créé pour Learning Pro. Il génère, vérifie et améliore ton quiz.</p>
                </div>
                <button type="button" onClick={() => setAiOuvert(!aiOuvert)} className={styles.addAnswerButton}>{aiOuvert ? "Masquer" : "Afficher"}</button>
              </div>

              {aiOuvert && (
                <>
                  <div className={styles.informationBox}>
                    <Icon name="info" size={19} />
                    <p>Décris un sujet, choisis le nombre et la difficulté, puis génère. L&apos;IA propose des questions, <strong>toi tu valides</strong> avant d&apos;ajouter. Rien n&apos;est enregistré sans toi.</p>
                  </div>

                  <div className={styles.twoColumns}>
                    <div className={styles.field}>
                      <label>Sujet pour l&apos;IA</label>
                      <input type="text" value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} placeholder="Ex : JavaScript, Bases de données, HTML..." disabled={aiLoading} />
                      <small className={styles.fieldHint}>Si vide, l&apos;IA utilise le nom du quiz / la formation.</small>
                    </div>
                    <div className={styles.field}>
                      <label>Nombre de questions</label>
                      <select value={aiCount} onChange={(e) => setAiCount(e.target.value)} disabled={aiLoading}>
                        <option value="3">3 questions</option>
                        <option value="5">5 questions</option>
                        <option value="10">10 questions</option>
                      </select>
                    </div>
                  </div>

                  <div className={styles.twoColumns}>
                    <div className={styles.field}>
                      <label>Difficulté</label>
                      <select value={aiDifficulty} onChange={(e) => setAiDifficulty(e.target.value)} disabled={aiLoading}>
                        <option value="facile">Facile</option>
                        <option value="moyen">Moyen</option>
                        <option value="difficile">Difficile</option>
                      </select>
                    </div>
                    <div className={styles.field}>
                      <label>Type</label>
                      <select value={aiType} onChange={(e) => setAiType(e.target.value)} disabled={aiLoading}>
                        <option value="mixte">Mixte</option>
                        <option value="choix_multiple">Choix multiples</option>
                        <option value="vrai_faux">Vrai / Faux</option>
                      </select>
                    </div>
                  </div>

                  <button type="button" onClick={genererAvecIA} disabled={aiLoading} className={styles.submitButton}>
                    {aiLoading ? (
                      <span className={styles.loadingContent}><span className={styles.spinner} /> Learning Pro AI réfléchit...</span>
                    ) : (
                      <span className={styles.loadingContent}><Icon name="quiz" size={19} /> Générer avec Learning Pro AI</span>
                    )}
                  </button>

                  {aiQuestions.length > 0 && (
                    <div>
                      <div className={styles.answersHeader}>
                        <div><h4>Questions proposées par l&apos;IA</h4><p>Coche celles que tu veux garder.</p></div>
                        <span className={styles.answerCount}>{aiQuestions.filter((q) => q._selected).length} sélectionnée(s)</span>
                      </div>
                      <div className={styles.questionsList}>
                        {aiQuestions.map((q) => (
                          <article key={q._id} className={styles.questionCard}>
                            <label style={{ display: "flex", gap: 10, cursor: "pointer", alignItems: "flex-start" }}>
                              <input type="checkbox" checked={!!q._selected} onChange={() => toggleAiQuestion(q._id)} style={{ marginTop: 4 }} />
                              <span><strong>{q.enonce}</strong><br /><small>{q.typeQuestion === "vrai_faux" ? "Vrai / Faux" : "Choix multiples"} • {q.points} pt(s)</small></span>
                            </label>
                            <div className={styles.answersList}>
                              {q.reponses.map((r, i) => (
                                <div key={i} className={`${styles.answerRow} ${r.esCorrect ? styles.correctAnswer : ""}`}>
                                  <span className={styles.answerLetter}>{String.fromCharCode(65 + i)}</span>
                                  <span style={{ flex: 1 }}>{r.libelle}</span>
                                  {r.esCorrect && <span className={styles.correctLabel}>Correcte</span>}
                                </div>
                              ))}
                            </div>
                            {q.explication && <small className={styles.fieldHint}>{q.explication}</small>}
                          </article>
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
                        <button type="button" onClick={ajouterQuestionsIA} className={styles.addQuestionButton}>+ Ajouter la sélection au quiz</button>
                        <button type="button" onClick={() => setAiQuestions([])} className={styles.cancelButton}>Ignorer</button>
                      </div>
                    </div>
                  )}

                  <div style={{ marginTop: 20 }}>
                    <div className={styles.answersHeader}>
                      <div><h4>Discuter avec Learning Pro AI</h4><p>Ex : Génère 5 questions, Vérifie mon quiz, Donne-moi une idée</p></div>
                      <span className={styles.answerCount}>Assistant</span>
                    </div>
                    <div ref={chatRef} style={{ maxHeight: 200, overflowY: "auto", display: "flex", flexDirection: "column", gap: 8, marginTop: 10, padding: 4 }}>
                      {aiChat.map((m, i) => (
                        <div key={i} style={{ alignSelf: m.role === "ia" ? "flex-start" : "flex-end", background: m.role === "ia" ? "#e7f3ff" : "#1877f2", color: m.role === "ia" ? "#111" : "#fff", padding: "8px 12px", borderRadius: 12, maxWidth: "88%", fontSize: 14, lineHeight: 1.45 }}>{m.texte}</div>
                      ))}
                    </div>
                    <form onSubmit={envoyerMessageIA} style={{ display: "flex", gap: 8, marginTop: 10 }}>
                      <input value={aiMessage} onChange={(e) => setAiMessage(e.target.value)} placeholder="Ex : Génère 5 questions difficiles, Vérifie mon quiz..." style={{ flex: 1 }} />
                      <button type="submit" className={styles.addAnswerButton}>Envoyer</button>
                    </form>
                  </div>
                </>
              )}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <div className={styles.sectionNumber}>02</div>
                <div>
                  <h2>Questions et réponses</h2>
                  <p>Ajoutez des questions à choix multiples ou Vrai/Faux.</p>
                </div>
              </div>

              <div className={styles.informationBox}>
                <Icon name="info" size={19} />
                <p>Les questions à choix multiples permettent plusieurs bonnes réponses. Les questions Vrai/Faux proposent uniquement deux choix et une seule réponse correcte.</p>
              </div>

              <div className={styles.questionsList}>
                {questions.map((question, indexQuestion) => (
                  <article key={question.clientId} className={styles.questionCard}>
                    <div className={styles.questionHeader}>
                      <div className={styles.questionTitle}>
                        <span className={styles.questionNumber}>{String(indexQuestion + 1).padStart(2, "0")}</span>
                        <div>
                          <h3>Question {indexQuestion + 1}</h3>
                          <span>{question.typeQuestion === "vrai_faux" ? "2 propositions" : `${question.reponses.length} réponses`}</span>
                        </div>
                      </div>
                      <button type="button" className={styles.removeQuestion} onClick={() => supprimerQuestion(indexQuestion)} disabled={enregistrement || questions.length <= 1} title="Supprimer la question">
                        <Icon name="trash" size={17} />
                      </button>
                    </div>

                    <div className={styles.field}>
                      <label>Énoncé de la question <span>*</span></label>
                      <textarea value={question.enonce} onChange={(e) => modifierQuestion(indexQuestion, "enonce", e.target.value)} placeholder="Saisissez votre question..." rows={3} required disabled={enregistrement} />
                    </div>

                    <div className={styles.questionOptions}>
                      <div className={styles.field}>
                        <label>Type de question</label>
                        <select value={question.typeQuestion} onChange={(e) => changerTypeQuestion(indexQuestion, e.target.value)} disabled={enregistrement}>
                          <option value="choix_multiple">Choix multiples</option>
                          <option value="vrai_faux">Vrai/Faux</option>
                        </select>
                      </div>
                      <div className={styles.field}>
                        <label>Points attribués</label>
                        <input type="number" min="1" value={question.points} onChange={(e) => modifierQuestion(indexQuestion, "points", e.target.value)} disabled={enregistrement} />
                      </div>
                    </div>

                    <div className={styles.answersHeader}>
                      <div>
                        <h4>Propositions de réponses</h4>
                        <p>{question.typeQuestion === "vrai_faux" ? "Sélectionnez la seule proposition correcte." : "Cochez toutes les réponses correctes."}</p>
                      </div>
                      <span className={styles.answerCount}>{question.reponses.filter((reponse) => reponse.esCorrect).length} correcte(s)</span>
                    </div>

                    <div className={styles.answersList}>
                      {question.reponses.map((reponse, indexReponse) => (
                        <div key={reponse.clientId} className={`${styles.answerRow} ${reponse.esCorrect ? styles.correctAnswer : ""}`}>
                          <label className={styles.correctCheckbox} title="Marquer comme bonne réponse">
                            {question.typeQuestion === "vrai_faux" ? (
                              <input type="radio" name={`bonne-reponse-${question.clientId}`} checked={reponse.esCorrect} onChange={() => modifierReponse(indexQuestion, indexReponse, "esCorrect", true)} disabled={enregistrement} />
                            ) : (
                              <input type="checkbox" checked={reponse.esCorrect} onChange={(e) => modifierReponse(indexQuestion, indexReponse, "esCorrect", e.target.checked)} disabled={enregistrement} />
                            )}
                            <span className={styles.checkboxVisual}>{reponse.esCorrect && <Icon name="check" size={14} />}</span>
                          </label>
                          <span className={styles.answerLetter}>{question.typeQuestion === "vrai_faux" ? (indexReponse === 0 ? "V" : "F") : String.fromCharCode(65 + indexReponse)}</span>
                          <input type="text" value={reponse.libelle} onChange={(e) => modifierReponse(indexQuestion, indexReponse, "libelle", e.target.value)} placeholder={`Réponse ${indexReponse + 1}`} required disabled={enregistrement || question.typeQuestion === "vrai_faux"} className={styles.answerInput} />
                          {reponse.esCorrect && <span className={styles.correctLabel}>Correcte</span>}
                          {question.typeQuestion === "choix_multiple" && (
                            <button type="button" className={styles.removeAnswer} onClick={() => supprimerReponse(indexQuestion, indexReponse)} disabled={enregistrement || question.reponses.length <= 2} title="Supprimer cette réponse">
                              <Icon name="trash" size={16} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {question.typeQuestion === "choix_multiple" && (
                      <button type="button" className={styles.addAnswerButton} onClick={() => ajouterReponse(indexQuestion)} disabled={enregistrement}>
                        <Icon name="plus" size={17} /> Ajouter une réponse
                      </button>
                    )}
                  </article>
                ))}
              </div>

              <button type="button" className={styles.addQuestionButton} onClick={ajouterQuestion} disabled={enregistrement}>
                <Icon name="plus" size={19} /> Ajouter une question
              </button>
            </section>

            <div className={styles.formActions}>
              <Link href="/dashboard/formateur/quiz" className={styles.cancelButton}>Annuler</Link>
              <button type="submit" className={styles.submitButton} disabled={enregistrement || chargement}>
                {enregistrement ? (
                  <span className={styles.loadingContent}><span className={styles.spinner} /> Enregistrement...</span>
                ) : (
                  <span className={styles.loadingContent}><Icon name="check" size={19} /> Enregistrer le quiz final</span>
                )}
              </button>
            </div>
          </form>

          <aside className={styles.sidebar}>
            <div className={styles.summaryCard}>
              <div className={styles.summaryHeading}><Icon name="quiz" size={21} /><h3>Résumé du quiz</h3></div>
              <div className={styles.summaryName}>{nomQuiz.trim() || "Nouveau quiz final"}</div>
              <div className={styles.summaryFormation}>
                <Icon name="book" size={16} />
                <span>{formationSelectionnee ? formationSelectionnee.titre || formationSelectionnee.titreFormation : "Aucune formation sélectionnée"}</span>
              </div>
              <div className={styles.summaryDivider} />
              <div className={styles.summaryItem}><span>Questions</span><strong>{nombreQuestions}</strong></div>
              <div className={styles.summaryItem}><span>Réponses</span><strong>{nombreReponses}</strong></div>
              <div className={styles.summaryItem}><span>Bonnes réponses</span><strong>{nombreBonnesReponses}</strong></div>
              <div className={styles.summaryItem}><span>Durée</span><strong>{duree || 0} min</strong></div>
              <div className={styles.summaryItem}><span>Seuil de réussite</span><strong>{seuilReussite || 0}%</strong></div>
            </div>

            <div className={styles.helpCard}>
              <div className={styles.helpIcon}><Icon name="info" size={21} /></div>
              <h3>Conseil</h3>
              <p>Préparez des questions claires et des propositions pertinentes. Pour les questions Vrai/Faux, vérifiez soigneusement la réponse sélectionnée.</p>
            </div>

            <div className={styles.helpCard}>
              <div className={styles.helpIcon}><Icon name="info" size={21} /></div>
              <h3>Learning Pro AI</h3>
              <p>Utilise l&apos;IA pour générer un premier brouillon, puis modifie les questions. Tu restes le validateur final.</p>
            </div>

            <div className={styles.finalBadge}>
              <Icon name="target" size={19} />
              <div><strong>Évaluation finale</strong><span>Disponible à la fin de la formation</span></div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}