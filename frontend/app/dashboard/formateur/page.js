"use client";

import { useCallback, useEffect, useMemo, useRef, useState, createElement } from "react";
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
  User,
  LogOut,
  Camera,
  X,
  Plus,
  Clock,
  Award,
  Search,
  Bell,
  Users,
  Send,
  Settings,
  Sun,
  Moon,
  LayoutGrid,
  Rows3,
  Trash2,
} from "lucide-react";
import styles from "./formateur.module.css";

function IconeIA({ size = 20 }) {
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
    reussis: "Quiz réussis",
    tentativesReussies: "Tentatives réussies",
    aExaminer: "Certificats à examiner",
    demandes: "Demandes en attente",
    apercu: "Aperçu de mes formations",
    dernieres3: "Les 3 dernières. La liste complète est sur la page Formations.",
    toutVoir: "Tout voir →",
    rechercher: "Rechercher une formation...",
    dernieresTentatives: "Dernières tentatives",
    aucuneTentative: "Aucune tentative pour le moment.",
    parametres: "Paramètres",
    theme: "Thème",
    clair: "Clair",
    sombre: "Sombre",
    auto: "Auto",
    langue: "Langue",
    francais: "Français",
    anglais: "English",
    notifications: "Notifications",
    notifOn: "Activées",
    notifOff: "Coupées",
    affichage: "Affichage",
    confortable: "Confortable",
    compact: "Compact",
    reinitialiser: "Réinitialiser",
    fermer: "Fermer",
    notificationsTitre: "Notifications",
    aucuneNotif: "Aucune notification pour le moment.",
    gererFormation: "Gérer →",
    supprimer: "Supprimer",
    suppBloquee: "Désactivée par l'admin",
    contenuDispo: "Actif",
    desactivee: "Désactivée",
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
    reussis: "Passed quizzes",
    tentativesReussies: "Successful attempts",
    aExaminer: "Certificates to review",
    demandes: "Pending requests",
    apercu: "My courses overview",
    dernieres3: "The last 3. Full list on the Courses page.",
    toutVoir: "See all →",
    rechercher: "Search a course...",
    dernieresTentatives: "Latest attempts",
    aucuneTentative: "No attempts yet.",
    parametres: "Settings",
    theme: "Theme",
    clair: "Light",
    sombre: "Dark",
    auto: "Auto",
    langue: "Language",
    francais: "Français",
    anglais: "English",
    notifications: "Notifications",
    notifOn: "On",
    notifOff: "Muted",
    affichage: "Display",
    confortable: "Comfortable",
    compact: "Compact",
    reinitialiser: "Reset",
    fermer: "Close",
    notificationsTitre: "Notifications",
    aucuneNotif: "No notifications yet.",
    gererFormation: "Manage →",
    supprimer: "Delete",
    suppBloquee: "Disabled by admin",
    contenuDispo: "Active",
    desactivee: "Disabled",
  },
};

function obtenirRacineApi() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const propre = String(base).replace(/\/$/, "");
  return propre.endsWith("/api") ? propre : `${propre}/api`;
}

const API_ROOT = obtenirRacineApi();
const API_FORMATEUR = `${API_ROOT}/formateur`;
const INTERVALLE_TENTATIVES = 5000;
const DELAI_HORS_LIGNE = 30000;
const FORMATION_INITIALE = { titre: "", description: "", dateDebut: "", dateFin: "" };
const MESSAGE_ACCUEIL_IA = {
  role: "ia",
  texte: "Bonjour, comment je peux vous aider ? Formation, module ou quiz ?",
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

async function requeteHttp(url, options = {}) {
  const token = obtenirToken();
  if (!token) throw new ApiError("Votre session a expiré.", 401);

  let res;
  try {
    res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
  } catch {
    throw new ApiError("Impossible de contacter le serveur. Vérifiez la connexion.");
  }

  const data = await res.json().catch(() => ({}));
  if (res.status === 401 || res.status === 403) {
    throw new ApiError(data.message || "Accès refusé. Veuillez vous reconnecter.", res.status);
  }
  if (!res.ok) {
    throw new ApiError(data.message || "Une erreur est survenue.", res.status);
  }
  return data;
}

const apiFormateur = (endpoint, options = {}) => requeteHttp(`${API_FORMATEUR}${endpoint}`, options);
const apiAi = (endpoint, options = {}) => requeteHttp(`${API_ROOT}${endpoint}`, options);

function extraireListe(data, cle) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[cle])) return data[cle];
  return [];
}

async function recupererDonnees(signal) {
  const [resFormations, resModules] = await Promise.all([
    apiFormateur("/formations", { signal }),
    apiFormateur("/modules", { signal }),
  ]);
  return {
    formations: extraireListe(resFormations, "formations"),
    modules: extraireListe(resModules, "modules"),
  };
}

function obtenirUtilisateurDepuisToken() {
  try {
    const token = obtenirToken();
    if (!token) return null;
    const payload = token.split(".")[1];
    if (!payload) return null;
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`)
        .join("")
    );
    return JSON.parse(json);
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
  const nomComplet = brutNom?.trim() ? brutNom.trim() : `${prenom} ${nom}`.trim();
  const photo = u.photo || u.photoProfil || u.picture || u.avatar || "";
  return {
    ...u,
    prenom,
    nom,
    nomComplet,
    email: u.email || u.mail || "",
    photo,
    username: u.username || u.pseudo || "",
    role: u.role || "formateur",
  };
}

async function recupererProfilFormateur(signal) {
  for (const ep of ["/profil", "/me", "/profile"]) {
    try {
      const d = await apiFormateur(ep, { signal });
      const n = normaliserUtilisateur(d);
      if (n && (n.nomComplet || n.email)) return n;
    } catch (e) {
      if (e?.status === 401 || e?.status === 403) throw e;
    }
  }
  try {
    const cached = localStorage.getItem("utilisateur") || localStorage.getItem("user");
    if (cached) {
      const n = normaliserUtilisateur(JSON.parse(cached));
      if (n && (n.nomComplet || n.email)) return n;
    }
  } catch {}
  return normaliserUtilisateur(obtenirUtilisateurDepuisToken());
}

function formaterDate(date, lang = "fr") {
  if (!date) return lang === "en" ? "Not set" : "Non définie";
  const v = String(date).slice(0, 10);
  const d = new Date(`${v}T00:00:00`);
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR");
}

function formaterHeure(date) {
  if (!date) return "—";
  const d = new Date(date);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function estActif(f) {
  if (!f) return false;
  const v = f.actif;
  if (v === false || v === 0 || v === "0" || v === "false") return false;
  return f.statut !== "inactif" && f.etat !== "desactive";
}

function obtenirEtatTentative(t) {
  if (t.statut === "terminee") return "terminee";
  if (typeof t.enLigneReel === "boolean") return t.enLigneReel ? "en_ligne" : "hors_ligne";
  const ts = t.derniereActivite ? new Date(t.derniereActivite).getTime() : 0;
  return t.estEnLigne && Date.now() - ts <= DELAI_HORS_LIGNE ? "en_ligne" : "hors_ligne";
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
  const s = obtenirScore(t);
  const seuil = t.seuilReussite ?? t.quiz?.seuilReussite;
  if (s != null && seuil != null) return Number(s) >= Number(seuil);
  return false;
}

function formaterBadgeNotifications(n) {
  if (n <= 0) return "";
  return n > 15 ? "15+" : String(n);
}

function lireNotificationsVues() {
  try {
    return JSON.parse(localStorage.getItem("notificationsVuesFormateur") || "[]");
  } catch {
    return [];
  }
}

function normaliserModulesIA(formationIA) {
  const brut = formationIA?.modules || formationIA?.Modules || formationIA?.chapitres || formationIA?.lessons || [];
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

    const sourceLiens =
      Array.isArray(c.contenus) && c.contenus.length
        ? c.contenus
        : m.contenus || m.resources || m.ressources || m.liens || [];

    const ressources = (Array.isArray(sourceLiens) ? sourceLiens : [])
      .map((x) => ({
        type: x.type || x.categorie || "url",
        titre: String(x.titre || x.nom || "").slice(0, 100),
        description: String(x.description || "").slice(0, 250),
        url: x.url || x.lienSuggere || x.lien || "",
      }))
      .filter((x) => x.url);

    const titreModule = String(m.titreModule || m.titre || m.nomModule || m.nom || `Module ${i + 1}`).slice(0, 150);
    const descriptionModule = String(m.descriptionModule || m.description || m.resume || "").slice(0, 250);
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

  // Paramètres UI
  const [theme, setTheme] = useState(() => (typeof window === "undefined" ? "auto" : localStorage.getItem("lp-theme") || "auto"));
  const [langue, setLangue] = useState(() => (typeof window === "undefined" ? "fr" : localStorage.getItem("lp-lang") || "fr"));
  const [notifActive, setNotifActive] = useState(() => {
    if (typeof window === "undefined") return true;
    const v = localStorage.getItem("lp-notif");
    return v === null ? true : v === "1";
  });
  const [densite, setDensite] = useState(() =>
    typeof window === "undefined" ? "confortable" : localStorage.getItem("lp-density") || "confortable"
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
      const dark = theme === "sombre" || theme === "dark" || (theme === "auto" && mq.matches);
      document.documentElement.dataset.theme = dark ? "dark" : "light";
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  useEffect(() => {
    if (!showParametres) return;
    const handleClickOutside = (e) => {
      if (paramRef.current && !paramRef.current.contains(e.target)) setShowParametres(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showParametres]);

  const resetParametres = () => {
    setTheme("auto");
    setLangue("fr");
    setNotifActive(true);
    setDensite("confortable");
  };

  // Données métier
  const [formations, setFormations] = useState([]);
  const [modules, setModules] = useState([]);
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  const [afficherFormFormation, setAfficherFormFormation] = useState(false);
  const [formationEnCours, setFormationEnCours] = useState(FORMATION_INITIALE);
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
    typeof window === "undefined" ? "" : localStorage.getItem("photoProfilFormateur") || ""
  );
  const fileRef = useRef(null);
  const notifRef = useRef(null);

  // Assistant IA
  const [chatOuvert, setChatOuvert] = useState(false);
  const [messages, setMessages] = useState([MESSAGE_ACCUEIL_IA]);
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
  const [historiqueCharge, setHistoriqueCharge] = useState(false);
  const [effacementHistorique, setEffacementHistorique] = useState(false);
  const chatFinRef = useRef(null);

  const afficherMessage = useCallback((texte, type = "succes") => {
    if (type === "erreur") {
      setErreur(texte);
      setSucces("");
    } else {
      setSucces(texte);
      setErreur("");
    }
  }, []);

  const chargerDashboard = useCallback(async () => {
    try {
      const donnees = await recupererDonnees();
      setFormations(donnees.formations);
      setModules(donnees.modules);
      setErreur("");
      return true;
    } catch (error) {
      setErreur(error.message || "Impossible de charger les données.");
      if (error.status === 401 || error.status === 403) router.replace("/connexion");
      return false;
    }
  }, [router]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setAfficherFormFormation(false);
        setShowProfil(false);
        setShowNotifications(false);
        setShowParametres(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    chatFinRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOuvert]);

  useEffect(() => {
    if (!chatOuvert || historiqueCharge) return;
    let annule = false;
    (async () => {
      try {
        const data = await apiAi("/ai/historique", { method: "GET" });
        if (annule) return;
        const hist = Array.isArray(data?.historique) ? data.historique : [];
        if (hist.length > 0) {
          setMessages(hist.map((h) => ({ role: h.role === "assistant" ? "ia" : "moi", texte: h.content || h.texte || "" })));
        }
      } catch {}
      finally {
        if (!annule) setHistoriqueCharge(true);
      }
    })();
    return () => {
      annule = true;
    };
  }, [chatOuvert, historiqueCharge]);

  useEffect(() => {
    const c = new AbortController();
    if (!obtenirToken()) {
      router.replace("/connexion");
      return () => c.abort();
    }
    Promise.all([recupererProfilFormateur(c.signal), recupererDonnees(c.signal)])
      .then(([profil, donnees]) => {
        if (c.signal.aborted) return;
        setUtilisateur(profil);
        setFormations(donnees.formations);
        setModules(donnees.modules);
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setErreur(error.message || "Impossible de charger.");
        if (error.status === 401 || error.status === 403) router.replace("/connexion");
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
      apiFormateur("/tentatives", { signal: c.signal })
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
      apiFormateur("/inscriptions", { signal: c.signal })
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
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
    };
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [showNotifications]);

  const obtenirModules = useCallback(
    (numFormation) =>
      modules
        .filter((m) => String(m.numFormation) === String(numFormation))
        .sort((a, b) => Number(a.ordre || 0) - Number(b.ordre || 0)),
    [modules]
  );

  const formationsFiltrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) return formations;
    return formations.filter((f) => `${f.titre || ""} ${f.description || ""}`.toLowerCase().includes(terme));
  }, [formations, recherche]);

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

  const notifications = useMemo(() => {
    const liste = [];
    formations
      .filter((f) => !estActif(f))
      .forEach((f) => {
        liste.push({
          id: `desactivee-${f.numFormation}`,
          titre: `Formation "${f.titre}" désactivée`,
          texte: "Désactivée par l'administrateur.",
          lien: "/dashboard/formateur/formations",
        });
      });
    inscriptions.forEach((ins) => {
      const idStable =
        ins.idInscription ??
        ins.id ??
        `${ins.numFormation ?? ins.formation?.numFormation}-${ins.idApprenant ?? ins.idUtilisateur ?? ins.apprenant?.idUtilisateur}`;
      liste.push({
        id: `inscription-${idStable}`,
        titre: `${obtenirNomApprenantInscription(ins)} inscrit`,
        texte: `Formation : "${obtenirTitreFormationInscription(ins, formations)}".`,
        lien: "/dashboard/formateur/tentatives",
      });
    });
    certificatsEnAttente.slice(0, 5).forEach((tp) => {
      liste.push({
        id: `certificat-${tp.idTentative}`,
        titre: `Certificat en attente (${obtenirNomApprenant(tp)})`,
        texte: "Quiz réussi, validation requise.",
        lien: "/dashboard/formateur/certificats",
      });
    });
    return liste;
  }, [formations, inscriptions, certificatsEnAttente]);

  const notificationsNonVues = notifActive ? notifications.filter((n) => !notificationsVues.includes(n.id)) : [];
  const badgeNotifications = formaterBadgeNotifications(notificationsNonVues.length);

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

  const ouvrirFormulaireFormation = () => {
    setFormationEnCours({ ...FORMATION_INITIALE });
    setAfficherFormFormation(true);
    setErreur("");
    setSucces("");
  };

  const creerFormation = async (event) => {
    event.preventDefault();
    if (!formationEnCours.titre.trim()) return afficherMessage("Le titre de la formation est obligatoire.", "erreur");
    if (!formationEnCours.dateDebut) return afficherMessage("La date de début est obligatoire.", "erreur");
    if (formationEnCours.dateFin && formationEnCours.dateFin < formationEnCours.dateDebut) {
      return afficherMessage("La date de fin doit être postérieure à la date de début.", "erreur");
    }
    setCreationFormation(true);
    try {
      await apiFormateur("/formations", {
        method: "POST",
        body: JSON.stringify({
          titre: formationEnCours.titre.trim(),
          description: formationEnCours.description.trim(),
          dateDebut: formationEnCours.dateDebut,
          dateFin: formationEnCours.dateFin || null,
        }),
      });
      setFormationEnCours({ ...FORMATION_INITIALE });
      setAfficherFormFormation(false);
      if (await chargerDashboard()) afficherMessage("Formation créée avec succès.");
    } catch (error) {
      afficherMessage(error.message, "erreur");
    } finally {
      setCreationFormation(false);
    }
  };

  const supprimerFormation = async (numFormation) => {
    const formation = formations.find((f) => String(f.numFormation) === String(numFormation));
    if (formation && !estActif(formation)) {
      afficherMessage(`La formation "${formation.titre}" a été désactivée par l'administrateur.`, "erreur");
      return;
    }
    if (!window.confirm("Voulez-vous vraiment supprimer cette formation ?")) return;
    try {
      await apiFormateur(`/formations/${numFormation}`, { method: "DELETE" });
      if (await chargerDashboard()) afficherMessage("Formation supprimée avec succès.");
    } catch (error) {
      afficherMessage(error.message || "Impossible de supprimer la formation.", "erreur");
    }
  };

  async function effacerHistoriqueIA() {
    if (effacementHistorique || !window.confirm("Effacer tout l'historique de ce chat ?")) return;
    setEffacementHistorique(true);
    try {
      await apiAi("/ai/historique", { method: "DELETE" });
      setMessages([MESSAGE_ACCUEIL_IA]);
      setDerniereFormationIA(null);
      setDernierModuleIA(null);
      setDernierQuizIA(null);
      setDernierQuizFinalIA(null);
    } catch {
      setMessages((p) => [...p, { role: "ia", texte: "Désolé, impossible d'effacer l'historique." }]);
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
      const data = await apiAi("/ai/chat", {
        method: "POST",
        body: JSON.stringify({
          message: texte,
          numFormation: formationCibleIA ? Number(formationCibleIA) : undefined,
        }),
      });
      const rep = data?.reponse || data?.conseil || data?.texte || "";
      setMessages((p) => [
        ...p,
        { role: "ia", texte: rep || "Je n'ai pas compris, pouvez-vous reformuler ?" },
      ]);
      if (data.action === "creer_formation" && data.formation) setDerniereFormationIA(data.formation);
      if (data.action === "creer_module" && data.module) setDernierModuleIA(data.module);
      if (data.action === "generer_quiz" && data.questions) setDernierQuizIA(data.questions);
      if (data.action === "quiz_final" && data.quizFinal) setDernierQuizFinalIA(data.quizFinal);
    } catch (err) {
      setMessages((p) => [...p, { role: "ia", texte: err.message || "Erreur de connexion avec l'assistant IA." }]);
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

    return apiFormateur("/modules", {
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
      const dateDebut = derniereFormationIA.dateDebut || new Date().toISOString().slice(0, 10);
      const res = await apiFormateur("/formations", {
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
      if (!numFormation) throw new Error("Identifiant de formation introuvable.");

      const modulesIA = normaliserModulesIA(derniereFormationIA);
      let crees = 0;
      const echecs = [];
      for (let i = 0; i < modulesIA.length; i++) {
        setProgressionIA(`Création du module ${i + 1}/${modulesIA.length} : ${modulesIA[i].titreModule}...`);
        try {
          await creerUnModuleIA(modulesIA[i], numFormation);
          crees++;
        } catch (err) {
          echecs.push(`${modulesIA[i].titreModule} (${err.message})`);
        }
      }

      let infoQuiz = "";
      if (quizFinalAuto && crees > 0) {
        setProgressionIA("Génération du quiz final...");
        try {
          const dq = await apiAi("/ai/quiz-final", {
            method: "POST",
            body: JSON.stringify({
              numFormation: Number(numFormation),
              nombreQuestions: Number(nbQuestionsFinal) || 10,
              difficulte: difficulteFinal,
            }),
          });
          infoQuiz = ` • Quiz final (${dq.questions?.length ?? nbQuestionsFinal} Q) généré.`;
        } catch {}
      }

      await chargerDashboard();
      setDerniereFormationIA(null);
      setChatOuvert(false);
      afficherMessage(
        echecs.length > 0
          ? `Formation créée avec ${crees} module(s), ${echecs.length} échec(s).${infoQuiz}`
          : `Formation créée avec ${crees} module(s).${infoQuiz}`,
        echecs.length > 0 ? "erreur" : "succes"
      );
    } catch (err) {
      afficherMessage(err.message || "Impossible de créer la formation IA.", "erreur");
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
      afficherMessage("Choisissez d'abord une formation cible dans l'assistant IA.", "erreur");
      return;
    }
    const formation = formations.find((f) => String(f.numFormation) === String(formationCibleIA));
    if (formation && !estActif(formation)) {
      afficherMessage(`La formation "${formation.titre}" est désactivée.`, "erreur");
      return;
    }
    setCreationIA(true);
    setProgressionIA("Ajout du module...");
    try {
      const ordre = obtenirModules(formationCibleIA).reduce((m, x) => Math.max(m, Number(x.ordre) || 0), 0) + 1;
      const normalise = normaliserModulesIA({ modules: [dernierModuleIA] })[0];
      await creerUnModuleIA({ ...normalise, ordre }, formationCibleIA);
      await chargerDashboard();
      setDernierModuleIA(null);
      setChatOuvert(false);
      afficherMessage(`Module « ${normalise.titreModule} » ajouté.`);
    } catch (err) {
      afficherMessage(err.message || "Impossible d'ajouter le module.", "erreur");
    } finally {
      setCreationIA(false);
      setProgressionIA("");
    }
  }

  async function enregistrerQuizFinalIA() {
    if (!dernierQuizFinalIA || enregistrementIA) return;
    setEnregistrementIA(true);
    try {
      await apiAi("/ai/quiz-final", {
        method: "POST",
        body: JSON.stringify({
          numFormation: dernierQuizFinalIA.numFormation,
          quiz: dernierQuizFinalIA.quiz,
          questions: dernierQuizFinalIA.questions,
        }),
      });
      setDernierQuizFinalIA(null);
      setChatOuvert(false);
      afficherMessage("Quiz final enregistré.");
    } catch (err) {
      afficherMessage(err.message || "Impossible d'enregistrer le quiz final.", "erreur");
    } finally {
      setEnregistrementIA(false);
    }
  }

  const seDeconnecter = () => {
    sessionStorage.removeItem("token");
    localStorage.removeItem("token");
    router.replace("/connexion");
  };

  const navItems = [
    { href: "/dashboard/formateur", label: t.dashboard, icon: LayoutDashboard },
    { href: "/dashboard/formateur/formations", label: t.formations, icon: BookOpen },
    { href: "/dashboard/formateur/modules", label: t.modules, icon: Layers },
    { href: "/dashboard/formateur/quiz", label: t.quiz, icon: FileText },
    { href: "/dashboard/formateur/tentatives", label: t.tentatives, icon: Users },
    { href: "/dashboard/formateur/certificats", label: t.certifs, icon: Award },
  ];

  const apercuFormations = formationsFiltrees.slice(0, 3);
  const dernieresTentatives = tentatives.slice(0, 5);

  return (
    <div className={styles.layout} data-density={densite}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarTop}>
          <div className={styles.brandRow}>
            <div className={styles.brandBadge}>
              <GraduationCap size={20} />
            </div>
            <div>
              <div className={styles.brandTitle}>{t.espace}</div>
              <div className={styles.brandSub}>{t.workspace}</div>
            </div>
          </div>

          <div>
            <div className={styles.menuLabel}>{t.menu}</div>
            <nav className={styles.navList} aria-label={t.menu}>
              {navItems.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className={`${styles.navItem} ${estActifLien(href)}`}>
                  <Icon size={18} />
                  <span>{label}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>

        <div className={styles.sidebarFooter}>
          <button type="button" className={styles.profileBtn} onClick={() => setShowProfil(true)}>
            {photoAffichee ? (
              <img src={photoAffichee} alt={nomComplet} className={styles.avatar} />
            ) : (
              <div className={styles.avatar}>{initiale}</div>
            )}
            <div className={styles.profileMeta}>
              <div className={styles.profileName}>{nomComplet}</div>
              <div className={styles.profileRole}>{t.voirProfil}</div>
            </div>
          </button>

          <button type="button" className={styles.navItem} onClick={seDeconnecter}>
            <LogOut size={17} />
            <span>{t.deconnexion}</span>
          </button>
        </div>
      </aside>

      <div className={styles.mainShell}>
        <header className={styles.topbar}>
          <div className={styles.topbarLeft}>
            <h1 className={styles.pageTitle}>{t.dashboard}</h1>
          </div>

          <div className={styles.topbarRight}>
            <button type="button" className={styles.btnPrimary} onClick={ouvrirFormulaireFormation}>
              <Plus size={16} />
              <span>{t.creer}</span>
            </button>

            <div ref={notifRef}>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label={t.notificationsTitre}
                aria-expanded={showNotifications}
                onClick={basculerNotifications}
              >
                <Bell size={18} />
                {badgeNotifications && <span className={styles.badge}>{badgeNotifications}</span>}
              </button>

              {showNotifications && (
                <div className={styles.popover} role="dialog" aria-label={t.notificationsTitre}>
                  <div className={styles.cardHeader}>
                    <strong>{t.notificationsTitre}</strong>
                    <button type="button" className={styles.iconBtn} onClick={() => setShowNotifications(false)}>
                      <X size={15} />
                    </button>
                  </div>
                  {!notifActive || notifications.length === 0 ? (
                    <div className={styles.emptyState}>{t.aucuneNotif}</div>
                  ) : (
                    <div className={styles.courseList}>
                      {notifications.slice(0, 6).map((n) => (
                        <Link
                          key={n.id}
                          href={n.lien}
                          className={styles.attemptRow}
                          style={{ textDecoration: "none", color: "inherit" }}
                          onClick={() => setShowNotifications(false)}
                        >
                          <div>
                            <div style={{ fontWeight: 600 }}>{n.titre}</div>
                            <div className={styles.cardSub}>{n.texte}</div>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div ref={paramRef}>
              <button
                type="button"
                className={styles.iconBtn}
                aria-label={t.parametres}
                aria-expanded={showParametres}
                onClick={() => setShowParametres((v) => !v)}
              >
                <Settings size={18} />
              </button>

              {showParametres && (
                <div className={styles.popover} role="dialog" aria-label={t.parametres}>
                  <div className={styles.cardHeader}>
                    <strong>{t.parametres}</strong>
                    <button type="button" className={styles.iconBtn} onClick={() => setShowParametres(false)}>
                      <X size={15} />
                    </button>
                  </div>

                  <div className={styles.settingGroup}>
                    <span className={styles.settingLabel}>{t.theme}</span>
                    <div className={styles.segmented}>
                      <button
                        type="button"
                        className={`${styles.segBtn} ${theme === "clair" ? styles.segBtnActive : ""}`}
                        onClick={() => setTheme("clair")}
                      >
                        <Sun size={14} /> {t.clair}
                      </button>
                      <button
                        type="button"
                        className={`${styles.segBtn} ${theme === "sombre" ? styles.segBtnActive : ""}`}
                        onClick={() => setTheme("sombre")}
                      >
                        <Moon size={14} /> {t.sombre}
                      </button>
                      <button
                        type="button"
                        className={`${styles.segBtn} ${theme === "auto" ? styles.segBtnActive : ""}`}
                        onClick={() => setTheme("auto")}
                      >
                        {t.auto}
                      </button>
                    </div>
                  </div>

                  <div className={styles.settingGroup}>
                    <span className={styles.settingLabel}>{t.langue}</span>
                    <div className={styles.segmented}>
                      <button
                        type="button"
                        className={`${styles.segBtn} ${langue === "fr" ? styles.segBtnActive : ""}`}
                        onClick={() => setLangue("fr")}
                      >
                        {t.francais}
                      </button>
                      <button
                        type="button"
                        className={`${styles.segBtn} ${langue === "en" ? styles.segBtnActive : ""}`}
                        onClick={() => setLangue("en")}
                      >
                        {t.anglais}
                      </button>
                    </div>
                  </div>

                  <div className={styles.settingGroup}>
                    <span className={styles.settingLabel}>{t.affichage}</span>
                    <div className={styles.segmented}>
                      <button
                        type="button"
                        className={`${styles.segBtn} ${densite === "confortable" ? styles.segBtnActive : ""}`}
                        onClick={() => setDensite("confortable")}
                      >
                        <LayoutGrid size={14} /> {t.confortable}
                      </button>
                      <button
                        type="button"
                        className={`${styles.segBtn} ${densite === "compact" ? styles.segBtnActive : ""}`}
                        onClick={() => setDensite("compact")}
                      >
                        <Rows3 size={14} /> {t.compact}
                      </button>
                    </div>
                  </div>

                  <div className={styles.settingGroup}>
                    <span className={styles.settingLabel}>{t.notifications}</span>
                    <button
                      type="button"
                      className={`${styles.segBtn} ${notifActive ? styles.segBtnActive : ""}`}
                      onClick={() => setNotifActive((v) => !v)}
                    >
                      {notifActive ? t.notifOn : t.notifOff}
                    </button>
                  </div>

                  <button type="button" className={styles.btnSecondary} onClick={resetParametres}>
                    {t.reinitialiser}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className={styles.content}>
          {succes && (
            <div className={styles.alertSuccess} role="status">
              <span>{succes}</span>
              <button type="button" className={styles.iconBtn} onClick={() => setSucces("")}>
                <X size={14} />
              </button>
            </div>
          )}
          {erreur && (
            <div className={styles.alertError} role="alert">
              <span>{erreur}</span>
              <button type="button" className={styles.iconBtn} onClick={() => setErreur("")}>
                <X size={14} />
              </button>
            </div>
          )}

          <section className={styles.heroBanner}>
            <div>
              <div className={styles.heroEyebrow}>{t.espace}</div>
              <h2 className={styles.heroTitle}>{t.bienvenue}</h2>
              <p className={styles.heroText}>{t.bienvenueTxt}</p>
            </div>
            <div className={styles.heroActions}>
              <button type="button" className={styles.btnPrimary} onClick={ouvrirFormulaireFormation}>
                <Plus size={16} />
                <span>{t.creer}</span>
              </button>
              <button type="button" className={styles.btnSecondary} onClick={() => setChatOuvert(true)}>
                <IconeIA size={17} />
                <span>{t.demanderIA}</span>
              </button>
            </div>
          </section>

          <section className={styles.kpiGrid} aria-label="Indicateurs">
            <div className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span>{t.mesFormations}</span>
                <BookOpen size={17} />
              </div>
              <div className={styles.kpiValue}>{chargement ? "—" : formations.length}</div>
              <div className={styles.kpiSub}>
                {t.avecModules}: {formationsAvecModules} • {t.sansModule}: {formationsSansModules}
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span>{t.mesModules}</span>
                <Layers size={17} />
              </div>
              <div className={styles.kpiValue}>{chargement ? "—" : nombreModules}</div>
              <div className={styles.kpiSub}>
                {t.modulesCrees} • {t.organisees}: {formationsAvecModules}
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span>{t.enCours}</span>
                <Clock size={17} />
              </div>
              <div className={styles.kpiValue}>{nombreEnLigne}</div>
              <div className={styles.kpiSub}>
                {t.enLigne}: {nombreEnLigne} • {t.horsLigne}: {nombreHorsLigne}
              </div>
            </div>

            <div className={styles.kpiCard}>
              <div className={styles.kpiTop}>
                <span>{t.reussis}</span>
                <CheckCircle2 size={17} />
              </div>
              <div className={styles.kpiValue}>{tentativesReussies.length}</div>
              <div className={styles.kpiSub}>
                {t.aExaminer}: {certificatsEnAttente.length} {t.demandes.toLowerCase()}
              </div>
            </div>
          </section>

          <section className={styles.twoCol}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h3 className={styles.cardTitle}>{t.apercu}</h3>
                  <p className={styles.cardSub}>{t.dernieres3}</p>
                </div>
                <Link href="/dashboard/formateur/formations" className={styles.linkAction}>
                  {t.toutVoir}
                </Link>
              </div>

              <div className={styles.searchBox}>
                <Search size={16} className={styles.searchIcon} />
                <input
                  type="search"
                  className={styles.searchInput}
                  placeholder={t.rechercher}
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                />
              </div>

              {chargement ? (
                <div className={styles.emptyState}>Chargement...</div>
              ) : apercuFormations.length === 0 ? (
                <div className={styles.emptyState}>Aucune formation trouvée.</div>
              ) : (
                <div className={styles.courseList}>
                  {apercuFormations.map((f) => {
                    const actif = estActif(f);
                    const nbMods = obtenirModules(f.numFormation).length;
                    return (
                      <article key={f.numFormation} className={styles.courseItem}>
                        <div className={styles.courseTop}>
                          <div>
                            <h4 className={styles.courseTitle}>{f.titre}</h4>
                            {f.description && <p className={styles.courseDesc}>{f.description}</p>}
                          </div>
                          <span className={actif ? styles.pillOk : styles.pillWarn}>
                            {actif ? t.contenuDispo : t.desactivee}
                          </span>
                        </div>

                        <div className={styles.courseMetaRow}>
                          <span>
                            {nbMods} module(s) • {formaterDate(f.dateDebut, langue)} →{" "}
                            {formaterDate(f.dateFin, langue)}
                          </span>

                          <div className={styles.courseActions}>
                            <Link
                              href={`/dashboard/formateur/formations/${f.numFormation}`}
                              className={styles.linkAction}
                            >
                              {t.gererFormation}
                            </Link>
                            <button
                              type="button"
                              className={styles.btnDangerSoft}
                              disabled={!actif}
                              title={!actif ? t.suppBloquee : t.supprimer}
                              onClick={() => supprimerFormation(f.numFormation)}
                            >
                              <Trash2 size={13} />
                              <span>{t.supprimer}</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>

            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div>
                  <h3 className={styles.cardTitle}>{t.dernieresTentatives}</h3>
                  <p className={styles.cardSub}>{t.tentatives}</p>
                </div>
                <Link href="/dashboard/formateur/tentatives" className={styles.linkAction}>
                  {t.toutVoir}
                </Link>
              </div>

              {dernieresTentatives.length === 0 ? (
                <div className={styles.emptyState}>{t.aucuneTentative}</div>
              ) : (
                <div className={styles.attemptList}>
                  {dernieresTentatives.map((tp, idx) => {
                    const etat = obtenirEtatTentative(tp);
                    const reussi = tentativeReussie(tp);
                    return (
                      <div key={tp.idTentative ?? idx} className={styles.attemptRow}>
                        <div>
                          <div style={{ fontWeight: 600 }}>{obtenirNomApprenant(tp)}</div>
                          <div className={styles.cardSub}>
                            {formaterHeure(tp.derniereActivite || tp.createdAt)}
                          </div>
                        </div>
                        <span
                          className={
                            etat === "en_ligne"
                              ? styles.pillOk
                              : reussi
                              ? styles.pillOk
                              : styles.pillMuted
                          }
                        >
                          {etat === "en_ligne"
                            ? t.enLigne
                            : tp.statut === "terminee"
                            ? reussi
                              ? "Réussi"
                              : "Terminée"
                            : t.horsLigne}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </main>
      </div>

      {/* Modal Création Formation */}
      {afficherFormFormation && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label={t.creer}
          onClick={(e) => {
            if (e.target === e.currentTarget) setAfficherFormFormation(false);
          }}
        >
          <form className={styles.modalCard} onSubmit={creerFormation}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>{t.creer}</h3>
              <button type="button" className={styles.iconBtn} onClick={() => setAfficherFormFormation(false)}>
                <X size={16} />
              </button>
            </div>

            <div className={styles.formField}>
              <label htmlFor="titre-formation">Titre *</label>
              <input
                id="titre-formation"
                type="text"
                className={styles.input}
                value={formationEnCours.titre}
                onChange={(e) => setFormationEnCours((p) => ({ ...p, titre: e.target.value }))}
                required
              />
            </div>

            <div className={styles.formField}>
              <label htmlFor="desc-formation">Description</label>
              <textarea
                id="desc-formation"
                className={styles.textarea}
                value={formationEnCours.description}
                onChange={(e) => setFormationEnCours((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className={styles.grid2}>
              <div className={styles.formField}>
                <label htmlFor="date-debut">Date de début *</label>
                <input
                  id="date-debut"
                  type="date"
                  className={styles.input}
                  value={formationEnCours.dateDebut}
                  onChange={(e) => setFormationEnCours((p) => ({ ...p, dateDebut: e.target.value }))}
                  required
                />
              </div>
              <div className={styles.formField}>
                <label htmlFor="date-fin">Date de fin</label>
                <input
                  id="date-fin"
                  type="date"
                  className={styles.input}
                  value={formationEnCours.dateFin}
                  onChange={(e) => setFormationEnCours((p) => ({ ...p, dateFin: e.target.value }))}
                />
              </div>
            </div>

            <div className={styles.courseActions} style={{ justifyContent: "flex-end", marginTop: 6 }}>
              <button type="button" className={styles.btnSecondary} onClick={() => setAfficherFormFormation(false)}>
                {t.fermer}
              </button>
              <button type="submit" className={styles.btnPrimary} disabled={creationFormation}>
                {creationFormation ? "Création..." : t.creer}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Profil */}
      {showProfil && (
        <div
          className={styles.modalBackdrop}
          role="dialog"
          aria-modal="true"
          aria-label={t.profil}
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowProfil(false);
          }}
        >
          <div className={styles.modalCard}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>{t.profil}</h3>
              <button type="button" className={styles.iconBtn} onClick={() => setShowProfil(false)}>
                <X size={16} />
              </button>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              {photoAffichee ? (
                <img
                  src={photoAffichee}
                  alt={nomComplet}
                  className={styles.avatar}
                  style={{ width: 56, height: 56 }}
                />
              ) : (
                <div className={styles.avatar} style={{ width: 56, height: 56, fontSize: "1.2rem" }}>
                  {initiale}
                </div>
              )}
              <div>
                <div style={{ fontWeight: 700, fontSize: "1rem" }}>{nomComplet}</div>
                {emailFormateur && <div className={styles.cardSub}>{emailFormateur}</div>}
                <button
                  type="button"
                  className={styles.btnSecondary}
                  style={{ marginTop: 8 }}
                  onClick={() => fileRef.current?.click()}
                >
                  <Camera size={15} />
                  <span>Changer la photo</span>
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={changerPhoto} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Assistant IA */}
      <button type="button" className={styles.aiFab} onClick={() => setChatOuvert((v) => !v)}>
        <IconeIA size={19} />
        <span>{t.assistant}</span>
      </button>

      {chatOuvert && (
        <aside className={styles.aiDrawer} aria-label={t.assistant}>
          <div className={styles.aiHeader}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <IconeIA size={18} />
              <strong>{t.assistant}</strong>
            </div>
            <div style={{ display: "flex", gap: 6 }}>
              <button
                type="button"
                className={styles.btnSecondary}
                style={{ padding: "5px 8px", fontSize: "0.75rem" }}
                disabled={effacementHistorique}
                onClick={effacerHistoriqueIA}
              >
                Effacer
              </button>
              <button type="button" className={styles.iconBtn} onClick={() => setChatOuvert(false)}>
                <X size={15} />
              </button>
            </div>
          </div>

          <div style={{ padding: "8px 12px", borderBottom: "1px solid var(--border)" }}>
            <select
              aria-label="Formation cible"
              className={styles.select}
              value={formationCibleIA}
              onChange={(e) => setFormationCibleIA(e.target.value)}
            >
              <option value="">Formation cible (optionnel)</option>
              {formations.map((f) => (
                <option key={f.numFormation} value={f.numFormation}>
                  {f.titre}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.aiMessages}>
            {messages.map((m, i) => (
              <div key={i} className={m.role === "moi" ? styles.msgMoi : styles.msgIa}>
                {m.texte}
              </div>
            ))}
            {chatLoading && <div className={styles.msgIa}>Réflexion en cours...</div>}
            {progressionIA && <div className={styles.msgIa}>{progressionIA}</div>}
            <div ref={chatFinRef} />
          </div>

          {derniereFormationIA && (
            <div className={styles.aiActionBox}>
              <div>
                <strong>Formation proposée :</strong> {derniereFormationIA.titre}
              </div>
              <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <input
                  type="checkbox"
                  checked={quizFinalAuto}
                  onChange={(e) => setQuizFinalAuto(e.target.checked)}
                />
                <span>Générer quiz final</span>
                <input
                  type="number"
                  min={3}
                  max={30}
                  value={nbQuestionsFinal}
                  onChange={(e) => setNbQuestionsFinal(Number(e.target.value))}
                  style={{ width: 52 }}
                />
                <select value={difficulteFinal} onChange={(e) => setDifficulteFinal(e.target.value)}>
                  <option value="facile">Facile</option>
                  <option value="mixte">Mixte</option>
                  <option value="difficile">Difficile</option>
                </select>
              </label>
              <button type="button" className={styles.btnPrimary} disabled={creationIA} onClick={utiliserFormationIA}>
                Créer cette formation
              </button>
            </div>
          )}

          {dernierModuleIA && (
            <div className={styles.aiActionBox}>
              <div>
                <strong>Module proposé :</strong> {dernierModuleIA.titreModule || dernierModuleIA.titre}
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button type="button" className={styles.btnPrimary} disabled={creationIA} onClick={ajouterModuleIAALaFormation}>
                  Ajouter ici
                </button>
                <button type="button" className={styles.btnSecondary} onClick={utiliserModuleIA}>
                  Ouvrir éditeur
                </button>
              </div>
            </div>
          )}

          {dernierQuizIA && (
            <div className={styles.aiActionBox}>
              <div>
                <strong>Quiz généré :</strong> {Array.isArray(dernierQuizIA) ? dernierQuizIA.length : 0} question(s)
              </div>
              <button type="button" className={styles.btnPrimary} onClick={utiliserQuizIA}>
                Utiliser ce quiz
              </button>
            </div>
          )}

          {dernierQuizFinalIA && (
            <div className={styles.aiActionBox}>
              <div>
                <strong>Quiz final prêt</strong>
              </div>
              <button
                type="button"
                className={styles.btnPrimary}
                disabled={enregistrementIA}
                onClick={enregistrerQuizFinalIA}
              >
                Enregistrer le quiz final
              </button>
            </div>
          )}

          <form className={styles.aiForm} onSubmit={envoyerMessageChat}>
            <input
              type="text"
              className={styles.input}
              placeholder="Posez une question..."
              value={message}
              onChange={(e) => setMessage(e.target.value)}
            />
            <button type="submit" className={styles.btnPrimary} disabled={chatLoading || !message.trim()}>
              <Send size={15} />
            </button>
          </form>
        </aside>
      )}
    </div>
  );
}