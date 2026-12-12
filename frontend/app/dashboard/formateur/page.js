"use client";

import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  FileText,
  CheckCircle2,
  Trophy,
  GraduationCap,
  ArrowRight,
  User,
  Mail,
  LogOut,
  Camera,
  X,
  Plus,
  Clock,
  Eye,
  Award,
  Search,
  Bell,
  ShieldAlert,
  Users,
  Send,
  AlertTriangle,
  Settings,
  Sun,
  Moon,
  Globe,
  RotateCcw,
} from "lucide-react";
import styles from "./formateur.module.css";
import paramStyles from "./parametre.module.css";
import {
  usePlatformPreferences,
  appliquerPreferencesDocument,
} from "../platformPreferences";

/* Icône « Assistant IA » : bulle de discussion + étincelles */
function IconeIA({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 4.5h10A3.5 3.5 0 0 1 18.5 8v5a3.5 3.5 0 0 1-3.5 3.5h-4.1l-3.5 3a.6.6 0 0 1-1-.46V16.5H5A3.5 3.5 0 0 1 1.5 13V8A3.5 3.5 0 0 1 5 4.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M10 7.4l.95 2.25 2.25.95-2.25.95L10 13.8l-.95-2.25-2.25-.95 2.25-.95L10 7.4Z"
        fill="currentColor"
      />
      <path
        d="M20.2 1.4l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

const TRADUCTIONS_FORMATEUR = {
  fr: {
    espaceFormateur: "Espace Formateur",
    dashboard: "Tableau de bord",
    menu: "Menu",
    navDashboard: "Tableau de bord",
    navFormations: "Mes formations",
    navModules: "Modules",
    navQuiz: "Quiz",
    navTentatives: "Suivi apprenants",
    navCertificats: "Certificats",
    navProfil: "Mon profil",
    navSettings: "Paramètres",
    logout: "Déconnexion",
    trainerRole: "Formateur",
    overview: "Vue d'ensemble",
    overviewDesc:
      "Créez et gérez vos formations, modules, quiz et validez les certificats de vos apprenants.",
    newCourse: "+ Nouvelle formation",
    aiAssistant: "Assistant IA",
    searchPlaceholder: "Rechercher une formation...",
    notifications: "Notifications",
    noNotifs: "Aucune notification pour le moment.",
    seeProfile: "Voir mon profil",
    settingsTitle: "Paramètres",
    settingsSubtitle: "Thème, langue et préférences de l'espace formateur.",
    appearanceTitle: "Thème / Mode",
    lightMode: "Mode clair (Light)",
    darkMode: "Mode sombre (Dark)",
    languageTitle: "Langue (toute la plateforme)",
    french: "Français (FR)",
    english: "English (EN)",
    otherSettingsTitle: "Autres préférences",
    pollingLabel: "Actualisation automatique",
    pollingOff: "Désactivée",
    showNotifBadgeLabel: "Afficher le badge de notifications",
    confirmActionLabel: "Confirmer avant une action importante",
    resetDefaults: "Réinitialiser",
    close: "Fermer",
    greetingAI: "Bonjour, comment je peux vous aider ? Formation, module ou quiz ?",
    send: "Envoyer",
    placeholderAI: "Demandez une formation, un module, un quiz...",
    createCourseTitle: "Nouvelle formation",
    fieldTitle: "Titre *",
    fieldDesc: "Description",
    fieldStartDate: "Date de début *",
    fieldEndDate: "Date de fin",
    cancel: "Annuler",
    create: "Créer",
    creating: "Création...",
    statFormations: "Formations",
    statModules: "Modules",
    statActiveCourses: "Formations actives",
    statLearnersOnline: "Apprenants en ligne",
    statCertsPending: "Certificats en attente",
    statCertsValidated: "Certificats validés",
    myCourses: "Mes formations",
    noCourseFound: "Aucune formation trouvée.",
    active: "Active",
    inactive: "Inactive",
    delete: "Supprimer",
    confirmDeleteCourse: "Voulez-vous vraiment supprimer cette formation ?",
    courseCreatedSuccess: "Formation créée avec succès.",
    courseDeletedSuccess: "Formation supprimée avec succès.",
    sessionExpired: "Votre session a expiré.",
    serverError: "Impossible de contacter le serveur. Vérifiez le backend.",
  },
  en: {
    espaceFormateur: "Trainer Space",
    dashboard: "Dashboard",
    menu: "Menu",
    navDashboard: "Dashboard",
    navFormations: "My courses",
    navModules: "Modules",
    navQuiz: "Quizzes",
    navTentatives: "Learner tracking",
    navCertificats: "Certificates",
    navProfil: "My profile",
    navSettings: "Settings",
    logout: "Log out",
    trainerRole: "Trainer",
    overview: "Overview",
    overviewDesc:
      "Create and manage your courses, modules, quizzes, and approve learner certificates.",
    newCourse: "+ New course",
    aiAssistant: "AI Assistant",
    searchPlaceholder: "Search a course...",
    notifications: "Notifications",
    noNotifs: "No notifications yet.",
    seeProfile: "View my profile",
    settingsTitle: "Settings",
    settingsSubtitle: "Theme, language, and trainer workspace preferences.",
    appearanceTitle: "Theme / Mode",
    lightMode: "Light mode",
    darkMode: "Dark mode",
    languageTitle: "Language (entire platform)",
    french: "Français (FR)",
    english: "English (EN)",
    otherSettingsTitle: "Other preferences",
    pollingLabel: "Auto-refresh interval",
    pollingOff: "Disabled",
    showNotifBadgeLabel: "Show notification badge",
    confirmActionLabel: "Confirm before important actions",
    resetDefaults: "Reset",
    close: "Close",
    greetingAI: "Hello, how can I help you? Course, module, or quiz?",
    send: "Send",
    placeholderAI: "Ask for a course, module, quiz...",
    createCourseTitle: "New course",
    fieldTitle: "Title *",
    fieldDesc: "Description",
    fieldStartDate: "Start date *",
    fieldEndDate: "End date",
    cancel: "Cancel",
    create: "Create",
    creating: "Creating...",
    statFormations: "Courses",
    statModules: "Modules",
    statActiveCourses: "Active courses",
    statLearnersOnline: "Learners online",
    statCertsPending: "Pending certificates",
    statCertsValidated: "Approved certificates",
    myCourses: "My courses",
    noCourseFound: "No course found.",
    active: "Active",
    inactive: "Inactive",
    delete: "Delete",
    confirmDeleteCourse: "Do you really want to delete this course?",
    courseCreatedSuccess: "Course created successfully.",
    courseDeletedSuccess: "Course deleted successfully.",
    sessionExpired: "Your session has expired.",
    serverError: "Unable to reach the server. Check the backend.",
  },
};

function obtenirBaseApi() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const nettoye = String(base).replace(/\/$/, "");
  if (nettoye.endsWith("/api")) return `${nettoye}/formateur`;
  return `${nettoye}/api/formateur`;
}
const API = obtenirBaseApi();

function obtenirBaseAi() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const nettoye = String(base).replace(/\/$/, "");
  if (nettoye.endsWith("/api")) return nettoye;
  return `${nettoye}/api`;
}
const API_AI = obtenirBaseAi();

const INTERVALLE_TENTATIVES = 5000;
const DELAI_HORS_LIGNE = 30000;

const formationInitiale = { titre: "", description: "", dateDebut: "", dateFin: "" };

class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

function obtenirToken() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("token") || localStorage.getItem("token");
}

async function apiRequest(endpoint, options = {}) {
  const token = obtenirToken();
  if (!token) throw new ApiError("Votre session a expiré.", 401);
  let response;
  try {
    response = await fetch(`${API}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("Impossible de contacter le serveur. Vérifiez le backend.");
  }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 || response.status === 403) {
    throw new ApiError(data.message || "Accès refusé. Veuillez vous reconnecter.", response.status);
  }
  if (!response.ok) throw new ApiError(data.message || "Une erreur est survenue.", response.status);
  return data;
}

async function apiAi(endpoint, body) {
  const token = obtenirToken();
  if (!token) throw new ApiError("Votre session a expiré.", 401);
  let res;
  try {
    res = await fetch(`${API_AI}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Impossible de contacter le serveur. Vérifiez le backend.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.message || "Erreur IA", res.status);
  return data;
}

function extraireListe(data, propriete) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[propriete])) return data[propriete];
  return [];
}

async function recupererDonnees(signal) {
  const [formationsData, modulesData] = await Promise.all([
    apiRequest("/formations", { signal }),
    apiRequest("/modules", { signal }),
  ]);
  return {
    formations: extraireListe(formationsData, "formations"),
    modules: extraireListe(modulesData, "modules"),
  };
}

function obtenirUtilisateurDepuisToken() {
  try {
    const token = obtenirToken();
    if (!token) return null;
    const partie = token.split(".")[1];
    if (!partie) return null;
    const base64 = partie.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(
      decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)
          .join("")
      )
    );
  } catch {
    return null;
  }
}

function normaliserUtilisateur(brut) {
  if (!brut) return null;
  const u = brut.utilisateur || brut.formateur || brut.user || brut.data || brut;
  if (!u || typeof u !== "object") return null;
  const prenom = u.prenom || u.firstName || "";
  const nom = u.nom || u.lastName || u.name || "";
  const nomCompletBrut = u.nomComplet || u.nom_complet || u.fullName || u.displayName || "";
  let nomComplet = "";
  if (nomCompletBrut?.trim()) nomComplet = nomCompletBrut.trim();
  else if (prenom || nom) nomComplet = `${prenom} ${nom}`.trim();
  return {
    ...u,
    prenom,
    nom,
    nomComplet,
    email: u.email || u.mail || "",
    photo: u.photo || u.photoProfil || u.picture || u.avatar || "",
    picture: u.photo || u.photoProfil || u.picture || u.avatar || "",
    username: u.username || u.pseudo || "",
    role: u.role || "formateur",
  };
}

async function recupererProfilFormateur(signal) {
  for (const ep of ["/profil", "/me", "/profile"]) {
    try {
      const data = await apiRequest(ep, { signal });
      const n = normaliserUtilisateur(data);
      if (n && (n.nomComplet || n.email)) return n;
    } catch (e) {
      if (e?.status === 401 || e?.status === 403) throw e;
      continue;
    }
  }
  try {
    const sauve = localStorage.getItem("utilisateur") || localStorage.getItem("user");
    if (sauve) {
      const n = normaliserUtilisateur(JSON.parse(sauve));
      if (n && (n.nomComplet || n.email)) return n;
    }
  } catch {}
  return normaliserUtilisateur(obtenirUtilisateurDepuisToken());
}

function formaterDate(date, lang = "fr") {
  if (!date) return lang === "en" ? "Not set" : "Non définie";
  const v = String(date).slice(0, 10);
  const r = new Date(`${v}T00:00:00`);
  return Number.isNaN(r.getTime()) ? v : r.toLocaleDateString(lang === "en" ? "en-US" : "fr-FR");
}

function estActif(formation) {
  if (!formation) return false;
  const v = formation.actif;
  if (v === false || v === 0 || v === "0" || v === "false") return false;
  return formation.statut !== "inactif" && formation.etat !== "desactive";
}

function obtenirEtatTentative(t) {
  if (t.statut === "terminee") return "terminee";
  if (typeof t.enLigneReel === "boolean") return t.enLigneReel ? "en_ligne" : "hors_ligne";
  const d = t.derniereActivite ? new Date(t.derniereActivite).getTime() : 0;
  return t.estEnLigne && Date.now() - d <= DELAI_HORS_LIGNE ? "en_ligne" : "hors_ligne";
}

function obtenirNomApprenant(t) {
  const a = t.apprenant || t.utilisateur || {};
  return t.nomApprenant || [a.prenom, a.nom].filter(Boolean).join(" ") || `Apprenant #${t.idApprenant ?? "?"}`;
}

function obtenirNomApprenantInscription(ins) {
  const a = ins.apprenant || ins.utilisateur || ins.Apprenant || ins.Utilisateur || {};
  return (
    ins.nomApprenant ||
    [a.prenom, a.nom].filter(Boolean).join(" ") ||
    ins.nomComplet ||
    `Apprenant #${ins.idApprenant ?? ins.idUtilisateur ?? "?"}`
  );
}

function obtenirTitreFormationInscription(ins, formations) {
  if (ins.titreFormation) return ins.titreFormation;
  if (ins.formation?.titre) return ins.formation.titre;
  const f = formations.find(
    (x) => String(x.numFormation) === String(ins.numFormation ?? ins.formation?.numFormation)
  );
  return f?.titre || `Formation #${ins.numFormation ?? "?"}`;
}

function normaliserTexte(v) {
  return String(v || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[\s_-]+/g, "");
}

function obtenirResultatTentative(t) {
  return t.resultat || t.evaluation?.resultat || t.Evaluation?.resultat || "";
}
function obtenirScore(t) {
  return t.score ?? t.note ?? t.scoreFinal ?? t.evaluation?.score ?? null;
}
function obtenirStatutCertificat(t) {
  return (
    t.statutCertificat ||
    t.certificat?.statutCertificat ||
    t.Certificat?.statutCertificat ||
    t.certificat?.statut ||
    ""
  );
}
function tentativeReussie(t) {
  const r = normaliserTexte(obtenirResultatTentative(t));
  if (["reussi", "reussie", "success", "passed"].includes(r)) return true;
  if (["echoue", "echouee", "failed", "fail"].includes(r)) return false;
  const score = obtenirScore(t);
  const seuil = t.seuilReussite ?? t.quiz?.seuilReussite;
  if (score != null && seuil != null) return Number(score) >= Number(seuil);
  return false;
}

function formaterBadgeNotifications(nombre) {
  if (nombre <= 0) return "";
  if (nombre > 15) return "15+";
  return String(nombre);
}

function lireNotificationsVues() {
  try {
    return JSON.parse(localStorage.getItem("notificationsVuesFormateur") || "[]");
  } catch {
    return [];
  }
}

function normaliserModulesIA(formationIA) {
  const brut =
    formationIA?.modules || formationIA?.Modules || formationIA?.chapitres || formationIA?.lessons || [];
  if (!Array.isArray(brut)) return [];
  return brut.map((m, i) => {
    let contenuObj = m.contenu;
    if (typeof contenuObj === "string") {
      try {
        contenuObj = JSON.parse(contenuObj);
      } catch {
        contenuObj = { type: "texte", texte: contenuObj, blocs: [] };
      }
    }
    if (Array.isArray(contenuObj)) contenuObj = { type: "texte", texte: "", blocs: [], contenus: contenuObj };
    if (!contenuObj || typeof contenuObj !== "object") contenuObj = { type: "texte", texte: "", blocs: [] };

    const ressourcesBrutes =
      Array.isArray(contenuObj.contenus) && contenuObj.contenus.length
        ? contenuObj.contenus
        : m.contenus || m.resources || m.ressources || m.liens || [];
    const ressources = (Array.isArray(ressourcesBrutes) ? ressourcesBrutes : [])
      .map((c) => ({
        type: c.type || c.categorie || "url",
        titre: String(c.titre || c.nom || "").slice(0, 100),
        description: String(c.description || "").slice(0, 250),
        url: c.url || c.lienSuggere || c.lien || "",
      }))
      .filter((c) => c.url);

    const titreModule = String(
      m.titreModule || m.titre || m.nomModule || m.nom || `Module ${i + 1}`
    ).slice(0, 150);
    const descriptionModule = String(m.descriptionModule || m.description || m.resume || "").slice(0, 250);
    const ordre = Number(m.ordre ?? m.ordreModule ?? i + 1) || i + 1;

    return {
      titreModule,
      descriptionModule,
      ordre,
      contenu: {
        type: "texte",
        texte: String(contenuObj.texte || ""),
        blocs: Array.isArray(contenuObj.blocs) ? contenuObj.blocs : [],
        contenus: ressources,
        quizFin: Array.isArray(contenuObj.quizFin) ? contenuObj.quizFin : [],
      },
      titre: titreModule.slice(0, 100),
      description: descriptionModule,
      ordreModule: ordre,
      contenus: ressources,
    };
  });
}

export default function FormateurDashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    prefs,
    lang,
    estSombre,
    mettreAJourPreference,
    reinitialiserPreferences,
  } = usePlatformPreferences();
  const t = TRADUCTIONS_FORMATEUR[lang] || TRADUCTIONS_FORMATEUR.fr;

  const [modalParametres, setModalParametres] = useState(false);

  const estActifLien = (href) => (pathname === href ? styles.active : "");
  const [formations, setFormations] = useState([]);
  const [modules, setModules] = useState([]);
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  const [afficherFormFormation, setAfficherFormFormation] = useState(false);
  const [formationEnCours, setFormationEnCours] = useState(formationInitiale);
  const [creationFormation, setCreationFormation] = useState(false);
  const [recherche, setRecherche] = useState("");
  const [tentatives, setTentatives] = useState([]);
  const [inscriptions, setInscriptions] = useState([]);
  const [showProfil, setShowProfil] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsVues, setNotificationsVues] = useState(() => {
    if (typeof window === "undefined") return [];
    return lireNotificationsVues();
  });
  const [photoProfil, setPhotoProfil] = useState(() =>
    typeof window === "undefined" ? "" : localStorage.getItem("photoProfilFormateur") || ""
  );
  const fileRef = useRef(null);
  const notifRef = useRef(null);

  // ===== CHATBOT IA =====
  const [chatOuvert, setChatOuvert] = useState(false);
  const [messages, setMessages] = useState([
    { role: "ia", texte: TRADUCTIONS_FORMATEUR.fr.greetingAI },
  ]);
  const [message, setMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [derniereFormationIA, setDerniereFormationIA] = useState(null);
  const [dernierModuleIA, setDernierModuleIA] = useState(null);
  const [dernierQuizIA, setDernierQuizIA] = useState(null);
  const [creationIA, setCreationIA] = useState(false);
  const [progressionIA, setProgressionIA] = useState("");
  const [formationCibleIA, setFormationCibleIA] = useState("");
  const [dernierQuizFinalIA, setDernierQuizFinalIA] = useState(null);
  const [enregistrementIA, setEnregistrementIA] = useState(false);
  const [quizFinalAuto, setQuizFinalAuto] = useState(true);
  const [nbQuestionsFinal, setNbQuestionsFinal] = useState(10);
  const [difficulteFinal, setDifficulteFinal] = useState("mixte");
  const chatFinRef = useRef(null);

  useEffect(() => {
    appliquerPreferencesDocument(prefs);
  }, [prefs]);

  useEffect(() => {
    chatFinRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOuvert]);

  const afficherMessage = useCallback((msg, type = "succes") => {
    if (type === "erreur") {
      setErreur(msg);
      setSucces("");
    } else {
      setSucces(msg);
      setErreur("");
    }
  }, []);

  async function envoyerMessageChat(e) {
    e?.preventDefault();
    if (!message.trim() || chatLoading) return;
    const texte = message.trim();
    setMessage("");
    setMessages((p) => [...p, { role: "moi", texte }]);
    setChatLoading(true);
    try {
      const token = obtenirToken();
      const res = await fetch(`${API_AI}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          message: texte,
          numFormation: formationCibleIA ? Number(formationCibleIA) : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Erreur IA");
      setMessages((p) => [...p, { role: "ia", texte: data.reponse || "Pas de réponse" }]);
      if (data.action === "creer_formation" && data.formation) setDerniereFormationIA(data.formation);
      if (data.action === "creer_module" && data.module) setDernierModuleIA(data.module);
      if (data.action === "generer_quiz" && data.questions) setDernierQuizIA(data.questions);
      if (data.action === "quiz_final" && data.quizFinal) setDernierQuizFinalIA(data.quizFinal);
    } catch (err) {
      setMessages((p) => [...p, { role: "ia", texte: "Erreur : " + err.message }]);
    } finally {
      setChatLoading(false);
    }
  }

  async function creerUnModuleIA(moduleIA, numFormation) {
    const titreModule = String(moduleIA.titreModule || moduleIA.titre || "").slice(0, 150);
    const descriptionModule = String(moduleIA.descriptionModule || moduleIA.description || "").slice(0, 250);
    const ordre = Number(moduleIA.ordre || moduleIA.ordreModule || 1) || 1;
    const moduleNormalise =
      moduleIA.contenu && typeof moduleIA.contenu === "object" && !Array.isArray(moduleIA.contenu)
        ? moduleIA
        : normaliserModulesIA({ modules: [moduleIA] })[0];

    const payload = {
      titreModule,
      descriptionModule,
      ordre,
      numFormation: Number(numFormation),
      contenu: moduleNormalise.contenu,
    };
    return await apiRequest("/modules", { method: "POST", body: JSON.stringify(payload) });
  }

  const chargerDashboard = useCallback(async () => {
    try {
      const d = await recupererDonnees();
      setFormations(d.formations);
      setModules(d.modules);
      setErreur("");
      return true;
    } catch (error) {
      setErreur(error.message || "Impossible de charger le tableau de bord.");
      if (error.status === 401 || error.status === 403) router.replace("/connexion");
      return false;
    }
  }, [router]);

  async function utiliserFormationIA() {
    if (!derniereFormationIA || creationIA) return;
    setCreationIA(true);
    setProgressionIA("Création de la formation...");
    try {
      const dateDebut = derniereFormationIA.dateDebut || new Date().toISOString().slice(0, 10);
      const res = await apiRequest("/formations", {
        method: "POST",
        body: JSON.stringify({
          titre: String(derniereFormationIA.titre || "").slice(0, 100),
          description: String(derniereFormationIA.description || "").slice(0, 250),
          dateDebut,
          dateFin: derniereFormationIA.dateFin || null,
        }),
      });
      const created = res.formation || res.data || res;
      const numFormation =
        created?.numFormation ?? created?.idFormation ?? created?.id ?? created?.num_formation;
      if (!numFormation) {
        throw new Error("Formation créée mais numFormation introuvable dans la réponse du backend.");
      }

      const modulesIA = normaliserModulesIA(derniereFormationIA);
      if (modulesIA.length === 0) {
        afficherMessage("Formation créée, mais l'IA n'a proposé aucun module.", "erreur");
        setCreationIA(false);
        setProgressionIA("");
        return;
      }

      let crees = 0;
      const echecs = [];
      for (let i = 0; i < modulesIA.length; i++) {
        setProgressionIA(`Création du module ${i + 1}/${modulesIA.length} : ${modulesIA[i].titreModule}...`);
        try {
          await creerUnModuleIA(modulesIA[i], numFormation);
          crees++;
        } catch (err) {
          echecs.push(`${modulesIA[i].titreModule} → ${err.message}`);
        }
      }

      let infoQuizFinal = "";
      let erreurQuizFinal = "";
      if (quizFinalAuto && crees > 0) {
        setProgressionIA("Génération du quiz final (certificat)...");
        try {
          const dq = await apiAi("/ai/quiz-final", {
            numFormation: Number(numFormation),
            nombreQuestions: Number(nbQuestionsFinal) || 10,
            difficulte: difficulteFinal,
          });
          infoQuizFinal = ` Quiz final créé (${dq.questions?.length ?? nbQuestionsFinal} questions).`;
        } catch (err) {
          erreurQuizFinal = err.message;
        }
      }

      await chargerDashboard();
      setDerniereFormationIA(null);
      setChatOuvert(false);
      setProgressionIA("");

      if (echecs.length > 0) {
        afficherMessage(
          `Formation créée, mais ${echecs.length} module(s) non créé(s) : ${echecs.join(" | ")}${infoQuizFinal}${
            erreurQuizFinal ? ` Quiz final non créé : ${erreurQuizFinal}` : ""
          }`,
          "erreur"
        );
      } else if (erreurQuizFinal) {
        afficherMessage(
          `Formation créée avec ${crees} module(s), mais le quiz final n'a pas pu être créé : ${erreurQuizFinal}`,
          "erreur"
        );
      } else {
        afficherMessage(`Formation créée avec ${crees} module(s).${infoQuizFinal}`);
      }
    } catch (err) {
      afficherMessage("Impossible de créer la formation de l'IA : " + err.message, "erreur");
    } finally {
      setCreationIA(false);
      setProgressionIA("");
    }
  }

  function utiliserModuleIA() {
    if (!dernierModuleIA) return;
    const normalise = normaliserModulesIA({ modules: [dernierModuleIA] })[0] || dernierModuleIA;
    localStorage.setItem("moduleIA", JSON.stringify(normalise));
    router.push("/dashboard/formateur/modules/creer?ia=1");
  }

  function utiliserQuizIA() {
    if (!dernierQuizIA) return;
    localStorage.setItem("quizIA", JSON.stringify(dernierQuizIA));
    router.push("/dashboard/formateur/quiz/creer?ia=1");
  }

  const obtenirModules = useCallback(
    (numFormation) =>
      modules
        .filter((m) => String(m.numFormation) === String(numFormation))
        .sort((a, b) => Number(a.ordre || 0) - Number(b.ordre || 0)),
    [modules]
  );

  async function ajouterModuleIAALaFormation() {
    if (!dernierModuleIA || creationIA) return;
    if (!formationCibleIA) {
      afficherMessage("Choisis d'abord la formation concernée dans la liste du chat.", "erreur");
      return;
    }
    const formation = formations.find((f) => String(f.numFormation) === String(formationCibleIA));
    if (formation && !estActif(formation)) {
      afficherMessage(
        `La formation "${formation.titre}" a été désactivée par l'administrateur. Vous ne pouvez pas lui ajouter de module.`,
        "erreur"
      );
      return;
    }
    setCreationIA(true);
    setProgressionIA("Ajout du module à la formation...");
    try {
      const existants = obtenirModules(formationCibleIA);
      const ordre = existants.reduce((max, m) => Math.max(max, Number(m.ordre) || 0), 0) + 1;
      const normalise = normaliserModulesIA({ modules: [dernierModuleIA] })[0];
      await creerUnModuleIA({ ...normalise, ordre }, formationCibleIA);
      await chargerDashboard();
      setDernierModuleIA(null);
      setChatOuvert(false);
      afficherMessage(
        `Module « ${normalise.titreModule} » ajouté à la formation « ${formation?.titre || `#${formationCibleIA}`} ».`
      );
    } catch (err) {
      afficherMessage("Impossible d'ajouter le module : " + err.message, "erreur");
    } finally {
      setCreationIA(false);
      setProgressionIA("");
    }
  }

  async function enregistrerQuizFinalIA() {
    if (!dernierQuizFinalIA || enregistrementIA) return;
    setEnregistrementIA(true);
    try {
      const d = dernierQuizFinalIA;
      await apiAi("/ai/quiz-final", {
        numFormation: d.numFormation,
        quiz: d.quiz,
        questions: d.questions,
      });
      setDernierQuizFinalIA(null);
      setChatOuvert(false);
      afficherMessage("Quiz final enregistré : l'évaluation de la formation est prête pour le certificat.");
    } catch (err) {
      afficherMessage("Impossible d'enregistrer le quiz final : " + err.message, "erreur");
    } finally {
      setEnregistrementIA(false);
    }
  }

  const changerPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoProfil(reader.result);
      localStorage.setItem("photoProfilFormateur", reader.result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    const controller = new AbortController();
    if (!obtenirToken()) {
      router.replace("/connexion");
      return () => controller.abort();
    }
    Promise.all([recupererProfilFormateur(controller.signal), recupererDonnees(controller.signal)])
      .then(([profil, donnees]) => {
        if (controller.signal.aborted) return;
        setUtilisateur(profil);
        setFormations(donnees.formations);
        setModules(donnees.modules);
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setErreur(error.message || "Impossible de charger le tableau de bord.");
        if (error.status === 401 || error.status === 403) router.replace("/connexion");
      })
      .finally(() => {
        if (!controller.signal.aborted) setChargement(false);
      });
    return () => controller.abort();
  }, [router]);

  const intervalleMs = Number(prefs.intervallePolling) || INTERVALLE_TENTATIVES;

  useEffect(() => {
    if (!obtenirToken() || intervalleMs <= 0) return;
    const controller = new AbortController();
    const charger = () =>
      apiRequest("/tentatives", { signal: controller.signal })
        .then((data) => {
          if (!controller.signal.aborted) setTentatives(extraireListe(data, "tentatives"));
        })
        .catch(() => {});
    charger();
    const intervalle = setInterval(charger, intervalleMs);
    return () => {
      clearInterval(intervalle);
      controller.abort();
    };
  }, [intervalleMs]);

  useEffect(() => {
    if (!obtenirToken() || intervalleMs <= 0) return;
    const controller = new AbortController();
    const charger = () =>
      apiRequest("/inscriptions", { signal: controller.signal })
        .then((data) => {
          if (!controller.signal.aborted) setInscriptions(extraireListe(data, "inscriptions"));
        })
        .catch(() => {
          if (!controller.signal.aborted) setInscriptions([]);
        });
    charger();
    const intervalle = setInterval(charger, intervalleMs);
    return () => {
      clearInterval(intervalle);
      controller.abort();
    };
  }, [intervalleMs]);

  useEffect(() => {
    if (!showNotifications) return;
    const fermer = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
    };
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [showNotifications]);

  const formationsFiltrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) return formations;
    return formations.filter((f) =>
      `${f.titre || ""} ${f.description || ""}`.toLowerCase().includes(terme)
    );
  }, [formations, recherche]);

  const nomComplet =
    utilisateur?.nomComplet ||
    `${utilisateur?.prenom || ""} ${utilisateur?.nom || ""}`.trim() ||
    utilisateur?.username ||
    t.trainerRole;
  const emailFormateur = utilisateur?.email || "";
  const initiale = String(nomComplet || "F").charAt(0).toUpperCase();
  const photoAffichee = photoProfil || utilisateur?.photo || "";

  const nombreEnLigne = tentatives.filter((x) => obtenirEtatTentative(x) === "en_ligne").length;
  const tentativesTerminees = tentatives.filter((x) => normaliserTexte(x.statut) === "terminee");
  const tentativesReussies = tentativesTerminees.filter(tentativeReussie);
  const certificatsEnAttente = tentativesReussies.filter((x) =>
    ["enattente", "pending", "nonvalide", "nonattribue", ""].includes(
      normaliserTexte(obtenirStatutCertificat(x))
    )
  );
  const certificatsValides = tentativesReussies.filter((x) =>
    ["validee", "valide", "approved", "approuve"].includes(
      normaliserTexte(obtenirStatutCertificat(x))
    )
  );

  const notifications = useMemo(() => {
    const liste = [];
    formations
      .filter((f) => !estActif(f))
      .forEach((f) => {
        liste.push({
          id: `desactivee-${f.numFormation}`,
          type: "desactivee",
          titre:
            lang === "en"
              ? `Your course "${f.titre}" was disabled`
              : `Votre formation "${f.titre}" a été désactivée`,
          texte:
            lang === "en"
              ? "Disabled by the administrator. You can no longer edit, delete, or manage its final quiz."
              : "Désactivée par l'administrateur. Vous ne pouvez plus la modifier, la supprimer ou gérer son quiz final.",
          lien: "/dashboard/formateur/formations",
          lienTexte: lang === "en" ? "View my courses →" : "Voir mes formations →",
        });
      });
    inscriptions.forEach((ins) => {
      const idStable =
        ins.idInscription ??
        ins.id ??
        `${ins.numFormation ?? ins.formation?.numFormation}-${
          ins.idApprenant ?? ins.idUtilisateur ?? ins.apprenant?.idUtilisateur
        }`;
      liste.push({
        id: `inscription-${idStable}`,
        type: "inscription",
        titre:
          lang === "en"
            ? `${obtenirNomApprenantInscription(ins)} enrolled in your course`
            : `${obtenirNomApprenantInscription(ins)} a suivi votre formation`,
        texte:
          lang === "en"
            ? `New learner enrolled in "${obtenirTitreFormationInscription(ins, formations)}".`
            : `Nouvel apprenant inscrit à "${obtenirTitreFormationInscription(ins, formations)}".`,
        lien: "/dashboard/formateur/tentatives",
        lienTexte: lang === "en" ? "View learners →" : "Voir les apprenants →",
      });
    });
    certificatsEnAttente.slice(0, 5).forEach((item) => {
      liste.push({
        id: `certificat-${item.idTentative}`,
        type: "certificat",
        titre:
          lang === "en"
            ? `${obtenirNomApprenant(item)} passed the quiz`
            : `${obtenirNomApprenant(item)} a réussi son quiz`,
        texte:
          lang === "en"
            ? "Waiting for your approval for their certificate."
            : "En attente de votre validation pour son certificat.",
        lien: "/dashboard/formateur/certificats",
        lienTexte: lang === "en" ? "Approve certificate →" : "Valider le certificat →",
      });
    });
    return liste;
  }, [formations, inscriptions, certificatsEnAttente, lang]);

  const notificationsNonVues = notifications.filter((n) => !notificationsVues.includes(n.id));
  const badgeNotifications = prefs.afficherBadgeNotifs
    ? formaterBadgeNotifications(notificationsNonVues.length)
    : "";

  const marquerNotificationsVues = () => {
    if (notifications.length === 0) return;
    setNotificationsVues((prev) => {
      const fusion = Array.from(new Set([...prev, ...notifications.map((n) => n.id)]));
      try {
        localStorage.setItem("notificationsVuesFormateur", JSON.stringify(fusion));
      } catch {}
      return fusion;
    });
  };

  const basculerNotifications = () => {
    if (!showNotifications) {
      setShowNotifications(true);
      marquerNotificationsVues();
    } else {
      setShowNotifications(false);
    }
  };

  const ouvrirFormulaireFormation = () => {
    setFormationEnCours({ ...formationInitiale });
    setAfficherFormFormation(true);
    setErreur("");
    setSucces("");
  };

  const creerFormation = async (event) => {
    event.preventDefault();
    if (!formationEnCours.titre.trim()) {
      return afficherMessage(
        lang === "en" ? "Course title is required." : "Le titre de la formation est obligatoire.",
        "erreur"
      );
    }
    if (!formationEnCours.dateDebut) {
      return afficherMessage(
        lang === "en" ? "Start date is required." : "La date de début est obligatoire.",
        "erreur"
      );
    }
    if (formationEnCours.dateFin && formationEnCours.dateFin < formationEnCours.dateDebut) {
      return afficherMessage(
        lang === "en"
          ? "End date must be after start date."
          : "La date de fin doit être postérieure à la date de début.",
        "erreur"
      );
    }
    setCreationFormation(true);
    try {
      await apiRequest("/formations", {
        method: "POST",
        body: JSON.stringify({
          titre: formationEnCours.titre.trim(),
          description: formationEnCours.description.trim(),
          dateDebut: formationEnCours.dateDebut,
          dateFin: formationEnCours.dateFin || null,
        }),
      });
      setFormationEnCours({ ...formationInitiale });
      setAfficherFormFormation(false);
      if (await chargerDashboard()) afficherMessage(t.courseCreatedSuccess);
    } catch (error) {
      afficherMessage(error.message, "erreur");
    } finally {
      setCreationFormation(false);
    }
  };

  const supprimerFormation = async (numFormation) => {
    const formation = formations.find((f) => String(f.numFormation) === String(numFormation));
    if (formation && !estActif(formation)) {
      afficherMessage(
        `La formation "${formation.titre}" a été désactivée par l'administrateur. Vous ne pouvez pas la supprimer.`,
        "erreur"
      );
      return;
    }
    if (prefs.confirmerAction && !window.confirm(t.confirmDeleteCourse)) return;
    try {
      await apiRequest(`/formations/${numFormation}`, { method: "DELETE" });
      if (await chargerDashboard()) afficherMessage(t.courseDeletedSuccess);
    } catch (error) {
      afficherMessage(error.message, "erreur");
    }
  };

  const fermerSession = () => {
    sessionStorage.removeItem("token");
    localStorage.removeItem("token");
    localStorage.removeItem("utilisateur");
    localStorage.removeItem("user");
    router.push("/connexion");
  };

  return (
    <div className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}>
          <GraduationCap size={26} />
          <div>
            <h2>Learning Pro</h2>
            <span>{t.espaceFormateur}</span>
          </div>
        </div>

        <div className={styles.menuLabel}>{t.menu}</div>
        <nav className={styles.navigation}>
          <Link href="/dashboard/formateur" className={`${styles.navLink} ${estActifLien("/dashboard/formateur")}`}>
            <LayoutDashboard size={19} />
            <span>{t.navDashboard}</span>
          </Link>
          <Link href="/dashboard/formateur/formations" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/formations")}`}>
            <BookOpen size={19} />
            <span>{t.navFormations}</span>
          </Link>
          <Link href="/dashboard/formateur/modules" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/modules")}`}>
            <Layers size={19} />
            <span>{t.navModules}</span>
          </Link>
          <Link href="/dashboard/formateur/quiz" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/quiz")}`}>
            <FileText size={19} />
            <span>{t.navQuiz}</span>
          </Link>
          <Link href="/dashboard/formateur/tentatives" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/tentatives")}`}>
            <Users size={19} />
            <span>{t.navTentatives}</span>
          </Link>
          <Link href="/dashboard/formateur/certificats" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/certificats")}`}>
            <Trophy size={19} />
            <span>{t.navCertificats}</span>
          </Link>
          <Link href="/dashboard/formateur/profil" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/profil")}`}>
            <User size={19} />
            <span>{t.navProfil}</span>
          </Link>
          <button
            type="button"
            className={styles.navLink}
            onClick={() => setModalParametres(true)}
            style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer", textAlign: "left" }}
          >
            <Settings size={19} />
            <span>{t.navSettings}</span>
          </button>
        </nav>

        <div className={styles.sidebarBottom}>
          <button type="button" className={styles.logoutButton} onClick={fermerSession}>
            <LogOut size={18} />
            <span>{t.logout}</span>
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.header}>
          <div>
            <span>{t.espaceFormateur}</span>
            <h1>{t.dashboard}</h1>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.iconBtn}
              title={t.navSettings}
              aria-label={t.navSettings}
              onClick={() => setModalParametres(true)}
            >
              <Settings size={18} />
            </button>

            <div ref={notifRef} style={{ position: "relative" }}>
              <button
                type="button"
                className={styles.iconBtn}
                title={t.notifications}
                aria-label={t.notifications}
                onClick={basculerNotifications}
              >
                <Bell size={18} />
                {badgeNotifications && <span className={styles.badgeNotif}>{badgeNotifications}</span>}
              </button>

              {showNotifications && (
                <div className={styles.notifDropdown}>
                  <strong>{t.notifications}</strong>
                  {notifications.length === 0 ? (
                    <p>{t.noNotifs}</p>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.lien}
                        className={styles.notifItem}
                        onClick={() => setShowNotifications(false)}
                      >
                        <strong>{n.titre}</strong>
                        <span>{n.texte}</span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            <button type="button" className={styles.profilePill} onClick={() => setShowProfil((v) => !v)}>
              {photoAffichee ? (
                <img src={photoAffichee} alt={nomComplet} className={styles.avatarImg} />
              ) : (
                <span className={styles.avatarCircle}>{initiale}</span>
              )}
              <span>{nomComplet}</span>
            </button>
          </div>
        </header>

        <div className={styles.content}>
          <div className={styles.pageHead}>
            <div>
              <h2>{t.overview}</h2>
              <p>{t.overviewDesc}</p>
            </div>
            <div className={styles.headBtns}>
              <button type="button" className={styles.aiBtn} onClick={() => setChatOuvert((v) => !v)}>
                <IconeIA size={18} />
                <span>{t.aiAssistant}</span>
              </button>
              <button type="button" className={styles.primaryBtn} onClick={ouvrirFormulaireFormation}>
                <Plus size={18} />
                <span>{t.newCourse}</span>
              </button>
            </div>
          </div>

          {erreur && <div className={styles.errorBox}>{erreur}</div>}
          {succes && <div className={styles.successBox}>{succes}</div>}

          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <BookOpen size={20} />
              <span>{t.statFormations}</span>
              <strong>{chargement ? "..." : formations.length}</strong>
            </div>
            <div className={styles.statCard}>
              <Layers size={20} />
              <span>{t.statModules}</span>
              <strong>{chargement ? "..." : modules.length}</strong>
            </div>
            <div className={styles.statCard}>
              <CheckCircle2 size={20} />
              <span>{t.statActiveCourses}</span>
              <strong>{chargement ? "..." : formations.filter(estActif).length}</strong>
            </div>
            <div className={styles.statCard}>
              <Users size={20} />
              <span>{t.statLearnersOnline}</span>
              <strong>{nombreEnLigne}</strong>
            </div>
            <div className={styles.statCard}>
              <Clock size={20} />
              <span>{t.statCertsPending}</span>
              <strong>{certificatsEnAttente.length}</strong>
            </div>
            <div className={styles.statCard}>
              <Award size={20} />
              <span>{t.statCertsValidated}</span>
              <strong>{certificatsValides.length}</strong>
            </div>
          </div>

          <div className={styles.listCard}>
            <div className={styles.listTop}>
              <h3>{t.myCourses}</h3>
              <div className={styles.searchBox}>
                <Search size={16} />
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                />
              </div>
            </div>

            {chargement ? (
              <p>...</p>
            ) : formationsFiltrees.length === 0 ? (
              <p>{t.noCourseFound}</p>
            ) : (
              <div className={styles.courseList}>
                {formationsFiltrees.map((f) => (
                  <div key={f.numFormation} className={styles.courseRow}>
                    <div>
                      <strong>{f.titre}</strong>
                      <p>{f.description || "—"}</p>
                      <small>
                        {formaterDate(f.dateDebut, lang)} → {formaterDate(f.dateFin, lang)} ·{" "}
                        {obtenirModules(f.numFormation).length} {t.statModules.toLowerCase()}
                      </small>
                    </div>
                    <div className={styles.courseActions}>
                      <span>{estActif(f) ? t.active : t.inactive}</span>
                      <button type="button" onClick={() => supprimerFormation(f.numFormation)}>
                        {t.delete}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modale Paramètres */}
      {modalParametres && (
        <div className={styles.modalOverlay} onClick={() => setModalParametres(false)}>
          <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <div>
                <h3>{t.settingsTitle}</h3>
                <p>{t.settingsSubtitle}</p>
              </div>
              <button type="button" onClick={() => setModalParametres(false)} aria-label={t.close}>
                <X size={18} />
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={paramStyles.sectionGroup}>
                <div className={paramStyles.sectionTitle}>{t.appearanceTitle}</div>
                <div className={paramStyles.choiceGrid}>
                  <button
                    type="button"
                    onClick={() => mettreAJourPreference("theme", "light")}
                    className={`${paramStyles.choiceBtn} ${
                      prefs.theme === "light" ? paramStyles.choiceBtnActive : ""
                    }`}
                  >
                    <Sun size={16} /> {t.lightMode}
                  </button>
                  <button
                    type="button"
                    onClick={() => mettreAJourPreference("theme", "dark")}
                    className={`${paramStyles.choiceBtn} ${
                      prefs.theme === "dark" ? paramStyles.choiceBtnActive : ""
                    }`}
                  >
                    <Moon size={16} /> {t.darkMode}
                  </button>
                </div>
              </div>

              <div className={paramStyles.sectionGroup}>
                <div className={paramStyles.sectionTitle}>
                  <Globe size={15} /> {t.languageTitle}
                </div>
                <div className={paramStyles.choiceGrid}>
                  <button
                    type="button"
                    onClick={() => mettreAJourPreference("langue", "fr")}
                    className={`${paramStyles.choiceBtn} ${
                      prefs.langue === "fr" ? paramStyles.choiceBtnActive : ""
                    }`}
                  >
                    {t.french}
                  </button>
                  <button
                    type="button"
                    onClick={() => mettreAJourPreference("langue", "en")}
                    className={`${paramStyles.choiceBtn} ${
                      prefs.langue === "en" ? paramStyles.choiceBtnActive : ""
                    }`}
                  >
                    {t.english}
                  </button>
                </div>
              </div>

              <div className={paramStyles.optionsList}>
                <div className={paramStyles.sectionTitle}>{t.otherSettingsTitle}</div>

                <label className={paramStyles.optionRow}>
                  <span>{t.pollingLabel}</span>
                  <select
                    className={paramStyles.optionSelect}
                    value={prefs.intervallePolling}
                    onChange={(e) => mettreAJourPreference("intervallePolling", Number(e.target.value))}
                  >
                    <option value={5000}>5s</option>
                    <option value={15000}>15s</option>
                    <option value={30000}>30s</option>
                    <option value={0}>{t.pollingOff}</option>
                  </select>
                </label>

                <label className={paramStyles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs.afficherBadgeNotifs)}
                    onChange={(e) => mettreAJourPreference("afficherBadgeNotifs", e.target.checked)}
                  />
                  <span>{t.showNotifBadgeLabel}</span>
                </label>

                <label className={paramStyles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs.confirmerAction)}
                    onChange={(e) => mettreAJourPreference("confirmerAction", e.target.checked)}
                  />
                  <span>{t.confirmActionLabel}</span>
                </label>
              </div>
            </div>

            <div className={styles.modalActions} style={{ justifyContent: "space-between" }}>
              <button type="button" className={paramStyles.resetBtn} onClick={reinitialiserPreferences}>
                <RotateCcw size={14} /> {t.resetDefaults}
              </button>
              <button type="button" onClick={() => setModalParametres(false)}>
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}