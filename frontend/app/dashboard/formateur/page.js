"use client";

import { useCallback, useEffect, useMemo, useState, useRef, createElement } from "react";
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
  Trash2,
} from "lucide-react";
import styles from "./formateur.module.css";

/* Icone Assistant IA : bulle + etincelles */
function IconeIA(props) {
  const size = props && props.size ? props.size : 22;
  return createElement(
    "svg",
    { width: size, height: size, viewBox: "0 0 24 24", fill: "none", "aria-hidden": "true" },
    createElement("path", {
      d: "M5 4.5h10A3.5 3.5 0 0 1 18.5 8v5a3.5 3.5 0 0 1-3.5 3.5h-4.1l-3.5 3a.6.6 0 0 1-1-.46V16.5H5A3.5 3.5 0 0 1 1.5 13V8A3.5 3.5 0 0 1 5 4.5Z",
      stroke: "currentColor",
      strokeWidth: "1.6",
      strokeLinejoin: "round",
    }),
    createElement("path", {
      d: "M10 7.4l.95 2.25 2.25.95-2.25.95L10 13.8l-.95-2.25-2.25-.95 2.25-.95L10 7.4Z",
      fill: "currentColor",
    }),
    createElement("path", {
      d: "M20.2 1.4l.6 1.4 1.4.6-1.4.6-.6 1.4-.6-1.4-1.4-.6 1.4-.6.6-1.4Z",
      fill: "currentColor",
    })
  );
}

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

const parametresDefaut = {
  theme: "light", // "light" | "dark"
  langue: "fr", // "fr" | "en"
  notifSons: false,
  notifInscriptions: true,
  notifCertificats: true,
  notifDesactivations: true,
};

const TRADUCTIONS = {
  fr: {
    spaceTitle: "Espace Formateur",
    navDashboard: "Tableau de bord",
    navFormations: "Mes formations",
    navModules: "Modules",
    navQuiz: "Quiz",
    navStudents: "Apprenants & Tentatives",
    navCerts: "Certificats",
    navSettings: "Paramètres",
    aiAssistant: "Assistant IA",
    logout: "Déconnexion",
    welcomeTag: "Studio de formation",
    welcomeTitlePrefix: "Bienvenue,",
    welcomeSubtitle: "Créez vos formations, structurez vos modules, suivez vos apprenants et validez les certificats.",
    newFormation: "Nouvelle formation",
    generateAi: "Générer avec l'IA",
    chartTitle: "Activité des formations créées",
    chartSubtitle: "Nombre de formations créées selon la période choisie",
    periodWeek: "1 semaine",
    periodMonth: "1 mois",
    periodSixMonths: "6 mois",
    periodYear: "1 an",
    settingsTitle: "Paramètres",
    settingsSubtitle: "Thème d'affichage, langue de l'interface et préférences de notifications.",
    themeLabel: "Mode d'affichage",
    themeLight: "Clair",
    themeDark: "Sombre",
    langLabel: "Langue",
    notifPrefs: "Préférences de notifications",
    notifInscriptionsLbl: "Alertes nouvelles inscriptions d'apprenants",
    notifCertificatsLbl: "Alertes certificats en attente de validation",
    notifDesactivationsLbl: "Alertes formations désactivées par l'admin",
    notifSonsLbl: "Effet sonore léger à l'arrivée d'une notification",
    saveSettings: "Enregistrer",
    settingsSaved: "Paramètres mis à jour.",
  },
  en: {
    spaceTitle: "Instructor Workspace",
    navDashboard: "Dashboard",
    navFormations: "My courses",
    navModules: "Modules",
    navQuiz: "Quizzes",
    navStudents: "Learners & Attempts",
    navCerts: "Certificates",
    navSettings: "Settings",
    aiAssistant: "AI Assistant",
    logout: "Log out",
    welcomeTag: "Course Studio",
    welcomeTitlePrefix: "Welcome,",
    welcomeSubtitle: "Create courses, organize modules, track learners, and approve certificates.",
    newFormation: "New course",
    generateAi: "Generate with AI",
    chartTitle: "Created courses activity",
    chartSubtitle: "Courses created over your selected timeframe",
    periodWeek: "1 week",
    periodMonth: "1 month",
    periodSixMonths: "6 months",
    periodYear: "1 year",
    settingsTitle: "Settings",
    settingsSubtitle: "Display mode, interface language, and notification preferences.",
    themeLabel: "Appearance mode",
    themeLight: "Light",
    themeDark: "Dark",
    langLabel: "Language",
    notifPrefs: "Notification preferences",
    notifInscriptionsLbl: "Notify on new learner enrollments",
    notifCertificatsLbl: "Notify on pending certificates",
    notifDesactivationsLbl: "Notify when a course is disabled by admin",
    notifSonsLbl: "Play a subtle sound on new notifications",
    saveSettings: "Save settings",
    settingsSaved: "Settings saved.",
  },
};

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
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...options.headers },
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
  if (data?.reponse) return data;
  if (!res.ok) throw new ApiError(data.message || "Erreur IA", res.status);
  return data;
}

async function apiAiGeneral(endpoint, method = "GET") {
  const token = obtenirToken();
  if (!token) throw new ApiError("Votre session a expiré.", 401);
  let res;
  try {
    res = await fetch(`${API_AI}${endpoint}`, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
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

function formaterDate(date, locale = "fr-FR") {
  if (!date) return locale === "en-US" ? "Not set" : "Non définie";
  const v = String(date).slice(0, 10);
  const r = new Date(`${v}T00:00:00`);
  return Number.isNaN(r.getTime()) ? v : r.toLocaleDateString(locale);
}
function formaterHeure(date, locale = "fr-FR") {
  if (!date) return "—";
  const r = new Date(date);
  return Number.isNaN(r.getTime()) ? "—" : r.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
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
  const f = formations.find((x) => String(x.numFormation) === String(ins.numFormation ?? ins.formation?.numFormation));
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
function lireParametres() {
  try {
    const raw = localStorage.getItem("formateurSettings");
    if (!raw) return { ...parametresDefaut };
    return { ...parametresDefaut, ...JSON.parse(raw) };
  } catch {
    return { ...parametresDefaut };
  }
}

function obtenirDateCreationFormation(f) {
  const val = f?.createdAt || f?.dateCreation || f?.date_creation || f?.dateDebut || f?.date_debut;
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

function construireDonneesDiagramme(formations, periode, locale) {
  const maintenant = new Date();
  const buckets = [];

  if (periode === "1w") {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() - i);
      buckets.push({
        label: d.toLocaleDateString(locale, { weekday: "short", day: "numeric" }),
        start: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime(),
        end: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime(),
        count: 0,
      });
    }
  } else if (periode === "1m") {
    for (let i = 29; i >= 0; i--) {
      const d = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() - i);
      buckets.push({
        label: d.toLocaleDateString(locale, { day: "2-digit", month: "short" }),
        start: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0).getTime(),
        end: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999).getTime(),
        count: 0,
      });
    }
  } else if (periode === "6m") {
    for (let i = 5; i >= 0; i--) {
      const m = new Date(maintenant.getFullYear(), maintenant.getMonth() - i, 1);
      buckets.push({
        label: m.toLocaleDateString(locale, { month: "short", year: "2-digit" }),
        start: new Date(m.getFullYear(), m.getMonth(), 1, 0, 0, 0, 0).getTime(),
        end: new Date(m.getFullYear(), m.getMonth() + 1, 0, 23, 59, 59, 999).getTime(),
        count: 0,
      });
    }
  } else {
    // "1y" -> 12 mois
    for (let i = 11; i >= 0; i--) {
      const m = new Date(maintenant.getFullYear(), maintenant.getMonth() - i, 1);
      buckets.push({
        label: m.toLocaleDateString(locale, { month: "short" }),
        start: new Date(m.getFullYear(), m.getMonth(), 1, 0, 0, 0, 0).getTime(),
        end: new Date(m.getFullYear(), m.getMonth() + 1, 0, 23, 59, 59, 999).getTime(),
        count: 0,
      });
    }
  }

  formations.forEach((f) => {
    const dt = obtenirDateCreationFormation(f);
    if (!dt) return;
    const ts = dt.getTime();
    const found = buckets.find((b) => ts >= b.start && ts <= b.end);
    if (found) found.count += 1;
  });

  return buckets;
}

function normaliserModulesIA(formationIA) {
  const brut = formationIA?.modules || formationIA?.Modules || formationIA?.chapitres || formationIA?.lessons || [];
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
    const titreModule = String(m.titreModule || m.titre || m.nomModule || m.nom || `Module ${i + 1}`).slice(0, 150);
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
  const [vueActive, setVueActive] = useState("dashboard"); // "dashboard" | "parametres"
  const [periodeDiagramme, setPeriodeDiagramme] = useState("1m"); // "1w" | "1m" | "6m" | "1y"
  const [hoverIdx, setHoverIdx] = useState(null);

  const [parametres, setParametres] = useState(() => {
    if (typeof window === "undefined") return { ...parametresDefaut };
    return lireParametres();
  });

  const [notificationsVues, setNotificationsVues] = useState(() => {
    if (typeof window === "undefined") return [];
    return lireNotificationsVues();
  });
  const [photoProfil, setPhotoProfil] = useState(() =>
    typeof window === "undefined" ? "" : localStorage.getItem("photoProfilFormateur") || ""
  );
  const fileRef = useRef(null);
  const notifRef = useRef(null);
  const settingsRef = useRef(null);

  const [chatOuvert, setChatOuvert] = useState(false);
  const [messages, setMessages] = useState([
    { role: "ia", texte: "Bonjour, comment je peux vous aider ? Formation, module ou quiz ?" },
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
  const [compteIA, setCompteIA] = useState(null);
  const [historiqueCharge, setHistoriqueCharge] = useState(false);
  const [effacementHistorique, setEffacementHistorique] = useState(false);

  const t = TRADUCTIONS[parametres.langue] || TRADUCTIONS.fr;
  const locale = parametres.langue === "en" ? "en-US" : "fr-FR";

  useEffect(() => {
    try {
      localStorage.setItem("formateurSettings", JSON.stringify(parametres));
    } catch {}
  }, [parametres]);

  useEffect(() => {
    chatFinRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOuvert]);

  useEffect(() => {
    if (!chatOuvert || historiqueCharge) return;
    let annule = false;
    (async () => {
      try {
        const data = await apiAiGeneral("/ai/historique", "GET");
        if (annule) return;
        if (data?.compte) setCompteIA(data.compte);
        const hist = Array.isArray(data?.historique) ? data.historique : [];
        if (hist.length > 0) {
          setMessages(hist.map((h) => ({ role: h.role === "assistant" ? "ia" : "moi", texte: h.content || h.texte || "" })));
        }
      } catch {} finally {
        if (!annule) setHistoriqueCharge(true);
      }
    })();
    return () => {
      annule = true;
    };
  }, [chatOuvert, historiqueCharge]);

  async function effacerHistoriqueIA() {
    if (effacementHistorique) return;
    if (!window.confirm("Effacer tout l'historique de ce chat ?")) return;
    setEffacementHistorique(true);
    try {
      await apiAiGeneral("/ai/historique", "DELETE");
      setMessages([{ role: "ia", texte: "Bonjour, comment je peux vous aider ? Formation, module ou quiz ?" }]);
      setDerniereFormationIA(null);
      setDernierModuleIA(null);
      setDernierQuizIA(null);
      setDernierQuizFinalIA(null);
    } catch {
      setMessages((p) => [...p, { role: "ia", texte: "Désolé, je n'ai pas pu effacer l'historique. Réessaie." }]);
    } finally {
      setEffacementHistorique(false);
    }
  }

  async function envoyerMessageChat(e) {
    e?.preventDefault();
    if (!message.trim() || chatLoading) return;
    const texte = message.trim();
    setMessage("");
    setMessages((p) => [...p, { role: "moi", texte }]);
    setChatLoading(true);
    try {
      const token = obtenirToken();
      if (!token) throw new Error("Session expirée. Reconnecte-toi.");
      const res = await fetch(`${API_AI}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: texte, numFormation: formationCibleIA ? Number(formationCibleIA) : undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (data?.compte) setCompteIA(data.compte);
      const texteReponse = data?.reponse || data?.conseil || data?.texte || "";
      if (texteReponse) {
        setMessages((p) => [...p, { role: "ia", texte: texteReponse }]);
      } else if (!res.ok) {
        setMessages((p) => [...p, { role: "ia", texte: "Désolé, j'ai eu un petit souci 😅 Réessaie dans quelques secondes." }]);
      } else {
        setMessages((p) => [...p, { role: "ia", texte: "Je n'ai pas compris, tu peux reformuler ?" }]);
      }
      if (data.action === "creer_formation" && data.formation) setDerniereFormationIA(data.formation);
      if (data.action === "creer_module" && data.module) setDernierModuleIA(data.module);
      if (data.action === "generer_quiz" && data.questions) setDernierQuizIA(data.questions);
      if (data.action === "quiz_final" && data.quizFinal) setDernierQuizFinalIA(data.quizFinal);
    } catch {
      setMessages((p) => [
        ...p,
        { role: "ia", texte: "Désolé, je n'arrive pas à joindre le serveur IA 😅 Vérifie que le backend est bien lancé, puis réessaie." },
      ]);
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
      const numFormation = created?.numFormation ?? created?.idFormation ?? created?.id ?? created?.num_formation;
      if (!numFormation) throw new Error("Formation créée mais numFormation introuvable dans la réponse du backend.");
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
        afficherMessage(`Formation créée avec ${crees} module(s), mais le quiz final n'a pas pu être créé : ${erreurQuizFinal}`, "erreur");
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
      afficherMessage(`Module « ${normalise.titreModule} » ajouté à la formation « ${formation?.titre || `#${formationCibleIA}`} ».`);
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
      await apiAi("/ai/quiz-final", { numFormation: d.numFormation, quiz: d.quiz, questions: d.questions });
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

  useEffect(() => {
    if (!obtenirToken()) return;
    const controller = new AbortController();
    const charger = () =>
      apiRequest("/tentatives", { signal: controller.signal })
        .then((data) => {
          if (!controller.signal.aborted) setTentatives(extraireListe(data, "tentatives"));
        })
        .catch(() => {});
    charger();
    const intervalle = setInterval(charger, INTERVALLE_TENTATIVES);
    return () => {
      clearInterval(intervalle);
      controller.abort();
    };
  }, []);

  useEffect(() => {
    if (!obtenirToken()) return;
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
    const intervalle = setInterval(charger, INTERVALLE_TENTATIVES);
    return () => {
      clearInterval(intervalle);
      controller.abort();
    };
  }, []);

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
    return formations.filter((f) => `${f.titre || ""} ${f.description || ""}`.toLowerCase().includes(terme));
  }, [formations, recherche]);

  const obtenirModules = useCallback(
    (numFormation) =>
      modules
        .filter((m) => String(m.numFormation) === String(numFormation))
        .sort((a, b) => Number(a.ordre || 0) - Number(b.ordre || 0)),
    [modules]
  );

  const nombreModules = modules.length;
  const formationsAvecModules = formations.filter((f) => obtenirModules(f.numFormation).length > 0).length;
  const formationsSansModules = formations.length - formationsAvecModules;

  const nomComplet =
    utilisateur?.nomComplet ||
    `${utilisateur?.prenom || ""} ${utilisateur?.nom || ""}`.trim() ||
    utilisateur?.username ||
    "Formateur";
  const emailFormateur = utilisateur?.email || "";
  const initiale = String(nomComplet || "F").charAt(0).toUpperCase();
  const photoAffichee = photoProfil || utilisateur?.photo || "";

  const nombreEnLigne = tentatives.filter((t) => obtenirEtatTentative(t) === "en_ligne").length;
  const nombreHorsLigne = tentatives.filter((t) => obtenirEtatTentative(t) === "hors_ligne").length;
  const tentativesTerminees = tentatives.filter((t) => normaliserTexte(t.statut) === "terminee");
  const tentativesReussies = tentativesTerminees.filter(tentativeReussie);
  const certificatsEnAttente = tentativesReussies.filter((t) =>
    ["enattente", "pending", "nonvalide", "nonattribue", ""].includes(normaliserTexte(obtenirStatutCertificat(t)))
  );
  const certificatsValides = tentativesReussies.filter((t) =>
    ["validee", "valide", "approved", "approuve"].includes(normaliserTexte(obtenirStatutCertificat(t)))
  );

  const notifications = useMemo(() => {
    const liste = [];
    if (parametres.notifDesactivations) {
      formations
        .filter((f) => !estActif(f))
        .forEach((f) => {
          liste.push({
            id: `desactivee-${f.numFormation}`,
            type: "desactivee",
            titre: `Votre formation "${f.titre}" a été désactivée`,
            texte: "Désactivée par l'administrateur. Vous ne pouvez plus la modifier, la supprimer ou gérer son quiz final.",
            lien: "/dashboard/formateur/formations",
            lienTexte: "Voir mes formations →",
          });
        });
    }
    if (parametres.notifInscriptions) {
      inscriptions.forEach((ins) => {
        const idStable =
          ins.idInscription ??
          ins.id ??
          `${ins.numFormation ?? ins.formation?.numFormation}-${ins.idApprenant ?? ins.idUtilisateur ?? ins.apprenant?.idUtilisateur}`;
        liste.push({
          id: `inscription-${idStable}`,
          type: "inscription",
          titre: `${obtenirNomApprenantInscription(ins)} a suivi votre formation`,
          texte: `Nouvel apprenant inscrit à "${obtenirTitreFormationInscription(ins, formations)}".`,
          lien: "/dashboard/formateur/tentatives",
          lienTexte: "Voir les apprenants →",
        });
      });
    }
    if (parametres.notifCertificats) {
      certificatsEnAttente.slice(0, 5).forEach((t) => {
        liste.push({
          id: `certificat-${t.idTentative}`,
          type: "certificat",
          titre: `${obtenirNomApprenant(t)} a réussi son quiz`,
          texte: "En attente de votre validation pour son certificat.",
          lien: "/dashboard/formateur/certificats",
          lienTexte: "Valider le certificat →",
        });
      });
    }
    return liste;
  }, [formations, inscriptions, certificatsEnAttente, parametres]);

  const notificationsNonVues = notifications.filter((n) => !notificationsVues.includes(n.id));
  const badgeNotifications = formaterBadgeNotifications(notificationsNonVues.length);

  const jouerSonNotif = useCallback(() => {
    if (!parametres.notifSons || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(660, ctx.currentTime);
      gain.gain.setValueAtTime(0.04, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } catch {}
  }, [parametres.notifSons]);

  const prevUnreadRef = useRef(notificationsNonVues.length);
  useEffect(() => {
    if (notificationsNonVues.length > prevUnreadRef.current) {
      jouerSonNotif();
    }
    prevUnreadRef.current = notificationsNonVues.length;
  }, [notificationsNonVues.length, jouerSonNotif]);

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

  const afficherMessage = (msg, type = "succes") => {
    if (type === "erreur") {
      setErreur(msg);
      setSucces("");
    } else {
      setSucces(msg);
      setErreur("");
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
    if (!formationEnCours.titre.trim()) return afficherMessage("Le titre de la formation est obligatoire.", "erreur");
    if (!formationEnCours.dateDebut) return afficherMessage("La date de début est obligatoire.", "erreur");
    if (formationEnCours.dateFin && formationEnCours.dateFin < formationEnCours.dateDebut) {
      return afficherMessage("La date de fin doit être postérieure ou égale à la date de début.", "erreur");
    }
    setCreationFormation(true);
    try {
      await apiRequest("/formations", {
        method: "POST",
        body: JSON.stringify({
          titre: formationEnCours.titre.trim().slice(0, 100),
          description: formationEnCours.description.trim().slice(0, 250),
          dateDebut: formationEnCours.dateDebut,
          dateFin: formationEnCours.dateFin || null,
        }),
      });
      await chargerDashboard();
      setAfficherFormFormation(false);
      setFormationEnCours({ ...formationInitiale });
      afficherMessage("Formation créée avec succès.");
    } catch (err) {
      afficherMessage(err.message || "Impossible de créer la formation.", "erreur");
    } finally {
      setCreationFormation(false);
    }
  };

  const supprimerFormation = async (formation) => {
    if (!formation) return;
    const id = formation.numFormation ?? formation.idFormation ?? formation.id;
    if (!id) return;
    if (!estActif(formation)) {
      return afficherMessage(`La formation "${formation.titre}" est désactivée et ne peut pas être supprimée.`, "erreur");
    }
    if (!window.confirm(`Supprimer la formation "${formation.titre}" ?`)) return;
    try {
      await apiRequest(`/formations/${id}`, { method: "DELETE" });
      await chargerDashboard();
      afficherMessage(`Formation "${formation.titre}" supprimée.`);
    } catch (err) {
      afficherMessage(err.message || "Impossible de supprimer cette formation.", "erreur");
    }
  };

  const deconnexion = () => {
    try {
      sessionStorage.removeItem("token");
      localStorage.removeItem("token");
      localStorage.removeItem("utilisateur");
      localStorage.removeItem("user");
    } catch {}
    router.replace("/connexion");
  };

  const ouvrirParametres = () => {
    setVueActive("parametres");
    setTimeout(() => {
      settingsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 40);
  };

  const sauvegarderParametres = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem("formateurSettings", JSON.stringify(parametres));
    } catch {}
    afficherMessage(t.settingsSaved);
  };

  const bucketsDiagramme = useMemo(
    () => construireDonneesDiagramme(formations, periodeDiagramme, locale),
    [formations, periodeDiagramme, locale]
  );

  const maxBucket = useMemo(() => {
    const m = bucketsDiagramme.reduce((acc, b) => Math.max(acc, b.count), 0);
    return Math.max(m, 1);
  }, [bucketsDiagramme]);

  const totalPeriode = useMemo(
    () => bucketsDiagramme.reduce((acc, b) => acc + b.count, 0),
    [bucketsDiagramme]
  );

  return (
    <div
      className={styles.dashboard}
      data-theme={parametres.theme}
      lang={parametres.langue}
    >
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <Link
          href="/dashboard/formateur"
          className={styles.logo}
          onClick={() => setVueActive("dashboard")}
        >
          <span className={styles.logoIcon}>L</span>
          <span>
            LEARNING <strong>PRO</strong>
          </span>
        </Link>

        <span className={styles.sidebarLabel}>Navigation</span>
        <nav className={styles.navigation} aria-label="Navigation formateur">
          <Link
            href="/dashboard/formateur"
            className={`${styles.navLink} ${estActifLien("/dashboard/formateur") && vueActive === "dashboard" ? styles.active : ""}`}
            onClick={() => setVueActive("dashboard")}
          >
            <LayoutDashboard size={18} />
            <span>{t.navDashboard}</span>
          </Link>
          <Link href="/dashboard/formateur/formations" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/formations")}`}>
            <BookOpen size={18} />
            <span>{t.navFormations}</span>
          </Link>
          <Link href="/dashboard/formateur/modules" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/modules")}`}>
            <Layers size={18} />
            <span>{t.navModules}</span>
          </Link>
          <Link href="/dashboard/formateur/quiz" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/quiz")}`}>
            <FileText size={18} />
            <span>{t.navQuiz}</span>
          </Link>
          <Link href="/dashboard/formateur/tentatives" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/tentatives")}`}>
            <CheckCircle2 size={18} />
            <span>{t.navStudents}</span>
          </Link>
          <Link href="/dashboard/formateur/certificats" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/certificats")}`}>
            <Trophy size={18} />
            <span>{t.navCerts}</span>
          </Link>
          <button
            type="button"
            className={`${styles.navLink} ${vueActive === "parametres" ? styles.active : ""}`}
            onClick={ouvrirParametres}
          >
            <Settings size={18} />
            <span>{t.navSettings}</span>
          </button>
          <button type="button" className={`${styles.navLink} ${styles.navAssistant}`} onClick={() => setChatOuvert(true)}>
            <IconeIA size={18} />
            <span>{t.aiAssistant}</span>
            <span className={styles.navAssistantDot} />
          </button>
        </nav>

        <div className={styles.sidebarBottom}>
          <button type="button" className={styles.profileMiniButton} onClick={() => setShowProfil(true)}>
            <div className={styles.sidebarProfile}>
              {photoAffichee ? (
                <img src={photoAffichee} alt={nomComplet} className={styles.avatarImg} />
              ) : (
                <span className={styles.avatar}>{initiale}</span>
              )}
              <div className={styles.profileInfo}>
                <strong>{nomComplet}</strong>
                <span>Formateur</span>
              </div>
            </div>
          </button>
          <button type="button" className={styles.logoutButton} onClick={deconnexion}>
            <LogOut size={16} />
            <span>{t.logout}</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className={styles.main}>
        <header className={styles.topbar}>
          <h1>{t.spaceTitle}</h1>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button type="button" className={styles.topAssistantButton} onClick={() => setChatOuvert(true)}>
              <IconeIA size={18} />
              <span>{t.aiAssistant}</span>
              <span className={styles.assistantDot} />
            </button>

            <div className={styles.notifWrap} ref={notifRef}>
              <button
                type="button"
                className={`${styles.notifButton} ${showNotifications ? styles.notifButtonOpen : ""}`}
                onClick={basculerNotifications}
                aria-label="Notifications"
              >
                <Bell size={18} />
                {badgeNotifications ? <span className={styles.notifBadge}>{badgeNotifications}</span> : null}
              </button>

              {showNotifications && (
                <div className={styles.notifPanel}>
                  <div className={styles.notifHead}>
                    <strong>Notifications ({notifications.length})</strong>
                    <button type="button" className={styles.notifClose} onClick={() => setShowNotifications(false)} aria-label="Fermer">
                      <X size={16} />
                    </button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className={styles.notifEmpty}>Aucune notification pour le moment.</p>
                  ) : (
                    notifications.map((n) => {
                      const estNouvelle = !notificationsVues.includes(n.id);
                      const iconClass =
                        n.type === "desactivee"
                          ? styles.notifIconDesactivee
                          : n.type === "inscription"
                          ? styles.notifIconInscription
                          : styles.notifIconCertificat;
                      return (
                        <Link
                          key={n.id}
                          href={n.lien}
                          className={`${styles.notifItem} ${estNouvelle ? styles.notifItemNew : ""}`}
                          onClick={() => setShowNotifications(false)}
                        >
                          <span className={`${styles.notifIcon} ${iconClass}`}>
                            {n.type === "desactivee" ? (
                              <ShieldAlert size={16} />
                            ) : n.type === "inscription" ? (
                              <Users size={16} />
                            ) : (
                              <Award size={16} />
                            )}
                          </span>
                          <div>
                            <span className={styles.notifTitle}>{n.titre}</span>
                            <span className={styles.notifText}>{n.texte}</span>
                            <span className={styles.notifLink}>{n.lienTexte}</span>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <button type="button" className={styles.topProfileButton} onClick={() => setShowProfil(true)}>
              <div className={styles.topbarUser}>
                {photoAffichee ? (
                  <img src={photoAffichee} alt={nomComplet} className={styles.avatarImg} />
                ) : (
                  <span className={styles.avatarSmall}>{initiale}</span>
                )}
                <div>
                  <strong>{nomComplet}</strong>
                  <span>{emailFormateur || "Formateur"}</span>
                </div>
              </div>
            </button>
          </div>
        </header>

        <main className={styles.content}>
          {/* Bannière d'accueil */}
          <section className={styles.welcome}>
            <div className={styles.welcomeText}>
              <span className={styles.welcomeTag}>{t.welcomeTag}</span>
              <h2>
                {t.welcomeTitlePrefix} {nomComplet}
              </h2>
              <p>{t.welcomeSubtitle}</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                <button type="button" className={styles.welcomeButton} onClick={ouvrirFormulaireFormation}>
                  <Plus size={17} />
                  <span>{t.newFormation}</span>
                </button>
                <button type="button" className={styles.welcomeAssistantButton} onClick={() => setChatOuvert(true)}>
                  <IconeIA size={17} />
                  <span>{t.generateAi}</span>
                </button>
              </div>
            </div>

            <div className={styles.welcomeDecoration}>
              <div className={styles.decorationCircle}>
                <GraduationCap size={44} />
              </div>
              <div className={styles.decorationText}>
                <strong>{formations.length}</strong>
                <span>formation{formations.length > 1 ? "s" : ""}</span>
              </div>
            </div>
          </section>

          {/* Messages */}
          {erreur && (
            <div className={styles.errorMessage} role="alert">
              <AlertTriangle size={18} />
              <span>{erreur}</span>
              <button type="button" onClick={() => setErreur("")} aria-label="Fermer">
                <X size={16} />
              </button>
            </div>
          )}
          {succes && (
            <div className={styles.successMessage} role="status">
              <CheckCircle2 size={18} />
              <span>{succes}</span>
              <button type="button" onClick={() => setSucces("")} aria-label="Fermer">
                <X size={16} />
              </button>
            </div>
          )}

          {/* Statistiques */}
          <section className={styles.statsGrid} aria-label="Statistiques">
            <div className={styles.statCard}>
              <span className={`${styles.statIcon} ${styles.blueIcon}`}>
                <BookOpen size={22} />
              </span>
              <div>
                <span>Formations</span>
                <strong>{formations.length}</strong>
                <small>
                  {formationsAvecModules} avec module(s) · {formationsSansModules} sans
                </small>
              </div>
            </div>

            <div className={styles.statCard}>
              <span className={`${styles.statIcon} ${styles.orangeIcon}`}>
                <Layers size={22} />
              </span>
              <div>
                <span>Modules</span>
                <strong>{nombreModules}</strong>
                <small>Contenus pédagogiques</small>
              </div>
            </div>

            <div className={styles.statCard}>
              <span className={`${styles.statIcon} ${styles.purpleIcon}`}>
                <Users size={22} />
              </span>
              <div>
                <span>Apprenants &amp; Tentatives</span>
                <strong>{tentatives.length}</strong>
                <small>
                  {nombreEnLigne} en ligne · {nombreHorsLigne} hors ligne
                </small>
              </div>
            </div>

            <div className={styles.statCard}>
              <span className={`${styles.statIcon} ${styles.blueIcon}`}>
                <Award size={22} />
              </span>
              <div>
                <span>Certificats</span>
                <strong>{certificatsValides.length}</strong>
                <small>
                  {certificatsEnAttente.length} en attente · {tentativesReussies.length} quiz réussi(s)
                </small>
              </div>
            </div>
          </section>

          {/* Diagramme d'activité : formations créées (semaine / 1 mois / 6 mois / 1 an) */}
          <section className={styles.chartSection} aria-label={t.chartTitle}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>{totalPeriode} créée(s) sur la période</span>
                <h2>{t.chartTitle}</h2>
                <p>{t.chartSubtitle}</p>
              </div>

              <div className={styles.periodTabs} role="tablist" aria-label="Période du diagramme">
                {[
                  { id: "1w", label: t.periodWeek },
                  { id: "1m", label: t.periodMonth },
                  { id: "6m", label: t.periodSixMonths },
                  { id: "1y", label: t.periodYear },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={periodeDiagramme === tab.id}
                    className={`${styles.periodTab} ${periodeDiagramme === tab.id ? styles.periodTabActive : ""}`}
                    onClick={() => setPeriodeDiagramme(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.chartCard}>
              <div className={styles.chartTopBar}>
                <span>Formations créées</span>
                {hoverIdx !== null && bucketsDiagramme[hoverIdx] ? (
                  <span className={styles.chartHoverInfo}>
                    {bucketsDiagramme[hoverIdx].label} : <strong>{bucketsDiagramme[hoverIdx].count}</strong> formation(s)
                  </span>
                ) : (
                  <span className={styles.chartHoverInfo}>Survolez une barre pour le détail</span>
                )}
              </div>

              <div className={styles.chartScroll}>
                <svg
                  viewBox={`0 0 ${Math.max(bucketsDiagramme.length * 42, 340)} 210`}
                  className={styles.chartSvg}
                  role="img"
                  aria-label={t.chartTitle}
                >
                  {[0, 0.5, 1].map((frac, i) => {
                    const y = 160 - frac * 125;
                    const val = Math.round(maxBucket * frac);
                    return (
                      <g key={i}>
                        <line x1="32" y1={y} x2="100%" y2={y} className={styles.chartGridLine} />
                        <text x="24" y={y + 4} textAnchor="end" className={styles.chartAxisText}>
                          {val}
                        </text>
                      </g>
                    );
                  })}

                  {bucketsDiagramme.map((b, idx) => {
                    const totalW = Math.max(bucketsDiagramme.length * 42, 340);
                    const step = (totalW - 44) / bucketsDiagramme.length;
                    const barW = Math.min(22, Math.max(8, step * 0.56));
                    const x = 40 + idx * step + (step - barW) / 2;
                    const h = (b.count / maxBucket) * 125;
                    const y = 160 - h;
                    const showTick =
                      periodeDiagramme !== "1m" || idx % 5 === 0 || idx === bucketsDiagramme.length - 1;

                    return (
                      <g
                        key={b.label + idx}
                        className={styles.chartBarGroup}
                        onMouseEnter={() => setHoverIdx(idx)}
                        onMouseLeave={() => setHoverIdx(null)}
                      >
                        <rect
                          x={x}
                          y={b.count > 0 ? y : 157}
                          width={barW}
                          height={b.count > 0 ? Math.max(h, 4) : 3}
                          rx="5"
                          className={b.count > 0 ? styles.chartBar : styles.chartBarEmpty}
                        />
                        {showTick && (
                          <text x={x + barW / 2} y="184" textAnchor="middle" className={styles.chartAxisText}>
                            {b.label}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </section>

          {/* Formulaire de création de formation */}
          {afficherFormFormation && (
            <section className={styles.creationForm}>
              <div className={styles.formHeading}>
                <div>
                  <h3>Créer une nouvelle formation</h3>
                  <p>Renseignez les informations principales de votre formation.</p>
                </div>
                <button type="button" className={styles.closeButton} onClick={() => setAfficherFormFormation(false)} aria-label="Fermer">
                  <X size={16} />
                </button>
              </div>

              <form onSubmit={creerFormation}>
                <div className={styles.formGrid}>
                  <label>
                    Titre de la formation *
                    <input
                      type="text"
                      maxLength={100}
                      required
                      placeholder="Ex. Développement Web Full-Stack"
                      value={formationEnCours.titre}
                      onChange={(e) => setFormationEnCours((p) => ({ ...p, titre: e.target.value }))}
                    />
                  </label>

                  <label>
                    Date de début *
                    <input
                      type="date"
                      required
                      value={formationEnCours.dateDebut}
                      onChange={(e) => setFormationEnCours((p) => ({ ...p, dateDebut: e.target.value }))}
                    />
                  </label>

                  <label>
                    Date de fin (optionnelle)
                    <input
                      type="date"
                      value={formationEnCours.dateFin}
                      onChange={(e) => setFormationEnCours((p) => ({ ...p, dateFin: e.target.value }))}
                    />
                  </label>

                  <label>
                    Description
                    <textarea
                      rows={2}
                      maxLength={250}
                      placeholder="Objectifs pédagogiques ou résumé..."
                      value={formationEnCours.description}
                      onChange={(e) => setFormationEnCours((p) => ({ ...p, description: e.target.value }))}
                    />
                  </label>
                </div>

                <div className={styles.formActions}>
                  <button type="button" className={styles.cancelButton} onClick={() => setAfficherFormFormation(false)}>
                    Annuler
                  </button>
                  <button type="submit" className={styles.primaryButton} disabled={creationFormation}>
                    {creationFormation ? "Création..." : "Créer la formation"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* Accès rapide */}
          <section className={styles.quickSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>Raccourcis</span>
                <h2>Accès rapide</h2>
              </div>
            </div>

            <div className={styles.quickGrid}>
              <Link href="/dashboard/formateur/modules/creer" className={styles.quickCard}>
                <span className={styles.quickIcon}>
                  <Layers size={20} />
                </span>
                <div>
                  <strong>Créer un module</strong>
                  <span>Ajouter des chapitres et ressources</span>
                </div>
                <span className={styles.quickArrow}>
                  <ArrowRight size={18} />
                </span>
              </Link>

              <Link href="/dashboard/formateur/quiz/creer" className={styles.quickCard}>
                <span className={styles.quickIcon}>
                  <FileText size={20} />
                </span>
                <div>
                  <strong>Créer un quiz</strong>
                  <span>Évaluer les apprenants</span>
                </div>
                <span className={styles.quickArrow}>
                  <ArrowRight size={18} />
                </span>
              </Link>

              <button type="button" className={styles.quickCard} onClick={ouvrirParametres}>
                <span className={styles.quickIcon}>
                  <Settings size={20} />
                </span>
                <div>
                  <strong>{t.navSettings}</strong>
                  <span>Thème, langue &amp; notifications</span>
                </div>
                <span className={styles.quickArrow}>
                  <ArrowRight size={18} />
                </span>
              </button>
            </div>
          </section>

          {/* Liste des formations */}
          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>Catalogue</span>
                <h2>{t.navFormations}</h2>
                <p>Gérez vos formations, consultez leurs modules et suivez leur état.</p>
              </div>
              <button type="button" className={styles.primaryButton} onClick={ouvrirFormulaireFormation}>
                <Plus size={17} />
                <span>Ajouter</span>
              </button>
            </div>

            <div className={styles.listToolbar}>
              <div>
                <strong>{formationsFiltrees.length} formation(s) affichée(s)</strong>
                <span>Sur {formations.length} au total</span>
              </div>

              <div className={styles.searchWrap}>
                <Search size={16} />
                <input
                  type="text"
                  className={styles.searchInput}
                  placeholder="Rechercher une formation..."
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                />
                {recherche && (
                  <button
                    type="button"
                    onClick={() => setRecherche("")}
                    style={{ background: "none", border: "none", cursor: "pointer", color: "inherit" }}
                    aria-label="Effacer"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            {chargement ? (
              <div className={styles.loadingState}>
                <div className={styles.loader} />
                <p>Chargement de vos formations...</p>
              </div>
            ) : formationsFiltrees.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <BookOpen size={32} />
                </div>
                <h3>Aucune formation trouvée</h3>
                <p>
                  {recherche
                    ? "Aucun résultat ne correspond à votre recherche."
                    : "Commencez par créer votre première formation ou utilisez l'Assistant IA."}
                </p>
                {!recherche && (
                  <button type="button" className={styles.primaryButton} onClick={ouvrirFormulaireFormation}>
                    <Plus size={17} />
                    <span>Créer une formation</span>
                  </button>
                )}
              </div>
            ) : (
              <div className={styles.formationList}>
                {formationsFiltrees.map((f) => {
                  const id = f.numFormation ?? f.idFormation ?? f.id;
                  const mods = obtenirModules(f.numFormation ?? id);
                  const actif = estActif(f);
                  return (
                    <article key={id} className={styles.formationCard}>
                      <div className={styles.formationCardHeader}>
                        <div className={styles.formationTitleGroup}>
                          <span className={styles.formationIcon}>
                            <BookOpen size={20} />
                          </span>
                          <div>
                            <h3>{f.titre}</h3>
                            <span>#{id}</span>
                          </div>
                        </div>

                        <span className={`${styles.statusBadge} ${actif ? styles.statusReady : styles.statusPending}`}>
                          {actif ? "Actif" : "Désactivé"}
                        </span>
                      </div>

                      {f.description && <p className={styles.formationDescription}>{f.description}</p>}

                      <div className={styles.formationMeta}>
                        <span>
                          Début : <strong>{formaterDate(f.dateDebut, locale)}</strong>
                        </span>
                        <span>
                          Fin : <strong>{formaterDate(f.dateFin, locale)}</strong>
                        </span>
                        <span>
                          Modules : <strong>{mods.length}</strong>
                        </span>
                      </div>

                      <div className={styles.formationFooter}>
                        <Link href={`/dashboard/formateur/formations/${id}`} className={styles.manageLink}>
                          Gérer la formation →
                        </Link>
                        <button
                          type="button"
                          className={styles.deleteFormationButton}
                          disabled={!actif}
                          onClick={() => supprimerFormation(f)}
                        >
                          Supprimer
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Tentatives récentes */}
          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>Suivi en direct</span>
                <h2>Dernières tentatives d&apos;apprenants</h2>
              </div>
              <Link href="/dashboard/formateur/tentatives" className={styles.manageLink}>
                Tout voir →
              </Link>
            </div>

            <div className={styles.lessonList}>
              {tentatives.length === 0 ? (
                <div className={styles.noLessons}>Aucune tentative enregistrée pour le moment.</div>
              ) : (
                tentatives.slice(0, 5).map((tItem, i) => {
                  const etat = obtenirEtatTentative(tItem);
                  const badgeClasse =
                    etat === "terminee"
                      ? styles.statusReady
                      : etat === "en_ligne"
                      ? styles.statusReady
                      : styles.statusPending;
                  const libelleEtat =
                    etat === "terminee" ? "Terminée" : etat === "en_ligne" ? "En ligne" : "Hors ligne";
                  return (
                    <div key={tItem.idTentative ?? i} className={styles.lessonItem}>
                      <div className={styles.lessonInfo}>
                        <strong>{obtenirNomApprenant(tItem)}</strong>
                        <span>
                          {tItem.titreQuiz || tItem.quiz?.titre || `Quiz #${tItem.idQuiz ?? "—"}`} ·{" "}
                          {tItem.derniereActivite
                            ? `${formaterDate(tItem.derniereActivite, locale)} à ${formaterHeure(tItem.derniereActivite, locale)}`
                            : "—"}
                        </span>
                      </div>
                      <span className={`${styles.statusBadge} ${badgeClasse}`}>{libelleEtat}</span>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Paramètres : Thème clair/sombre, Langue, Notifications */}
          <section ref={settingsRef} className={styles.settingsCard} aria-label={t.settingsTitle}>
            <div className={styles.formHeading}>
              <div>
                <h3>{t.settingsTitle}</h3>
                <p>{t.settingsSubtitle}</p>
              </div>
            </div>

            <form onSubmit={sauvegarderParametres}>
              <div className={styles.settingsGrid}>
                {/* Mode clair / sombre */}
                <div className={styles.settingBlock}>
                  <span className={styles.settingLabel}>
                    {parametres.theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
                    {t.themeLabel}
                  </span>
                  <div className={styles.segmentedGroup}>
                    <button
                      type="button"
                      className={`${styles.segmentBtn} ${parametres.theme === "light" ? styles.segmentBtnActive : ""}`}
                      onClick={() => setParametres((p) => ({ ...p, theme: "light" }))}
                    >
                      <Sun size={15} />
                      <span>{t.themeLight}</span>
                    </button>
                    <button
                      type="button"
                      className={`${styles.segmentBtn} ${parametres.theme === "dark" ? styles.segmentBtnActive : ""}`}
                      onClick={() => setParametres((p) => ({ ...p, theme: "dark" }))}
                    >
                      <Moon size={15} />
                      <span>{t.themeDark}</span>
                    </button>
                  </div>
                </div>

                {/* Langue */}
                <div className={styles.settingBlock}>
                  <label className={styles.settingLabel} htmlFor="select-langue">
                    <Globe size={16} />
                    {t.langLabel}
                  </label>
                  <select
                    id="select-langue"
                    className={styles.settingSelect}
                    value={parametres.langue}
                    onChange={(e) => setParametres((p) => ({ ...p, langue: e.target.value }))}
                  >
                    <option value="fr">Français (FR)</option>
                    <option value="en">English (EN)</option>
                  </select>
                </div>

                {/* Notifications */}
                <div className={`${styles.settingBlock} ${styles.fullWidth}`}>
                  <span className={styles.settingLabel}>
                    <Bell size={16} />
                    {t.notifPrefs}
                  </span>

                  <div className={styles.notifSwitches}>
                    <label className={styles.switchRow}>
                      <input
                        type="checkbox"
                        checked={Boolean(parametres.notifInscriptions)}
                        onChange={(e) => setParametres((p) => ({ ...p, notifInscriptions: e.target.checked }))}
                      />
                      <span>{t.notifInscriptionsLbl}</span>
                    </label>

                    <label className={styles.switchRow}>
                      <input
                        type="checkbox"
                        checked={Boolean(parametres.notifCertificats)}
                        onChange={(e) => setParametres((p) => ({ ...p, notifCertificats: e.target.checked }))}
                      />
                      <span>{t.notifCertificatsLbl}</span>
                    </label>

                    <label className={styles.switchRow}>
                      <input
                        type="checkbox"
                        checked={Boolean(parametres.notifDesactivations)}
                        onChange={(e) => setParametres((p) => ({ ...p, notifDesactivations: e.target.checked }))}
                      />
                      <span>{t.notifDesactivationsLbl}</span>
                    </label>

                    <label className={styles.switchRow}>
                      <input
                        type="checkbox"
                        checked={Boolean(parametres.notifSons)}
                        onChange={(e) => setParametres((p) => ({ ...p, notifSons: e.target.checked }))}
                      />
                      <span>{t.notifSonsLbl}</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className={styles.formActions}>
                <button type="submit" className={styles.primaryButton}>
                  {t.saveSettings}
                </button>
              </div>
            </form>
          </section>

          <footer className={styles.footer}>
            <span>LEARNING PRO</span>
            <span>
              {t.spaceTitle} · {nomComplet}
            </span>
          </footer>
        </main>
      </div>

      {/* Navigation mobile */}
      <nav className={styles.bottomNav} aria-label="Navigation mobile">
        <Link href="/dashboard/formateur" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur")}`}>
          <LayoutDashboard size={18} />
          <span>Accueil</span>
        </Link>
        <Link href="/dashboard/formateur/formations" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/formations")}`}>
          <BookOpen size={18} />
          <span>Formations</span>
        </Link>
        <Link href="/dashboard/formateur/modules" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/modules")}`}>
          <Layers size={18} />
          <span>Modules</span>
        </Link>
        <Link href="/dashboard/formateur/tentatives" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/tentatives")}`}>
          <Users size={18} />
          <span>Suivi</span>
        </Link>
        <button
          type="button"
          className={`${styles.bottomNavLink} ${vueActive === "parametres" ? styles.active : ""}`}
          onClick={ouvrirParametres}
        >
          <Settings size={18} />
          <span>Réglages</span>
        </button>
        <button type="button" className={styles.bottomNavLink} onClick={() => setChatOuvert(true)}>
          <IconeIA size={18} />
          <span>IA</span>
        </button>
      </nav>

      {/* Modale Profil */}
      {showProfil && (
        <div className={styles.profilOverlay} onClick={() => setShowProfil(false)}>
          <div className={styles.profilModal} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.profilClose} onClick={() => setShowProfil(false)} aria-label="Fermer">
              <X size={16} />
            </button>

            <div className={styles.profilHeader}>
              <div className={styles.profilPhotoWrap}>
                {photoAffichee ? (
                  <img src={photoAffichee} alt={nomComplet} className={styles.profilPhoto} />
                ) : (
                  <span className={styles.profilAvatar}>{initiale}</span>
                )}
                <button type="button" className={styles.profilCamera} onClick={() => fileRef.current?.click()} aria-label="Changer la photo">
                  <Camera size={14} />
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={changerPhoto} />
              </div>
              <h2>{nomComplet}</h2>
              <span className={styles.profilRole}>Formateur</span>
            </div>

            <div className={styles.profilInfos}>
              <div className={styles.profilRow}>
                <User size={18} />
                <div>
                  <small>Nom complet</small>
                  <strong>{nomComplet}</strong>
                </div>
              </div>
              <div className={styles.profilRow}>
                <Mail size={18} />
                <div>
                  <small>Adresse e-mail</small>
                  <strong>{emailFormateur || "Non renseignée"}</strong>
                </div>
              </div>
              <div className={styles.profilRow}>
                <Clock size={18} />
                <div>
                  <small>{t.themeLabel} / {t.langLabel}</small>
                  <strong>
                    {parametres.theme === "dark" ? t.themeDark : t.themeLight} · {parametres.langue.toUpperCase()}
                  </strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              className={styles.profilFullButton}
              onClick={() => {
                setShowProfil(false);
                ouvrirParametres();
              }}
            >
              <Settings size={16} />
              <span>{t.navSettings}</span>
            </button>

            <button type="button" className={styles.profilLogout} onClick={deconnexion}>
              <LogOut size={16} />
              <span>{t.logout}</span>
            </button>
          </div>
        </div>
      )}

      {/* Assistant IA */}
      {!chatOuvert ? (
        <button type="button" className={styles.chatFab} onClick={() => setChatOuvert(true)}>
          <span className={styles.aiBadge}>
            <IconeIA size={19} />
          </span>
          <span>{t.aiAssistant}</span>
          <span className={styles.chatFabDot} />
        </button>
      ) : (
        <aside className={styles.chatBox} aria-label="Assistant IA formateur">
          <div className={styles.chatHeader}>
            <div className={styles.chatHeaderTitle}>
              <span className={styles.chatHeaderIcon}>
                <IconeIA size={20} />
              </span>
              <div>
                <strong>{t.aiAssistant}</strong>
                <small>{compteIA ? `Requêtes : ${compteIA.utilises ?? 0}/${compteIA.limite ?? "∞"}` : "Création & pédagogie"}</small>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <button
                type="button"
                className={styles.chatClose}
                onClick={effacerHistoriqueIA}
                disabled={effacementHistorique}
                title="Effacer l'historique"
                aria-label="Effacer l'historique"
              >
                <Trash2 size={15} />
              </button>
              <button type="button" className={styles.chatClose} onClick={() => setChatOuvert(false)} aria-label="Fermer le chat">
                <X size={16} />
              </button>
            </div>
          </div>

          <div className={styles.chatMessages}>
            {messages.map((m, idx) => (
              <div key={idx} className={m.role === "moi" ? styles.msgMoi : styles.msgIA}>
                {m.texte}
              </div>
            ))}
            {chatLoading && <div className={styles.msgIA}>Réflexion en cours...</div>}
            {progressionIA && <div className={styles.msgIA}>{progressionIA}</div>}
            <div ref={chatFinRef} />
          </div>

          {derniereFormationIA && (
            <div className={styles.chatAction}>
              <p>
                Formation proposée : <strong>{derniereFormationIA.titre}</strong>
              </p>
              <button type="button" className={styles.primaryButton} disabled={creationIA} onClick={utiliserFormationIA}>
                {creationIA ? "Création..." : "Créer la formation + modules"}
              </button>
            </div>
          )}

          {dernierModuleIA && (
            <div className={styles.chatAction}>
              <p>
                Module proposé : <strong>{dernierModuleIA.titreModule || dernierModuleIA.titre}</strong>
              </p>
              <select
                className={styles.settingSelect}
                value={formationCibleIA}
                onChange={(e) => setFormationCibleIA(e.target.value)}
              >
                <option value="">Choisir une formation cible...</option>
                {formations.map((f) => (
                  <option key={f.numFormation} value={f.numFormation}>
                    {f.titre}
                  </option>
                ))}
              </select>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className={styles.primaryButton} disabled={creationIA} onClick={ajouterModuleIAALaFormation}>
                  Ajouter directement
                </button>
                <button type="button" className={styles.cancelButton} onClick={utiliserModuleIA}>
                  Ouvrir l&apos;éditeur
                </button>
              </div>
            </div>
          )}

          {dernierQuizIA && (
            <div className={styles.chatAction}>
              <p>Quiz généré ({Array.isArray(dernierQuizIA) ? dernierQuizIA.length : ""} question(s)).</p>
              <button type="button" className={styles.primaryButton} onClick={utiliserQuizIA}>
                Utiliser ce quiz
              </button>
            </div>
          )}

          {dernierQuizFinalIA && (
            <div className={styles.chatAction}>
              <p>Quiz final généré pour le certificat.</p>
              <button type="button" className={styles.primaryButton} disabled={enregistrementIA} onClick={enregistrerQuizFinalIA}>
                {enregistrementIA ? "Enregistrement..." : "Enregistrer le quiz final"}
              </button>
            </div>
          )}

          <form className={styles.chatForm} onSubmit={envoyerMessageChat}>
            <input
              type="text"
              placeholder="Demandez une formation, un module ou un quiz..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <button type="submit" disabled={chatLoading || !message.trim()} aria-label="Envoyer">
              <Send size={16} />
            </button>
          </form>
        </aside>
      )}
    </div>
  );
}