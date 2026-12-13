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
  Eye,
  Award,
  Search,
  Bell,
  ShieldAlert,
  Users,
  Send,
  AlertTriangle,
  Settings,
  BarChart3,
  Trash2,
  RotateCcw,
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

const INTERVALLE_TENTATIVES_DEFAUT = 5000;
const DELAI_HORS_LIGNE = 30000;

const formationInitiale = { titre: "", description: "", dateDebut: "", dateFin: "" };

const parametresInitials = {
  periodeGraphique: "1m", // "7j" | "1m" | "6m" | "1a"
  afficherGraphique: true,
  pollingMs: INTERVALLE_TENTATIVES_DEFAUT,
  quizFinalAuto: true,
  nbQuestionsFinal: 10,
  difficulteFinal: "mixte",
  alerterDesactivation: true,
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

function formaterDate(date) {
  if (!date) return "Non définie";
  const v = String(date).slice(0, 10);
  const r = new Date(`${v}T00:00:00`);
  return Number.isNaN(r.getTime()) ? v : r.toLocaleDateString("fr-FR");
}
function formaterHeure(date) {
  if (!date) return "—";
  const r = new Date(date);
  return Number.isNaN(r.getTime()) ? "—" : r.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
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
function lireParametresFormateur() {
  try {
    const raw = localStorage.getItem("parametresFormateur");
    if (!raw) return { ...parametresInitials };
    return { ...parametresInitials, ...JSON.parse(raw) };
  } catch {
    return { ...parametresInitials };
  }
}

function obtenirDateFormation(f) {
  const brute = f?.createdAt || f?.dateCreation || f?.date_creation || f?.dateDebut || f?.date_debut;
  if (!brute) return null;
  const d = new Date(brute);
  return Number.isNaN(d.getTime()) ? null : d;
}

function construireSeriesActivite(formations, modules, periode) {
  const maintenant = new Date();
  const points = [];

  if (periode === "7j") {
    for (let i = 6; i >= 0; i--) {
      const jour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() - i);
      const debut = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate(), 0, 0, 0, 0).getTime();
      const fin = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate(), 23, 59, 59, 999).getTime();
      const label = jour.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" });
      points.push({ label, debut, fin, formationsCount: 0, modulesCount: 0 });
    }
  } else if (periode === "1m") {
    for (let i = 29; i >= 0; i--) {
      const jour = new Date(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate() - i);
      const debut = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate(), 0, 0, 0, 0).getTime();
      const fin = new Date(jour.getFullYear(), jour.getMonth(), jour.getDate(), 23, 59, 59, 999).getTime();
      const label = jour.toLocaleDateString("fr-FR", { day: "2-digit", month: "short" });
      points.push({ label, debut, fin, formationsCount: 0, modulesCount: 0 });
    }
  } else if (periode === "6m") {
    for (let i = 5; i >= 0; i--) {
      const moisRef = new Date(maintenant.getFullYear(), maintenant.getMonth() - i, 1);
      const debut = new Date(moisRef.getFullYear(), moisRef.getMonth(), 1, 0, 0, 0, 0).getTime();
      const fin = new Date(moisRef.getFullYear(), moisRef.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
      const label = moisRef.toLocaleDateString("fr-FR", { month: "short" });
      points.push({ label, debut, fin, formationsCount: 0, modulesCount: 0 });
    }
  } else {
    // "1a" : 12 mois
    for (let i = 11; i >= 0; i--) {
      const moisRef = new Date(maintenant.getFullYear(), maintenant.getMonth() - i, 1);
      const debut = new Date(moisRef.getFullYear(), moisRef.getMonth(), 1, 0, 0, 0, 0).getTime();
      const fin = new Date(moisRef.getFullYear(), moisRef.getMonth() + 1, 0, 23, 59, 59, 999).getTime();
      const label = moisRef.toLocaleDateString("fr-FR", { month: "short" });
      points.push({ label, debut, fin, formationsCount: 0, modulesCount: 0 });
    }
  }

  formations.forEach((f) => {
    const d = obtenirDateFormation(f);
    if (!d) return;
    const t = d.getTime();
    const bucket = points.find((p) => t >= p.debut && t <= p.fin);
    if (bucket) bucket.formationsCount += 1;
  });

  modules.forEach((m) => {
    const brute = m?.createdAt || m?.dateCreation || m?.date_creation;
    if (!brute) return;
    const d = new Date(brute);
    if (Number.isNaN(d.getTime())) return;
    const t = d.getTime();
    const bucket = points.find((p) => t >= p.debut && t <= p.fin);
    if (bucket) bucket.modulesCount += 1;
  });

  return points;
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
  const [suppressionId, setSuppressionId] = useState(null);
  const [recherche, setRecherche] = useState("");

  const [tentatives, setTentatives] = useState([]);
  const [inscriptions, setInscriptions] = useState([]);
  const [showProfil, setShowProfil] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [sectionActive, setSectionActive] = useState("apercu"); // "apercu" | "parametres"
  const [barreSurvolIndex, setBarreSurvolIndex] = useState(null);

  const [parametres, setParametres] = useState(() => {
    if (typeof window === "undefined") return { ...parametresInitials };
    return lireParametresFormateur();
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
  const parametresSectionRef = useRef(null);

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

  const [quizFinalAuto, setQuizFinalAuto] = useState(() => lireParametresFormateur().quizFinalAuto);
  const [nbQuestionsFinal, setNbQuestionsFinal] = useState(() => lireParametresFormateur().nbQuestionsFinal);
  const [difficulteFinal, setDifficulteFinal] = useState(() => lireParametresFormateur().difficulteFinal);

  const chatFinRef = useRef(null);
  const [compteIA, setCompteIA] = useState(null);
  const [historiqueCharge, setHistoriqueCharge] = useState(false);
  const [effacementHistorique, setEffacementHistorique] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("parametresFormateur", JSON.stringify(parametres));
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
    const intervalleMs = Number(parametres.pollingMs) || INTERVALLE_TENTATIVES_DEFAUT;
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
  }, [parametres.pollingMs]);

  useEffect(() => {
    if (!obtenirToken()) return;
    const controller = new AbortController();
    const intervalleMs = Number(parametres.pollingMs) || INTERVALLE_TENTATIVES_DEFAUT;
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
  }, [parametres.pollingMs]);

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
    if (parametres.alerterDesactivation) {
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
    return liste;
  }, [formations, inscriptions, certificatsEnAttente, parametres.alerterDesactivation]);

  const notificationsNonVues = notifications.filter((n) => !notificationsVues.includes(n.id));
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
    setSuppressionId(id);
    try {
      await apiRequest(`/formations/${id}`, { method: "DELETE" });
      await chargerDashboard();
      afficherMessage(`Formation "${formation.titre}" supprimée.`);
    } catch (err) {
      afficherMessage(err.message || "Impossible de supprimer cette formation.", "erreur");
    } finally {
      setSuppressionId(null);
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

  const allerVersParametres = () => {
    setSectionActive("parametres");
    setTimeout(() => {
      parametresSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };

  const sauvegarderParametres = (e) => {
    e.preventDefault();
    setQuizFinalAuto(Boolean(parametres.quizFinalAuto));
    setNbQuestionsFinal(Number(parametres.nbQuestionsFinal) || 10);
    setDifficulteFinal(parametres.difficulteFinal || "mixte");
    try {
      localStorage.setItem("parametresFormateur", JSON.stringify(parametres));
    } catch {}
    afficherMessage("Paramètres du tableau de bord enregistrés.");
  };

  const reinitialiserParametres = () => {
    setParametres({ ...parametresInitials });
    setQuizFinalAuto(parametresInitials.quizFinalAuto);
    setNbQuestionsFinal(parametresInitials.nbQuestionsFinal);
    setDifficulteFinal(parametresInitials.difficulteFinal);
    afficherMessage("Paramètres réinitialisés aux valeurs par défaut.");
  };

  const seriesActivite = useMemo(
    () => construireSeriesActivite(formations, modules, parametres.periodeGraphique),
    [formations, modules, parametres.periodeGraphique]
  );

  const maxValeurGraphique = useMemo(() => {
    const max = seriesActivite.reduce((acc, p) => Math.max(acc, p.formationsCount, p.modulesCount), 0);
    return Math.max(max, 1);
  }, [seriesActivite]);

  const totalFormationsPeriode = useMemo(
    () => seriesActivite.reduce((acc, p) => acc + p.formationsCount, 0),
    [seriesActivite]
  );

  const totalModulesPeriode = useMemo(
    () => seriesActivite.reduce((acc, p) => acc + p.modulesCount, 0),
    [seriesActivite]
  );

  const labelsPeriode = {
    "7j": "7 derniers jours",
    "1m": "1 dernier mois (30 jours)",
    "6m": "6 derniers mois",
    "1a": "12 derniers mois",
  };

  return (
    <div className={styles.dashboard}>
      {/* Sidebar */}
      <aside className={styles.sidebar}>
        <Link href="/dashboard/formateur" className={styles.logo} onClick={() => setSectionActive("apercu")}>
          <span className={styles.logoIcon}>L</span>
          <span>
            LEARNING <strong>PRO</strong>
          </span>
        </Link>

        <span className={styles.sidebarLabel}>Navigation</span>
        <nav className={styles.navigation} aria-label="Navigation formateur">
          <Link
            href="/dashboard/formateur"
            className={`${styles.navLink} ${estActifLien("/dashboard/formateur") && sectionActive === "apercu" ? styles.active : ""}`}
            onClick={() => setSectionActive("apercu")}
          >
            <LayoutDashboard size={18} />
            <span>Tableau de bord</span>
          </Link>
          <Link href="/dashboard/formateur/formations" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/formations")}`}>
            <BookOpen size={18} />
            <span>Mes formations</span>
          </Link>
          <Link href="/dashboard/formateur/modules" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/modules")}`}>
            <Layers size={18} />
            <span>Modules</span>
          </Link>
          <Link href="/dashboard/formateur/quiz" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/quiz")}`}>
            <FileText size={18} />
            <span>Quiz</span>
          </Link>
          <Link href="/dashboard/formateur/tentatives" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/tentatives")}`}>
            <CheckCircle2 size={18} />
            <span>Apprenants &amp; Tentatives</span>
          </Link>
          <Link href="/dashboard/formateur/certificats" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/certificats")}`}>
            <Trophy size={18} />
            <span>Certificats</span>
          </Link>
          <button
            type="button"
            className={`${styles.navLink} ${sectionActive === "parametres" ? styles.active : ""}`}
            onClick={allerVersParametres}
          >
            <Settings size={18} />
            <span>Paramètres</span>
          </button>
          <button type="button" className={`${styles.navLink} ${styles.navAssistant}`} onClick={() => setChatOuvert(true)}>
            <IconeIA size={18} />
            <span>Assistant IA</span>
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
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className={styles.main}>
        <header className={styles.topbar}>
          <div>
            <h1>Espace Formateur</h1>
            <span className={styles.topbarSubtitle}>Gestion pédagogique, suivi d&apos;activité et paramètres</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button type="button" className={styles.topAssistantButton} onClick={() => setChatOuvert(true)}>
              <IconeIA size={18} />
              <span>Assistant IA</span>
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
              <span className={styles.welcomeTag}>Studio de formation</span>
              <h2>Bienvenue, {nomComplet}</h2>
              <p>Créez vos formations, structurez vos modules, suivez vos apprenants et validez les certificats.</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                <button type="button" className={styles.welcomeButton} onClick={ouvrirFormulaireFormation}>
                  <Plus size={17} />
                  <span>Nouvelle formation</span>
                </button>
                <button type="button" className={styles.welcomeAssistantButton} onClick={() => setChatOuvert(true)}>
                  <IconeIA size={17} />
                  <span>Générer avec l&apos;IA</span>
                </button>
                <button type="button" className={styles.welcomeAssistantButton} onClick={allerVersParametres}>
                  <Settings size={17} />
                  <span>Paramètres</span>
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
              <button type="button" onClick={() => setErreur("")} aria-label="Fermer l'erreur">
                <X size={16} />
              </button>
            </div>
          )}
          {succes && (
            <div className={styles.successMessage} role="status">
              <CheckCircle2 size={18} />
              <span>{succes}</span>
              <button type="button" onClick={() => setSucces("")} aria-label="Fermer le message">
                <X size={16} />
              </button>
            </div>
          )}

          {/* Statistiques */}
          <section className={styles.statsGrid} aria-label="Statistiques clés">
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

          {/* Diagramme d'activité : formations créées par période */}
          {parametres.afficherGraphique && (
            <section className={styles.chartSection} aria-label="Diagramme d'activité">
              <div className={styles.sectionHeading}>
                <div>
                  <span className={styles.sectionEyebrow}>Suivi temporel</span>
                  <h2>Activité : formations créées ({labelsPeriode[parametres.periodeGraphique]})</h2>
                  <p>
                    {totalFormationsPeriode} formation(s) et {totalModulesPeriode} module(s) recensés sur la période sélectionnée.
                  </p>
                </div>

                <div className={styles.periodeSwitch} role="group" aria-label="Choisir la période du diagramme">
                  {[
                    { key: "7j", label: "1 semaine" },
                    { key: "1m", label: "1 mois" },
                    { key: "6m", label: "6 mois" },
                    { key: "1a", label: "1 an" },
                  ].map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      className={`${styles.periodeBtn} ${parametres.periodeGraphique === p.key ? styles.periodeBtnActive : ""}`}
                      onClick={() => setParametres((prev) => ({ ...prev, periodeGraphique: p.key }))}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.chartCard}>
                <div className={styles.chartLegend}>
                  <span className={styles.legendItem}>
                    <i className={styles.legendSwatchFormations} /> Formations créées
                  </span>
                  <span className={styles.legendItem}>
                    <i className={styles.legendSwatchModules} /> Modules créés
                  </span>
                  {barreSurvolIndex !== null && seriesActivite[barreSurvolIndex] && (
                    <span className={styles.chartTooltipBadge}>
                      <strong>{seriesActivite[barreSurvolIndex].label}</strong> :{" "}
                      {seriesActivite[barreSurvolIndex].formationsCount} formation(s),{" "}
                      {seriesActivite[barreSurvolIndex].modulesCount} module(s)
                    </span>
                  )}
                </div>

                <div className={styles.svgChartWrap}>
                  <svg
                    viewBox={`0 0 ${Math.max(seriesActivite.length * 46, 360)} 230`}
                    className={styles.activitySvg}
                    role="img"
                    aria-label="Diagramme en barres des formations créées"
                  >
                    {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                      const y = 175 - ratio * 140;
                      const valeurAxe = Math.round(maxValeurGraphique * ratio);
                      return (
                        <g key={idx}>
                          <line x1="36" y1={y} x2="100%" y2={y} className={styles.gridLine} />
                          <text x="28" y={y + 4} textAnchor="end" className={styles.axisText}>
                            {valeurAxe}
                          </text>
                        </g>
                      );
                    })}

                    {seriesActivite.map((pt, index) => {
                      const colWidth = Math.max(36, Math.floor((Math.max(seriesActivite.length * 46, 360) - 48) / seriesActivite.length));
                      const xBase = 44 + index * colWidth;
                      const hForm = (pt.formationsCount / maxValeurGraphique) * 140;
                      const hMod = (pt.modulesCount / maxValeurGraphique) * 140;
                      const barW = Math.min(14, Math.max(6, Math.floor(colWidth / 3)));
                      const afficherLabelX =
                        parametres.periodeGraphique !== "1m" || index % 5 === 0 || index === seriesActivite.length - 1;

                      return (
                        <g
                          key={pt.label + index}
                          onMouseEnter={() => setBarreSurvolIndex(index)}
                          onMouseLeave={() => setBarreSurvolIndex(null)}
                          className={styles.barGroup}
                        >
                          <rect
                            x={xBase}
                            y={175 - hForm}
                            width={barW}
                            height={Math.max(hForm, pt.formationsCount > 0 ? 4 : 0)}
                            rx="4"
                            className={styles.barFormation}
                          />
                          <rect
                            x={xBase + barW + 2}
                            y={175 - hMod}
                            width={barW}
                            height={Math.max(hMod, pt.modulesCount > 0 ? 4 : 0)}
                            rx="4"
                            className={styles.barModule}
                          />
                          {afficherLabelX && (
                            <text
                              x={xBase + barW}
                              y="196"
                              textAnchor="middle"
                              className={styles.axisLabelX}
                            >
                              {pt.label}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </section>
          )}

          {/* Formulaire de création de formation */}
          {afficherFormFormation && (
            <section className={styles.creationForm} aria-label="Créer une formation">
              <div className={styles.formHeading}>
                <div>
                  <h3>Créer une nouvelle formation</h3>
                  <p>Renseignez les informations principales de votre formation.</p>
                </div>
                <button
                  type="button"
                  className={styles.closeButton}
                  onClick={() => setAfficherFormFormation(false)}
                  aria-label="Fermer le formulaire"
                >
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

              <button type="button" className={styles.quickCard} onClick={allerVersParametres}>
                <span className={styles.quickIcon}>
                  <Settings size={20} />
                </span>
                <div>
                  <strong>Paramètres</strong>
                  <span>Période graphique, IA &amp; actualisation</span>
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
                <h2>Mes formations</h2>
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
                    aria-label="Effacer la recherche"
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
                          Début : <strong>{formaterDate(f.dateDebut)}</strong>
                        </span>
                        <span>
                          Fin : <strong>{formaterDate(f.dateFin)}</strong>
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
                          disabled={!actif || suppressionId === id}
                          onClick={() => supprimerFormation(f)}
                        >
                          {suppressionId === id ? "Suppression..." : "Supprimer"}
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
                tentatives.slice(0, 5).map((t, i) => {
                  const etat = obtenirEtatTentative(t);
                  const badgeClasse =
                    etat === "terminee"
                      ? styles.statusReady
                      : etat === "en_ligne"
                      ? styles.statusReady
                      : styles.statusPending;
                  const libelleEtat =
                    etat === "terminee" ? "Terminée" : etat === "en_ligne" ? "En ligne" : "Hors ligne";
                  return (
                    <div key={t.idTentative ?? i} className={styles.lessonItem}>
                      <div className={styles.lessonInfo}>
                        <strong>{obtenirNomApprenant(t)}</strong>
                        <span>
                          {t.titreQuiz || t.quiz?.titre || `Quiz #${t.idQuiz ?? "—"}`} ·{" "}
                          {t.derniereActivite ? `${formaterDate(t.derniereActivite)} à ${formaterHeure(t.derniereActivite)}` : "—"}
                        </span>
                      </div>
                      <span className={`${styles.statusBadge} ${badgeClasse}`}>{libelleEtat}</span>
                    </div>
                  );
                })
              )}
            </div>
          </section>

          {/* Section Paramètres */}
          <section ref={parametresSectionRef} className={styles.creationForm} aria-label="Paramètres du formateur">
            <div className={styles.formHeading}>
              <div>
                <span className={styles.sectionEyebrow}>Configuration</span>
                <h3>Paramètres de l&apos;espace formateur</h3>
                <p>Personnalisez l&apos;affichage du diagramme, la fréquence d&apos;actualisation et les options IA.</p>
              </div>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={reinitialiserParametres}
                title="Réinitialiser les paramètres"
              >
                <RotateCcw size={15} />
                <span>Réinitialiser</span>
              </button>
            </div>

            <form onSubmit={sauvegarderParametres}>
              <div className={styles.formGrid}>
                <label>
                  Période par défaut du diagramme d&apos;activité
                  <select
                    className={styles.selectInput}
                    value={parametres.periodeGraphique}
                    onChange={(e) => setParametres((p) => ({ ...p, periodeGraphique: e.target.value }))}
                  >
                    <option value="7j">1 semaine (7 jours)</option>
                    <option value="1m">1 mois (30 jours)</option>
                    <option value="6m">6 mois</option>
                    <option value="1a">1 an (12 mois)</option>
                  </select>
                </label>

                <label>
                  Fréquence d&apos;actualisation (tentatives &amp; inscriptions)
                  <select
                    className={styles.selectInput}
                    value={parametres.pollingMs}
                    onChange={(e) => setParametres((p) => ({ ...p, pollingMs: Number(e.target.value) }))}
                  >
                    <option value={5000}>Toutes les 5 secondes</option>
                    <option value={15000}>Toutes les 15 secondes</option>
                    <option value={30000}>Toutes les 30 secondes</option>
                  </select>
                </label>

                <label>
                  Nombre de questions du Quiz Final IA
                  <input
                    type="number"
                    min={3}
                    max={30}
                    value={parametres.nbQuestionsFinal}
                    onChange={(e) => setParametres((p) => ({ ...p, nbQuestionsFinal: Number(e.target.value) || 10 }))}
                  />
                </label>

                <label>
                  Difficulté par défaut du Quiz Final IA
                  <select
                    className={styles.selectInput}
                    value={parametres.difficulteFinal}
                    onChange={(e) => setParametres((p) => ({ ...p, difficulteFinal: e.target.value }))}
                  >
                    <option value="facile">Facile</option>
                    <option value="mixte">Mixte</option>
                    <option value="difficile">Difficile</option>
                  </select>
                </label>

                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={Boolean(parametres.afficherGraphique)}
                    onChange={(e) => setParametres((p) => ({ ...p, afficherGraphique: e.target.checked }))}
                  />
                  <span>Afficher le diagramme d&apos;activité sur le tableau de bord</span>
                </label>

                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={Boolean(parametres.quizFinalAuto)}
                    onChange={(e) => setParametres((p) => ({ ...p, quizFinalAuto: e.target.checked }))}
                  />
                  <span>Générer automatiquement le quiz final lors de la création IA d&apos;une formation</span>
                </label>

                <label className={`${styles.checkboxLabel} ${styles.fullWidth}`}>
                  <input
                    type="checkbox"
                    checked={Boolean(parametres.alerterDesactivation)}
                    onChange={(e) => setParametres((p) => ({ ...p, alerterDesactivation: e.target.checked }))}
                  />
                  <span>Inclure les formations désactivées par l&apos;administrateur dans les notifications</span>
                </label>
              </div>

              <div className={styles.formActions}>
                <button
                  type="button"
                  className={styles.cancelButton}
                  onClick={() => {
                    setNotificationsVues([]);
                    try {
                      localStorage.removeItem("notificationsVuesFormateur");
                    } catch {}
                    afficherMessage("Notifications marquées comme non lues.");
                  }}
                >
                  <Eye size={15} />
                  <span>Réinitialiser les notifications vues</span>
                </button>
                <button type="submit" className={styles.primaryButton}>
                  Enregistrer les paramètres
                </button>
              </div>
            </form>
          </section>

          <footer className={styles.footer}>
            <span>LEARNING PRO</span>
            <span>Espace Formateur · {nomComplet}</span>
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
          className={`${styles.bottomNavLink} ${sectionActive === "parametres" ? styles.active : ""}`}
          onClick={allerVersParametres}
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
                  <small>Fréquence de suivi</small>
                  <strong>{(Number(parametres.pollingMs) || 5000) / 1000} secondes</strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              className={styles.profilFullButton}
              onClick={() => {
                setShowProfil(false);
                allerVersParametres();
              }}
            >
              <Settings size={16} />
              <span>Ouvrir les paramètres</span>
            </button>

            <button type="button" className={styles.profilLogout} onClick={deconnexion}>
              <LogOut size={16} />
              <span>Se déconnecter</span>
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
          <span>Assistant IA</span>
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
                <strong>Assistant IA</strong>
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
                className={styles.selectInput}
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