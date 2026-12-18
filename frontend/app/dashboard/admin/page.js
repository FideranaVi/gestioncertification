"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  GraduationCap,
  ShieldCheck,
  Search,
  ArrowRight,
  LogOut,
  Menu,
  X,
  RefreshCw,
  User,
  Mail,
  ChevronRight,
  BookOpen,
  Layers,
  Power,
  Eye,
  Calendar,
  Bell,
  UserCheck,
  Sparkles,
  Clock,
  Trash2,
  ClipboardList,
  Settings,
  Sun,
  Moon,
  Globe,
  RotateCcw,
} from "lucide-react";
import styles from "./admin.module.css";
import paramStyles from "./parametre.module.css";
import { obtenirApiAdmin } from "@/lib/api";

const API = obtenirApiAdmin();
const CLE_HISTORIQUE = "adminNotificationsHistorique";
const CLE_VUES = "notificationsVuesAdmin";
const CLE_PARAMETRES = "adminDashboardSettings";

const PARAMETRES_DEFAUT = {
  theme: "light",
  langue: "fr",
  intervallePolling: 5000,
  lignesParDefaut: 5,
  afficherBadgeNotifs: true,
  confirmerActionStatut: true,
};

const TRADUCTIONS = {
  fr: {
    administration: "Administration",
    dashboard: "Tableau de bord",
    menuPrincipal: "MENU PRINCIPAL",
    navDashboard: "Tableau de bord",
    navUsers: "Gestion utilisateurs",
    navFormations: "Gestion formations",
    navCreateTrainer: "Créer un formateur",
    navLogs: "Journal d'activité",
    navProfile: "Mon profil",
    navSettings: "Paramètres",
    platformMgmt: "Gestion de plateforme",
    logout: "Déconnexion",
    refresh: "Actualiser",
    seeProfile: "Voir mon profil",
    emailUnavailable: "Email indisponible",
    supervisionOnly: "Supervision uniquement",
    overview: "Vue d'ensemble",
    overviewDesc:
      "L'admin supervise la plateforme. Il ne gère ni les certificats, ni les quiz. Il active / désactive utilisateurs et formations.",
    createTrainerBtn: "+ Créer un formateur",
    statUsers: "Utilisateurs",
    statTrainers: "Formateurs",
    statLearners: "Apprenants",
    statFormations: "Formations",
    statModules: "Modules",
    statActiveUsers: "Utilisateurs actifs",
    chartFormations: "Formations créées",
    chartLearners: "Apprenants inscrits",
    chartRoles: "Répartition des utilisateurs",
    periodDay: "7 jours",
    periodWeek: "30 jours",
    periodMonth: "6 mois",
    periodAll: "Tout",
    chartTotal: (n) => `${n} sur la période`,
    noData: "Pas encore de données",
    recentUsers: "Utilisateurs récents",
    allMatchingUsers: (n) => `${n} utilisateur(s)`,
    lastRegistered: (n) => `Les ${n} derniers inscrits`,
    totalCount: (n) => `${n} au total`,
    searchPlaceholder: "Rechercher un nom, un email, un rôle...",
    filterAll: "Tous",
    filterActive: "Actifs",
    filterInactive: "Inactifs",
    filterTrainer: "Formateurs",
    filterLearner: "Apprenants",
    filterAdmin: "Admins",
    colRegistered: "Inscription",
    loadingUsers: "Chargement des utilisateurs...",
    noUserFound: "Aucun utilisateur trouvé.",
    statusActive: "Actif",
    statusInactive: "Inactif",
    viewDetails: "Voir détails",
    disableUser: "Désactiver",
    enableUser: "Activer",
    showAll: (n) => `Voir tout (${n})`,
    showLess: "Voir moins",
    userDetailsTitle: "Détails de l'utilisateur",
    fieldId: "Identifiant",
    fieldRegistered: "Date d'inscription",
    close: "Fermer",
    notifications: "Notifications",
    allNotifs: (n) => `Toutes (${n})`,
    unreadNotifs: (n) => `Non lues (${n})`,
    noUnreadNotifs: "Aucune notification non lue. Tout est lu.",
    noNotifs: "Aucune notification pour le moment. L'historique s'affichera ici.",
    clearHistoryTitle: "Effacer l'historique",
    confirmClearHistory: "Effacer tout l'historique des notifications ?",
    confirmToggleUser: (action, name) => `${action} l'utilisateur "${name}" ?`,
    actEnable: "Activer",
    actDisable: "Désactiver",
    settingsTitle: "Paramètres",
    settingsSubtitle: "Mode d'affichage, langue et préférences du tableau de bord.",
    appearanceTitle: "Thème / Mode",
    lightMode: "Mode clair (Light)",
    darkMode: "Mode sombre (Dark)",
    languageTitle: "Langue",
    french: "Français (FR)",
    english: "English (EN)",
    otherSettingsTitle: "Autres paramètres",
    pollingLabel: "Actualisation automatique",
    pollingOff: "Désactivée",
    defaultRowsLabel: "Utilisateurs affichés par défaut",
    showNotifBadgeLabel: "Afficher le badge de notifications",
    confirmStatusLabel: "Confirmer avant d'activer ou désactiver un utilisateur",
    resetDefaults: "Réinitialiser",
    done: "Fermer",
    todayAt: (h) => `Aujourd'hui, ${h}`,
    yesterdayAt: (h) => `Hier, ${h}`,
    atTime: (d, h) => `${d} à ${h}`,
    createdFormation: (trainer) => `${trainer} a créé une formation`,
    formationToSupervise: (title) => `"${title}" — nouvelle formation à superviser.`,
    seeFormations: "Voir les formations →",
    newTrainer: (name) => `Nouveau formateur : ${name}`,
    newLearner: (name) => `Nouvel apprenant inscrit : ${name}`,
    newUser: (name) => `Nouvel utilisateur inscrit : ${name}`,
    trainerCreatedText: "Un formateur vient de s'inscrire / a été créé.",
    newUserText: "Nouvelle inscription sur la plateforme.",
    seeUsers: "Voir les utilisateurs →",
  },
  en: {
    administration: "Administration",
    dashboard: "Dashboard",
    menuPrincipal: "MAIN MENU",
    navDashboard: "Dashboard",
    navUsers: "User management",
    navFormations: "Course management",
    navCreateTrainer: "Create a trainer",
    navLogs: "Activity log",
    navProfile: "My profile",
    navSettings: "Settings",
    platformMgmt: "Platform management",
    logout: "Log out",
    refresh: "Refresh",
    seeProfile: "View my profile",
    emailUnavailable: "Email unavailable",
    supervisionOnly: "Supervision only",
    overview: "Overview",
    overviewDesc:
      "The admin supervises the platform. It does not manage certificates or quizzes, and enables/disables users and courses.",
    createTrainerBtn: "+ Create a trainer",
    statUsers: "Users",
    statTrainers: "Trainers",
    statLearners: "Learners",
    statFormations: "Courses",
    statModules: "Modules",
    statActiveUsers: "Active users",
    chartFormations: "Courses created",
    chartLearners: "Learners registered",
    chartRoles: "Users by role",
    periodDay: "7 days",
    periodWeek: "30 days",
    periodMonth: "6 months",
    periodAll: "All",
    chartTotal: (n) => `${n} in this period`,
    noData: "No data yet",
    recentUsers: "Recent users",
    allMatchingUsers: (n) => `${n} user(s)`,
    lastRegistered: (n) => `Last ${n} registered`,
    totalCount: (n) => `${n} total`,
    searchPlaceholder: "Search name, email, role...",
    filterAll: "All",
    filterActive: "Active",
    filterInactive: "Inactive",
    filterTrainer: "Trainers",
    filterLearner: "Learners",
    filterAdmin: "Admins",
    colRegistered: "Registered",
    loadingUsers: "Loading users...",
    noUserFound: "No user found.",
    statusActive: "Active",
    statusInactive: "Inactive",
    viewDetails: "View details",
    disableUser: "Disable",
    enableUser: "Enable",
    showAll: (n) => `Show all (${n})`,
    showLess: "Show less",
    userDetailsTitle: "User details",
    fieldId: "Identifier",
    fieldRegistered: "Registration date",
    close: "Close",
    notifications: "Notifications",
    allNotifs: (n) => `All (${n})`,
    unreadNotifs: (n) => `Unread (${n})`,
    noUnreadNotifs: "No unread notifications. Everything is read.",
    noNotifs: "No notifications yet. History will appear here.",
    clearHistoryTitle: "Clear history",
    confirmClearHistory: "Clear all notification history?",
    confirmToggleUser: (action, name) => `${action} user "${name}"?`,
    actEnable: "Enable",
    actDisable: "Disable",
    settingsTitle: "Settings",
    settingsSubtitle: "Display mode, language, and dashboard preferences.",
    appearanceTitle: "Theme / Mode",
    lightMode: "Light mode",
    darkMode: "Dark mode",
    languageTitle: "Language",
    french: "Français (FR)",
    english: "English (EN)",
    otherSettingsTitle: "Other settings",
    pollingLabel: "Auto-refresh interval",
    pollingOff: "Disabled",
    defaultRowsLabel: "Default users shown",
    showNotifBadgeLabel: "Show notification badge",
    confirmStatusLabel: "Confirm before enabling or disabling a user",
    resetDefaults: "Reset",
    done: "Close",
    todayAt: (h) => `Today, ${h}`,
    yesterdayAt: (h) => `Yesterday, ${h}`,
    atTime: (d, h) => `${d} at ${h}`,
    createdFormation: (trainer) => `${trainer} created a course`,
    formationToSupervise: (title) => `"${title}" — new course to supervise.`,
    seeFormations: "View courses →",
    newTrainer: (name) => `New trainer: ${name}`,
    newLearner: (name) => `New learner registered: ${name}`,
    newUser: (name) => `New user registered: ${name}`,
    trainerCreatedText: "A trainer just registered / was created.",
    newUserText: "New registration on the platform.",
    seeUsers: "View users →",
  },
};

function getToken() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("token") || localStorage.getItem("token");
}

function lirePayload(token) {
  try {
    const partie = token.split(".")[1];
    const base64 = partie.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(base64);
    const bytes = Uint8Array.from(decoded, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return {};
  }
}

function lireUtilisateurStocke() {
  try {
    const brut =
      localStorage.getItem("utilisateur") ||
      localStorage.getItem("user") ||
      sessionStorage.getItem("utilisateur") ||
      sessionStorage.getItem("user");
    if (!brut) return {};
    return JSON.parse(brut) || {};
  } catch {
    return {};
  }
}

function construireProfilAdminInitial() {
  if (typeof window === "undefined") return { nom: "Administrateur", email: "", photo: "" };
  const token = getToken();
  const payload = token ? lirePayload(token) : {};
  const stocke = lireUtilisateurStocke();
  const nom =
    payload.nomComplet ||
    [payload.nom, payload.prenom].filter(Boolean).join(" ") ||
    [stocke.nom, stocke.prenom].filter(Boolean).join(" ") ||
    stocke.nomComplet ||
    stocke.nom ||
    "Administrateur";
  const email = payload.email || stocke.email || localStorage.getItem("email") || "";
  const photo =
    stocke.photo ||
    stocke.photoProfil ||
    stocke.avatar ||
    payload.photo ||
    payload.photoProfil ||
    localStorage.getItem("photoProfil") ||
    "";
  return { nom, email, photo };
}

function lireParametresInitiaux() {
  if (typeof window === "undefined") return PARAMETRES_DEFAUT;
  try {
    const brut = localStorage.getItem(CLE_PARAMETRES);
    if (!brut) return PARAMETRES_DEFAUT;
    return { ...PARAMETRES_DEFAUT, ...JSON.parse(brut) };
  } catch {
    return PARAMETRES_DEFAUT;
  }
}

function appliquerThemeDocument(theme, langue) {
  if (typeof document === "undefined") return;
  const estSombre = theme === "dark";
  document.documentElement.setAttribute("data-theme", estSombre ? "dark" : "light");
  document.documentElement.classList.toggle("dark", estSombre);
  if (langue) document.documentElement.lang = langue;
}

async function requete(url, token, options = {}) {
  const response = await fetch(url, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.method ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
    ...options,
  });
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} : ${data.message || text || "Erreur serveur"}`);
  }
  return data;
}

function extraireListe(data, cle) {
  if (Array.isArray(data)) return data;
  for (const key of [cle, "utilisateurs", "formations", "data"]) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
}

function formatDate(date, langue = "fr") {
  if (!date) return "—";
  const valeur = new Date(date);
  if (Number.isNaN(valeur.getTime()) || valeur.getTime() === 0) return "—";
  const locale = langue === "en" ? "en-US" : "fr-FR";
  return valeur.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateHeure(date, langue = "fr") {
  if (!date) return "";
  const v = new Date(date);
  if (Number.isNaN(v.getTime())) return "";
  const tr = TRADUCTIONS[langue] || TRADUCTIONS.fr;
  const locale = langue === "en" ? "en-US" : "fr-FR";
  const heure = v.toLocaleTimeString(locale, { hour: "2-digit", minute: "2-digit" });
  const auj = new Date();
  const memeJour = v.toDateString() === auj.toDateString();
  const hier = new Date(auj);
  hier.setDate(auj.getDate() - 1);
  if (memeJour) return tr.todayAt(heure);
  if (v.toDateString() === hier.toDateString()) return tr.yesterdayAt(heure);
  const dateFormatee = v.toLocaleDateString(locale, { day: "2-digit", month: "short", year: "numeric" });
  return tr.atTime(dateFormatee, heure);
}

function estActif(item) {
  // actif peut être true/false, 1/0, "1"/"0", ou NULL pour les anciens comptes (= actif)
  if (item.actif === false || item.actif === 0 || item.actif === "0") return false;
  return item.statut !== "inactif" && item.etat !== "desactive";
}

function initialesDe(nomComplet) {
  if (!nomComplet) return "A";
  return nomComplet
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join("");
}

function nomCompletDe(u) {
  return u.nomComplet || [u.nom, u.prenom].filter(Boolean).join(" ") || u.nom || u.email || "Utilisateur";
}

function idDe(u) {
  return u.idUtilisateur || u.id || u._id;
}

// ✅ FIX : role tolérant à la casse / espaces / accents + "administrateur" = "admin"
function roleDe(u) {
  const brut = String(u?.role || u?.typeUtilisateur || u?.type || "");
  const role = brut
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (role === "administrateur" || role === "administrator") return "admin";
  return role;
}

function classeRole(role) {
  if (role === "admin") return styles.badgeGray;
  if (role === "formateur") return styles.badgeBlue;
  return styles.badgeLight;
}

function idFormation(f) {
  return f.numFormation ?? f.idFormation ?? f.id ?? f._id;
}

function titreFormation(f) {
  return f.titre || f.nom || `Formation #${idFormation(f)}`;
}

function nomFormateurFormation(f) {
  const form = f.formateur || f.Formateur || f.utilisateur || f.auteur || {};
  const nom =
    [form.nom, form.prenom].filter(Boolean).join(" ") ||
    form.nomComplet ||
    f.nomFormateur ||
    f.nomCompletFormateur ||
    "";
  return nom || "Un formateur";
}

function formaterBadgeNotifications(nombre) {
  if (nombre <= 0) return "";
  if (nombre > 15) return "15+";
  return String(nombre);
}

function lireListeLocale(cle) {
  try {
    return JSON.parse(localStorage.getItem(cle) || "[]");
  } catch {
    return [];
  }
}

/* ---------- Diagrammes (sans bibliothèque externe) ---------- */

// ✅ FIX : date universelle — ne rate AUCUN nom de champ date
function dateCreationDe(item) {
  if (!item || typeof item !== "object") return null;
  const direct =
    item.dateCreation ||
    item.createdAt ||
    item.created_at ||
    item.date_creation ||
    item.dateInscription ||
    item.date_inscription ||
    item.dateDebut ||
    item.date_debut ||
    item.dateFormation ||
    item.date ||
    null;
  if (direct) return direct;
  for (const [cle, valeur] of Object.entries(item)) {
    if (!valeur || typeof valeur !== "string") continue;
    const k = cle.toLowerCase();
    if (
      (k.includes("date") ||
        k.includes("created") ||
        k.includes("inscription") ||
        k.includes("creation")) &&
      !k.includes("naissance") &&
      !k.includes("fin")
    ) {
      const v = new Date(valeur);
      if (!Number.isNaN(v.getTime()) && v.getTime() > 0) return valeur;
    }
  }
  return null;
}

// ✅ FIX période : "jour" = 7 jours, "semaine" = 30 jours, "mois" = 6 mois, "tout" = par mois depuis le début
function construireSerie(items, periode, langue) {
  const locale = langue === "en" ? "en-US" : "fr-FR";
  const now = new Date();
  const buckets = [];

  if (periode === "tout") {
    const dates = items
      .map((it) => new Date(dateCreationDe(it) || 0))
      .filter((d) => !Number.isNaN(d.getTime()) && d.getTime() > 0);
    const plusAncien = dates.length ? new Date(Math.min(...dates)) : now;
    let curseur = new Date(plusAncien.getFullYear(), plusAncien.getMonth(), 1);
    const limite = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    if (curseur < limite) curseur = limite;
    while (curseur <= now) {
      const debut = new Date(curseur);
      const fin = new Date(debut.getFullYear(), debut.getMonth() + 1, 1);
      buckets.push({
        label: debut.toLocaleDateString(locale, { month: "short" }),
        debut,
        fin,
        count: 0,
      });
      curseur = fin;
    }
  } else {
    const nb = periode === "jour" ? 7 : periode === "semaine" ? 30 : 6;
    for (let i = nb - 1; i >= 0; i--) {
      let debut;
      let fin;
      let label;
      if (periode === "mois") {
        debut = new Date(now.getFullYear(), now.getMonth() - i, 1);
        fin = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
        label = debut.toLocaleDateString(locale, { month: "short" });
      } else {
        debut = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        fin = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i + 1);
        label =
          periode === "jour"
            ? debut.toLocaleDateString(locale, { weekday: "short" })
            : debut.toLocaleDateString(locale, { day: "2-digit", month: "short" });
      }
      buckets.push({ label, debut, fin, count: 0 });
    }
  }

  items.forEach((it) => {
    const brut = dateCreationDe(it);
    if (!brut) return;
    const v = new Date(brut);
    if (Number.isNaN(v.getTime())) return;
    const b = buckets.find((x) => v >= x.debut && v < x.fin);
    if (b) b.count += 1;
  });
  return buckets;
}

function BarChart({ data, vide }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((s, d) => s + d.count, 0);
  if (total === 0) return <div className={styles.chartEmpty}>{vide}</div>;
  return (
    <div className={styles.chartBars}>
      {data.map((d, i) => (
        <div key={i} className={styles.chartCol} title={`${d.label} : ${d.count}`}>
          <span className={styles.chartValue}>{d.count}</span>
          <div className={styles.chartBarZone}>
            <div className={styles.chartBar} style={{ height: `${(d.count / max) * 100}%` }} />
          </div>
          <span className={styles.chartLabel}>{d.label}</span>
        </div>
      ))}
    </div>
  );
}

function DonutChart({ segments, total }) {
  let cumul = 0;
  const parts = segments
    .filter((s) => s.value > 0)
    .map((s) => {
      const debut = (cumul / total) * 100;
      cumul += s.value;
      return `${s.color} ${debut}% ${(cumul / total) * 100}%`;
    });
  const fond = total > 0 && parts.length > 0 ? `conic-gradient(${parts.join(", ")})` : "#e5e7eb";
  return (
    <div className={styles.donutWrap}>
      <div className={styles.donut} style={{ background: fond }}>
        <div className={styles.donutCenter}>
          <strong>{total}</strong>
        </div>
      </div>
      <ul className={styles.donutLegend}>
        {segments.map((s) => (
          <li key={s.label}>
            <span className={styles.legendDot} style={{ background: s.color }} />
            {s.label} <strong>{s.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AdminDashboard() {
  const router = useRouter();
  const [parametres, setParametres] = useState(() => lireParametresInitiaux());
  const [modalParametres, setModalParametres] = useState(false);

  const [utilisateurs, setUtilisateurs] = useState([]);
  const [formations, setFormations] = useState([]);
  const [stats, setStats] = useState(null);
  const [admin] = useState(() => construireProfilAdminInitial());
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("tous");
  const [menuMobile, setMenuMobile] = useState(false);
  const [menuProfil, setMenuProfil] = useState(false);
  const [afficherTout, setAfficherTout] = useState(false);
  const [utilisateurVoir, setUtilisateurVoir] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [filtreNotif, setFiltreNotif] = useState("toutes");
  const [periodeGraph, setPeriodeGraph] = useState("semaine");
  const [notifications, setNotifications] = useState(() => {
    if (typeof window === "undefined") return [];
    return lireListeLocale(CLE_HISTORIQUE);
  });
  const [notificationsVues, setNotificationsVues] = useState(() => {
    if (typeof window === "undefined") return [];
    return lireListeLocale(CLE_VUES);
  });

  const notifRef = useRef(null);
  const connusRef = useRef({ formations: null, utilisateurs: null });

  const t = TRADUCTIONS[parametres.langue] || TRADUCTIONS.fr;
  const estSombre = parametres.theme === "dark";

  useEffect(() => {
    appliquerThemeDocument(parametres.theme, parametres.langue);
  }, [parametres.theme, parametres.langue]);

  function mettreAJourParametre(cle, valeur) {
    setParametres((prev) => {
      const suivant = { ...prev, [cle]: valeur };
      try {
        localStorage.setItem(CLE_PARAMETRES, JSON.stringify(suivant));
        appliquerThemeDocument(suivant.theme, suivant.langue);
      } catch {}
      return suivant;
    });
  }

  function reinitialiserParametres() {
    setParametres(PARAMETRES_DEFAUT);
    try {
      localStorage.setItem(CLE_PARAMETRES, JSON.stringify(PARAMETRES_DEFAUT));
      appliquerThemeDocument(PARAMETRES_DEFAUT.theme, PARAMETRES_DEFAUT.langue);
    } catch {}
  }

  function detecterNouveautes(nouvellesFormations, nouveauxUtilisateurs, langueCourante = parametres.langue) {
    const tr = TRADUCTIONS[langueCourante] || TRADUCTIONS.fr;
    const connusFormations = lireListeLocale("adminConnusFormations");
    const connusUtilisateurs = lireListeLocale("adminConnusUtilisateurs");
    const premierChargement =
      connusRef.current.formations === null && connusFormations.length === 0 && connusUtilisateurs.length === 0;
    const idsFormations = nouvellesFormations.map((f) => String(idFormation(f)));
    const idsUtilisateurs = nouveauxUtilisateurs.map((u) => String(idDe(u)));

    if (premierChargement) {
      connusRef.current = { formations: idsFormations, utilisateurs: idsUtilisateurs };
      localStorage.setItem("adminConnusFormations", JSON.stringify(idsFormations));
      localStorage.setItem("adminConnusUtilisateurs", JSON.stringify(idsUtilisateurs));
      return;
    }

    const maintenant = new Date().toISOString();
    const nouvelles = [];

    nouvellesFormations.forEach((f) => {
      if (!connusFormations.includes(String(idFormation(f)))) {
        nouvelles.push({
          id: `formation-${idFormation(f)}`,
          type: "formation",
          titre: tr.createdFormation(nomFormateurFormation(f)),
          texte: tr.formationToSupervise(titreFormation(f)),
          lien: "/dashboard/admin/formations",
          lienTexte: tr.seeFormations,
          date: maintenant,
        });
      }
    });

    nouveauxUtilisateurs.forEach((u) => {
      if (!connusUtilisateurs.includes(String(idDe(u)))) {
        const role = roleDe(u);
        const nom = nomCompletDe(u);
        nouvelles.push({
          id: `utilisateur-${idDe(u)}`,
          type: role === "formateur" ? "formateur" : role === "apprenant" ? "apprenant" : "utilisateur",
          titre:
            role === "formateur"
              ? tr.newTrainer(nom)
              : role === "apprenant"
                ? tr.newLearner(nom)
                : tr.newUser(nom),
          texte: role === "formateur" ? tr.trainerCreatedText : tr.newUserText,
          lien: "/dashboard/admin/utilisateurs",
          lienTexte: tr.seeUsers,
          date: maintenant,
        });
      }
    });

    if (nouvelles.length > 0) {
      setNotifications((prev) => {
        const existants = new Set(prev.map((n) => n.id));
        const aAjouter = nouvelles.filter((n) => !existants.has(n.id));
        const fusion = [...aAjouter, ...prev].slice(0, 100);
        try {
          localStorage.setItem(CLE_HISTORIQUE, JSON.stringify(fusion));
        } catch {}
        return fusion;
      });
    }

    connusRef.current = { formations: idsFormations, utilisateurs: idsUtilisateurs };
    localStorage.setItem("adminConnusFormations", JSON.stringify(idsFormations));
    localStorage.setItem("adminConnusUtilisateurs", JSON.stringify(idsUtilisateurs));
  }

  function charger() {
    const token = getToken();
    setChargement(true);
    Promise.resolve()
      .then(() =>
        Promise.all([
          requete(`${API}/utilisateurs?limit=1000`, token),
          requete(`${API}/statistiques`, token).catch(() => null),
          requete(`${API}/formations?limit=1000`, token).catch(() => []),
        ])
      )
      .then(([dataUsers, dataStats, dataFormations]) => {
        const listeUsers = extraireListe(dataUsers, "utilisateurs");
        const listeFormations = extraireListe(dataFormations, "formations");
        setUtilisateurs(listeUsers);
        setStats(dataStats);
        setFormations(listeFormations);
        setErreur("");
        detecterNouveautes(listeFormations, listeUsers);
      })
      .catch((err) => {
        setUtilisateurs([]);
        setErreur(err.message);
      })
      .finally(() => setChargement(false));
  }

  useEffect(() => {
    const token = getToken();
    let annule = false;
    const chargerTout = () =>
      Promise.all([
        requete(`${API}/utilisateurs?limit=1000`, token),
        requete(`${API}/statistiques`, token).catch(() => null),
        requete(`${API}/formations?limit=1000`, token).catch(() => []),
      ])
        .then(([dataUsers, dataStats, dataFormations]) => {
          if (annule) return;
          const listeUsers = extraireListe(dataUsers, "utilisateurs");
          const listeFormations = extraireListe(dataFormations, "formations");
          setUtilisateurs(listeUsers);
          setStats(dataStats);
          setFormations(listeFormations);
          setErreur("");
          detecterNouveautes(listeFormations, listeUsers);
        })
        .catch((err) => {
          if (!annule) {
            setUtilisateurs([]);
            setErreur(err.message);
          }
        })
        .finally(() => {
          if (!annule) setChargement(false);
        });

    chargerTout();
    const intervalle =
      parametres.intervallePolling > 0 ? setInterval(chargerTout, parametres.intervallePolling) : null;

    return () => {
      annule = true;
      if (intervalle) clearInterval(intervalle);
    };
  }, [parametres.intervallePolling]);

  useEffect(() => {
    if (!showNotifications) return;
    const fermer = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
    };
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [showNotifications]);

  const notificationsNonVues = notifications.filter((n) => !notificationsVues.includes(n.id));
  const badgeNotifications = parametres.afficherBadgeNotifs
    ? formaterBadgeNotifications(notificationsNonVues.length)
    : "";
  const notificationsAffichees = filtreNotif === "nonLues" ? notificationsNonVues : notifications;

  function marquerNotificationsVues() {
    if (notifications.length === 0) return;
    setNotificationsVues((prev) => {
      const fusion = Array.from(new Set([...prev, ...notifications.map((n) => n.id)]));
      try {
        localStorage.setItem(CLE_VUES, JSON.stringify(fusion));
      } catch {}
      return fusion;
    });
  }

  function basculerNotifications() {
    if (!showNotifications) {
      setShowNotifications(true);
      setFiltreNotif("toutes");
      marquerNotificationsVues();
    } else {
      setShowNotifications(false);
    }
  }

  function effacerHistorique() {
    if (!confirm(t.confirmClearHistory)) return;
    setNotifications([]);
    setNotificationsVues([]);
    try {
      localStorage.removeItem(CLE_HISTORIQUE);
      localStorage.removeItem(CLE_VUES);
    } catch {}
  }

  async function basculerUtilisateur(u) {
    const token = getToken();
    const id = idDe(u);
    const nouvelEtat = !estActif(u);
    if (parametres.confirmerActionStatut) {
      const actionLibelle = nouvelEtat ? t.actEnable : t.actDisable;
      if (!confirm(t.confirmToggleUser(actionLibelle, nomCompletDe(u)))) return;
    }
    try {
      await requete(`${API}/utilisateurs/${id}/statut`, token, {
        method: "PATCH",
        body: JSON.stringify({ actif: nouvelEtat }),
      });
      setUtilisateurs((prev) => prev.map((x) => (idDe(x) === id ? { ...x, actif: nouvelEtat } : x)));
      if (utilisateurVoir && idDe(utilisateurVoir) === id) {
        setUtilisateurVoir((prev) => ({ ...prev, actif: nouvelEtat }));
      }
    } catch (err) {
      alert(err.message);
    }
  }

  function deconnexion() {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    router.push("/connexion");
  }

  const totalUtilisateurs = stats?.totalUtilisateurs ?? utilisateurs.length;
  const totalFormateurs = stats?.totalFormateurs ?? utilisateurs.filter((u) => roleDe(u) === "formateur").length;
  const totalApprenants = stats?.totalApprenants ?? utilisateurs.filter((u) => roleDe(u) === "apprenant").length;
  const totalFormations = stats?.totalFormations ?? formations.length;
  const totalModules = stats?.totalModules ?? 0;
  const totalActifs = stats?.totalActifs ?? utilisateurs.filter(estActif).length;

  const utilisateursFiltres = useMemo(() => {
    return [...utilisateurs]
      .filter((u) => {
        const texte = `${nomCompletDe(u)} ${u.email || ""} ${u.role || ""}`.toLowerCase();
        const okRecherche = texte.includes(recherche.toLowerCase());
        const actif = estActif(u);
        const okFiltre =
          filtre === "tous" ||
          (filtre === "actif" && actif) ||
          (filtre === "inactif" && !actif) ||
          (filtre === "formateur" && roleDe(u) === "formateur") ||
          (filtre === "apprenant" && roleDe(u) === "apprenant") ||
          (filtre === "admin" && roleDe(u) === "admin");
        return okRecherche && okFiltre;
      })
      .sort((a, b) => {
        const dateA = new Date(dateCreationDe(a) || 0);
        const dateB = new Date(dateCreationDe(b) || 0);
        if (dateB - dateA !== 0) return dateB - dateA;
        return (idDe(b) || 0) - (idDe(a) || 0);
      });
  }, [utilisateurs, recherche, filtre]);

  const limiteParDefaut = Number(parametres.lignesParDefaut) || 5;
  const utilisateursAffiches = afficherTout
    ? utilisateursFiltres
    : utilisateursFiltres.slice(0, limiteParDefaut);

  /* Données des diagrammes */
  const serieFormations = useMemo(
    () => construireSerie(formations, periodeGraph, parametres.langue),
    [formations, periodeGraph, parametres.langue]
  );
  const serieApprenants = useMemo(
    () =>
      construireSerie(
        utilisateurs.filter((u) => roleDe(u) === "apprenant"),
        periodeGraph,
        parametres.langue
      ),
    [utilisateurs, periodeGraph, parametres.langue]
  );
  const totalSerie = (s) => s.reduce((n, d) => n + d.count, 0);

  // ✅ FIX répartition : mêmes chiffres que les cartes du haut, jamais la liste paginée
  const totalAdmins = Math.max(totalUtilisateurs - totalFormateurs - totalApprenants, 0);
  const nbInactifs = Math.max(totalUtilisateurs - totalActifs, 0);
  const segmentsRoles = [
    { label: t.statTrainers, value: totalFormateurs, color: "#1877f2" },
    { label: t.statLearners, value: totalApprenants, color: "#7aa8f5" },
    { label: "Admins", value: totalAdmins, color: "#9ca3af" },
  ];

  return (
    <div className={styles.dashboard}>
      <div ref={notifRef} style={{ position: "fixed", top: "12px", right: "12px", zIndex: 9999 }}>
        <button
          type="button"
          onClick={basculerNotifications}
          aria-label={t.notifications}
          title={t.notifications}
          style={{
            position: "relative",
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            border: estSombre ? "2px solid #334155" : "2px solid #fff",
            cursor: "pointer",
            background: showNotifications ? "#1877f2" : estSombre ? "#1e293b" : "#e4e6eb",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 2px 10px rgba(0,0,0,0.25)",
          }}
        >
          <Bell size={22} color={showNotifications ? "#fff" : estSombre ? "#f1f5f9" : "#111"} strokeWidth={2.2} />
          {badgeNotifications && (
            <span
              style={{
                position: "absolute",
                top: "-6px",
                right: "-6px",
                background: "#e11d48",
                color: "#fff",
                borderRadius: "999px",
                minWidth: "22px",
                height: "22px",
                padding: "0 5px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "12px",
                fontWeight: "800",
                border: estSombre ? "2px solid #0f172a" : "2px solid #fff",
              }}
            >
              {badgeNotifications}
            </span>
          )}
        </button>

        {showNotifications && (
          <div
            style={{
              position: "fixed",
              top: "64px",
              right: "12px",
              width: "380px",
              maxWidth: "calc(100vw - 24px)",
              maxHeight: "520px",
              overflowY: "auto",
              background: estSombre ? "#1e293b" : "#fff",
              color: estSombre ? "#f1f5f9" : "#111",
              border: estSombre ? "1px solid #334155" : "none",
              borderRadius: "12px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
              zIndex: 9999,
              padding: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <strong style={{ fontSize: "18px" }}>{t.notifications}</strong>
              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                {notifications.length > 0 && (
                  <button
                    type="button"
                    onClick={effacerHistorique}
                    title={t.clearHistoryTitle}
                    style={{ border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center" }}
                  >
                    <Trash2 size={16} color={estSombre ? "#94a3b8" : "#65676b"} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  style={{ border: "none", background: "transparent", cursor: "pointer" }}
                >
                  <X size={18} color={estSombre ? "#f1f5f9" : "#111"} />
                </button>
              </div>
            </div>

            <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
              <button
                type="button"
                onClick={() => setFiltreNotif("toutes")}
                style={{
                  border: "none",
                  cursor: "pointer",
                  borderRadius: "999px",
                  padding: "6px 12px",
                  fontSize: "13px",
                  fontWeight: "600",
                  background: filtreNotif === "toutes" ? "#eaf2fe" : estSombre ? "#334155" : "#f0f2f5",
                  color: filtreNotif === "toutes" ? "#1877f2" : estSombre ? "#f1f5f9" : "#111",
                }}
              >
                {t.allNotifs(notifications.length)}
              </button>
              <button
                type="button"
                onClick={() => setFiltreNotif("nonLues")}
                style={{
                  border: "none",
                  cursor: "pointer",
                  borderRadius: "999px",
                  padding: "6px 12px",
                  fontSize: "13px",
                  fontWeight: "600",
                  background: filtreNotif === "nonLues" ? "#eaf2fe" : estSombre ? "#334155" : "#f0f2f5",
                  color: filtreNotif === "nonLues" ? "#1877f2" : estSombre ? "#f1f5f9" : "#111",
                }}
              >
                {t.unreadNotifs(notificationsNonVues.length)}
              </button>
            </div>

            {notificationsAffichees.length === 0 ? (
              <p style={{ color: estSombre ? "#94a3b8" : "#65676b", fontSize: "14px" }}>
                {filtreNotif === "nonLues" ? t.noUnreadNotifs : t.noNotifs}
              </p>
            ) : (
              notificationsAffichees.map((n) => (
                <Link
                  key={n.id}
                  href={n.lien}
                  onClick={() => setShowNotifications(false)}
                  style={{
                    display: "flex",
                    gap: "10px",
                    textDecoration: "none",
                    color: estSombre ? "#f1f5f9" : "#111",
                    padding: "10px 8px",
                    borderRadius: "8px",
                    background: notificationsVues.includes(n.id)
                      ? "transparent"
                      : estSombre
                        ? "#0f172a"
                        : "#f0f2f5",
                  }}
                >
                  <span
                    style={{
                      width: "36px",
                      height: "36px",
                      minWidth: "36px",
                      borderRadius: "50%",
                      background: n.type === "formation" ? "#dbeafe" : n.type === "formateur" ? "#fef3c7" : "#dcfce7",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {n.type === "formation" ? (
                      <BookOpen size={18} color="#1877f2" />
                    ) : n.type === "formateur" ? (
                      <GraduationCap size={18} color="#d97706" />
                    ) : n.type === "apprenant" ? (
                      <UserCheck size={18} color="#16a34a" />
                    ) : (
                      <Sparkles size={18} color="#16a34a" />
                    )}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontWeight: "600", fontSize: "14px" }}>{n.titre}</span>
                    <span style={{ display: "block", fontSize: "13px", color: estSombre ? "#94a3b8" : "#65676b" }}>{n.texte}</span>
                    {n.date && (
                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "12px",
                          color: estSombre ? "#64748b" : "#8a8d91",
                          marginTop: "4px",
                        }}
                      >
                        <Clock size={12} /> {formatDateHeure(n.date, parametres.langue)}
                      </span>
                    )}
                    <span style={{ display: "block", fontSize: "13px", color: "#1877f2", marginTop: "4px" }}>{n.lienTexte}</span>
                  </span>
                  {!notificationsVues.includes(n.id) && (
                    <span
                      style={{
                        width: "8px",
                        height: "8px",
                        minWidth: "8px",
                        borderRadius: "50%",
                        background: "#1877f2",
                        marginTop: "6px",
                      }}
                    />
                  )}
                </Link>
              ))
            )}
          </div>
        )}
      </div>

      {menuMobile && <div className={styles.overlay} onClick={() => setMenuMobile(false)} />}

      <aside className={`${styles.sidebar} ${menuMobile ? styles.sidebarOpen : ""}`}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>
            <GraduationCap size={26} />
          </div>
          <div className={styles.logoText}>
            <h2>Learning Pro</h2>
            <span>{t.administration}</span>
          </div>
          <button className={styles.closeSidebar} onClick={() => setMenuMobile(false)} aria-label="Fermer le menu">
            <X size={20} />
          </button>
        </div>

        <Link href="/dashboard/admin/profil" className={styles.profilSidebar}>
          {admin.photo ? (
            <img src={admin.photo} alt={admin.nom} className={styles.profilSidebarPhoto} />
          ) : (
            <div className={styles.profilSidebarAvatar}>{initialesDe(admin.nom)}</div>
          )}
          <div className={styles.profilSidebarInfos}>
            <strong>{admin.nom}</strong>
            <span className={styles.profilSidebarRole}>
              <ShieldCheck size={13} /> {t.administration}
            </span>
            <span className={styles.profilSidebarEmail}>{admin.email || t.emailUnavailable}</span>
          </div>
          <ChevronRight size={16} className={styles.profilSidebarFleche} />
        </Link>

        <div className={styles.menuLabel}>{t.menuPrincipal}</div>

        <nav className={styles.navigation}>
          <Link href="/dashboard/admin" className={`${styles.navLink} ${styles.active}`}>
            <LayoutDashboard size={20} />
            <span>{t.navDashboard}</span>
          </Link>
          <Link href="/dashboard/admin/utilisateurs" className={styles.navLink}>
            <Users size={20} />
            <span>{t.navUsers}</span>
          </Link>
          <Link href="/dashboard/admin/formations" className={styles.navLink}>
            <BookOpen size={20} />
            <span>{t.navFormations}</span>
          </Link>
          <Link href="/dashboard/admin/utilisateurs/ajouter" className={styles.navLink}>
            <UserPlus size={20} />
            <span>{t.navCreateTrainer}</span>
          </Link>
          <Link href="/dashboard/admin/logs" className={styles.navLink}>
            <ClipboardList size={20} />
            <span>{t.navLogs}</span>
          </Link>
          <Link href="/dashboard/admin/profil" className={styles.navLink}>
            <User size={20} />
            <span>{t.navProfile}</span>
          </Link>
          <button
            type="button"
            className={styles.navLink}
            onClick={() => {
              setMenuMobile(false);
              setModalParametres(true);
            }}
            style={{ width: "100%", border: "none", background: "transparent", cursor: "pointer", textAlign: "left" }}
          >
            <Settings size={20} />
            <span>{t.navSettings}</span>
          </button>
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.adminCard}>
            <div className={styles.adminAvatar}>
              <ShieldCheck size={21} />
            </div>
            <div className={styles.adminInfo}>
              <strong>{t.administration}</strong>
              <span>{t.platformMgmt}</span>
            </div>
          </div>
          <button className={styles.logoutButton} onClick={deconnexion}>
            <LogOut size={20} />
            <span>{t.logout}</span>
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <button className={styles.menuMobileButton} onClick={() => setMenuMobile(true)} aria-label="Ouvrir le menu">
              <Menu size={20} />
            </button>
            <div>
              <span className={styles.headerSubtitle}>{t.administration}</span>
              <h1>{t.dashboard}</h1>
            </div>
          </div>

          <div className={styles.headerRight}>
            <button
              type="button"
              className={styles.refreshButton}
              title={t.navSettings}
              aria-label={t.navSettings}
              onClick={() => setModalParametres(true)}
            >
              <Settings size={18} />
            </button>

            <button className={styles.refreshButton} title={t.refresh} onClick={charger} disabled={chargement}>
              <RefreshCw size={18} />
            </button>

            <div className={styles.profileWrap}>
              <button type="button" className={styles.profile} onClick={() => setMenuProfil((v) => !v)}>
                {admin.photo ? (
                  <img src={admin.photo} alt={admin.nom} className={styles.profilePhoto} />
                ) : (
                  <div className={styles.profileAvatar}>{initialesDe(admin.nom)}</div>
                )}
                <div className={styles.profileText}>
                  <strong>{admin.nom}</strong>
                  <span>{t.administration}</span>
                </div>
              </button>

              {menuProfil && (
                <div className={styles.profileMenu}>
                  <div className={styles.profileMenuHead}>
                    {admin.photo ? (
                      <img src={admin.photo} alt={admin.nom} className={styles.profileMenuPhoto} />
                    ) : (
                      <div className={styles.profileMenuAvatar}>{initialesDe(admin.nom)}</div>
                    )}
                    <div>
                      <strong>{admin.nom}</strong>
                      <span>
                        <Mail size={12} /> {admin.email || t.emailUnavailable}
                      </span>
                      <span>
                        <ShieldCheck size={12} /> {t.administration}
                      </span>
                    </div>
                  </div>
                  <Link href="/dashboard/admin/profil" className={styles.profileMenuLink} onClick={() => setMenuProfil(false)}>
                    <User size={17} /> {t.seeProfile}
                  </Link>
                  <button
                    type="button"
                    className={styles.profileMenuLink}
                    onClick={() => {
                      setMenuProfil(false);
                      setModalParametres(true);
                    }}
                  >
                    <Settings size={17} /> {t.navSettings}
                  </button>
                  <button type="button" className={styles.profileMenuLogout} onClick={deconnexion}>
                    <LogOut size={17} /> {t.logout}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className={styles.content}>
          <div className={styles.pageHead}>
            <div>
              <span className={styles.eyebrow}>{t.supervisionOnly}</span>
              <h2>{t.overview}</h2>
              <p>{t.overviewDesc}</p>
            </div>
            <Link href="/dashboard/admin/utilisateurs/ajouter" className={styles.backButton}>
              {t.createTrainerBtn}
            </Link>
          </div>

          {erreur && <div className={styles.errorMessage}>{erreur}</div>}

          <div className={styles.stats}>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <Users size={22} />
              </div>
              <div>
                <span>{t.statUsers}</span>
                <strong>{chargement ? "..." : totalUtilisateurs}</strong>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <GraduationCap size={22} />
              </div>
              <div>
                <span>{t.statTrainers}</span>
                <strong>{chargement ? "..." : totalFormateurs}</strong>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <User size={22} />
              </div>
              <div>
                <span>{t.statLearners}</span>
                <strong>{chargement ? "..." : totalApprenants}</strong>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <BookOpen size={22} />
              </div>
              <div>
                <span>{t.statFormations}</span>
                <strong>{chargement ? "..." : totalFormations}</strong>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <Layers size={22} />
              </div>
              <div>
                <span>{t.statModules}</span>
                <strong>{chargement ? "..." : totalModules}</strong>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <ShieldCheck size={22} />
              </div>
              <div>
                <span>{t.statActiveUsers}</span>
                <strong>{chargement ? "..." : totalActifs}</strong>
              </div>
            </div>
          </div>

          <div className={styles.chartsGrid}>
            <div className={styles.chartCard}>
              <div className={styles.chartHead}>
                <div>
                  <h3>{t.chartFormations}</h3>
                  <p>{t.chartTotal(totalSerie(serieFormations))}</p>
                </div>
                <div className={styles.periodTabs}>
                  {[
                    ["jour", t.periodDay],
                    ["semaine", t.periodWeek],
                    ["mois", t.periodMonth],
                    ["tout", t.periodAll],
                  ].map(([cle, libelle]) => (
                    <button
                      key={cle}
                      type="button"
                      onClick={() => setPeriodeGraph(cle)}
                      className={`${styles.periodTab} ${periodeGraph === cle ? styles.periodTabActive : ""}`}
                    >
                      {libelle}
                    </button>
                  ))}
                </div>
              </div>
              <BarChart data={serieFormations} vide={t.noData} />
            </div>

            <div className={styles.chartCard}>
              <div className={styles.chartHead}>
                <div>
                  <h3>{t.chartLearners}</h3>
                  <p>{t.chartTotal(totalSerie(serieApprenants))}</p>
                </div>
              </div>
              <BarChart data={serieApprenants} vide={t.noData} />
            </div>

            <div className={`${styles.chartCard} ${styles.chartCardWide}`}>
              <div className={styles.chartHead}>
                <div>
                  <h3>{t.chartRoles}</h3>
                  <p>
                    {t.statActiveUsers} : {totalActifs} · {t.statusInactive} : {nbInactifs}
                  </p>
                </div>
              </div>
              <DonutChart segments={segmentsRoles} total={totalUtilisateurs} />
            </div>
          </div>

          <div className={styles.listBox}>
            <div className={styles.listHead}>
              <div>
                <h3>{t.recentUsers}</h3>
                <p>
                  {afficherTout
                    ? t.allMatchingUsers(utilisateursFiltres.length)
                    : t.lastRegistered(limiteParDefaut)}
                </p>
              </div>
              <span className={styles.count}>{t.totalCount(totalUtilisateurs)}</span>
            </div>

            <div className={styles.filters}>
              <div className={styles.searchBox}>
                <Search size={18} />
                <input
                  type="text"
                  placeholder={t.searchPlaceholder}
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                />
              </div>

              <select value={filtre} onChange={(e) => setFiltre(e.target.value)}>
                <option value="tous">{t.filterAll}</option>
                <option value="actif">{t.filterActive}</option>
                <option value="inactif">{t.filterInactive}</option>
                <option value="formateur">{t.filterTrainer}</option>
                <option value="apprenant">{t.filterLearner}</option>
                <option value="admin">{t.filterAdmin}</option>
              </select>

              <button type="button" className={styles.refreshButton2} onClick={charger}>
                <RefreshCw size={15} /> {t.refresh}
              </button>
            </div>

            {chargement ? (
              <div className={styles.emptyState}>
                <p>{t.loadingUsers}</p>
              </div>
            ) : utilisateursAffiches.length === 0 ? (
              <div className={styles.emptyState}>
                <p>{t.noUserFound}</p>
              </div>
            ) : (
              <div className={styles.userList}>
                {utilisateursAffiches.map((u) => {
                  const actif = estActif(u);
                  const role = roleDe(u);
                  return (
                    <div key={idDe(u)} className={styles.userRow}>
                      <div className={styles.userMain}>
                        <div className={styles.userAvatar}>{initialesDe(nomCompletDe(u))}</div>
                        <div className={styles.userInfos}>
                          <strong>{nomCompletDe(u)}</strong>
                          <span>{u.email || "—"}</span>
                          <span className={styles.userMeta}>
                            {t.colRegistered} : {formatDate(dateCreationDe(u), parametres.langue)} ·{" "}
                            {actif ? t.statusActive : t.statusInactive}
                          </span>
                        </div>
                      </div>

                      <div className={styles.userActions}>
                        <span className={`${styles.badge} ${classeRole(role)}`}>{u.role || "—"}</span>
                        <button
                          type="button"
                          className={styles.toggleButton}
                          onClick={() => basculerUtilisateur(u)}
                        >
                          <Power size={14} />
                          <span>{actif ? t.disableUser : t.enableUser}</span>
                        </button>
                        <button
                          type="button"
                          className={styles.detailLink}
                          onClick={() => setUtilisateurVoir(u)}
                        >
                          <Eye size={14} />
                          <span>{t.viewDetails}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {utilisateursFiltres.length > limiteParDefaut && (
              <div className={styles.voirToutWrap}>
                <button
                  type="button"
                  className={styles.voirToutBtn}
                  onClick={() => setAfficherTout((v) => !v)}
                >
                  {afficherTout ? t.showLess : t.showAll(utilisateursFiltres.length)}
                </button>
                <span className={styles.voirToutInfo}>
                  {t.allMatchingUsers(utilisateursFiltres.length)}
                </span>
              </div>
            )}
          </div>

          <div className={styles.quickLinks}>
            <Link href="/dashboard/admin/utilisateurs" className={styles.quickCard}>
              <Users size={22} />
              <div>
                <strong>{t.navUsers}</strong>
                <span>{t.totalCount(totalUtilisateurs)}</span>
              </div>
              <ArrowRight size={18} />
            </Link>

            <Link href="/dashboard/admin/formations" className={styles.quickCard}>
              <BookOpen size={22} />
              <div>
                <strong>{t.navFormations}</strong>
                <span>{t.totalCount(totalFormations)}</span>
              </div>
              <ArrowRight size={18} />
            </Link>
          </div>

          <footer className={styles.footer}>
            <span>Learning Pro · {t.administration}</span>
            <span>{t.supervisionOnly}</span>
          </footer>
        </div>
      </main>

      {utilisateurVoir && (
        <div className={styles.modalOverlay} onClick={() => setUtilisateurVoir(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <div className={styles.modalAvatar}>{initialesDe(nomCompletDe(utilisateurVoir))}</div>
              <div>
                <h3>{nomCompletDe(utilisateurVoir)}</h3>
                <p>{utilisateurVoir.email || "—"}</p>
              </div>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setUtilisateurVoir(null)}
                aria-label={t.close}
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.modalBadges}>
                <span className={`${styles.badge} ${classeRole(roleDe(utilisateurVoir))}`}>
                  {utilisateurVoir.role || "—"}
                </span>
                <span className={`${styles.badge} ${estActif(utilisateurVoir) ? styles.badgeBlue : styles.badgeGray}`}>
                  {estActif(utilisateurVoir) ? t.statusActive : t.statusInactive}
                </span>
              </div>

              <div className={styles.detailGrid}>
                <div className={styles.detailBox}>
                  <User size={18} />
                  <div>
                    <span>{t.fieldId}</span>
                    <strong>{idDe(utilisateurVoir) || "—"}</strong>
                  </div>
                </div>
                <div className={styles.detailBox}>
                  <Calendar size={18} />
                  <div>
                    <span>{t.fieldRegistered}</span>
                    <strong>{formatDate(dateCreationDe(utilisateurVoir), parametres.langue)}</strong>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.modalActions}>
              <button
                type="button"
                className={styles.toggleButton}
                onClick={() => basculerUtilisateur(utilisateurVoir)}
              >
                <Power size={14} />
                <span>{estActif(utilisateurVoir) ? t.disableUser : t.enableUser}</span>
              </button>
              <button
                type="button"
                className={styles.modalCancel}
                onClick={() => setUtilisateurVoir(null)}
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {modalParametres && (
        <div className={styles.modalOverlay} onClick={() => setModalParametres(false)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <div className={styles.modalAvatar}>
                <Settings size={20} />
              </div>
              <div>
                <h3>{t.settingsTitle}</h3>
                <p>{t.settingsSubtitle}</p>
              </div>
              <button
                type="button"
                className={styles.modalClose}
                onClick={() => setModalParametres(false)}
                aria-label={t.close}
              >
                <X size={18} />
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={paramStyles.sectionGroup}>
                <div className={paramStyles.sectionTitle}>{t.appearanceTitle}</div>
                <div className={paramStyles.choiceGrid}>
                  <button
                    type="button"
                    onClick={() => mettreAJourParametre("theme", "light")}
                    className={`${paramStyles.choiceBtn} ${
                      parametres.theme === "light" ? paramStyles.choiceBtnActive : ""
                    }`}
                  >
                    <Sun size={16} /> {t.lightMode}
                  </button>

                  <button
                    type="button"
                    onClick={() => mettreAJourParametre("theme", "dark")}
                    className={`${paramStyles.choiceBtn} ${
                      parametres.theme === "dark" ? paramStyles.choiceBtnActive : ""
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
                    onClick={() => mettreAJourParametre("langue", "fr")}
                    className={`${paramStyles.choiceBtn} ${
                      parametres.langue === "fr" ? paramStyles.choiceBtnActive : ""
                    }`}
                  >
                    {t.french}
                  </button>
                  <button
                    type="button"
                    onClick={() => mettreAJourParametre("langue", "en")}
                    className={`${paramStyles.choiceBtn} ${
                      parametres.langue === "en" ? paramStyles.choiceBtnActive : ""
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
                    value={parametres.intervallePolling}
                    onChange={(e) => mettreAJourParametre("intervallePolling", Number(e.target.value))}
                  >
                    <option value={5000}>5s</option>
                    <option value={15000}>15s</option>
                    <option value={30000}>30s</option>
                    <option value={0}>{t.pollingOff}</option>
                  </select>
                </label>

                <label className={paramStyles.optionRow}>
                  <span>{t.defaultRowsLabel}</span>
                  <select
                    className={paramStyles.optionSelect}
                    value={parametres.lignesParDefaut}
                    onChange={(e) => mettreAJourParametre("lignesParDefaut", Number(e.target.value))}
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                  </select>
                </label>

                <label className={paramStyles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={Boolean(parametres.afficherBadgeNotifs)}
                    onChange={(e) => mettreAJourParametre("afficherBadgeNotifs", e.target.checked)}
                  />
                  <span>{t.showNotifBadgeLabel}</span>
                </label>

                <label className={paramStyles.checkboxRow}>
                  <input
                    type="checkbox"
                    checked={Boolean(parametres.confirmerActionStatut)}
                    onChange={(e) => mettreAJourParametre("confirmerActionStatut", e.target.checked)}
                  />
                  <span>{t.confirmStatusLabel}</span>
                </label>
              </div>
            </div>

            <div className={styles.modalActions} style={{ justifyContent: "space-between" }}>
              <button type="button" className={paramStyles.resetBtn} onClick={reinitialiserParametres}>
                <RotateCcw size={14} /> {t.resetDefaults}
              </button>
              <button type="button" className={styles.detailLink} onClick={() => setModalParametres(false)}>
                {t.done}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}