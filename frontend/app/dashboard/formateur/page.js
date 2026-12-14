"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useRef,
  createElement,
} from "react";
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
  Languages,
  BellOff,
  LayoutGrid,
  Rows3,
  Monitor,
} from "lucide-react";
import styles from "./formateur.module.css";

function IconeIA(props) {
  const size = props?.size ?? 22;
  return createElement(
    "svg",
    {
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: "none",
      "aria-hidden": "true",
    },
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

const TEXTES = {
  fr: {
    workspace: "Votre espace de travail",
    dashboard: "Tableau de bord",
    menu: "Menu principal",
    formations: "Mes formations",
    modules: "Mes modules",
    quiz: "Quiz et évaluations",
    tentatives: "Tentatives des apprenants",
    certifs: "Certifications",
    profil: "Mon profil",
    assistant: "Assistant IA",
    deconnexion: "Déconnexion",
    voirProfil: "Formateur • Voir mon profil",
    creer: "Créer une formation",
    demanderIA: "Demander à l'assistant IA",
    espace: "Espace formateur",
    bienvenue: "Créez vos formations.",
    bienvenueTxt:
      "Créez vos formations, organisez vos modules, suivez les évaluations et validez les certificats de vos apprenants.",
    mesFormations: "Mes formations",
    creees: "Formations créées",
    mesModules: "Mes modules",
    modulesCrees: "Modules créés",
    avecModules: "Avec des modules",
    organisees: "Formations organisées",
    aCompleter: "À compléter",
    sansModule: "Sans module",
    enCours: "Tentatives en cours",
    enLigne: "Apprenants en ligne",
    horsLigne: "Hors ligne",
    activite: "Activité récente ou interrompue",
    reussis: "Quiz réussis",
    tentativesReussies: "Tentatives réussies",
    aExaminer: "Certificats à examiner",
    demandes: "Demandes en attente",
    accesRapide: "Accès rapide",
    gererActivites: "Gérer mes activités",
    apercu: "Aperçu de mes formations",
    dernieres3: "Les 3 dernières. La liste complète est sur la page Formations.",
    toutVoir: "Tout voir →",
    rechercheRapide: "Recherche rapide",
    rechercher: "Rechercher une formation...",
    dernieresTentatives: "Dernières tentatives",
    aucuneTentative: "Aucune tentative pour le moment.",
    parametres: "Paramètres",
    apparence: "Apparence",
    theme: "Thème",
    clair: "Clair",
    sombre: "Sombre",
    auto: "Auto (système)",
    langue: "Langue",
    francais: "Français",
    anglais: "English",
    notifications: "Notifications",
    notifOn: "Notifications activées",
    notifOff: "Notifications coupées",
    affichage: "Affichage",
    confortable: "Confortable",
    compact: "Compact",
    reinitialiser: "Réinitialiser",
    fermer: "Fermer",
    notificationsTitre: "Notifications",
    aucuneNotif: "Aucune notification pour le moment.",
    gererFormation: "Gérer cette formation →",
    supprimer: "Supprimer la formation",
    suppBloquee: "Suppression bloquée — désactivée",
    contenuDispo: "Contenu disponible",
    desactivee: "Désactivée par l'admin",
  },
  en: {
    workspace: "Your workspace",
    dashboard: "Dashboard",
    menu: "Main menu",
    formations: "My courses",
    modules: "My modules",
    quiz: "Quizzes & assessments",
    tentatives: "Learner attempts",
    certifs: "Certifications",
    profil: "My profile",
    assistant: "AI Assistant",
    deconnexion: "Log out",
    voirProfil: "Trainer • View my profile",
    creer: "Create a course",
    demanderIA: "Ask the AI assistant",
    espace: "Trainer space",
    bienvenue: "Create your courses.",
    bienvenueTxt:
      "Create your courses, organise your modules, track assessments and validate your learners' certificates.",
    mesFormations: "My courses",
    creees: "Courses created",
    mesModules: "My modules",
    modulesCrees: "Modules created",
    avecModules: "With modules",
    organisees: "Organised courses",
    aCompleter: "To complete",
    sansModule: "No module",
    enCours: "Attempts in progress",
    enLigne: "Learners online",
    horsLigne: "Offline",
    activite: "Recent or interrupted activity",
    reussis: "Passed quizzes",
    tentativesReussies: "Successful attempts",
    aExaminer: "Certificates to review",
    demandes: "Pending requests",
    accesRapide: "Quick access",
    gererActivites: "Manage my activities",
    apercu: "My courses overview",
    dernieres3: "The last 3. Full list on the Courses page.",
    toutVoir: "See all →",
    rechercheRapide: "Quick search",
    rechercher: "Search a course...",
    dernieresTentatives: "Latest attempts",
    aucuneTentative: "No attempts yet.",
    parametres: "Settings",
    apparence: "Appearance",
    theme: "Theme",
    clair: "Light",
    sombre: "Dark",
    auto: "Auto (system)",
    langue: "Language",
    francais: "Français",
    anglais: "English",
    notifications: "Notifications",
    notifOn: "Notifications on",
    notifOff: "Notifications muted",
    affichage: "Display",
    confortable: "Comfortable",
    compact: "Compact",
    reinitialiser: "Reset",
    fermer: "Close",
    notificationsTitre: "Notifications",
    aucuneNotif: "No notifications yet.",
    gererFormation: "Manage this course →",
    supprimer: "Delete course",
    suppBloquee: "Delete blocked — disabled",
    contenuDispo: "Content available",
    desactivee: "Disabled by admin",
  },
};

function obtenirBaseApi() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const n = String(base).replace(/\/$/, "");
  if (n.endsWith("/api")) return `${n}/formateur`;
  return `${n}/api/formateur`;
}
const API = obtenirBaseApi();

function obtenirBaseAi() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const n = String(base).replace(/\/$/, "");
  if (n.endsWith("/api")) return n;
  return `${n}/api`;
}
const API_AI = obtenirBaseAi();

const INTERVALLE_TENTATIVES = 5000;
const DELAI_HORS_LIGNE = 30000;
const formationInitiale = { titre: "", description: "", dateDebut: "", dateFin: "" };

class ApiError extends Error {
  constructor(m, s = 0) {
    super(m);
    this.status = s;
  }
}

function obtenirToken() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("token") || localStorage.getItem("token");
}

async function apiRequest(endpoint, options = {}) {
  const token = obtenirToken();
  if (!token) throw new ApiError("Votre session a expiré.", 401);
  let r;
  try {
    r = await fetch(`${API}${endpoint}`, {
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
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 || r.status === 403)
    throw new ApiError(d.message || "Accès refusé. Veuillez vous reconnecter.", r.status);
  if (!r.ok) throw new ApiError(d.message || "Une erreur est survenue.", r.status);
  return d;
}

async function apiAi(endpoint, body) {
  const token = obtenirToken();
  if (!token) throw new ApiError("Votre session a expiré.", 401);
  let res;
  try {
    res = await fetch(`${API_AI}${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ApiError("Impossible de contacter le serveur.");
  }
  const d = await res.json().catch(() => ({}));
  if (d?.reponse) return d;
  if (!res.ok) throw new ApiError(d.message || "Erreur IA", res.status);
  return d;
}

async function apiAiGeneral(endpoint, method = "GET") {
  const token = obtenirToken();
  if (!token) throw new ApiError("Votre session a expiré.", 401);
  let res;
  try {
    res = await fetch(`${API_AI}${endpoint}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    throw new ApiError("Impossible de contacter le serveur.");
  }
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(d.message || "Erreur IA", res.status);
  return d;
}

function extraireListe(data, p) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[p])) return data[p];
  return [];
}

async function recupererDonnees(signal) {
  const [a, b] = await Promise.all([
    apiRequest("/formations", { signal }),
    apiRequest("/modules", { signal }),
  ]);
  return {
    formations: extraireListe(a, "formations"),
    modules: extraireListe(b, "modules"),
  };
}

function obtenirUtilisateurDepuisToken() {
  try {
    const t = obtenirToken();
    if (!t) return null;
    const p = t.split(".")[1];
    if (!p) return null;
    const b = p.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(
      decodeURIComponent(
        atob(b)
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
  const brutNom = u.nomComplet || u.nom_complet || u.fullName || u.displayName || "";
  let nomComplet = "";
  if (brutNom?.trim()) nomComplet = brutNom.trim();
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
      const d = await apiRequest(ep, { signal });
      const n = normaliserUtilisateur(d);
      if (n && (n.nomComplet || n.email)) return n;
    } catch (e) {
      if (e?.status === 401 || e?.status === 403) throw e;
      continue;
    }
  }
  try {
    const s = localStorage.getItem("utilisateur") || localStorage.getItem("user");
    if (s) {
      const n = normaliserUtilisateur(JSON.parse(s));
      if (n && (n.nomComplet || n.email)) return n;
    }
  } catch {}
  return normaliserUtilisateur(obtenirUtilisateurDepuisToken());
}

function formaterDate(date, lang = "fr") {
  if (!date) return lang === "en" ? "Not set" : "Non définie";
  const v = String(date).slice(0, 10);
  const r = new Date(`${v}T00:00:00`);
  return Number.isNaN(r.getTime())
    ? v
    : r.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR");
}

function formaterHeure(date) {
  if (!date) return "—";
  const r = new Date(date);
  return Number.isNaN(r.getTime())
    ? "—"
    : r.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function estActif(f) {
  if (!f) return false;
  const v = f.actif;
  if (v === false || v === 0 || v === "0" || v === "false") return false;
  return f.statut !== "inactif" && f.etat !== "desactive";
}

function obtenirEtatTentative(t) {
  if (t.statut === "terminee") return "terminee";
  if (typeof t.enLigneReel === "boolean")
    return t.enLigneReel ? "en_ligne" : "hors_ligne";
  const d = t.derniereActivite ? new Date(t.derniereActivite).getTime() : 0;
  return t.estEnLigne && Date.now() - d <= DELAI_HORS_LIGNE
    ? "en_ligne"
    : "hors_ligne";
}

function obtenirNomApprenant(t) {
  const a = t.apprenant || t.utilisateur || {};
  return (
    t.nomApprenant ||
    [a.prenom, a.nom].filter(Boolean).join(" ") ||
    `Apprenant #${t.idApprenant ?? "?"}`
  );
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
  const s = obtenirScore(t);
  const seuil = t.seuilReussite ?? t.quiz?.seuilReussite;
  if (s != null && seuil != null) return Number(s) >= Number(seuil);
  return false;
}

function formaterBadgeNotifications(n) {
  if (n <= 0) return "";
  if (n > 15) return "15+";
  return String(n);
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
    formationIA?.modules ||
    formationIA?.Modules ||
    formationIA?.chapitres ||
    formationIA?.lessons ||
    [];
  if (!Array.isArray(brut)) return [];
  return brut.map((m, i) => {
    let c = m.contenu;
    if (typeof c === "string") {
      try {
        c = JSON.parse(c);
      } catch {
        c = { type: "texte", texte: c, blocs: [] };
      }
    }
    if (Array.isArray(c)) c = { type: "texte", texte: "", blocs: [], contenus: c };
    if (!c || typeof c !== "object") c = { type: "texte", texte: "", blocs: [] };
    const rb =
      Array.isArray(c.contenus) && c.contenus.length
        ? c.contenus
        : m.contenus || m.resources || m.ressources || m.liens || [];
    const ressources = (Array.isArray(rb) ? rb : [])
      .map((x) => ({
        type: x.type || x.categorie || "url",
        titre: String(x.titre || x.nom || "").slice(0, 100),
        description: String(x.description || "").slice(0, 250),
        url: x.url || x.lienSuggere || x.lien || "",
      }))
      .filter((x) => x.url);
    const titreModule = String(
      m.titreModule || m.titre || m.nomModule || m.nom || `Module ${i + 1}`
    ).slice(0, 150);
    const descriptionModule = String(
      m.descriptionModule || m.description || m.resume || ""
    ).slice(0, 250);
    const ordre = Number(m.ordre ?? m.ordreModule ?? i + 1) || i + 1;
    return {
      titreModule,
      descriptionModule,
      ordre,
      contenu: {
        type: "texte",
        texte: String(c.texte || ""),
        blocs: Array.isArray(c.blocs) ? c.blocs : [],
        contenus: ressources,
        quizFin: Array.isArray(c.quizFin) ? c.quizFin : [],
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

  // ---------- PARAMÈTRES (global via localStorage) ----------
  const [theme, setTheme] = useState(() =>
    typeof window === "undefined" ? "auto" : localStorage.getItem("lp-theme") || "auto"
  );
  const [langue, setLangue] = useState(() =>
    typeof window === "undefined" ? "fr" : localStorage.getItem("lp-lang") || "fr"
  );
  const [notifActive, setNotifActive] = useState(() => {
    if (typeof window === "undefined") return true;
    const v = localStorage.getItem("lp-notif");
    return v === null ? true : v === "1";
  });
  const [densite, setDensite] = useState(() =>
    typeof window === "undefined"
      ? "confortable"
      : localStorage.getItem("lp-density") || "confortable"
  );
  const [showParametres, setShowParametres] = useState(false);
  const paramRef = useRef(null);
  const t = TEXTES[langue] || TEXTES.fr;

  useEffect(() => {
    localStorage.setItem("lp-theme", theme);
    localStorage.setItem("lp-lang", langue);
    localStorage.setItem("lp-notif", notifActive ? "1" : "0");
    localStorage.setItem("lp-density", densite);
  }, [theme, langue, notifActive, densite]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark =
        theme === "sombre" ||
        theme === "dark" ||
        (theme === "auto" && mq.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    if (!showParametres) return;
    const f = (e) => {
      if (paramRef.current && !paramRef.current.contains(e.target))
        setShowParametres(false);
    };
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, [showParametres]);

  const resetParametres = () => {
    setTheme("auto");
    setLangue("fr");
    setNotifActive(true);
    setDensite("confortable");
  };

  // ---------- ÉTATS ----------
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
  const [notificationsVues, setNotificationsVues] = useState(() =>
    typeof window === "undefined" ? [] : lireNotificationsVues()
  );
  const [photoProfil, setPhotoProfil] = useState(() =>
    typeof window === "undefined"
      ? ""
      : localStorage.getItem("photoProfilFormateur") || ""
  );
  const fileRef = useRef(null);
  const notifRef = useRef(null);

  const [chatOuvert, setChatOuvert] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "ia",
      texte: "Bonjour, comment je peux vous aider ? Formation, module ou quiz ?",
    },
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
        if (hist.length > 0)
          setMessages(
            hist.map((h) => ({
              role: h.role === "assistant" ? "ia" : "moi",
              texte: h.content || h.texte || "",
            }))
          );
      } catch {
      } finally {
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
      setMessages([
        {
          role: "ia",
          texte: "Bonjour, comment je peux vous aider ? Formation, module ou quiz ?",
        },
      ]);
      setDerniereFormationIA(null);
      setDernierModuleIA(null);
      setDernierQuizIA(null);
      setDernierQuizFinalIA(null);
    } catch {
      setMessages((p) => [
        ...p,
        { role: "ia", texte: "Désolé, je n'ai pas pu effacer l'historique." },
      ]);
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
      if (!token) throw new Error("Session expirée.");
      const res = await fetch(`${API_AI}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: texte,
          numFormation: formationCibleIA ? Number(formationCibleIA) : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (data?.compte) setCompteIA(data.compte);
      const rep = data?.reponse || data?.conseil || data?.texte || "";
      if (rep) setMessages((p) => [...p, { role: "ia", texte: rep }]);
      else if (!res.ok)
        setMessages((p) => [
          ...p,
          { role: "ia", texte: "Désolé, j'ai eu un petit souci 😅 Réessaie." },
        ]);
      else
        setMessages((p) => [
          ...p,
          { role: "ia", texte: "Je n'ai pas compris, tu peux reformuler ?" },
        ]);
      if (data.action === "creer_formation" && data.formation)
        setDerniereFormationIA(data.formation);
      if (data.action === "creer_module" && data.module)
        setDernierModuleIA(data.module);
      if (data.action === "generer_quiz" && data.questions)
        setDernierQuizIA(data.questions);
      if (data.action === "quiz_final" && data.quizFinal)
        setDernierQuizFinalIA(data.quizFinal);
    } catch {
      setMessages((p) => [
        ...p,
        { role: "ia", texte: "Désolé, je n'arrive pas à joindre le serveur IA 😅" },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  async function creerUnModuleIA(moduleIA, numFormation) {
    const titreModule = String(moduleIA.titreModule || moduleIA.titre || "").slice(0, 150);
    const descriptionModule = String(
      moduleIA.descriptionModule || moduleIA.description || ""
    ).slice(0, 250);
    const ordre = Number(moduleIA.ordre || moduleIA.ordreModule || 1) || 1;
    const moduleNormalise =
      moduleIA.contenu && typeof moduleIA.contenu === "object" && !Array.isArray(moduleIA.contenu)
        ? moduleIA
        : normaliserModulesIA({ modules: [moduleIA] })[0];
    return await apiRequest("/modules", {
      method: "POST",
      body: JSON.stringify({
        titreModule,
        descriptionModule,
        ordre,
        numFormation: Number(numFormation),
        contenu: moduleNormalise.contenu,
      }),
    });
  }

  async function utiliserFormationIA() {
    if (!derniereFormationIA || creationIA) return;
    setCreationIA(true);
    setProgressionIA("Création de la formation...");
    try {
      const dateDebut =
        derniereFormationIA.dateDebut || new Date().toISOString().slice(0, 10);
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
        created?.numFormation ??
        created?.idFormation ??
        created?.id ??
        created?.num_formation;
      if (!numFormation) throw new Error("numFormation introuvable.");
      const modulesIA = normaliserModulesIA(derniereFormationIA);
      if (modulesIA.length === 0) {
        afficherMessage(
          "Formation créée, mais l'IA n'a proposé aucun module.",
          "erreur"
        );
        setCreationIA(false);
        setProgressionIA("");
        return;
      }
      let crees = 0;
      const echecs = [];
      for (let i = 0; i < modulesIA.length; i++) {
        setProgressionIA(
          `Création du module ${i + 1}/${modulesIA.length} : ${modulesIA[i].titreModule}...`
        );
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
        setProgressionIA("Génération du quiz final...");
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
      if (echecs.length > 0)
        afficherMessage(
          `Formation créée, mais ${echecs.length} module(s) non créé(s) : ${echecs.join(" | ")}${infoQuizFinal}${
            erreurQuizFinal ? ` Quiz final non créé : ${erreurQuizFinal}` : ""
          }`,
          "erreur"
        );
      else if (erreurQuizFinal)
        afficherMessage(
          `Formation créée avec ${crees} module(s), mais le quiz final n'a pas pu être créé : ${erreurQuizFinal}`,
          "erreur"
        );
      else
        afficherMessage(`Formation créée avec ${crees} module(s).${infoQuizFinal}`);
    } catch (err) {
      afficherMessage(
        "Impossible de créer la formation de l'IA : " + err.message,
        "erreur"
      );
    } finally {
      setCreationIA(false);
      setProgressionIA("");
    }
  }

  function utiliserModuleIA() {
    if (!dernierModuleIA) return;
    const n = normaliserModulesIA({ modules: [dernierModuleIA] })[0] || dernierModuleIA;
    localStorage.setItem("moduleIA", JSON.stringify(n));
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
      afficherMessage(
        "Choisis d'abord la formation concernée dans la liste du chat.",
        "erreur"
      );
      return;
    }
    const formation = formations.find(
      (f) => String(f.numFormation) === String(formationCibleIA)
    );
    if (formation && !estActif(formation)) {
      afficherMessage(
        `La formation "${formation.titre}" a été désactivée par l'administrateur.`,
        "erreur"
      );
      return;
    }
    setCreationIA(true);
    setProgressionIA("Ajout du module...");
    try {
      const existants = obtenirModules(formationCibleIA);
      const ordre =
        existants.reduce((m, x) => Math.max(m, Number(x.ordre) || 0), 0) + 1;
      const normalise = normaliserModulesIA({ modules: [dernierModuleIA] })[0];
      await creerUnModuleIA({ ...normalise, ordre }, formationCibleIA);
      await chargerDashboard();
      setDernierModuleIA(null);
      setChatOuvert(false);
      afficherMessage(`Module « ${normalise.titreModule} » ajouté.`);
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
      afficherMessage("Quiz final enregistré.");
    } catch (err) {
      afficherMessage(
        "Impossible d'enregistrer le quiz final : " + err.message,
        "erreur"
      );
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
      setErreur(error.message || "Impossible de charger.");
      if (error.status === 401 || error.status === 403) router.replace("/connexion");
      return false;
    }
  }, [router]);

  useEffect(() => {
    const c = new AbortController();
    if (!obtenirToken()) {
      router.replace("/connexion");
      return () => c.abort();
    }
    Promise.all([
      recupererProfilFormateur(c.signal),
      recupererDonnees(c.signal),
    ])
      .then(([profil, donnees]) => {
        if (c.signal.aborted) return;
        setUtilisateur(profil);
        setFormations(donnees.formations);
        setModules(donnees.modules);
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setErreur(error.message || "Impossible de charger.");
        if (error.status === 401 || error.status === 403)
          router.replace("/connexion");
      })
      .finally(() => {
        if (!c.signal.aborted) setChargement(false);
      });
    return () => c.abort();
  }, [router]);

  useEffect(() => {
    if (!obtenirToken()) return;
    const c = new AbortController();
    const charger = () =>
      apiRequest("/tentatives", { signal: c.signal })
        .then((d) => {
          if (!c.signal.aborted) setTentatives(extraireListe(d, "tentatives"));
        })
        .catch(() => {});
    charger();
    const iv = setInterval(charger, INTERVALLE_TENTATIVES);
    return () => {
      clearInterval(iv);
      c.abort();
    };
  }, []);

  useEffect(() => {
    if (!obtenirToken()) return;
    const c = new AbortController();
    const charger = () =>
      apiRequest("/inscriptions", { signal: c.signal })
        .then((d) => {
          if (!c.signal.aborted) setInscriptions(extraireListe(d, "inscriptions"));
        })
        .catch(() => {
          if (!c.signal.aborted) setInscriptions([]);
        });
    charger();
    const iv = setInterval(charger, INTERVALLE_TENTATIVES);
    return () => {
      clearInterval(iv);
      c.abort();
    };
  }, []);

  useEffect(() => {
    if (!showNotifications) return;
    const fermer = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target))
        setShowNotifications(false);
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

  const obtenirModules = useCallback(
    (numFormation) =>
      modules
        .filter((m) => String(m.numFormation) === String(numFormation))
        .sort((a, b) => Number(a.ordre || 0) - Number(b.ordre || 0)),
    [modules]
  );

  const nombreModules = modules.length;
  const formationsAvecModules = formations.filter(
    (f) => obtenirModules(f.numFormation).length > 0
  ).length;
  const formationsSansModules = formations.length - formationsAvecModules;

  const nomComplet =
    utilisateur?.nomComplet ||
    `${utilisateur?.prenom || ""} ${utilisateur?.nom || ""}`.trim() ||
    utilisateur?.username ||
    "Formateur";
  const emailFormateur = utilisateur?.email || "";
  const initiale = String(nomComplet || "F").charAt(0).toUpperCase();
  const photoAffichee = photoProfil || utilisateur?.photo || "";

  const nombreEnLigne = tentatives.filter(
    (t) => obtenirEtatTentative(t) === "en_ligne"
  ).length;
  const nombreHorsLigne = tentatives.filter(
    (t) => obtenirEtatTentative(t) === "hors_ligne"
  ).length;
  const tentativesTerminees = tentatives.filter(
    (t) => normaliserTexte(t.statut) === "terminee"
  );
  const tentativesReussies = tentativesTerminees.filter(tentativeReussie);
  const certificatsEnAttente = tentativesReussies.filter((t) =>
    ["enattente", "pending", "nonvalide", "nonattribue", ""].includes(
      normaliserTexte(obtenirStatutCertificat(t))
    )
  );
  const certificatsValides = tentativesReussies.filter((t) =>
    ["validee", "valide", "approved", "approuve"].includes(
      normaliserTexte(obtenirStatutCertificat(t))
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
          titre: `Votre formation "${f.titre}" a été désactivée`,
          texte: "Désactivée par l'administrateur.",
          lien: "/dashboard/formateur/formations",
          lienTexte: "Voir mes formations →",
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
        titre: `${obtenirNomApprenantInscription(ins)} a suivi votre formation`,
        texte: `Nouvel apprenant inscrit à "${obtenirTitreFormationInscription(
          ins,
          formations
        )}".`,
        lien: "/dashboard/formateur/tentatives",
        lienTexte: "Voir les apprenants →",
      });
    });
    certificatsEnAttente.slice(0, 5).forEach((t) => {
      liste.push({
        id: `certificat-${t.idTentative}`,
        type: "certificat",
        titre: `${obtenirNomApprenant(t)} a réussi son quiz`,
        texte: "En attente de votre validation.",
        lien: "/dashboard/formateur/certificats",
        lienTexte: "Valider le certificat →",
      });
    });
    return liste;
  }, [formations, inscriptions, certificatsEnAttente]);

  const notificationsNonVues = notifActive
    ? notifications.filter((n) => !notificationsVues.includes(n.id))
    : [];
  const badgeNotifications = formaterBadgeNotifications(notificationsNonVues.length);

  const marquerNotificationsVues = () => {
    if (notifications.length === 0) return;
    setNotificationsVues((prev) => {
      const fusion = Array.from(
        new Set([...prev, ...notifications.map((n) => n.id)])
      );
      try {
        localStorage.setItem(
          "notificationsVuesFormateur",
          JSON.stringify(fusion)
        );
      } catch {}
      return fusion;
    });
  };

  const basculerNotifications = () => {
    if (!showNotifications) {
      setShowNotifications(true);
      marquerNotificationsVues();
    } else setShowNotifications(false);
  };

  const afficherMessage = (m, type = "succes") => {
    if (type === "erreur") {
      setErreur(m);
      setSucces("");
    } else {
      setSucces(m);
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
    if (!formationEnCours.titre.trim())
      return afficherMessage("Le titre de la formation est obligatoire.", "erreur");
    if (!formationEnCours.dateDebut)
      return afficherMessage("La date de début est obligatoire.", "erreur");
    if (
      formationEnCours.dateFin &&
      formationEnCours.dateFin < formationEnCours.dateDebut
    )
      return afficherMessage(
        "La date de fin doit être postérieure à la date de début.",
        "erreur"
      );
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
      if (await chargerDashboard())
        afficherMessage("Formation créée avec succès.");
    } catch (error) {
      afficherMessage(error.message, "erreur");
    } finally {
      setCreationFormation(false);
    }
  };

  const supprimerFormation = async (numFormation) => {
    const formation = formations.find(
      (f) => String(f.numFormation) === String(numFormation)
    );
    if (formation && !estActif(formation)) {
      afficherMessage(
        `La formation "${formation.titre}" a été désactivée.`,
        "erreur"
      );
      return;
    }
    if (!window.confirm("Voulez-vous vraiment supprimer cette formation ?"))
      return;
    try {
      await apiRequest(`/formations/${numFormation}`, { method: "DELETE" });
      if (await chargerDashboard())
        afficherMessage("Formation supprimée avec succès.");
    } catch (error) {
      afficherMessage(error.message, "erreur");
    }
  };

  const fermerSession = () => {
    sessionStorage.removeItem("token");
    localStorage.removeItem("token");
    localStorage.removeItem("utilisateur");
    localStorage.removeItem("user");
    router.replace("/connexion");
  };

  return (
    <div
      className={`${styles.dashboard} ${
        densite === "compact" ? styles.compact : ""
      }`}
    >
      {/* ========== SIDEBAR ========== */}
      <aside className={styles.sidebar}>
        <Link href="/dashboard/formateur" className={styles.logo}>
          <span className={styles.logoIcon}>L</span>
          <span>
            LEARNING <strong>PRO</strong>
          </span>
        </Link>

        <div className={styles.sidebarLabel}>{t.menu}</div>

        <nav className={styles.navigation}>
          <Link
            href="/dashboard/formateur"
            className={`${styles.navLink} ${estActifLien("/dashboard/formateur")}`}
          >
            <LayoutDashboard size={20} strokeWidth={2} />
            {t.dashboard}
          </Link>
          <Link
            href="/dashboard/formateur/formations"
            className={`${styles.navLink} ${estActifLien(
              "/dashboard/formateur/formations"
            )}`}
          >
            <BookOpen size={20} strokeWidth={2} />
            {t.formations}
          </Link>
          <Link
            href="/dashboard/formateur/modules"
            className={`${styles.navLink} ${estActifLien(
              "/dashboard/formateur/modules"
            )}`}
          >
            <Layers size={20} strokeWidth={2} />
            {t.modules}
          </Link>
          <Link
            href="/dashboard/formateur/quiz"
            className={`${styles.navLink} ${estActifLien("/dashboard/formateur/quiz")}`}
          >
            <FileText size={20} strokeWidth={2} />
            {t.quiz}
          </Link>
          <Link
            href="/dashboard/formateur/tentatives"
            className={`${styles.navLink} ${estActifLien(
              "/dashboard/formateur/tentatives"
            )}`}
          >
            <Clock size={20} strokeWidth={2} />
            {t.tentatives}
          </Link>
          <Link
            href="/dashboard/formateur/certificats"
            className={`${styles.navLink} ${estActifLien(
              "/dashboard/formateur/certificats"
            )}`}
          >
            <Trophy size={20} strokeWidth={2} />
            {t.certifs}
          </Link>
          <Link
            href="/dashboard/formateur/profil"
            className={`${styles.navLink} ${estActifLien(
              "/dashboard/formateur/profil"
            )}`}
          >
            <User size={20} strokeWidth={2} />
            {t.profil}
          </Link>

          <button
            type="button"
            className={`${styles.navLink} ${styles.navAssistant}`}
            onClick={() => setChatOuvert(true)}
          >
            <IconeIA size={20} />
            {t.assistant}
            <span className={styles.navAssistantDot} />
          </button>
        </nav>

        <div className={styles.sidebarBottom}>
          <button
            type="button"
            className={styles.profileMiniButton}
            onClick={() => setShowProfil(true)}
          >
            <div className={styles.sidebarProfile}>
              {photoAffichee ? (
                <img
                  src={photoAffichee}
                  alt="Profil"
                  className={styles.avatarImg}
                />
              ) : (
                <div className={styles.avatar}>{initiale}</div>
              )}
              <div className={styles.profileInfo}>
                <strong>{nomComplet}</strong>
                <span>{t.voirProfil}</span>
              </div>
            </div>
          </button>

          <button
            type="button"
            className={styles.logoutButton}
            onClick={fermerSession}
          >
            <LogOut size={18} strokeWidth={2} />
            {t.deconnexion}
          </button>
        </div>
      </aside>

      {/* ========== MAIN ========== */}
      <main className={styles.main}>
        <header className={styles.topbar}>
          <div>
            <span className={styles.topbarSubtitle}>{t.workspace}</span>
            <h1>{t.dashboard}</h1>
          </div>

          <div className={styles.topbarActions}>
            {/* Notifications */}
            <div ref={notifRef} className={styles.notifWrap}>
              <button
                type="button"
                onClick={basculerNotifications}
                aria-label="Notifications"
                className={`${styles.notifButton} ${
                  showNotifications ? styles.notifButtonOpen : ""
                }`}
              >
                <Bell size={20} strokeWidth={2.1} />
                {badgeNotifications && (
                  <span className={styles.notifBadge}>{badgeNotifications}</span>
                )}
              </button>

              {showNotifications && (
                <div className={styles.notifPanel}>
                  <div className={styles.notifHead}>
                    <strong>{t.notificationsTitre}</strong>
                    <button
                      type="button"
                      className={styles.notifClose}
                      onClick={() => setShowNotifications(false)}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {!notifActive ? (
                    <p className={styles.notifEmpty}>{t.notifOff}</p>
                  ) : notifications.length === 0 ? (
                    <p className={styles.notifEmpty}>{t.aucuneNotif}</p>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.lien}
                        onClick={() => setShowNotifications(false)}
                        className={`${styles.notifItem} ${
                          notificationsVues.includes(n.id)
                            ? ""
                            : styles.notifItemNew
                        }`}
                      >
                        <span
                          className={`${styles.notifIcon} ${
                            n.type === "desactivee"
                              ? styles.notifIconDesactivee
                              : n.type === "inscription"
                              ? styles.notifIconInscription
                              : styles.notifIconCertificat
                          }`}
                        >
                          {n.type === "desactivee" ? (
                            <ShieldAlert size={18} />
                          ) : n.type === "inscription" ? (
                            <Users size={18} />
                          ) : (
                            <Award size={18} />
                          )}
                        </span>
                        <span>
                          <span className={styles.notifTitle}>{n.titre}</span>
                          <span className={styles.notifText}>{n.texte}</span>
                          <span className={styles.notifLink}>{n.lienTexte}</span>
                        </span>
                      </Link>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* ========== PARAMÈTRES ========== */}
            <div ref={paramRef} className={styles.notifWrap}>
              <button
                type="button"
                onClick={() => setShowParametres((v) => !v)}
                aria-label={t.parametres}
                title={t.parametres}
                className={`${styles.notifButton} ${
                  showParametres ? styles.notifButtonOpen : ""
                }`}
              >
                <Settings size={20} strokeWidth={2.1} />
                {!notifActive && <span className={styles.paramDot} />}
              </button>

              {showParametres && (
                <div className={styles.paramPanel}>
                  <div className={styles.paramHead}>
                    <div className={styles.paramHeadTitle}>
                      <Settings size={18} strokeWidth={2.2} />
                      <strong>{t.parametres}</strong>
                    </div>
                    <button
                      type="button"
                      className={styles.notifClose}
                      onClick={() => setShowParametres(false)}
                      aria-label={t.fermer}
                    >
                      <X size={18} />
                    </button>
                  </div>

                  {/* Apparence */}
                  <div className={styles.paramSection}>
                    <div className={styles.paramSectionLabel}>
                      <Sun size={15} strokeWidth={2.2} />
                      <span>{t.apparence}</span>
                    </div>
                    <div className={styles.paramGroup}>
                      <span className={styles.paramLabel}>{t.theme}</span>
                      <div className={styles.paramOptions}>
                        {[
                          { value: "auto", label: t.auto, icon: <Monitor size={15} /> },
                          { value: "clair", label: t.clair, icon: <Sun size={15} /> },
                          { value: "sombre", label: t.sombre, icon: <Moon size={15} /> },
                        ].map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => setTheme(opt.value)}
                            className={`${styles.paramOption} ${
                              theme === opt.value ? styles.paramOptionActive : ""
                            }`}
                          >
                            {opt.icon}
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Langue */}
                  <div className={styles.paramSection}>
                    <div className={styles.paramSectionLabel}>
                      <Languages size={15} strokeWidth={2.2} />
                      <span>{t.langue}</span>
                    </div>
                    <div className={styles.paramOptions}>
                      <button
                        type="button"
                        onClick={() => setLangue("fr")}
                        className={`${styles.paramOption} ${
                          langue === "fr" ? styles.paramOptionActive : ""
                        }`}
                      >
                        🇫🇷 {t.francais}
                      </button>
                      <button
                        type="button"
                        onClick={() => setLangue("en")}
                        className={`${styles.paramOption} ${
                          langue === "en" ? styles.paramOptionActive : ""
                        }`}
                      >
                        🇬🇧 {t.anglais}
                      </button>
                    </div>
                  </div>

                  {/* Notifications */}
                  <div className={styles.paramSection}>
                    <div className={styles.paramSectionLabel}>
                      {notifActive ? (
                        <Bell size={15} strokeWidth={2.2} />
                      ) : (
                        <BellOff size={15} strokeWidth={2.2} />
                      )}
                      <span>{t.notifications}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setNotifActive((v) => !v)}
                      className={`${styles.paramToggle} ${
                        notifActive ? styles.paramToggleOn : ""
                      }`}
                    >
                      <span className={styles.paramToggleTrack}>
                        <span className={styles.paramToggleKnob} />
                      </span>
                      <span className={styles.paramToggleText}>
                        {notifActive ? t.notifOn : t.notifOff}
                      </span>
                    </button>
                  </div>

                  {/* Affichage */}
                  <div className={styles.paramSection}>
                    <div className={styles.paramSectionLabel}>
                      <LayoutGrid size={15} strokeWidth={2.2} />
                      <span>{t.affichage}</span>
                    </div>
                    <div className={styles.paramOptions}>
                      <button
                        type="button"
                        onClick={() => setDensite("confortable")}
                        className={`${styles.paramOption} ${
                          densite === "confortable" ? styles.paramOptionActive : ""
                        }`}
                      >
                        <Rows3 size={15} />
                        {t.confortable}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDensite("compact")}
                        className={`${styles.paramOption} ${
                          densite === "compact" ? styles.paramOptionActive : ""
                        }`}
                      >
                        <LayoutGrid size={15} />
                        {t.compact}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    className={styles.paramReset}
                    onClick={resetParametres}
                  >
                    {t.reinitialiser}
                  </button>
                </div>
              )}
            </div>

            {/* Assistant */}
            <button
              type="button"
              className={styles.topAssistantButton}
              onClick={() => setChatOuvert(true)}
            >
              <IconeIA size={18} />
              {t.assistant}
              <span className={styles.assistantDot} />
            </button>

            {/* Profil topbar */}
            <button
              type="button"
              className={styles.topProfileButton}
              onClick={() => setShowProfil(true)}
            >
              <div className={styles.topbarUser}>
                {photoAffichee ? (
                  <img
                    src={photoAffichee}
                    alt="Profil"
                    className={styles.avatarImg}
                  />
                ) : (
                  <div className={styles.avatarSmall}>{initiale}</div>
                )}
                <div>
                  <strong>{nomComplet}</strong>
                  <span>Formateur</span>
                </div>
              </div>
            </button>
          </div>
        </header>

        <div className={styles.content}>
          {/* Welcome */}
          <section className={styles.welcome}>
            <div className={styles.welcomeText}>
              <span className={styles.welcomeTag}>{t.espace}</span>
              <h2>{t.bienvenue}</h2>
              <p>{t.bienvenueTxt}</p>
              <div className={styles.welcomeActions}>
                <button
                  type="button"
                  className={styles.welcomeButton}
                  onClick={ouvrirFormulaireFormation}
                >
                  <Plus size={18} strokeWidth={2.2} />
                  {t.creer}
                </button>
                <button
                  type="button"
                  className={styles.welcomeAssistantButton}
                  onClick={() => setChatOuvert(true)}
                >
                  <IconeIA size={18} />
                  {t.demanderIA}
                </button>
              </div>
            </div>
            <div className={styles.welcomeDecoration}>
              <div className={styles.decorationCircle}>
                <GraduationCap size={48} strokeWidth={1.6} />
              </div>
              <div className={styles.decorationText}>
                <strong>Enseignez.</strong>
                <strong>Partagez.</strong>
                <strong>Faites progresser.</strong>
              </div>
            </div>
          </section>

          {erreur && (
            <div className={styles.errorMessage}>
              <AlertTriangle size={18} />
              {erreur}
              <button type="button" onClick={() => setErreur("")}>
                <X size={16} />
              </button>
            </div>
          )}
          {succes && (
            <div className={styles.successMessage}>
              <CheckCircle2 size={18} />
              {succes}
              <button type="button" onClick={() => setSucces("")}>
                <X size={16} />
              </button>
            </div>
          )}

          {/* Stats 1 */}
          <section className={styles.statsGrid}>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}>
                <BookOpen size={22} strokeWidth={2} />
              </div>
              <div>
                <span>{t.mesFormations}</span>
                <strong>{chargement ? "—" : formations.length}</strong>
                <small>{t.creees}</small>
              </div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}>
                <Layers size={22} strokeWidth={2} />
              </div>
              <div>
                <span>{t.mesModules}</span>
                <strong>{chargement ? "—" : nombreModules}</strong>
                <small>{t.modulesCrees}</small>
              </div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
                <CheckCircle2 size={22} strokeWidth={2} />
              </div>
              <div>
                <span>{t.avecModules}</span>
                <strong>{formationsAvecModules}</strong>
                <small>{t.organisees}</small>
              </div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.purpleIcon}`}>
                <Plus size={22} strokeWidth={2} />
              </div>
              <div>
                <span>{t.aCompleter}</span>
                <strong>{formationsSansModules}</strong>
                <small>{t.sansModule}</small>
              </div>
            </article>
          </section>

          {/* Stats 2 */}
          <section className={styles.statsGrid}>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
                <Clock size={22} strokeWidth={2} />
              </div>
              <div>
                <span>{t.enCours}</span>
                <strong>{nombreEnLigne}</strong>
                <small>{t.enLigne}</small>
              </div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}>
                <Eye size={22} strokeWidth={2} />
              </div>
              <div>
                <span>{t.horsLigne}</span>
                <strong>{nombreHorsLigne}</strong>
                <small>{t.activite}</small>
              </div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}>
                <CheckCircle2 size={22} strokeWidth={2} />
              </div>
              <div>
                <span>{t.reussis}</span>
                <strong>{tentativesReussies.length}</strong>
                <small>{t.tentativesReussies}</small>
              </div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orangeIcon}`}>
                <Award size={22} strokeWidth={2} />
              </div>
              <div>
                <span>{t.aExaminer}</span>
                <strong>{certificatsEnAttente.length}</strong>
                <small>{t.demandes}</small>
              </div>
            </article>
          </section>

          {/* Formulaire création */}
          {afficherFormFormation && (
            <form className={styles.creationForm} onSubmit={creerFormation}>
              <div className={styles.formHeading}>
                <div>
                  <h3>Créer une formation</h3>
                  <p>Renseignez les informations de votre nouvelle formation.</p>
                </div>
                <button
                  type="button"
                  className={styles.closeButton}
                  onClick={() => setAfficherFormFormation(false)}
                >
                  <X size={18} />
                </button>
              </div>
              <div className={styles.formGrid}>
                <label className={styles.fullWidth}>
                  Titre de la formation *
                  <input
                    type="text"
                    value={formationEnCours.titre}
                    onChange={(e) =>
                      setFormationEnCours((p) => ({ ...p, titre: e.target.value }))
                    }
                    placeholder="Ex : Développement web avec React"
                    required
                  />
                </label>
                <label className={styles.fullWidth}>
                  Description
                  <textarea
                    value={formationEnCours.description}
                    onChange={(e) =>
                      setFormationEnCours((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    placeholder="Décrivez brièvement cette formation..."
                    rows={3}
                  />
                </label>
                <label>
                  Date de début *
                  <input
                    type="date"
                    value={formationEnCours.dateDebut}
                    onChange={(e) =>
                      setFormationEnCours((p) => ({
                        ...p,
                        dateDebut: e.target.value,
                      }))
                    }
                    required
                  />
                </label>
                <label>
                  Date de fin
                  <input
                    type="date"
                    value={formationEnCours.dateFin}
                    min={formationEnCours.dateDebut || undefined}
                    onChange={(e) =>
                      setFormationEnCours((p) => ({
                        ...p,
                        dateFin: e.target.value,
                      }))
                    }
                  />
                </label>
              </div>
              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => setAfficherFormFormation(false)}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className={styles.primaryButton}
                  disabled={creationFormation}
                >
                  {creationFormation ? "Création..." : "Créer la formation"}
                </button>
              </div>
            </form>
          )}

          {/* Accès rapide */}
          <section className={styles.quickSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>{t.accesRapide}</span>
                <h2>{t.gererActivites}</h2>
              </div>
            </div>
            <div className={styles.quickGrid}>
              <Link
                href="/dashboard/formateur/formations"
                className={styles.quickCard}
              >
                <div className={styles.quickIcon}>
                  <BookOpen size={22} strokeWidth={2} />
                </div>
                <div>
                  <strong>{t.formations}</strong>
                  <span>{formations.length} formation(s)</span>
                </div>
                <span className={styles.quickArrow}>
                  <ArrowRight size={18} />
                </span>
              </Link>
              <Link
                href="/dashboard/formateur/modules"
                className={styles.quickCard}
              >
                <div className={styles.quickIcon}>
                  <Layers size={22} strokeWidth={2} />
                </div>
                <div>
                  <strong>{t.modules}</strong>
                  <span>Organiser les contenus</span>
                </div>
                <span className={styles.quickArrow}>
                  <ArrowRight size={18} />
                </span>
              </Link>
              <Link href="/dashboard/formateur/quiz" className={styles.quickCard}>
                <div className={styles.quickIcon}>
                  <FileText size={22} strokeWidth={2} />
                </div>
                <div>
                  <strong>{t.quiz}</strong>
                  <span>Préparer des évaluations</span>
                </div>
                <span className={styles.quickArrow}>
                  <ArrowRight size={18} />
                </span>
              </Link>
              <Link
                href="/dashboard/formateur/tentatives"
                className={styles.quickCard}
              >
                <div className={styles.quickIcon}>
                  <Clock size={22} strokeWidth={2} />
                </div>
                <div>
                  <strong>{t.tentatives}</strong>
                  <span>Suivre les quiz</span>
                </div>
                <span className={styles.quickArrow}>
                  <ArrowRight size={18} />
                </span>
              </Link>
              <Link
                href="/dashboard/formateur/certificats"
                className={styles.quickCard}
              >
                <div className={styles.quickIcon}>
                  <Trophy size={22} strokeWidth={2} />
                </div>
                <div>
                  <strong>{t.certifs}</strong>
                  <span>
                    {certificatsEnAttente.length} en attente ·{" "}
                    {certificatsValides.length} validé(s)
                  </span>
                </div>
                <span className={styles.quickArrow}>
                  <ArrowRight size={18} />
                </span>
              </Link>
              <button
                type="button"
                className={styles.quickCard}
                onClick={() => setChatOuvert(true)}
              >
                <div className={styles.quickIcon}>
                  <IconeIA size={22} />
                </div>
                <div>
                  <strong>{t.assistant}</strong>
                  <span>Générer une formation, un module ou un quiz</span>
                </div>
                <span className={styles.quickArrow}>
                  <ArrowRight size={18} />
                </span>
              </button>
            </div>
          </section>

          {/* Aperçu formations */}
          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>Votre contenu</span>
                <h2>{t.apercu}</h2>
                <p>{t.dernieres3}</p>
              </div>
              <Link
                href="/dashboard/formateur/formations"
                className={styles.primaryButton}
              >
                {t.toutVoir}
              </Link>
            </div>

            <div className={styles.listToolbar}>
              <div>
                <strong>{t.rechercheRapide}</strong>
                <span>{formations.length} formation(s)</span>
              </div>
              <div className={styles.searchWrap}>
                <Search size={16} strokeWidth={2} />
                <input
                  type="search"
                  className={styles.searchInput}
                  placeholder={t.rechercher}
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                />
              </div>
            </div>

            {chargement ? (
              <div className={styles.loadingState}>
                <div className={styles.loader} />
                <p>Chargement...</p>
              </div>
            ) : formationsFiltrees.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <BookOpen size={44} strokeWidth={1.6} />
                </div>
                <h3>
                  {recherche
                    ? "Aucune formation trouvée"
                    : "Vous n'avez pas encore de formation"}
                </h3>
                <p>
                  {recherche
                    ? "Essayez avec un autre mot-clé."
                    : "Commencez par créer votre première formation."}
                </p>
                {!recherche && (
                  <button
                    type="button"
                    className={styles.primaryButton}
                    onClick={ouvrirFormulaireFormation}
                  >
                    + Créer ma première formation
                  </button>
                )}
              </div>
            ) : (
              <div className={styles.formationList}>
                {formationsFiltrees.slice(0, 3).map((formation) => {
                  const mods = obtenirModules(formation.numFormation);
                  const actif = estActif(formation);
                  return (
                    <article
                      className={styles.formationCard}
                      key={formation.numFormation}
                    >
                      <div className={styles.formationCardHeader}>
                        <div className={styles.formationTitleGroup}>
                          <div className={styles.formationIcon}>
                            <BookOpen size={20} strokeWidth={2} />
                          </div>
                          <div>
                            <h3>{formation.titre}</h3>
                            <span>Formation #{formation.numFormation}</span>
                          </div>
                        </div>
                        <span
                          className={`${styles.statusBadge} ${
                            !actif
                              ? styles.statusPending
                              : mods.length > 0
                              ? styles.statusReady
                              : styles.statusPending
                          }`}
                        >
                          {!actif
                            ? t.desactivee
                            : mods.length > 0
                            ? t.contenuDispo
                            : t.aCompleter}
                        </span>
                      </div>
                      <p className={styles.formationDescription}>
                        {formation.description || "Aucune description."}
                      </p>
                      <div className={styles.formationMeta}>
                        <span>
                          <strong>Début :</strong>{" "}
                          {formaterDate(formation.dateDebut, langue)}
                        </span>
                        <span>
                          <strong>Fin :</strong>{" "}
                          {formaterDate(formation.dateFin, langue)}
                        </span>
                        <span>
                          <strong>{mods.length}</strong> module(s)
                        </span>
                      </div>
                      <div className={styles.formationFooter}>
                        <Link
                          href="/dashboard/formateur/formations"
                          className={styles.manageLink}
                        >
                          {t.gererFormation}
                        </Link>
                        <button
                          type="button"
                          className={styles.deleteFormationButton}
                          onClick={() =>
                            supprimerFormation(formation.numFormation)
                          }
                          disabled={!actif}
                        >
                          {!actif ? t.suppBloquee : t.supprimer}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Dernières tentatives */}
          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>Suivi des apprenants</span>
                <h2>{t.dernieresTentatives}</h2>
                <p>
                  {nombreEnLigne} en ligne · {nombreHorsLigne} hors ligne
                </p>
              </div>
              <Link
                href="/dashboard/formateur/tentatives"
                className={styles.primaryButton}
              >
                {t.toutVoir}
              </Link>
            </div>
            <div className={styles.lessonList}>
              {tentatives.length === 0 ? (
                <div className={styles.noLessons}>{t.aucuneTentative}</div>
              ) : (
                tentatives.slice(0, 3).map((tt, i) => {
                  const etat = obtenirEtatTentative(tt);
                  return (
                    <div
                      className={styles.lessonItem}
                      key={tt.idTentative ?? i}
                    >
                      <div className={styles.lessonInfo}>
                        <strong>{obtenirNomApprenant(tt)}</strong>
                        <span>
                          Question {tt.questionActuelle ?? "—"} ·{" "}
                          {tt.nbReponsesDonnees ?? 0} réponse(s) ·{" "}
                          {formaterHeure(tt.derniereActivite)}
                        </span>
                      </div>
                      <span
                        className={`${styles.statusBadge} ${
                          etat === "hors_ligne"
                            ? styles.statusPending
                            : styles.statusReady
                        }`}
                      >
                        {etat === "en_ligne"
                          ? "En ligne"
                          : etat === "hors_ligne"
                          ? "A quitté l'onglet"
                          : `Terminée${
                              tt.score != null ? ` (${tt.score}%)` : ""
                            }`}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          <footer className={styles.footer}>
            <span>Learning Pro</span>
            <span>Votre espace de formation et d&apos;apprentissage</span>
          </footer>
        </div>
      </main>

      {/* Bottom nav mobile */}
      <nav className={styles.bottomNav}>
        <Link
          href="/dashboard/formateur"
          className={`${styles.bottomNavLink} ${estActifLien(
            "/dashboard/formateur"
          )}`}
        >
          <LayoutDashboard size={20} />
          <span>Accueil</span>
        </Link>
        <Link
          href="/dashboard/formateur/formations"
          className={`${styles.bottomNavLink} ${estActifLien(
            "/dashboard/formateur/formations"
          )}`}
        >
          <BookOpen size={20} />
          <span>Formations</span>
        </Link>
        <Link
          href="/dashboard/formateur/modules"
          className={`${styles.bottomNavLink} ${estActifLien(
            "/dashboard/formateur/modules"
          )}`}
        >
          <Layers size={20} />
          <span>Modules</span>
        </Link>
        <Link
          href="/dashboard/formateur/quiz"
          className={`${styles.bottomNavLink} ${estActifLien(
            "/dashboard/formateur/quiz"
          )}`}
        >
          <FileText size={20} />
          <span>Quiz</span>
        </Link>
        <Link
          href="/dashboard/formateur/certificats"
          className={`${styles.bottomNavLink} ${estActifLien(
            "/dashboard/formateur/certificats"
          )}`}
        >
          <Trophy size={20} />
          <span>Certificats</span>
        </Link>
        <button
          type="button"
          className={`${styles.bottomNavLink} ${
            chatOuvert ? styles.active : ""
          }`}
          onClick={() => setChatOuvert(true)}
        >
          <IconeIA size={20} />
          <span>Assistant</span>
        </button>
      </nav>

      {/* Modale profil */}
      {showProfil && (
        <div
          className={styles.profilOverlay}
          onClick={() => setShowProfil(false)}
        >
          <div
            className={styles.profilModal}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className={styles.profilClose}
              onClick={() => setShowProfil(false)}
            >
              <X size={20} />
            </button>
            <div className={styles.profilHeader}>
              <div className={styles.profilPhotoWrap}>
                {photoAffichee ? (
                  <img
                    src={photoAffichee}
                    alt="Profil"
                    className={styles.profilPhoto}
                  />
                ) : (
                  <div className={styles.profilAvatar}>{initiale}</div>
                )}
                <button
                  type="button"
                  className={styles.profilCamera}
                  onClick={() => fileRef.current?.click()}
                >
                  <Camera size={16} />
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={changerPhoto}
                />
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
                  <small>Adresse email</small>
                  <strong>{emailFormateur || "Non renseignée"}</strong>
                </div>
              </div>
              <div className={styles.profilRow}>
                <GraduationCap size={18} />
                <div>
                  <small>Rôle</small>
                  <strong>Formateur</strong>
                </div>
              </div>
              <div className={styles.profilRow}>
                <BookOpen size={18} />
                <div>
                  <small>Formations créées</small>
                  <strong>{formations.length}</strong>
                </div>
              </div>
              <div className={styles.profilRow}>
                <Layers size={18} />
                <div>
                  <small>Modules créés</small>
                  <strong>{nombreModules}</strong>
                </div>
              </div>
            </div>
            <Link
              href="/dashboard/formateur/profil"
              className={styles.profilFullButton}
            >
              Voir mon profil complet
            </Link>
            <button
              type="button"
              className={styles.profilLogout}
              onClick={fermerSession}
            >
              <LogOut size={18} /> Se déconnecter
            </button>
          </div>
        </div>
      )}

      {/* FAB Assistant */}
      {!chatOuvert && (
        <button
          type="button"
          className={styles.chatFab}
          onClick={() => setChatOuvert(true)}
        >
          <span className={styles.aiBadge}>
            <IconeIA size={22} />
          </span>
          <span>{t.assistant}</span>
          <span className={styles.chatFabDot} />
        </button>
      )}

      {/* Chat IA */}
      {chatOuvert && (
        <div className={styles.chatBox}>
          <div className={styles.chatHeader}>
            <div className={styles.chatHeaderTitle}>
              <span className={styles.chatHeaderIcon}>
                <IconeIA size={22} />
              </span>
              <div>
                <strong>{t.assistant}</strong>
                <small>Formation • Module • Quiz</small>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                onClick={effacerHistoriqueIA}
                disabled={effacementHistorique}
                className={styles.chatClose}
                title="Effacer"
              >
                Effacer
              </button>
              <button
                type="button"
                onClick={() => setChatOuvert(false)}
                className={styles.chatClose}
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className={styles.chatFormationSelect}>
            <label>Formation concernée</label>
            <select
              value={formationCibleIA}
              onChange={(e) => setFormationCibleIA(e.target.value)}
            >
              <option value="">Aucune (nouvelle formation)</option>
              {formations.filter(estActif).map((f) => (
                <option key={f.numFormation} value={f.numFormation}>
                  {f.titre}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.chatMessages}>
            {messages.map((m, i) => (
              <div
                key={i}
                className={m.role === "moi" ? styles.msgMoi : styles.msgIA}
              >
                {m.texte}
              </div>
            ))}
            {chatLoading && <div className={styles.msgIA}>L&apos;IA écrit...</div>}
            <div ref={chatFinRef} />
          </div>

          {derniereFormationIA && (
            <div className={styles.chatAction}>
              <p>
                Formation prête : <strong>{derniereFormationIA.titre}</strong> —{" "}
                {normaliserModulesIA(derniereFormationIA).length} module(s)
              </p>
              {!creationIA && (
                <div className={styles.chatActionOptions}>
                  <label>
                    <input
                      type="checkbox"
                      checked={quizFinalAuto}
                      onChange={(e) => setQuizFinalAuto(e.target.checked)}
                    />
                    Générer aussi le quiz final
                  </label>
                  {quizFinalAuto && (
                    <div className={styles.chatQuizOptions}>
                      <input
                        type="number"
                        min={3}
                        max={30}
                        value={nbQuestionsFinal}
                        onChange={(e) => setNbQuestionsFinal(e.target.value)}
                      />
                      <span>questions</span>
                      <select
                        value={difficulteFinal}
                        onChange={(e) => setDifficulteFinal(e.target.value)}
                      >
                        <option value="mixte">Mixte</option>
                        <option value="facile">Facile</option>
                        <option value="moyen">Moyen</option>
                        <option value="difficile">Difficile</option>
                      </select>
                    </div>
                  )}
                </div>
              )}
              {creationIA && (
                <p style={{ color: "#4a6b8a" }}>{progressionIA}</p>
              )}
              <button
                type="button"
                onClick={utiliserFormationIA}
                disabled={creationIA}
                className={styles.primaryButton}
              >
                {creationIA ? "Création en cours..." : "Utiliser cette formation"}
              </button>
            </div>
          )}

          {dernierModuleIA && (
            <div className={styles.chatAction}>
              <p>
                Module prêt :{" "}
                <strong>
                  {dernierModuleIA.titreModule || dernierModuleIA.titre}
                </strong>
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={ajouterModuleIAALaFormation}
                  disabled={creationIA || !formationCibleIA}
                  className={styles.primaryButton}
                >
                  Ajouter à la formation choisie
                </button>
                <button
                  type="button"
                  onClick={utiliserModuleIA}
                  className={styles.primaryButton}
                >
                  Utiliser ce module
                </button>
              </div>
            </div>
          )}

          {dernierQuizIA && (
            <div className={styles.chatAction}>
              <p>
                Quiz prêt : <strong>{dernierQuizIA.length} questions</strong>
              </p>
              <button
                type="button"
                onClick={utiliserQuizIA}
                className={styles.primaryButton}
              >
                Utiliser dans un quiz
              </button>
            </div>
          )}

          {dernierQuizFinalIA &&
            (() => {
              const qs = dernierQuizFinalIA.questions || [];
              const nb = (d) => qs.filter((q) => q.difficulte === d).length;
              const f = formations.find(
                (x) =>
                  String(x.numFormation) ===
                  String(dernierQuizFinalIA.numFormation)
              );
              return (
                <div className={styles.chatAction}>
                  <p>
                    Quiz final prêt
                    {f ? (
                      <span>
                        {" "}
                        pour <strong>{f.titre}</strong>
                      </span>
                    ) : null}{" "}
                    : <strong>{qs.length} questions</strong> ({nb("facile")}{" "}
                    facile(s), {nb("moyen")} moyenne(s), {nb("difficile")}{" "}
                    difficile(s))
                  </p>
                  <button
                    type="button"
                    onClick={enregistrerQuizFinalIA}
                    disabled={enregistrementIA}
                    className={styles.primaryButton}
                  >
                    {enregistrementIA
                      ? "Enregistrement..."
                      : "Enregistrer comme quiz final"}
                  </button>
                </div>
              );
            })()}

          <form onSubmit={envoyerMessageChat} className={styles.chatForm}>
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ex : Crée une formation sur Python..."
            />
            <button type="submit" disabled={chatLoading}>
              <Send size={18} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}