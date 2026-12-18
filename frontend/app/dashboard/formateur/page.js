"use client";
import { useCallback, useEffect, useMemo, useState, useRef, use, Suspense } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard, BookOpen, Layers, FileText, CheckCircle2, Trophy,
  GraduationCap, ArrowRight, User, Mail, LogOut, Camera, X, Plus,
  Clock, Eye, Award, Search, Bell, ShieldAlert, Users, Send,
  AlertTriangle, Settings, Sun, Moon, Languages, BellOff,
  LayoutGrid, Rows3, Sparkles, Monitor, Trash2, RotateCcw
} from "lucide-react";
import styles from "./formateur.module.css";

function IconeIA(props) {
  const size = props && props.size ? props.size : 20;
  return <Sparkles size={size} strokeWidth={1.75} aria-hidden="true" />;
}

const TEXTES = {
  fr: {
    workspace: "Votre espace de travail", dashboard: "Tableau de bord", menu: "Menu principal",
    formations: "Mes formations", modules: "Mes modules", quiz: "Quiz et évaluations",
    tentatives: "Tentatives des apprenants", certifs: "Certifications", profil: "Mon profil",
    assistant: "Assistant IA", deconnexion: "Déconnexion", voirProfil: "Formateur • Voir mon profil",
    creer: "Créer une formation", demanderIA: "Demander à l'assistant IA", espace: "Espace formateur",
    bienvenue: "Créez vos formations.",
    bienvenueTxt: "Créez vos formations, organisez vos modules, suivez les évaluations et validez les certificats de vos apprenants.",
    mesFormations: "Mes formations", creees: "Formations créées", mesModules: "Mes modules",
    modulesCrees: "Modules créés", avecModules: "Avec des modules", organisees: "Formations organisées",
    aCompleter: "À compléter", sansModule: "Sans module", enCours: "Tentatives en cours",
    enLigne: "Apprenants en ligne", horsLigne: "Hors ligne", activite: "Activité récente ou interrompue",
    reussis: "Quiz réussis", tentativesReussies: "Tentatives réussies", aExaminer: "Certificats à examiner",
    demandes: "Demandes en attente", accesRapide: "Accès rapide", gererActivites: "Gérer mes activités",
    apercu: "Aperçu de mes formations", dernieres3: "Les 3 dernières. La liste complète est sur la page Formations.",
    toutVoir: "Tout voir →", rechercheRapide: "Recherche rapide", rechercher: "Rechercher une formation...",
    dernieresTentatives: "Dernières tentatives", aucuneTentative: "Aucune tentative pour le moment.",
    derniersInscrits: "Derniers apprenants inscrits", aucuneInscription: "Aucun apprenant inscrit pour le moment.",
    suiviApprenants: "Suivi des apprenants", inscritLe: "Inscrit le",
    parametres: "Paramètres", apparence: "Apparence", theme: "Thème", clair: "Clair", sombre: "Sombre",
    auto: "Auto", langue: "Langue", francais: "Français", anglais: "English",
    notifications: "Notifications", notifOn: "Notifications activées", notifOff: "Notifications coupées",
    affichage: "Affichage", confortable: "Confortable", compact: "Compact", reinitialiser: "Réinitialiser",
    fermer: "Fermer", notificationsTitre: "Notifications", aucuneNotif: "Aucune notification pour le moment.",
    gererFormation: "Gérer cette formation →", supprimer: "Supprimer la formation",
    suppBloquee: "Suppression bloquée — désactivée", contenuDispo: "Contenu disponible",
    desactivee: "Désactivée par l'admin",
    statistiques: "Statistiques", statsSousTitre: "Taux de réussite, certification, abandon et échec — par période",
    tauxReussite: "Taux de réussite", tauxCertif: "Taux de certification", tauxAbandon: "Taux d'abandon", tauxEchec: "Taux d'échec",
    repartition: "Répartition des tentatives", evolution: "Évolution", parFormation: "Par formation",
    aucuneStat: "Aucune tentative sur cette période.", chargementStats: "Chargement des statistiques...",
    semaine: "7 jours", mois30: "30 jours", ceMois: "Ce mois", tout: "Tout", perso: "Personnalisé"
  },
  en: {
    workspace: "Your workspace", dashboard: "Dashboard", menu: "Main menu",
    formations: "My courses", modules: "My modules", quiz: "Quizzes & assessments",
    tentatives: "Learner attempts", certifs: "Certifications", profil: "My profile",
    assistant: "AI Assistant", deconnexion: "Log out", voirProfil: "Trainer • View my profile",
    creer: "Create a course", demanderIA: "Ask the AI assistant", espace: "Trainer space",
    bienvenue: "Create your courses.",
    bienvenueTxt: "Create your courses, organise your modules, track assessments and validate your learners' certificates.",
    mesFormations: "My courses", creees: "Courses created", mesModules: "My modules",
    modulesCrees: "Modules created", avecModules: "With modules", organisees: "Organised courses",
    aCompleter: "To complete", sansModule: "No module", enCours: "Attempts in progress",
    enLigne: "Learners online", horsLigne: "Offline", activite: "Recent or interrupted activity",
    reussis: "Passed quizzes", tentativesReussies: "Successful attempts", aExaminer: "Certificates to review",
    demandes: "Pending requests", accesRapide: "Quick access", gererActivites: "Manage my activities",
    apercu: "My courses overview", dernieres3: "The last 3. Full list on the Courses page.",
    toutVoir: "See all →", rechercheRapide: "Quick search", rechercher: "Search a course...",
    dernieresTentatives: "Latest attempts", aucuneTentative: "No attempts yet.",
    derniersInscrits: "Latest enrolled learners", aucuneInscription: "No enrolled learner yet.",
    suiviApprenants: "Learner tracking", inscritLe: "Enrolled on",
    parametres: "Settings", apparence: "Appearance", theme: "Theme", clair: "Light", sombre: "Dark",
    auto: "Auto", langue: "Language", francais: "Français", anglais: "English",
    notifications: "Notifications", notifOn: "Notifications on", notifOff: "Notifications muted",
    affichage: "Display", confortable: "Comfortable", compact: "Compact", reinitialiser: "Reset",
    fermer: "Close", notificationsTitre: "Notifications", aucuneNotif: "No notifications yet.",
    gererFormation: "Manage this course →", supprimer: "Delete course",
    suppBloquee: "Delete blocked — disabled", contenuDispo: "Content available",
    desactivee: "Disabled by admin",
    statistiques: "Statistics", statsSousTitre: "Success, certification, abandonment and failure rates — by period",
    tauxReussite: "Success rate", tauxCertif: "Certification rate", tauxAbandon: "Abandonment rate", tauxEchec: "Failure rate",
    repartition: "Attempts breakdown", evolution: "Evolution", parFormation: "By course",
    aucuneStat: "No attempts in this period.", chargementStats: "Loading statistics...",
    semaine: "7 days", mois30: "30 days", ceMois: "This month", tout: "All", perso: "Custom"
  }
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
  constructor(m, s = 0) { super(m); this.status = s; }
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
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...options.headers }
    });
  } catch {
    throw new ApiError("Impossible de contacter le serveur. Vérifiez le backend.");
  }
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 || r.status === 403) throw new ApiError(d.message || "Accès refusé. Veuillez vous reconnecter.", r.status);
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
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(body)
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
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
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
    apiRequest("/modules", { signal })
  ]);
  return { formations: extraireListe(a, "formations"), modules: extraireListe(b, "modules") };
}

function obtenirUtilisateurDepuisToken() {
  try {
    const t = obtenirToken();
    if (!t) return null;
    const p = t.split(".")[1];
    if (!p) return null;
    const b = p.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(atob(b).split("").map(c => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join("")));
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
    ...u, prenom, nom, nomComplet,
    email: u.email || u.mail || "",
    photo: u.photo || u.photoProfil || u.picture || u.avatar || "",
    picture: u.photo || u.photoProfil || u.picture || u.avatar || "",
    username: u.username || u.pseudo || "",
    role: u.role || "formateur"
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
  return Number.isNaN(r.getTime()) ? v : r.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR");
}

function formaterHeure(date) {
  if (!date) return "—";
  const r = new Date(date);
  return Number.isNaN(r.getTime()) ? "—" : r.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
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
  const d = t.derniereActivite ? new Date(t.derniereActivite).getTime() : 0;
  return t.estEnLigne && Date.now() - d <= DELAI_HORS_LIGNE ? "en_ligne" : "hors_ligne";
}

function obtenirNomApprenant(t) {
  const a = t.apprenant || t.utilisateur || t.Apprenant || t.Utilisateur || {};
  return t.nomApprenant || t.nomComplet || [a.prenom, a.nom].filter(Boolean).join(" ") || `Apprenant #${t.idApprenant ?? t.idUtilisateur ?? "?"}`;
}

function obtenirNomApprenantInscription(ins) {
  const a = ins.apprenant || ins.utilisateur || ins.Apprenant || ins.Utilisateur || {};
  return ins.nomApprenant || [a.prenom, a.nom].filter(Boolean).join(" ") || ins.nomComplet || `Apprenant #${ins.idApprenant ?? ins.idUtilisateur ?? "?"}`;
}

function obtenirTitreFormationInscription(ins, formations) {
  if (ins.titreFormation) return ins.titreFormation;
  if (ins.formation?.titre) return ins.formation.titre;
  const f = formations.find(x => String(x.numFormation) === String(ins.numFormation ?? ins.formation?.numFormation));
  return f?.titre || `Formation #${ins.numFormation ?? "?"}`;
}

function normaliserTexte(v) {
  return String(v || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s_-]+/g, "");
}

function obtenirResultatTentative(t) {
  return t.resultat || t.evaluation?.resultat || t.Evaluation?.resultat || "";
}

function obtenirScore(t) {
  return t.score ?? t.note ?? t.scoreFinal ?? t.evaluation?.score ?? null;
}

function obtenirStatutCertificat(t) {
  return t.statutCertificat || t.certificat?.statutCertificat || t.Certificat?.statutCertificat || t.certificat?.statut || t.statut || "";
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

function obtenirStatutCertificatNormalise(c) {
  const s = normaliserTexte(obtenirStatutCertificat(c));
  if (["validee", "valide", "approved", "approuve"].includes(s)) return "validee";
  if (["annulee", "annule", "refusee", "refuse", "rejected", "revoque"].includes(s)) return "annulee";
  return "en_attente";
}
function obtenirIdApprenantCert(c) {
  return c?.idApprenant ?? c?.id_apprenant ?? c?.idUtilisateur ?? c?.apprenant?.idUtilisateur ?? c?.utilisateur?.idUtilisateur ?? c?.Apprenant?.idUtilisateur ?? null;
}
function obtenirCleFormationCert(c) {
  return c?.numFormation ?? c?.num_formation ?? c?.idFormation ?? c?.formation?.numFormation ?? c?.Formation?.numFormation ?? c?.quiz?.numFormation ?? null;
}
function dedupliquerCertificats(liste) {
  const priorite = { validee: 3, en_attente: 2, annulee: 1 };
  const map = new Map();
  (liste || []).forEach((c) => {
    const idApp = obtenirIdApprenantCert(c);
    const cleF = obtenirCleFormationCert(c);
    if (idApp == null || cleF == null) return;
    const cle = `${idApp}__${cleF}`;
    const existant = map.get(cle);
    if (!existant) { map.set(cle, c); return; }
    if ((priorite[obtenirStatutCertificatNormalise(c)] || 0) > (priorite[obtenirStatutCertificatNormalise(existant)] || 0)) map.set(cle, c);
  });
  return Array.from(map.values());
}

function formaterBadgeNotifications(n) {
  if (n <= 0) return "";
  if (n > 15) return "15+";
  return String(n);
}

function lireNotificationsVues() {
  try { return JSON.parse(localStorage.getItem("notificationsVuesFormateur") || "[]"); }
  catch { return []; }
}

function normaliserModulesIA(formationIA) {
  const brut = formationIA?.modules || formationIA?.Modules || formationIA?.chapitres || formationIA?.lessons || [];
  if (!Array.isArray(brut)) return [];
  return brut.map((m, i) => {
    let c = m.contenu;
    if (typeof c === "string") {
      try { c = JSON.parse(c); }
      catch { c = { type: "texte", texte: c, blocs: [] }; }
    }
    if (Array.isArray(c)) c = { type: "texte", texte: "", blocs: [], contenus: c };
    if (!c || typeof c !== "object") c = { type: "texte", texte: "", blocs: [] };
    const rb = Array.isArray(c.contenus) && c.contenus.length
      ? c.contenus
      : (m.contenus || m.resources || m.ressources || m.liens || []);
    const ressources = (Array.isArray(rb) ? rb : []).map(x => ({
      type: x.type || x.categorie || "url",
      titre: String(x.titre || x.nom || "").slice(0, 100),
      description: String(x.description || "").slice(0, 250),
      url: x.url || x.lienSuggere || x.lien || ""
    })).filter(x => x.url);
    const titreModule = String(m.titreModule || m.titre || m.nomModule || m.nom || `Module ${i + 1}`).slice(0, 150);
    const descriptionModule = String(m.descriptionModule || m.description || m.resume || "").slice(0, 250);
    const ordre = Number(m.ordre ?? m.ordreModule ?? i + 1) || i + 1;
    return {
      titreModule, descriptionModule, ordre,
      contenu: {
        type: "texte", texte: String(c.texte || ""), blocs: Array.isArray(c.blocs) ? c.blocs : [],
        contenus: ressources, quizFin: Array.isArray(c.quizFin) ? c.quizFin : []
      },
      titre: titreModule.slice(0, 100), description: descriptionModule, ordreModule: ordre, contenus: ressources
    };
  });
}

const S = {
  statsSection: { background: "var(--card)", border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 20, marginTop: 20, boxShadow: "var(--shadow)" },
  statsHead: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap", marginBottom: 16 },
  statsEyebrow: { fontSize: 12, fontWeight: 600, letterSpacing: 0.5, textTransform: "uppercase", color: "var(--steel)" },
  statsTitle: { fontSize: 20, fontWeight: 700, margin: "4px 0 2px", color: "var(--ink)", letterSpacing: "-0.015em" },
  statsSub: { fontSize: 13, color: "var(--muted)", margin: 0 },
  filtreWrap: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },
  filtreBtn: (actif) => ({ border: `1px solid ${actif ? "var(--steel)" : "var(--line)"}`, background: actif ? "var(--steel)" : "var(--card)", color: actif ? "#fff" : "var(--ink-soft)", padding: "7px 12px", borderRadius: 999, fontSize: 13, fontWeight: 600, cursor: "pointer" }),
  dateInput: { border: "1px solid var(--line)", borderRadius: "var(--radius-sm)", padding: "7px 10px", fontSize: 13, background: "var(--card)", color: "var(--ink)" },
  kpiGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12, marginBottom: 18 },
  kpi: (bord) => ({ border: "1px solid var(--line)", borderLeft: `4px solid ${bord}`, borderRadius: "var(--radius)", padding: "14px 16px", background: "var(--steel-50)" }),
  kpiLabel: { fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5, color: "var(--muted)" },
  kpiVal: { fontSize: 30, fontWeight: 700, color: "var(--ink)", lineHeight: 1.1, margin: "6px 0 2px", letterSpacing: "-0.02em" },
  kpiSub: { fontSize: 12, color: "var(--muted)" },
  barWrap: { width: "100%", background: "var(--steel-100)", borderRadius: 999, height: 8, overflow: "hidden", marginTop: 10 },
  barFill: (pct, couleur) => ({ width: `${Math.min(100, Math.max(0, pct))}%`, background: couleur, height: "100%", borderRadius: 999 }),
  chartsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 16, marginBottom: 18 },
  chartCard: { border: "1px solid var(--line)", borderRadius: "var(--radius)", padding: 16, background: "var(--card)" },
  chartTitle: { fontSize: 14, fontWeight: 700, color: "var(--ink)", margin: "0 0 12px" },
  donutWrap: { display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" },
  legende: { display: "flex", flexDirection: "column", gap: 6, fontSize: 13, color: "var(--ink-soft)" },
  dot: (c) => ({ display: "inline-block", width: 10, height: 10, borderRadius: "50%", background: c, marginRight: 6 }),
  bars: { display: "flex", alignItems: "flex-end", gap: 10, height: 150, paddingTop: 8 },
  barCol: { flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, minWidth: 0 },
  barStack: { display: "flex", flexDirection: "column-reverse", justifyContent: "flex-start", alignItems: "center", height: 120, width: "100%", gap: 2 },
  barSeg: (h, c) => ({ width: "70%", height: `${h}px`, background: c, borderRadius: 4, minHeight: h > 0 ? 3 : 0 }),
  barLabel: { fontSize: 11, color: "var(--muted)", textAlign: "center", wordBreak: "break-word" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: { textAlign: "left", padding: "10px 8px", borderBottom: "1px solid var(--line)", color: "var(--muted)", fontSize: 12, textTransform: "uppercase", letterSpacing: 0.5 },
  td: { padding: "10px 8px", borderBottom: "1px solid var(--line)", color: "var(--ink)" },
  pill: (bg, fg) => ({ display: "inline-block", padding: "3px 9px", borderRadius: 999, background: bg, color: fg, fontWeight: 600, fontSize: 12 }),
};

function StatsContenu({ promesseStats, t }) {
  const resultat = use(promesseStats);
  const stats = resultat?.data || null;
  const statsErreur = resultat?.error || "";

  const donutData = useMemo(() => {
    if (!stats) return null;
    const r = Number(stats.repartition?.reussies || 0);
    const e = Number(stats.repartition?.echouees || 0);
    const a = Number(stats.repartition?.abandonnees || 0);
    const c = Number(stats.repartition?.enCours || 0);
    const total = r + e + a + c;
    if (total === 0) return { total: 0, gradient: "var(--steel-100)", parts: [] };
    const pR = (r / total) * 100, pE = (e / total) * 100, pA = (a / total) * 100;
    const gradient = `conic-gradient(var(--steel) 0% ${pR}%, var(--warn) ${pR}% ${pR + pE}%, var(--muted) ${pR + pE}% ${pR + pE + pA}%, var(--ok) ${pR + pE + pA}% 100%)`;
    return { total, gradient, parts: [{ label: "Réussies", n: r, c: "var(--steel)" }, { label: "Échouées", n: e, c: "var(--warn)" }, { label: "Abandonnées", n: a, c: "var(--muted)" }, { label: "En cours", n: c, c: "var(--ok)" }] };
  }, [stats]);

  const maxBarre = useMemo(() => {
    if (!stats?.parPeriode?.length) return 1;
    return Math.max(1, ...stats.parPeriode.map(p => (Number(p.reussies || 0) + Number(p.echouees || 0) + Number(p.abandonnees || 0) + Number(p.enCours || 0))));
  }, [stats]);

  if (statsErreur) return <p style={{ fontSize: 13, color: "var(--danger)" }}>{statsErreur}</p>;
  if (!stats) return <p style={{ fontSize: 13, color: "var(--muted)" }}>{t.aucuneStat}</p>;

  return (
    <>
      <div style={S.kpiGrid}>
        <div style={S.kpi("var(--steel)")}>
          <div style={S.kpiLabel}>{t.tauxReussite}</div>
          <div style={S.kpiVal}>{Number(stats.tauxReussite || 0)}%</div>
          <div style={S.kpiSub}>{Number(stats.reussies || 0)} réussies / {Number(stats.terminees || 0)} terminées</div>
          <div style={S.barWrap}><div style={S.barFill(stats.tauxReussite, "var(--steel)")} /></div>
        </div>
        <div style={S.kpi("var(--ok)")}>
          <div style={S.kpiLabel}>{t.tauxCertif}</div>
          <div style={S.kpiVal}>{Number(stats.tauxCertification || 0)}%</div>
          <div style={S.kpiSub}>{Number(stats.certificatsValides || 0)} validés / {Number(stats.certificatsTotal || 0)} certificats</div>
          <div style={S.barWrap}><div style={S.barFill(stats.tauxCertification, "var(--ok)")} /></div>
        </div>
        <div style={S.kpi("var(--muted)")}>
          <div style={S.kpiLabel}>{t.tauxAbandon}</div>
          <div style={S.kpiVal}>{Number(stats.tauxAbandon || 0)}%</div>
          <div style={S.kpiSub}>{Number(stats.abandonnees || 0)} abandonnées / {Number(stats.total || 0)} tentatives</div>
          <div style={S.barWrap}><div style={S.barFill(stats.tauxAbandon, "var(--muted)")} /></div>
        </div>
        <div style={S.kpi("var(--warn)")}>
          <div style={S.kpiLabel}>{t.tauxEchec}</div>
          <div style={S.kpiVal}>{Number(stats.tauxEchec || 0)}%</div>
          <div style={S.kpiSub}>{Number(stats.echouees || 0)} échouées / {Number(stats.terminees || 0)} terminées</div>
          <div style={S.barWrap}><div style={S.barFill(stats.tauxEchec, "var(--warn)")} /></div>
        </div>
      </div>

      <div style={S.chartsGrid}>
        <div style={S.chartCard}>
          <h3 style={S.chartTitle}>{t.repartition} — {Number(stats.total || 0)} tentatives</h3>
          {donutData && donutData.total === 0 ? (
            <p style={{ fontSize: 13, color: "var(--muted)" }}>{t.aucuneStat}</p>
          ) : donutData && (
            <div style={S.donutWrap}>
              <div style={{ position: "relative", width: 130, height: 130 }}>
                <div style={{ position: "absolute", inset: 0, borderRadius: "50%", background: donutData.gradient }} />
                <div style={{ position: "absolute", inset: 22, borderRadius: "50%", background: "var(--card)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                  <strong style={{ fontSize: 22 }}>{donutData.total}</strong>
                  <span style={{ fontSize: 11, color: "var(--muted)" }}>tentatives</span>
                </div>
              </div>
              <div style={S.legende}>
                {donutData.parts.map(p => (
                  <span key={p.label}><span style={S.dot(p.c)} />{p.label} — <strong>{p.n}</strong> ({donutData.total ? Math.round((p.n / donutData.total) * 100) : 0}%)</span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div style={S.chartCard}>
          <h3 style={S.chartTitle}>{t.evolution} {stats.grouperPar === "jour" ? "(par jour)" : "(par semaine)"}</h3>
          {!stats.parPeriode?.length ? (
            <p style={{ fontSize: 13, color: "var(--muted)" }}>{t.aucuneStat}</p>
          ) : (
            <>
              <div style={S.bars}>
                {stats.parPeriode.map((p) => {
                  const totalP = Number(p.reussies || 0) + Number(p.echouees || 0) + Number(p.abandonnees || 0) + Number(p.enCours || 0);
                  const h = (n) => maxBarre ? Math.round((Number(n || 0) / maxBarre) * 115) : 0;
                  return (
                    <div key={p.cle} style={S.barCol} title={`${p.libelle} — ${totalP} tentatives`}>
                      <div style={S.barStack}>
                        {Number(p.enCours || 0) > 0 && <div style={S.barSeg(h(p.enCours), "var(--ok)")} />}
                        {Number(p.abandonnees || 0) > 0 && <div style={S.barSeg(h(p.abandonnees), "var(--muted)")} />}
                        {Number(p.echouees || 0) > 0 && <div style={S.barSeg(h(p.echouees), "var(--warn)")} />}
                        {Number(p.reussies || 0) > 0 && <div style={S.barSeg(h(p.reussies), "var(--steel)")} />}
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700 }}>{totalP}</span>
                      <span style={S.barLabel}>{p.libelle}</span>
                    </div>
                  );
                })}
              </div>
              <div style={{ display: "flex", gap: 12, fontSize: 12, color: "var(--muted)", marginTop: 10, flexWrap: "wrap" }}>
                <span><span style={S.dot("var(--steel)")} />Réussies</span>
                <span><span style={S.dot("var(--warn)")} />Échouées</span>
                <span><span style={S.dot("var(--muted)")} />Abandonnées</span>
                <span><span style={S.dot("var(--ok)")} />En cours</span>
              </div>
            </>
          )}
        </div>
      </div>

      <div style={S.chartCard}>
        <h3 style={S.chartTitle}>{t.parFormation}</h3>
        {!stats.parFormation?.length ? (
          <p style={{ fontSize: 13, color: "var(--muted)" }}>{t.aucuneStat}</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={S.th}>Formation</th>
                  <th style={S.th}>Tentatives</th>
                  <th style={S.th}>Réussies</th>
                  <th style={S.th}>Échouées</th>
                  <th style={S.th}>Abandonnées</th>
                  <th style={S.th}>Taux réussite</th>
                  <th style={S.th}>Taux abandon</th>
                </tr>
              </thead>
              <tbody>
                {stats.parFormation.map((f) => (
                  <tr key={f.numFormation}>
                    <td style={S.td}><strong>{f.titre}</strong></td>
                    <td style={S.td}>{f.total}</td>
                    <td style={S.td}>{f.reussies}</td>
                    <td style={S.td}>{f.echouees}</td>
                    <td style={S.td}>{f.abandonnees}</td>
                    <td style={S.td}><span style={S.pill(f.tauxReussite >= 70 ? "var(--ok-bg)" : f.tauxReussite >= 40 ? "var(--warn-bg)" : "var(--danger-bg)", f.tauxReussite >= 70 ? "var(--ok)" : f.tauxReussite >= 40 ? "var(--warn)" : "var(--danger)")}>{f.tauxReussite}%</span></td>
                    <td style={S.td}><span style={S.pill(f.tauxAbandon <= 20 ? "var(--ok-bg)" : f.tauxAbandon <= 40 ? "var(--warn-bg)" : "var(--danger-bg)", f.tauxAbandon <= 20 ? "var(--ok)" : f.tauxAbandon <= 40 ? "var(--warn)" : "var(--danger)")}>{f.tauxAbandon}%</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

export default function FormateurDashboard() {
  const router = useRouter();
  const pathname = usePathname();
  const estActifLien = (href) => pathname === href ? styles.active : "";

  const [theme, setTheme] = useState(() => typeof window === "undefined" ? "auto" : localStorage.getItem("lp-theme") || "auto");
  const [langue, setLangue] = useState(() => typeof window === "undefined" ? "fr" : localStorage.getItem("lp-lang") || "fr");
  const [notifActive, setNotifActive] = useState(() => {
    if (typeof window === "undefined") return true;
    const v = localStorage.getItem("lp-notif");
    return v === null ? true : v === "1";
  });
  const [densite, setDensite] = useState(() => typeof window === "undefined" ? "confortable" : localStorage.getItem("lp-density") || "confortable");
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
    const f = (e) => {
      if (paramRef.current && !paramRef.current.contains(e.target)) setShowParametres(false);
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
  const [certificatsBruts, setCertificatsBruts] = useState([]);
  const [inscriptions, setInscriptions] = useState([]);
  const [showProfil, setShowProfil] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsVues, setNotificationsVues] = useState(() => typeof window === "undefined" ? [] : lireNotificationsVues());
  const [photoProfil, setPhotoProfil] = useState(() => typeof window === "undefined" ? "" : localStorage.getItem("photoProfilFormateur") || "");
  const fileRef = useRef(null);
  const notifRef = useRef(null);

  const [periodeStats, setPeriodeStats] = useState("7_jours");
  const [dateDebutStats, setDateDebutStats] = useState("");
  const [dateFinStats, setDateFinStats] = useState("");
  const [statsVersion, setStatsVersion] = useState(0);

  const promesseStats = useMemo(() => {
    if (typeof window === "undefined" || !obtenirToken()) return Promise.resolve({ data: null, error: "" });
    let qs = `?periode=${periodeStats}`;
    if (periodeStats === "personnalise") {
      if (dateDebutStats) qs += `&dateDebut=${dateDebutStats}`;
      if (dateFinStats) qs += `&dateFin=${dateFinStats}`;
    }
    return apiRequest(`/dashboard/stats${qs}`)
      .then((d) => ({ data: d, error: "" }))
      .catch((e) => ({ data: null, error: e.message || "Impossible de charger les statistiques." }));
  }, [periodeStats, dateDebutStats, dateFinStats, statsVersion]);

  const changerPeriodeStats = (val) => {
    setPeriodeStats(val);
  };

  const [chatOuvert, setChatOuvert] = useState(false);
  const [messages, setMessages] = useState([{ role: "ia", texte: "Bonjour, comment je peux vous aider ? Formation, module ou quiz ?" }]);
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
        if (hist.length > 0) setMessages(hist.map(h => ({ role: h.role === "assistant" ? "ia" : "moi", texte: h.content || h.texte || "" })));
      } catch {}
      finally { if (!annule) setHistoriqueCharge(true); }
    })();
    return () => { annule = true; };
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
      setMessages(p => [...p, { role: "ia", texte: "Désolé, je n'ai pas pu effacer l'historique." }]);
    } finally {
      setEffacementHistorique(false);
    }
  }

  async function envoyerMessageChat(e) {
    e?.preventDefault();
    if (!message.trim() || chatLoading) return;
    const texte = message.trim();
    setMessage("");
    setMessages(p => [...p, { role: "moi", texte }]);
    setChatLoading(true);
    try {
      const token = obtenirToken();
      if (!token) throw new Error("Session expirée.");
      const res = await fetch(`${API_AI}/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: texte, numFormation: formationCibleIA ? Number(formationCibleIA) : undefined })
      });
      const data = await res.json().catch(() => ({}));
      if (data?.compte) setCompteIA(data.compte);
      const rep = data?.reponse || data?.conseil || data?.texte || "";
      if (rep) setMessages(p => [...p, { role: "ia", texte: rep }]);
      else if (!res.ok) setMessages(p => [...p, { role: "ia", texte: "Désolé, j'ai eu un petit souci 😅 Réessaie." }]);
      else setMessages(p => [...p, { role: "ia", texte: "Je n'ai pas compris, tu peux reformuler ?" }]);
      if (data.action === "creer_formation" && data.formation) setDerniereFormationIA(data.formation);
      if (data.action === "creer_module" && data.module) setDernierModuleIA(data.module);
      if (data.action === "generer_quiz" && data.questions) setDernierQuizIA(data.questions);
      if (data.action === "quiz_final" && data.quizFinal) setDernierQuizFinalIA(data.quizFinal);
    } catch {
      setMessages(p => [...p, { role: "ia", texte: "Désolé, je n'arrive pas à joindre le serveur IA 😅" }]);
    } finally {
      setChatLoading(false);
    }
  }

  async function creerUnModuleIA(moduleIA, numFormation) {
    const titreModule = String(moduleIA.titreModule || moduleIA.titre || "").slice(0, 150);
    const descriptionModule = String(moduleIA.descriptionModule || moduleIA.description || "").slice(0, 250);
    const ordre = Number(moduleIA.ordre || moduleIA.ordreModule || 1) || 1;
    const moduleNormalise = moduleIA.contenu && typeof moduleIA.contenu === "object" && !Array.isArray(moduleIA.contenu)
      ? moduleIA
      : normaliserModulesIA({ modules: [moduleIA] })[0];
    return await apiRequest("/modules", {
      method: "POST",
      body: JSON.stringify({ titreModule, descriptionModule, ordre, numFormation: Number(numFormation), contenu: moduleNormalise.contenu })
    });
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
          dateFin: derniereFormationIA.dateFin || null
        })
      });
      const created = res.formation || res.data || res;
      const numFormation = created?.numFormation ?? created?.idFormation ?? created?.id ?? created?.num_formation;
      if (!numFormation) throw new Error("numFormation introuvable.");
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
        try { await creerUnModuleIA(modulesIA[i], numFormation); crees++; }
        catch (err) { echecs.push(`${modulesIA[i].titreModule} → ${err.message}`); }
      }
      let infoQuizFinal = "";
      let erreurQuizFinal = "";
      if (quizFinalAuto && crees > 0) {
        setProgressionIA("Génération du quiz final...");
        try {
          const dq = await apiAi("/ai/quiz-final", {
            numFormation: Number(numFormation),
            nombreQuestions: Number(nbQuestionsFinal) || 10,
            difficulte: difficulteFinal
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
      if (echecs.length > 0) afficherMessage(`Formation créée, mais ${echecs.length} module(s) non créé(s) : ${echecs.join(" | ")}${infoQuizFinal}${erreurQuizFinal ? ` Quiz final non créé : ${erreurQuizFinal}` : ""}`, "erreur");
      else if (erreurQuizFinal) afficherMessage(`Formation créée avec ${crees} module(s), mais le quiz final n'a pas pu être créé : ${erreurQuizFinal}`, "erreur");
      else afficherMessage(`Formation créée avec ${crees} module(s).${infoQuizFinal}`);
    } catch (err) {
      afficherMessage("Impossible de créer la formation de l'IA : " + err.message, "erreur");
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
      afficherMessage("Choisis d'abord la formation concernée dans la liste du chat.", "erreur");
      return;
    }
    const formation = formations.find(f => String(f.numFormation) === String(formationCibleIA));
    if (formation && !estActif(formation)) {
      afficherMessage(`La formation "${formation.titre}" a été désactivée par l'administrateur.`, "erreur");
      return;
    }
    setCreationIA(true);
    setProgressionIA("Ajout du module...");
    try {
      const existants = obtenirModules(formationCibleIA);
      const ordre = existants.reduce((m, x) => Math.max(m, Number(x.ordre) || 0), 0) + 1;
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
      await apiAi("/ai/quiz-final", { numFormation: d.numFormation, quiz: d.quiz, questions: d.questions });
      setDernierQuizFinalIA(null);
      setChatOuvert(false);
      afficherMessage("Quiz final enregistré.");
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
    const charger = () => apiRequest("/tentatives", { signal: c.signal })
      .then(d => { if (!c.signal.aborted) setTentatives(extraireListe(d, "tentatives")); })
      .catch(() => {});
    charger();
    const iv = setInterval(charger, INTERVALLE_TENTATIVES);
    return () => { clearInterval(iv); c.abort(); };
  }, []);

  useEffect(() => {
    if (!obtenirToken()) return;
    const c = new AbortController();
    const charger = () => apiRequest("/certificats", { signal: c.signal })
      .then(d => { if (!c.signal.aborted) setCertificatsBruts(extraireListe(d, "certificats")); })
      .catch(() => {});
    charger();
    const iv = setInterval(charger, INTERVALLE_TENTATIVES);
    return () => { clearInterval(iv); c.abort(); };
  }, []);

  useEffect(() => {
    if (!obtenirToken()) return;
    const c = new AbortController();
    const charger = () => apiRequest("/inscriptions", { signal: c.signal })
      .then(d => { if (!c.signal.aborted) setInscriptions(extraireListe(d, "inscriptions")); })
      .catch(() => { if (!c.signal.aborted) setInscriptions([]); });
    charger();
    const iv = setInterval(charger, INTERVALLE_TENTATIVES);
    return () => { clearInterval(iv); c.abort(); };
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
    return formations.filter(f => `${f.titre || ""} ${f.description || ""}`.toLowerCase().includes(terme));
  }, [formations, recherche]);

  const obtenirModules = useCallback(
    (numFormation) => modules
      .filter(m => String(m.numFormation) === String(numFormation))
      .sort((a, b) => Number(a.ordre || 0) - Number(b.ordre || 0)),
    [modules]
  );

  const nombreModules = modules.length;
  const formationsAvecModules = formations.filter(f => obtenirModules(f.numFormation).length > 0).length;
  const formationsSansModules = formations.length - formationsAvecModules;

  const nomComplet = utilisateur?.nomComplet || `${utilisateur?.prenom || ""} ${utilisateur?.nom || ""}`.trim() || utilisateur?.username || "Formateur";
  const emailFormateur = utilisateur?.email || "";
  const initiale = String(nomComplet || "F").charAt(0).toUpperCase();
  const photoAffichee = photoProfil || utilisateur?.photo || "";

  const nombreEnLigne = tentatives.filter(t => obtenirEtatTentative(t) === "en_ligne").length;
  const nombreHorsLigne = tentatives.filter(t => obtenirEtatTentative(t) === "hors_ligne").length;
  const tentativesTerminees = tentatives.filter(t => normaliserTexte(t.statut) === "terminee");
  const tentativesReussies = tentativesTerminees.filter(tentativeReussie);

  const certificatsDedupliques = useMemo(() => dedupliquerCertificats(certificatsBruts), [certificatsBruts]);
  const certificatsEnAttente = useMemo(() => certificatsDedupliques.filter(c => obtenirStatutCertificatNormalise(c) === "en_attente"), [certificatsDedupliques]);
  const certificatsValides = useMemo(() => certificatsDedupliques.filter(c => obtenirStatutCertificatNormalise(c) === "validee"), [certificatsDedupliques]);

  const dernieresInscriptions = useMemo(() => {
    return [...inscriptions]
      .sort((a, b) => new Date(b.dateDebut || b.createdAt || 0) - new Date(a.dateDebut || a.createdAt || 0))
      .slice(0, 5);
  }, [inscriptions]);

  const notifications = useMemo(() => {
    const liste = [];
    formations.filter(f => !estActif(f)).forEach(f => {
      liste.push({
        id: `desactivee-${f.numFormation}`,
        type: "desactivee",
        titre: `Votre formation "${f.titre}" a été désactivée`,
        texte: "Désactivée par l'administrateur.",
        lien: "/dashboard/formateur/formations",
        lienTexte: "Voir mes formations →"
      });
    });
    inscriptions.forEach(ins => {
      const idStable = ins.idInscription ?? ins.id ?? `${ins.numFormation ?? ins.formation?.numFormation}-${ins.idApprenant ?? ins.idUtilisateur ?? ins.apprenant?.idUtilisateur}`;
      liste.push({
        id: `inscription-${idStable}`,
        type: "inscription",
        titre: `${obtenirNomApprenantInscription(ins)} a suivi votre formation`,
        texte: `Nouvel apprenant inscrit à "${obtenirTitreFormationInscription(ins, formations)}".`,
        lien: "/dashboard/formateur/tentatives",
        lienTexte: "Voir les apprenants →"
      });
    });
    certificatsEnAttente.slice(0, 5).forEach(c => {
      const cleNotif = `${obtenirIdApprenantCert(c)}-${obtenirCleFormationCert(c)}`;
      liste.push({
        id: `certificat-${cleNotif}`,
        type: "certificat",
        titre: `${obtenirNomApprenant(c)} a réussi son quiz`,
        texte: "En attente de votre validation.",
        lien: "/dashboard/formateur/certificats",
        lienTexte: "Valider le certificat →"
      });
    });
    return liste;
  }, [formations, inscriptions, certificatsEnAttente]);

  const notificationsNonVues = notifActive ? notifications.filter(n => !notificationsVues.includes(n.id)) : [];
  const badgeNotifications = formaterBadgeNotifications(notificationsNonVues.length);

  const marquerNotificationsVues = () => {
    if (notifications.length === 0) return;
    setNotificationsVues(prev => {
      const fusion = Array.from(new Set([...prev, ...notifications.map(n => n.id)]));
      try { localStorage.setItem("notificationsVuesFormateur", JSON.stringify(fusion)); } catch {}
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
    if (type === "erreur") { setErreur(m); setSucces(""); }
    else { setSucces(m); setErreur(""); }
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
    if (formationEnCours.dateFin && formationEnCours.dateFin < formationEnCours.dateDebut) return afficherMessage("La date de fin doit être postérieure à la date de début.", "erreur");
    setCreationFormation(true);
    try {
      await apiRequest("/formations", {
        method: "POST",
        body: JSON.stringify({
          titre: formationEnCours.titre.trim(),
          description: formationEnCours.description.trim(),
          dateDebut: formationEnCours.dateDebut,
          dateFin: formationEnCours.dateFin || null
        })
      });
      setFormationEnCours({ ...formationInitiale });
      setAfficherFormFormation(false);
      if (await chargerDashboard()) afficherMessage("Formation créée avec succès.");
    } catch (error) {
      afficherMessage(error.message, "erreur");
    } finally {
      setCreationFormation(false);
    }
  };

  const supprimerFormation = async (numFormation) => {
    const formation = formations.find(f => String(f.numFormation) === String(numFormation));
    if (formation && !estActif(formation)) {
      afficherMessage(`La formation "${formation.titre}" a été désactivée.`, "erreur");
      return;
    }
    if (!window.confirm("Voulez-vous vraiment supprimer cette formation ?")) return;
    try {
      await apiRequest(`/formations/${numFormation}`, { method: "DELETE" });
      if (await chargerDashboard()) afficherMessage("Formation supprimée avec succès.");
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

  const ICON = { size: 19, strokeWidth: 1.75 };

  return (
    <div className={`${styles.dashboard} ${densite === "compact" ? styles.compact : ""}`}>

      <aside className={styles.sidebar}>
        <Link href="/dashboard/formateur" className={styles.logo}>
          <span className={styles.logoIcon}>L</span>
          <span>LEARNING <strong>PRO</strong></span>
        </Link>
        <div className={styles.sidebarLabel}>{t.menu}</div>
        <nav className={styles.navigation}>
          <Link href="/dashboard/formateur" className={`${styles.navLink} ${estActifLien("/dashboard/formateur")}`}>
            <LayoutDashboard {...ICON} />{t.dashboard}
          </Link>
          <Link href="/dashboard/formateur/formations" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/formations")}`}>
            <BookOpen {...ICON} />{t.formations}
          </Link>
          <Link href="/dashboard/formateur/modules" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/modules")}`}>
            <Layers {...ICON} />{t.modules}
          </Link>
          <Link href="/dashboard/formateur/quiz" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/quiz")}`}>
            <FileText {...ICON} />{t.quiz}
          </Link>
          <Link href="/dashboard/formateur/tentatives" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/tentatives")}`}>
            <Clock {...ICON} />{t.tentatives}
          </Link>
          <Link href="/dashboard/formateur/certificats" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/certificats")}`}>
            <Trophy {...ICON} />{t.certifs}
          </Link>
          <Link href="/dashboard/formateur/profil" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/profil")}`}>
            <User {...ICON} />{t.profil}
          </Link>
          <button type="button" className={`${styles.navLink} ${styles.navAssistant}`} onClick={() => setChatOuvert(true)}>
            <IconeIA size={19} />{t.assistant}<span className={styles.navAssistantDot} />
          </button>
        </nav>
        <div className={styles.sidebarBottom}>
          <button type="button" className={styles.profileMiniButton} onClick={() => setShowProfil(true)}>
            <div className={styles.sidebarProfile}>
              {photoAffichee
                ? <img src={photoAffichee} alt="Profil" className={styles.avatarImg} />
                : <div className={styles.avatar}>{initiale}</div>}
              <div className={styles.profileInfo}>
                <strong>{nomComplet}</strong>
                <span>{t.voirProfil}</span>
              </div>
            </div>
          </button>
          <button type="button" className={styles.logoutButton} onClick={fermerSession}>
            <LogOut size={17} strokeWidth={1.75} />{t.deconnexion}
          </button>
        </div>
      </aside>

      <main className={styles.main}>

        <header className={styles.topbar}>
          <div>
            <span className={styles.topbarSubtitle}>{t.workspace}</span>
            <h1>{t.dashboard}</h1>
          </div>
          <div className={styles.topbarActions}>
            <div ref={notifRef} className={styles.notifWrap}>
              <button
                type="button"
                onClick={basculerNotifications}
                aria-label="Notifications"
                aria-expanded={showNotifications}
                title={t.notificationsTitre}
                className={`${styles.notifButton} ${showNotifications ? styles.notifButtonOpen : ""}`}
              >
                <Bell size={19} strokeWidth={1.75} />
                {badgeNotifications && <span className={styles.notifBadge}>{badgeNotifications}</span>}
              </button>
              {showNotifications && (
                <div className={styles.notifPanel}>
                  <div className={styles.notifHead}>
                    <strong>{t.notificationsTitre}</strong>
                    <button type="button" className={styles.notifClose} onClick={() => setShowNotifications(false)} aria-label={t.fermer}>
                      <X size={17} />
                    </button>
                  </div>
                  {!notifActive
                    ? <p className={styles.notifEmpty}>{t.notifOff}</p>
                    : notifications.length === 0
                      ? <p className={styles.notifEmpty}>{t.aucuneNotif}</p>
                      : notifications.map(n => (
                        <Link
                          key={n.id}
                          href={n.lien}
                          onClick={() => setShowNotifications(false)}
                          className={`${styles.notifItem} ${notificationsVues.includes(n.id) ? "" : styles.notifItemNew}`}
                        >
                          <span className={`${styles.notifIcon} ${n.type === "desactivee" ? styles.notifIconDesactivee : n.type === "inscription" ? styles.notifIconInscription : styles.notifIconCertificat}`}>
                            {n.type === "desactivee" ? <ShieldAlert size={17} strokeWidth={1.75} /> : n.type === "inscription" ? <Users size={17} strokeWidth={1.75} /> : <Award size={17} strokeWidth={1.75} />}
                          </span>
                          <span>
                            <span className={styles.notifTitle}>{n.titre}</span>
                            <span className={styles.notifText}>{n.texte}</span>
                            <span className={styles.notifLink}>{n.lienTexte}</span>
                          </span>
                        </Link>
                      ))}
                </div>
              )}
            </div>
            <div ref={paramRef} className={styles.notifWrap}>
              <button
                type="button"
                onClick={() => setShowParametres(v => !v)}
                aria-label={t.parametres}
                aria-expanded={showParametres}
                title={t.parametres}
                className={`${styles.notifButton} ${showParametres ? styles.notifButtonOpen : ""}`}
              >
                <Settings size={19} strokeWidth={1.75} />
                {!notifActive && <span className={styles.paramDot} />}
              </button>
              {showParametres && (
                <div className={styles.paramPanel}>
                  <div className={styles.notifHead}>
                    <strong>{t.parametres}</strong>
                    <button type="button" className={styles.notifClose} onClick={() => setShowParametres(false)} aria-label={t.fermer}>
                      <X size={17} />
                    </button>
                  </div>
                  <div className={styles.paramGroup}>
                    <span className={styles.paramLabel}><Sun size={16} strokeWidth={1.75} />{t.apparence} — {t.theme}</span>
                    <div className={styles.paramSegment}>
                      {[["auto", Monitor, t.auto], ["clair", Sun, t.clair], ["sombre", Moon, t.sombre]].map(([v, Icone, libelle]) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setTheme(v)}
                          className={`${styles.paramSegBtn} ${theme === v ? styles.paramSegBtnActive : ""}`}
                        >
                          <Icone size={15} strokeWidth={1.75} />{libelle}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className={styles.paramGroup}>
                    <span className={styles.paramLabel}><Languages size={16} strokeWidth={1.75} />{t.langue}</span>
                    <div className={styles.paramSegment}>
                      <button type="button" onClick={() => setLangue("fr")} className={`${styles.paramSegBtn} ${langue === "fr" ? styles.paramSegBtnActive : ""}`}>
                        🇫🇷 {t.francais}
                      </button>
                      <button type="button" onClick={() => setLangue("en")} className={`${styles.paramSegBtn} ${langue === "en" ? styles.paramSegBtnActive : ""}`}>
                        🇬🇧 {t.anglais}
                      </button>
                    </div>
                  </div>
                  <div className={styles.paramGroup}>
                    <span className={styles.paramLabel}>
                      {notifActive ? <Bell size={16} strokeWidth={1.75} /> : <BellOff size={16} strokeWidth={1.75} />}{t.notifications}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={notifActive}
                      onClick={() => setNotifActive(v => !v)}
                      className={`${styles.paramToggle} ${notifActive ? styles.paramToggleOn : ""}`}
                    >
                      <span className={styles.paramToggleKnob} />
                      <span>{notifActive ? t.notifOn : t.notifOff}</span>
                    </button>
                  </div>
                  <div className={styles.paramGroup}>
                    <span className={styles.paramLabel}><LayoutGrid size={16} strokeWidth={1.75} />{t.affichage}</span>
                    <div className={styles.paramSegment}>
                      <button type="button" onClick={() => setDensite("confortable")} className={`${styles.paramSegBtn} ${densite === "confortable" ? styles.paramSegBtnActive : ""}`}>
                        <Rows3 size={15} strokeWidth={1.75} />{t.confortable}
                      </button>
                      <button type="button" onClick={() => setDensite("compact")} className={`${styles.paramSegBtn} ${densite === "compact" ? styles.paramSegBtnActive : ""}`}>
                        <LayoutGrid size={15} strokeWidth={1.75} />{t.compact}
                      </button>
                    </div>
                  </div>
                  <button type="button" className={styles.paramReset} onClick={resetParametres}>
                    <RotateCcw size={15} strokeWidth={1.75} />{t.reinitialiser}
                  </button>
                </div>
              )}
            </div>
            <button type="button" className={styles.topAssistantButton} onClick={() => setChatOuvert(true)} title={t.assistant}>
              <IconeIA size={17} />{t.assistant}<span className={styles.assistantDot} />
            </button>
            <button type="button" className={styles.topProfileButton} onClick={() => setShowProfil(true)}>
              <div className={styles.topbarUser}>
                {photoAffichee
                  ? <img src={photoAffichee} alt="Profil" className={styles.avatarImg} />
                  : <div className={styles.avatarSmall}>{initiale}</div>}
                <div>
                  <strong>{nomComplet}</strong>
                  <span>Formateur</span>
                </div>
              </div>
            </button>
          </div>
        </header>

        <div className={styles.content}>

          <section className={styles.welcome}>
            <div className={styles.welcomeText}>
              <span className={styles.welcomeTag}>{t.espace}</span>
              <h2>{t.bienvenue}</h2>
              <p>{t.bienvenueTxt}</p>
              <div className={styles.welcomeActions}>
                <button type="button" className={styles.welcomeButton} onClick={ouvrirFormulaireFormation}>
                  <Plus size={17} strokeWidth={2} />{t.creer}
                </button>
                <button type="button" className={styles.welcomeAssistantButton} onClick={() => setChatOuvert(true)}>
                  <IconeIA size={17} />{t.demanderIA}
                </button>
              </div>
            </div>
            <div className={styles.welcomeDecoration}>
              <div className={styles.decorationCircle}><GraduationCap size={44} strokeWidth={1.5} /></div>
              <div className={styles.decorationText}>
                <strong>Enseignez.</strong>
                <strong>Partagez.</strong>
                <strong>Faites progresser.</strong>
              </div>
            </div>
          </section>

          {erreur && (
            <div className={styles.errorMessage}>
              <AlertTriangle size={18} strokeWidth={1.75} />{erreur}
              <button type="button" onClick={() => setErreur("")} aria-label={t.fermer}><X size={16} /></button>
            </div>
          )}

          {succes && (
            <div className={styles.successMessage}>
              <CheckCircle2 size={18} strokeWidth={1.75} />{succes}
              <button type="button" onClick={() => setSucces("")} aria-label={t.fermer}><X size={16} /></button>
            </div>
          )}

          <section className={styles.statsGrid}>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}><BookOpen size={21} strokeWidth={1.75} /></div>
              <div><span>{t.mesFormations}</span><strong>{chargement ? "—" : formations.length}</strong><small>{t.creees}</small></div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}><Layers size={21} strokeWidth={1.75} /></div>
              <div><span>{t.mesModules}</span><strong>{chargement ? "—" : nombreModules}</strong><small>{t.modulesCrees}</small></div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orangeIcon}`}><CheckCircle2 size={21} strokeWidth={1.75} /></div>
              <div><span>{t.avecModules}</span><strong>{formationsAvecModules}</strong><small>{t.organisees}</small></div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.purpleIcon}`}><Plus size={21} strokeWidth={1.75} /></div>
              <div><span>{t.aCompleter}</span><strong>{formationsSansModules}</strong><small>{t.sansModule}</small></div>
            </article>
          </section>

          <section className={styles.statsGrid}>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orangeIcon}`}><Clock size={21} strokeWidth={1.75} /></div>
              <div><span>{t.enCours}</span><strong>{nombreEnLigne}</strong><small>{t.enLigne}</small></div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}><Eye size={21} strokeWidth={1.75} /></div>
              <div><span>{t.horsLigne}</span><strong>{nombreHorsLigne}</strong><small>{t.activite}</small></div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.blueIcon}`}><CheckCircle2 size={21} strokeWidth={1.75} /></div>
              <div><span>{t.reussis}</span><strong>{tentativesReussies.length}</strong><small>{t.tentativesReussies}</small></div>
            </article>
            <article className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.orangeIcon}`}><Award size={21} strokeWidth={1.75} /></div>
              <div><span>{t.aExaminer}</span><strong>{certificatsEnAttente.length}</strong><small>{t.demandes}</small></div>
            </article>
          </section>

          <section style={S.statsSection}>
            <div style={S.statsHead}>
              <div>
                <span style={S.statsEyebrow}>📊 {t.statistiques}</span>
                <h2 style={S.statsTitle}>{t.statistiques}</h2>
                <p style={S.statsSub}>{t.statsSousTitre}</p>
              </div>
              <div style={S.filtreWrap}>
                {[
                  ["7_jours", t.semaine],
                  ["30_jours", t.mois30],
                  ["ce_mois", t.ceMois],
                  ["toutes", t.tout],
                  ["personnalise", t.perso],
                ].map(([val, lib]) => (
                  <button key={val} type="button" onClick={() => changerPeriodeStats(val)} style={S.filtreBtn(periodeStats === val)}>{lib}</button>
                ))}
              </div>
            </div>

            {periodeStats === "personnalise" && (
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginBottom: 16, fontSize: 13, color: "var(--ink-soft)" }}>
                <span>Du</span>
                <input type="date" value={dateDebutStats} onChange={(e) => setDateDebutStats(e.target.value)} style={S.dateInput} />
                <span>au</span>
                <input type="date" value={dateFinStats} onChange={(e) => setDateFinStats(e.target.value)} style={S.dateInput} />
                <button type="button" onClick={() => setStatsVersion(v => v + 1)} style={{ ...S.filtreBtn(true), border: "none" }}>Appliquer</button>
              </div>
            )}

            <Suspense fallback={<p style={{ fontSize: 13, color: "var(--muted)" }}>{t.chargementStats}</p>}>
              <StatsContenu promesseStats={promesseStats} t={t} />
            </Suspense>
          </section>

          {afficherFormFormation && (
            <form className={styles.creationForm} onSubmit={creerFormation}>
              <div className={styles.formHeading}>
                <div>
                  <h3>Créer une formation</h3>
                  <p>Renseignez les informations de votre nouvelle formation.</p>
                </div>
                <button type="button" className={styles.closeButton} onClick={() => setAfficherFormFormation(false)} aria-label={t.fermer}>
                  <X size={17} />
                </button>
              </div>
              <div className={styles.formGrid}>
                <label className={styles.fullWidth}>
                  Titre de la formation *
                  <input
                    type="text"
                    value={formationEnCours.titre}
                    onChange={(e) => setFormationEnCours(p => ({ ...p, titre: e.target.value }))}
                    placeholder="Ex : Développement web avec React"
                    required
                  />
                </label>
                <label className={styles.fullWidth}>
                  Description
                  <textarea
                    value={formationEnCours.description}
                    onChange={(e) => setFormationEnCours(p => ({ ...p, description: e.target.value }))}
                    placeholder="Décrivez brièvement cette formation..."
                    rows={3}
                  />
                </label>
                <label>
                  Date de début *
                  <input
                    type="date"
                    value={formationEnCours.dateDebut}
                    onChange={(e) => setFormationEnCours(p => ({ ...p, dateDebut: e.target.value }))}
                    required
                  />
                </label>
                <label>
                  Date de fin
                  <input
                    type="date"
                    value={formationEnCours.dateFin}
                    min={formationEnCours.dateDebut || undefined}
                    onChange={(e) => setFormationEnCours(p => ({ ...p, dateFin: e.target.value }))}
                  />
                </label>
              </div>
              <div className={styles.formActions}>
                <button type="button" className={styles.cancelButton} onClick={() => setAfficherFormFormation(false)}>Annuler</button>
                <button type="submit" className={styles.primaryButton} disabled={creationFormation}>
                  {creationFormation ? "Création..." : "Créer la formation"}
                </button>
              </div>
            </form>
          )}

          <section className={styles.quickSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>{t.accesRapide}</span>
                <h2>{t.gererActivites}</h2>
              </div>
            </div>
            <div className={styles.quickGrid}>
              <Link href="/dashboard/formateur/formations" className={styles.quickCard}>
                <div className={styles.quickIcon}><BookOpen size={20} strokeWidth={1.75} /></div>
                <div><strong>{t.formations}</strong><span>{formations.length} formation(s)</span></div>
                <span className={styles.quickArrow}><ArrowRight size={17} strokeWidth={1.75} /></span>
              </Link>
              <Link href="/dashboard/formateur/modules" className={styles.quickCard}>
                <div className={styles.quickIcon}><Layers size={20} strokeWidth={1.75} /></div>
                <div><strong>{t.modules}</strong><span>Organiser les contenus</span></div>
                <span className={styles.quickArrow}><ArrowRight size={17} strokeWidth={1.75} /></span>
              </Link>
              <Link href="/dashboard/formateur/quiz" className={styles.quickCard}>
                <div className={styles.quickIcon}><FileText size={20} strokeWidth={1.75} /></div>
                <div><strong>{t.quiz}</strong><span>Préparer des évaluations</span></div>
                <span className={styles.quickArrow}><ArrowRight size={17} strokeWidth={1.75} /></span>
              </Link>
              <Link href="/dashboard/formateur/tentatives" className={styles.quickCard}>
                <div className={styles.quickIcon}><Clock size={20} strokeWidth={1.75} /></div>
                <div><strong>{t.tentatives}</strong><span>Suivre les quiz</span></div>
                <span className={styles.quickArrow}><ArrowRight size={17} strokeWidth={1.75} /></span>
              </Link>
              <Link href="/dashboard/formateur/certificats" className={styles.quickCard}>
                <div className={styles.quickIcon}><Trophy size={20} strokeWidth={1.75} /></div>
                <div><strong>{t.certifs}</strong><span>{certificatsEnAttente.length} en attente · {certificatsValides.length} validé(s)</span></div>
                <span className={styles.quickArrow}><ArrowRight size={17} strokeWidth={1.75} /></span>
              </Link>
              <button type="button" className={styles.quickCard} onClick={() => setChatOuvert(true)}>
                <div className={styles.quickIcon}><IconeIA size={20} /></div>
                <div><strong>{t.assistant}</strong><span>Générer une formation, un module ou un quiz</span></div>
                <span className={styles.quickArrow}><ArrowRight size={17} strokeWidth={1.75} /></span>
              </button>
            </div>
          </section>

          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>Votre contenu</span>
                <h2>{t.apercu}</h2>
                <p>{t.dernieres3}</p>
              </div>
              <Link href="/dashboard/formateur/formations" className={styles.primaryButton}>{t.toutVoir}</Link>
            </div>
            <div className={styles.listToolbar}>
              <div>
                <strong>{t.rechercheRapide}</strong>
                <span>{formations.length} formation(s)</span>
              </div>
              <div className={styles.searchWrap}>
                <Search size={16} strokeWidth={1.75} />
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
                <div className={styles.loader}></div>
                <p>Chargement...</p>
              </div>
            ) : formationsFiltrees.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}><BookOpen size={36} strokeWidth={1.5} /></div>
                <h3>{recherche ? "Aucune formation trouvée" : "Vous n'avez pas encore de formation"}</h3>
                <p>{recherche ? "Essayez avec un autre mot-clé." : "Commencez par créer votre première formation."}</p>
                {!recherche && (
                  <button type="button" className={styles.primaryButton} onClick={ouvrirFormulaireFormation}>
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
                    <article className={styles.formationCard} key={formation.numFormation}>
                      <div className={styles.formationCardHeader}>
                        <div className={styles.formationTitleGroup}>
                          <div className={styles.formationIcon}><BookOpen size={19} strokeWidth={1.75} /></div>
                          <div>
                            <h3>{formation.titre}</h3>
                            <span>Formation #{formation.numFormation}</span>
                          </div>
                        </div>
                        <span className={`${styles.statusBadge} ${!actif ? styles.statusPending : mods.length > 0 ? styles.statusReady : styles.statusPending}`}>
                          {!actif ? t.desactivee : mods.length > 0 ? t.contenuDispo : t.aCompleter}
                        </span>
                      </div>
                      <p className={styles.formationDescription}>{formation.description || "Aucune description."}</p>
                      <div className={styles.formationMeta}>
                        <span><strong>Début :</strong> {formaterDate(formation.dateDebut, langue)}</span>
                        <span><strong>Fin :</strong> {formaterDate(formation.dateFin, langue)}</span>
                        <span><strong>{mods.length}</strong> module(s)</span>
                      </div>
                      <div className={styles.formationFooter}>
                        <Link href="/dashboard/formateur/formations" className={styles.manageLink}>{t.gererFormation}</Link>
                        <button
                          type="button"
                          className={styles.deleteFormationButton}
                          onClick={() => supprimerFormation(formation.numFormation)}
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

          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>Suivi des apprenants</span>
                <h2>{t.dernieresTentatives}</h2>
                <p>{nombreEnLigne} en ligne · {nombreHorsLigne} hors ligne</p>
              </div>
              <Link href="/dashboard/formateur/tentatives" className={styles.primaryButton}>{t.toutVoir}</Link>
            </div>
            <div className={styles.lessonList}>
              {tentatives.length === 0
                ? <div className={styles.noLessons}>{t.aucuneTentative}</div>
                : tentatives.slice(0, 3).map((tt, i) => {
                  const etat = obtenirEtatTentative(tt);
                  return (
                    <div className={styles.lessonItem} key={tt.idTentative ?? i}>
                      <div className={styles.lessonInfo}>
                        <strong>{obtenirNomApprenant(tt)}</strong>
                        <span>Question {tt.questionActuelle ?? "—"} · {tt.nbReponsesDonnees ?? 0} réponse(s) · {formaterHeure(tt.derniereActivite)}</span>
                      </div>
                      <span className={`${styles.statusBadge} ${etat === "hors_ligne" ? styles.statusPending : styles.statusReady}`}>
                        {etat === "en_ligne"
                          ? "En ligne"
                          : etat === "hors_ligne"
                            ? "A quitté l'onglet"
                            : `Terminée${tt.score != null ? ` (${tt.score}%)` : ""}`}
                      </span>
                    </div>
                  );
                })}
            </div>
          </section>

          {/* ✅ DERNIERS APPRENANTS INSCRITS */}
          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div>
                <span className={styles.sectionEyebrow}>{t.suiviApprenants}</span>
                <h2>{t.derniersInscrits}</h2>
                <p>{inscriptions.length} inscription(s) au total</p>
              </div>
              <Link href="/dashboard/formateur/tentatives" className={styles.primaryButton}>{t.toutVoir}</Link>
            </div>
            <div className={styles.lessonList}>
              {dernieresInscriptions.length === 0
                ? <div className={styles.noLessons}>{t.aucuneInscription}</div>
                : dernieresInscriptions.map((ins, i) => (
                  <div className={styles.lessonItem} key={ins.idInscription ?? ins.idSuivi ?? i}>
                    <div className={styles.lessonInfo}>
                      <strong>{obtenirNomApprenantInscription(ins)}</strong>
                      <span>
                        {obtenirTitreFormationInscription(ins, formations)}
                        {(ins.dateDebut || ins.createdAt) ? ` · ${t.inscritLe} ${formaterDate(ins.dateDebut || ins.createdAt, langue)}` : ""}
                      </span>
                    </div>
                    <span className={`${styles.statusBadge} ${ins.statut === "terminee" ? styles.statusReady : styles.statusPending}`}>
                      {ins.statut === "terminee" ? "Terminée" : "En cours"}
                    </span>
                  </div>
                ))}
            </div>
          </section>

          <footer className={styles.footer}>
            <span>Learning Pro</span>
            <span>Votre espace de formation et d&apos;apprentissage</span>
          </footer>
        </div>
      </main>

      <nav className={styles.bottomNav}>
        <Link href="/dashboard/formateur" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur")}`}>
          <LayoutDashboard size={20} strokeWidth={1.75} /><span>Accueil</span>
        </Link>
        <Link href="/dashboard/formateur/formations" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/formations")}`}>
          <BookOpen size={20} strokeWidth={1.75} /><span>Formations</span>
        </Link>
        <Link href="/dashboard/formateur/modules" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/modules")}`}>
          <Layers size={20} strokeWidth={1.75} /><span>Modules</span>
        </Link>
        <Link href="/dashboard/formateur/quiz" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/quiz")}`}>
          <FileText size={20} strokeWidth={1.75} /><span>Quiz</span>
        </Link>
        <Link href="/dashboard/formateur/certificats" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/certificats")}`}>
          <Trophy size={20} strokeWidth={1.75} /><span>Certificats</span>
        </Link>
        <button type="button" className={`${styles.bottomNavLink} ${chatOuvert ? styles.active : ""}`} onClick={() => setChatOuvert(true)}>
          <IconeIA size={20} /><span>Assistant</span>
        </button>
      </nav>

      {showProfil && (
        <div className={styles.profilOverlay} onClick={() => setShowProfil(false)}>
          <div className={styles.profilModal} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.profilClose} onClick={() => setShowProfil(false)} aria-label={t.fermer}>
              <X size={18} />
            </button>
            <div className={styles.profilHeader}>
              <div className={styles.profilPhotoWrap}>
                {photoAffichee
                  ? <img src={photoAffichee} alt="Profil" className={styles.profilPhoto} />
                  : <div className={styles.profilAvatar}>{initiale}</div>}
                <button type="button" className={styles.profilCamera} onClick={() => fileRef.current?.click()} aria-label="Changer la photo">
                  <Camera size={15} strokeWidth={1.75} />
                </button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={changerPhoto} />
              </div>
              <h2>{nomComplet}</h2>
              <span className={styles.profilRole}>Formateur</span>
            </div>
            <div className={styles.profilInfos}>
              <div className={styles.profilRow}>
                <User size={18} strokeWidth={1.75} />
                <div><small>Nom complet</small><strong>{nomComplet}</strong></div>
              </div>
              <div className={styles.profilRow}>
                <Mail size={18} strokeWidth={1.75} />
                <div><small>Adresse email</small><strong>{emailFormateur || "Non renseignée"}</strong></div>
              </div>
              <div className={styles.profilRow}>
                <GraduationCap size={18} strokeWidth={1.75} />
                <div><small>Rôle</small><strong>Formateur</strong></div>
              </div>
              <div className={styles.profilRow}>
                <BookOpen size={18} strokeWidth={1.75} />
                <div><small>Formations créées</small><strong>{formations.length}</strong></div>
              </div>
              <div className={styles.profilRow}>
                <Layers size={18} strokeWidth={1.75} />
                <div><small>Modules créés</small><strong>{nombreModules}</strong></div>
              </div>
            </div>
            <Link href="/dashboard/formateur/profil" className={styles.profilFullButton}>Voir mon profil complet</Link>
            <button type="button" className={styles.profilLogout} onClick={fermerSession}>
              <LogOut size={17} strokeWidth={1.75} /> Se déconnecter
            </button>
          </div>
        </div>
      )}

      {!chatOuvert && (
        <button type="button" className={styles.chatFab} onClick={() => setChatOuvert(true)}>
          <span className={styles.aiBadge}><IconeIA size={19} /></span>
          <span>{t.assistant}</span>
          <span className={styles.chatFabDot} />
        </button>
      )}

      {chatOuvert && (
        <div className={styles.chatBox}>
          <div className={styles.chatHeader}>
            <div className={styles.chatHeaderTitle}>
              <span className={styles.chatHeaderIcon}><IconeIA size={20} /></span>
              <div>
                <strong>{t.assistant}</strong>
                <small>Formation • Module • Quiz</small>
              </div>
            </div>
            <div className={styles.chatHeaderActions}>
              <button type="button" onClick={effacerHistoriqueIA} disabled={effacementHistorique} className={styles.chatClose} title="Effacer">
                <Trash2 size={15} strokeWidth={1.75} />Effacer
              </button>
              <button type="button" onClick={() => setChatOuvert(false)} className={styles.chatClose} aria-label={t.fermer}>
                <X size={17} />
              </button>
            </div>
          </div>
          <div className={styles.chatTarget}>
            <label className={styles.chatTargetLabel}>Formation concernée</label>
            <select
              value={formationCibleIA}
              onChange={(e) => setFormationCibleIA(e.target.value)}
              className={styles.chatSelect}
            >
              <option value="">Aucune (nouvelle formation)</option>
              {formations.filter(estActif).map(f => (
                <option key={f.numFormation} value={f.numFormation}>{f.titre}</option>
              ))}
            </select>
          </div>
          <div className={styles.chatMessages}>
            {messages.map((m, i) => (
              <div key={i} className={m.role === "moi" ? styles.msgMoi : styles.msgIA}>
                {m.texte}
              </div>
            ))}
            {chatLoading && <div className={styles.msgIA}>L&apos;assistant écrit...</div>}
            <div ref={chatFinRef} />
          </div>
          {derniereFormationIA && (
            <div className={styles.chatAction}>
              <p>Formation prête : <strong>{derniereFormationIA.titre}</strong> — {normaliserModulesIA(derniereFormationIA).length} module(s)</p>
              {!creationIA && (
                <div className={styles.chatOptions}>
                  <label className={styles.chatCheck}>
                    <input type="checkbox" checked={quizFinalAuto} onChange={(e) => setQuizFinalAuto(e.target.checked)} />
                    Générer aussi le quiz final
                  </label>
                  {quizFinalAuto && (
                    <div className={styles.chatOptionRow}>
                      <input
                        type="number"
                        min={3} max={30}
                        value={nbQuestionsFinal}
                        onChange={(e) => setNbQuestionsFinal(e.target.value)}
                        className={styles.chatNumber}
                      />
                      <span>questions</span>
                      <select
                        value={difficulteFinal}
                        onChange={(e) => setDifficulteFinal(e.target.value)}
                        className={styles.chatSelect}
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
              {creationIA && <p className={styles.chatProgress}>{progressionIA}</p>}
              <button type="button" onClick={utiliserFormationIA} disabled={creationIA} className={styles.primaryButton}>
                {creationIA ? "Création en cours..." : "Utiliser cette formation"}
              </button>
            </div>
          )}
          {dernierModuleIA && (
            <div className={styles.chatAction}>
              <p>Module prêt : <strong>{dernierModuleIA.titreModule || dernierModuleIA.titre}</strong></p>
              <div className={styles.chatActionRow}>
                <button type="button" onClick={ajouterModuleIAALaFormation} disabled={creationIA || !formationCibleIA} className={styles.primaryButton}>
                  Ajouter à la formation choisie
                </button>
                <button type="button" onClick={utiliserModuleIA} className={styles.primaryButton}>
                  Utiliser ce module
                </button>
              </div>
            </div>
          )}
          {dernierQuizIA && (
            <div className={styles.chatAction}>
              <p>Quiz prêt : <strong>{dernierQuizIA.length} questions</strong></p>
              <button type="button" onClick={utiliserQuizIA} className={styles.primaryButton}>Utiliser dans un quiz</button>
            </div>
          )}
          {dernierQuizFinalIA && (() => {
            const qs = dernierQuizFinalIA.questions || [];
            const nb = (d) => qs.filter(q => q.difficulte === d).length;
            const f = formations.find(x => String(x.numFormation) === String(dernierQuizFinalIA.numFormation));
            return (
              <div className={styles.chatAction}>
                <p>
                  Quiz final prêt{f ? <span> pour <strong>{f.titre}</strong></span> : null} : <strong>{qs.length} questions</strong> ({nb("facile")} facile(s), {nb("moyen")} moyenne(s), {nb("difficile")} difficile(s))
                </p>
                <button type="button" onClick={enregistrerQuizFinalIA} disabled={enregistrementIA} className={styles.primaryButton}>
                  {enregistrementIA ? "Enregistrement..." : "Enregistrer comme quiz final"}
                </button>
              </div>
            );
          })()}
          <form onSubmit={envoyerMessageChat} className={styles.chatForm}>
            <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ex : Crée une formation sur Python..." />
            <button type="submit" disabled={chatLoading} aria-label="Envoyer"><Send size={17} strokeWidth={1.75} /></button>
          </form>
        </div>
      )}
    </div>
  );
}