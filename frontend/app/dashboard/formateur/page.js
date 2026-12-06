"use client";

import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard, BookOpen, Layers, FileText, CheckCircle2, Trophy, GraduationCap,
  ArrowRight, User, Mail, LogOut, Camera, X, Plus, Clock, Eye, Award, Search,
  Bell, ShieldAlert, Users, Sparkles, Send, Bot,
} from "lucide-react";
import styles from "./formateur.module.css";

function obtenirBaseApi() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const nettoye = String(base).replace(/\/$/, "");
  if (nettoye.endsWith("/api")) return `${nettoye}/formateur`;
  return `${nettoye}/api/formateur`;
}
const API = obtenirBaseApi();

function obtenirBaseApiIA() {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  const nettoye = String(base).replace(/\/$/, "");
  if (nettoye.endsWith("/api")) return `${nettoye}/ai`;
  return `${nettoye}/api/ai`;
}
const API_IA = obtenirBaseApiIA();

const INTERVALLE_TENTATIVES = 5000;
const DELAI_HORS_LIGNE = 30000;
const formationInitiale = { titre: "", description: "", dateDebut: "", dateFin: "" };

class ApiError extends Error {
  constructor(message, status = 0) { super(message); this.status = status; }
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
  } catch { throw new ApiError("Impossible de contacter le serveur. Vérifiez le backend."); }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 || response.status === 403) throw new ApiError(data.message || "Accès refusé. Veuillez vous reconnecter.", response.status);
  if (!response.ok) throw new ApiError(data.message || "Une erreur est survenue.", response.status);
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
  return { formations: extraireListe(formationsData, "formations"), modules: extraireListe(modulesData, "modules") };
}
function obtenirUtilisateurDepuisToken() {
  try {
    const token = obtenirToken();
    if (!token) return null;
    const partie = token.split(".")[1];
    if (!partie) return null;
    const base64 = partie.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(decodeURIComponent(atob(base64).split("").map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join("")));
  } catch { return null; }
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
  return { ...u, prenom, nom, nomComplet, email: u.email || u.mail || "", photo: u.photo || u.photoProfil || u.picture || u.avatar || "", picture: u.photo || u.photoProfil || u.picture || u.avatar || "", username: u.username || u.pseudo || "", role: u.role || "formateur" };
}
async function recupererProfilFormateur(signal) {
  for (const ep of ["/profil", "/me", "/profile"]) {
    try {
      const data = await apiRequest(ep, { signal });
      const n = normaliserUtilisateur(data);
      if (n && (n.nomComplet || n.email)) return n;
    } catch (e) { if (e?.status === 401 || e?.status === 403) throw e; continue; }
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
  return ins.nomApprenant || [a.prenom, a.nom].filter(Boolean).join(" ") || ins.nomComplet || `Apprenant #${ins.idApprenant ?? ins.idUtilisateur ?? "?"}`;
}
function obtenirTitreFormationInscription(ins, formations) {
  if (ins.titreFormation) return ins.titreFormation;
  if (ins.formation?.titre) return ins.formation.titre;
  const f = formations.find((x) => String(x.numFormation) === String(ins.numFormation ?? ins.formation?.numFormation));
  return f?.titre || `Formation #${ins.numFormation ?? "?"}`;
}
function normaliserTexte(v) {
  return String(v || "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\s_-]+/g, "");
}
function obtenirResultatTentative(t) { return t.resultat || t.evaluation?.resultat || t.Evaluation?.resultat || ""; }
function obtenirScore(t) { return t.score ?? t.note ?? t.scoreFinal ?? t.evaluation?.score ?? null; }
function obtenirStatutCertificat(t) { return t.statutCertificat || t.certificat?.statutCertificat || t.Certificat?.statutCertificat || t.certificat?.statut || ""; }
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
  try { return JSON.parse(localStorage.getItem("notificationsVuesFormateur") || "[]"); } catch { return []; }
}

export default function FormateurDashboard() {
  const router = useRouter();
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
  const [photoProfil, setPhotoProfil] = useState(() => (typeof window === "undefined" ? "" : localStorage.getItem("photoProfilFormateur") || ""));
  const fileRef = useRef(null);
  const notifRef = useRef(null);

  // ===== LEARNING PRO AI CHATBOT - CORRIGÉ GROQ v6.1 =====
  const [chatOuvert, setChatOuvert] = useState(false);
  const [chatMessage, setChatMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { role: "ia", texte: "Salut ! Je suis Learning Pro AI, ta vraie IA assistant.\n\nDemande-moi par exemple :\n• Crée une formation sur Python\n• Crée un module sur les boucles\n• Crée un quiz de 5 questions sur JavaScript" },
  ]);
  const [dernierQuizIA, setDernierQuizIA] = useState(null);
  const [derniereFormationIA, setDerniereFormationIA] = useState(null);
  const [dernierModuleIA, setDernierModuleIA] = useState(null);
  const [creationIAEnCours, setCreationIAEnCours] = useState(false);
  const chatScrollRef = useRef(null);

  useEffect(() => {
    if (chatScrollRef.current) chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
  }, [chatMessages, chatOuvert]);

  const envoyerMessageIA = async (e) => {
    e?.preventDefault();
    const msg = chatMessage.trim();
    if (!msg || chatLoading) return;
    setChatMessages((p) => [...p, { role: "formateur", texte: msg }]);
    setChatMessage("");
    setChatLoading(true);
    setDernierQuizIA(null);
    setDerniereFormationIA(null);
    setDernierModuleIA(null);
    try {
      const token = obtenirToken();
      const res = await fetch(`${API_IA}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ message: msg }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Erreur serveur ${res.status}`);
      setChatMessages((p) => [...p, { role: "ia", texte: data.reponse || "Je n'ai pas pu répondre." }]);
      if (data.action === "generer_quiz" && data.questions?.length) {
        setDernierQuizIA({ topic: data.topic || "Quiz", questions: data.questions });
      }
      if (data.action === "creer_formation" && data.formation) {
        setDerniereFormationIA(data.formation);
      }
      if (data.action === "creer_module" && data.module) {
        setDernierModuleIA(data.module);
      }
    } catch (err) {
      setChatMessages((p) => [...p, { role: "ia", texte: "Erreur : " + err.message }]);
    } finally {
      setChatLoading(false);
    }
  };

  const utiliserQuizIA = () => {
    if (!dernierQuizIA) return;
    try { localStorage.setItem("learningProAIQuiz", JSON.stringify(dernierQuizIA)); } catch {}
    router.push("/dashboard/formateur/quiz/creer");
  };

  // ✅ FIX PRINCIPAL : crée VRAIMENT la formation + ses modules en base, pas juste le formulaire
  const utiliserFormationIA = async () => {
    if (!derniereFormationIA || creationIAEnCours) return;
    setCreationIAEnCours(true);
    try {
      const aujourdHui = new Date().toISOString().slice(0, 10);
      const dans30Jours = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

      // 1. Créer la FORMATION en base
      const formationCreee = await apiRequest("/formations", {
        method: "POST",
        body: JSON.stringify({
          titre: derniereFormationIA.titre || "",
          description: derniereFormationIA.description || "",
          dateDebut: aujourdHui,
          dateFin: dans30Jours,
        }),
      });

      // 2. Récupérer le numFormation créé (tous les formats possibles)
      const numFormation = formationCreee?.formation?.numFormation
        || formationCreee?.numFormation
        || formationCreee?.data?.numFormation
        || formationCreee?.formation?.id
        || formationCreee?.id;

      if (!numFormation) throw new Error("Formation créée mais numFormation introuvable. Vérifie la réponse du backend.");

      // 3. Créer chaque MODULE de l'IA en base
      const modulesIA = derniereFormationIA.modules || [];
      let modulesCrees = 0;
      for (let i = 0; i < modulesIA.length; i++) {
        const m = modulesIA[i];
        try {
          await apiRequest("/modules", {
            method: "POST",
            body: JSON.stringify({
              numFormation,
              titre: m.titre || `Module ${i + 1}`,
              description: m.description || "",
              ordre: i + 1,
            }),
          });
          modulesCrees++;
        } catch (e) {
          console.log("⚠️ Module non créé:", m.titre, e.message);
        }
      }

      // 4. Sauvegarder aussi les contenus pour la page Modules (PDF / VIDEO / LINK à uploader)
      try {
        localStorage.setItem("learningProAIFormationCreee", JSON.stringify({ numFormation, formation: derniereFormationIA }));
      } catch {}

      // 5. Recharger + aller voir le résultat
      setChatOuvert(false);
      setDerniereFormationIA(null);
      await chargerDashboard();
      setSucces(`✅ Formation "${derniereFormationIA.titre}" créée avec ${modulesCrees}/${modulesIA.length} module(s) ! Elle est maintenant dans Mes formations.`);
      router.push("/dashboard/formateur/formations");
    } catch (err) {
      setSucces("");
      setErreur("Impossible de créer la formation de l'IA : " + err.message);
      setChatMessages((p) => [...p, { role: "ia", texte: "❌ Impossible de créer la formation : " + err.message + "\nVérifie que tu es bien connecté en formateur." }]);
    } finally {
      setCreationIAEnCours(false);
    }
  };

  const utiliserModuleIA = () => {
    if (!dernierModuleIA) return;
    try { localStorage.setItem("learningProAIModule", JSON.stringify(dernierModuleIA)); } catch {}
    router.push("/dashboard/formateur/modules");
  };

  const exemplesIA = [
    "Crée une formation sur Python",
    "Crée un module sur les boucles",
    "Crée un quiz de 5 questions sur JavaScript",
  ];

  const changerPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { setPhotoProfil(reader.result); localStorage.setItem("photoProfilFormateur", reader.result); };
    reader.readAsDataURL(file);
  };

  const chargerDashboard = useCallback(async () => {
    try {
      const d = await recupererDonnees();
      setFormations(d.formations); setModules(d.modules); setErreur(""); return true;
    } catch (error) {
      setErreur(error.message || "Impossible de charger le tableau de bord.");
      if (error.status === 401 || error.status === 403) router.replace("/connexion");
      return false;
    }
  }, [router]);

  useEffect(() => {
    const controller = new AbortController();
    if (!obtenirToken()) { router.replace("/connexion"); return () => controller.abort(); }
    Promise.all([recupererProfilFormateur(controller.signal), recupererDonnees(controller.signal)])
      .then(([profil, donnees]) => {
        if (controller.signal.aborted) return;
        setUtilisateur(profil); setFormations(donnees.formations); setModules(donnees.modules);
      })
      .catch((error) => {
        if (error.name === "AbortError") return;
        setErreur(error.message || "Impossible de charger le tableau de bord.");
        if (error.status === 401 || error.status === 403) router.replace("/connexion");
      })
      .finally(() => { if (!controller.signal.aborted) setChargement(false); });
    return () => controller.abort();
  }, [router]);

  useEffect(() => {
    if (!obtenirToken()) return;
    const controller = new AbortController();
    const charger = () => apiRequest("/tentatives", { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setTentatives(extraireListe(data, "tentatives")); })
      .catch(() => {});
    charger();
    const intervalle = setInterval(charger, INTERVALLE_TENTATIVES);
    return () => { clearInterval(intervalle); controller.abort(); };
  }, []);

  useEffect(() => {
    if (!obtenirToken()) return;
    const controller = new AbortController();
    const charger = () => apiRequest("/inscriptions", { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setInscriptions(extraireListe(data, "inscriptions")); })
      .catch(() => { if (!controller.signal.aborted) setInscriptions([]); });
    charger();
    const intervalle = setInterval(charger, INTERVALLE_TENTATIVES);
    return () => { clearInterval(intervalle); controller.abort(); };
  }, []);

  useEffect(() => {
    if (!showNotifications) return;
    const fermer = (e) => { if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false); };
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [showNotifications]);

  const formationsFiltrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    if (!terme) return formations;
    return formations.filter((f) => `${f.titre || ""} ${f.description || ""}`.toLowerCase().includes(terme));
  }, [formations, recherche]);

  const obtenirModules = useCallback((numFormation) => modules.filter((m) => String(m.numFormation) === String(numFormation)).sort((a, b) => Number(a.ordre || 0) - Number(b.ordre || 0)), [modules]);

  const nombreModules = modules.length;
  const formationsAvecModules = formations.filter((f) => obtenirModules(f.numFormation).length > 0).length;
  const formationsSansModules = formations.length - formationsAvecModules;

  const nomComplet = utilisateur?.nomComplet || `${utilisateur?.prenom || ""} ${utilisateur?.nom || ""}`.trim() || utilisateur?.username || "Formateur";
  const emailFormateur = utilisateur?.email || "";
  const initiale = String(nomComplet || "F").charAt(0).toUpperCase();
  const photoAffichee = photoProfil || utilisateur?.photo || "";

  const nombreEnLigne = tentatives.filter((t) => obtenirEtatTentative(t) === "en_ligne").length;
  const nombreHorsLigne = tentatives.filter((t) => obtenirEtatTentative(t) === "hors_ligne").length;
  const tentativesTerminees = tentatives.filter((t) => normaliserTexte(t.statut) === "terminee");
  const tentativesReussies = tentativesTerminees.filter(tentativeReussie);
  const certificatsEnAttente = tentativesReussies.filter((t) => ["enattente", "pending", "nonvalide", "nonattribue", ""].includes(normaliserTexte(obtenirStatutCertificat(t))));
  const certificatsValides = tentativesReussies.filter((t) => ["validee", "valide", "approved", "approuve"].includes(normaliserTexte(obtenirStatutCertificat(t))));

  const notifications = useMemo(() => {
    const liste = [];
    formations.filter((f) => !estActif(f)).forEach((f) => {
      liste.push({
        id: `desactivee-${f.numFormation}`,
        type: "desactivee",
        titre: `Votre formation "${f.titre}" a été désactivée`,
        texte: "Désactivée par l'administrateur. Vous ne pouvez plus la modifier, la supprimer ou gérer son quiz final.",
        lien: "/dashboard/formateur/formations",
        lienTexte: "Voir mes formations →",
      });
    });
    inscriptions.forEach((ins) => {
      const idStable = ins.idInscription ?? ins.id ?? `${ins.numFormation ?? ins.formation?.numFormation}-${ins.idApprenant ?? ins.idUtilisateur ?? ins.apprenant?.idUtilisateur}`;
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
  }, [formations, inscriptions, certificatsEnAttente]);

  const notificationsNonVues = notifications.filter((n) => !notificationsVues.includes(n.id));
  const badgeNotifications = formaterBadgeNotifications(notificationsNonVues.length);

  const marquerNotificationsVues = () => {
    if (notifications.length === 0) return;
    setNotificationsVues((prev) => {
      const fusion = Array.from(new Set([...prev, ...notifications.map((n) => n.id)]));
      try { localStorage.setItem("notificationsVuesFormateur", JSON.stringify(fusion)); } catch {}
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

  const afficherMessage = (message, type = "succes") => {
    if (type === "erreur") { setErreur(message); setSucces(""); } else { setSucces(message); setErreur(""); }
  };
  const ouvrirFormulaireFormation = () => { setFormationEnCours({ ...formationInitiale }); setAfficherFormFormation(true); setErreur(""); setSucces(""); };

  const creerFormation = async (event) => {
    event.preventDefault();
    if (!formationEnCours.titre.trim()) return afficherMessage("Le titre de la formation est obligatoire.", "erreur");
    if (!formationEnCours.dateDebut) return afficherMessage("La date de début est obligatoire.", "erreur");
    if (formationEnCours.dateFin && formationEnCours.dateFin < formationEnCours.dateDebut) return afficherMessage("La date de fin doit être postérieure à la date de début.", "erreur");
    setCreationFormation(true);
    try {
      await apiRequest("/formations", { method: "POST", body: JSON.stringify({ titre: formationEnCours.titre.trim(), description: formationEnCours.description.trim(), dateDebut: formationEnCours.dateDebut, dateFin: formationEnCours.dateFin || null }) });
      setFormationEnCours({ ...formationInitiale }); setAfficherFormFormation(false);
      if (await chargerDashboard()) afficherMessage("Formation créée avec succès.");
    } catch (error) { afficherMessage(error.message, "erreur"); } finally { setCreationFormation(false); }
  };

  const supprimerFormation = async (numFormation) => {
    const formation = formations.find((f) => String(f.numFormation) === String(numFormation));
    if (formation && !estActif(formation)) {
      afficherMessage(`La formation "${formation.titre}" a été désactivée par l'administrateur. Vous ne pouvez pas la supprimer.`, "erreur");
      return;
    }
    if (!window.confirm("Voulez-vous vraiment supprimer cette formation ?")) return;
    try { await apiRequest(`/formations/${numFormation}`, { method: "DELETE" }); if (await chargerDashboard()) afficherMessage("Formation supprimée avec succès."); }
    catch (error) { afficherMessage(error.message, "erreur"); }
  };

  const fermerSession = () => {
    sessionStorage.removeItem("token"); localStorage.removeItem("token"); localStorage.removeItem("utilisateur"); localStorage.removeItem("user");
    router.replace("/connexion");
  };

  return (
    <div className={styles.dashboard}>
      {/* CLOCHE - FIXE, TOUJOURS VISIBLE */}
      <div ref={notifRef} style={{ position: "fixed", top: "12px", right: "12px", zIndex: 9999 }}>
        <button
          type="button"
          onClick={basculerNotifications}
          aria-label="Notifications"
          title="Notifications"
          style={{
            position: "relative", width: "44px", height: "44px", borderRadius: "50%", border: "2px solid #fff",
            cursor: "pointer", background: showNotifications ? "#1877f2" : "#e4e6eb",
            display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 10px rgba(0,0,0,0.25)",
          }}
        >
          <Bell size={22} color={showNotifications ? "#fff" : "#111"} strokeWidth={2.2} />
          {badgeNotifications && (
            <span style={{
              position: "absolute", top: "-6px", right: "-6px", background: "#e11d48", color: "#fff",
              borderRadius: "999px", minWidth: "22px", height: "22px", padding: "0 5px",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", fontWeight: "800", border: "2px solid #fff",
            }}>{badgeNotifications}</span>
          )}
        </button>
        {showNotifications && (
          <div style={{
            position: "fixed", top: "64px", right: "12px", width: "360px", maxWidth: "calc(100vw - 24px)",
            maxHeight: "480px", overflowY: "auto", background: "#fff", borderRadius: "12px",
            boxShadow: "0 8px 30px rgba(0,0,0,0.25)", zIndex: 9999, padding: "12px",
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
              <strong style={{ fontSize: "18px", color: "#111" }}>Notifications</strong>
              <button type="button" onClick={() => setShowNotifications(false)} style={{ border: "none", background: "transparent", cursor: "pointer" }}><X size={18} color="#111" /></button>
            </div>
            {notifications.length === 0 ? (
              <p style={{ color: "#65676b", fontSize: "14px" }}>Aucune notification pour le moment.</p>
            ) : (
              notifications.map((n) => (
                <Link key={n.id} href={n.lien} onClick={() => setShowNotifications(false)} style={{ display: "flex", gap: "10px", textDecoration: "none", color: "#111", padding: "10px 8px", borderRadius: "8px", background: notificationsVues.includes(n.id) ? "#fff" : "#f0f2f5" }}>
                  <span style={{ width: "36px", height: "36px", minWidth: "36px", borderRadius: "50%", background: n.type === "desactivee" ? "#fee2e2" : n.type === "inscription" ? "#dbeafe" : "#fef3c7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    {n.type === "desactivee" ? <ShieldAlert size={18} color="#dc2626" /> : n.type === "inscription" ? <Users size={18} color="#1877f2" /> : <Award size={18} color="#d97706" />}
                  </span>
                  <span>
                    <span style={{ display: "block", fontWeight: "600", fontSize: "14px" }}>{n.titre}</span>
                    <span style={{ display: "block", fontSize: "13px", color: "#65676b" }}>{n.texte}</span>
                    <span style={{ display: "block", fontSize: "13px", color: "#1877f2", marginTop: "4px" }}>{n.lienTexte}</span>
                  </span>
                </Link>
              ))
            )}
          </div>
        )}
      </div>

      <aside className={styles.sidebar}>
        <Link href="/dashboard/formateur" className={styles.logo}><span className={styles.logoIcon}>L</span><span>LEARNING <strong>PRO</strong></span></Link>
        <div className={styles.sidebarLabel}>MENU PRINCIPAL</div>
        <nav className={styles.navigation}>
          <Link href="/dashboard/formateur" className={`${styles.navLink} ${styles.active}`}><LayoutDashboard size={20} /> Tableau de bord</Link>
          <Link href="/dashboard/formateur/formations" className={styles.navLink}><BookOpen size={20} /> Mes formations</Link>
          <Link href="/dashboard/formateur/modules" className={styles.navLink}><Layers size={20} /> Mes modules</Link>
          <Link href="/dashboard/formateur/quiz" className={styles.navLink}><FileText size={20} /> Quiz et évaluations</Link>
          <Link href="/dashboard/formateur/tentatives" className={styles.navLink}><Clock size={20} /> Tentatives des apprenants</Link>
          <Link href="/dashboard/formateur/certificats" className={styles.navLink}><Trophy size={20} /> Certifications</Link>
          <Link href="/dashboard/formateur/profil" className={styles.navLink}><User size={20} /> Mon profil</Link>
        </nav>
        <div className={styles.sidebarBottom}>
          <button type="button" className={styles.profileMiniButton} onClick={() => setShowProfil(true)}>
            <div className={styles.sidebarProfile}>
              {photoAffichee ? <img src={photoAffichee} alt="Profil" className={styles.avatarImg} /> : <div className={styles.avatar}>{initiale}</div>}
              <div className={styles.profileInfo}><strong>{nomComplet}</strong><span>Formateur • Voir mon profil</span></div>
            </div>
          </button>
          <button type="button" className={styles.logoutButton} onClick={fermerSession}><LogOut size={18} /> Déconnexion</button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.topbar}>
          <div><span className={styles.topbarSubtitle}>VOTRE ESPACE DE TRAVAIL</span><h1>Tableau de bord</h1></div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <button type="button" className={styles.topProfileButton} onClick={() => setShowProfil(true)}>
              <div className={styles.topbarUser}>
                {photoAffichee ? <img src={photoAffichee} alt="Profil" className={styles.avatarImg} /> : <div className={styles.avatarSmall}>{initiale}</div>}
                <div><strong>{nomComplet}</strong><span>Formateur</span></div>
              </div>
            </button>
          </div>
        </header>

        <div className={styles.content}>
          <section className={styles.welcome}>
            <div className={styles.welcomeText}>
              <span className={styles.welcomeTag}>ESPACE FORMATEUR</span>
              <h2>Bonjour, {nomComplet} !</h2>
              <p>Créez vos formations, organisez vos modules, suivez les évaluations et validez les certificats de vos apprenants.</p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <button type="button" className={styles.welcomeButton} onClick={ouvrirFormulaireFormation}><Plus size={18} /> Créer une formation</button>
                <button type="button" onClick={() => setChatOuvert(true)} style={{ background: "#fff", color: "#1877f2", border: "1px solid #fff", borderRadius: 10, padding: "10px 16px", fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}><Sparkles size={18} /> Demander à Learning Pro AI</button>
              </div>
            </div>
            <div className={styles.welcomeDecoration}>
              <div className={styles.decorationCircle}><GraduationCap size={48} /></div>
              <div className={styles.decorationText}><strong>Enseignez.</strong><strong>Partagez.</strong><strong>Faites progresser.</strong></div>
            </div>
          </section>

          {erreur && <div className={styles.errorMessage}><span>!</span>{erreur}<button type="button" onClick={() => setErreur("")}>×</button></div>}
          {succes && <div className={styles.successMessage}><span>✓</span>{succes}<button type="button" onClick={() => setSucces("")}>×</button></div>}

          <section style={{ background: "#fff", borderRadius: 14, padding: 16, marginBottom: 16, border: "1px solid #e4e6eb", display: "flex", gap: 12, alignItems: "flex-start" }}>
            <div style={{ width: 44, height: 44, minWidth: 44, borderRadius: "50%", background: "#e7f3ff", display: "flex", alignItems: "center", justifyContent: "center" }}><Sparkles size={22} color="#1877f2" /></div>
            <div style={{ flex: 1 }}>
              <strong style={{ fontSize: 16 }}>✨ Learning Pro AI — ton assistant formateur</strong>
              <p style={{ color: "#65676b", fontSize: 14, margin: "4px 0 10px" }}>Discute directement avec la vraie IA : formation, module ou quiz. Tu restes le validateur final avant de sauvegarder.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {exemplesIA.map((ex) => (
                  <button key={ex} type="button" onClick={() => { setChatOuvert(true); setChatMessage(ex); }} style={{ background: "#f0f2f5", border: "1px solid #e4e6eb", borderRadius: 20, padding: "6px 12px", fontSize: 13, cursor: "pointer" }}>{ex}</button>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => setChatOuvert(true)} style={{ background: "#1877f2", color: "#fff", border: "none", borderRadius: 10, padding: "10px 16px", fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }}>Ouvrir le chat →</button>
          </section>

          <section className={styles.statsGrid}>
            <article className={styles.statCard}><div className={`${styles.statIcon} ${styles.blueIcon}`}><BookOpen size={22} /></div><div><span>Mes formations</span><strong>{chargement ? "—" : formations.length}</strong><small>Formations créées</small></div></article>
            <article className={styles.statCard}><div className={`${styles.statIcon} ${styles.blueIcon}`}><Layers size={22} /></div><div><span>Mes modules</span><strong>{chargement ? "—" : nombreModules}</strong><small>Modules créés</small></div></article>
            <article className={styles.statCard}><div className={`${styles.statIcon} ${styles.orangeIcon}`}><CheckCircle2 size={22} /></div><div><span>Avec des modules</span><strong>{formationsAvecModules}</strong><small>Formations organisées</small></div></article>
            <article className={styles.statCard}><div className={`${styles.statIcon} ${styles.purpleIcon}`}><Plus size={22} /></div><div><span>À compléter</span><strong>{formationsSansModules}</strong><small>Sans module</small></div></article>
          </section>

          <section className={styles.statsGrid}>
            <article className={styles.statCard}><div className={`${styles.statIcon} ${styles.orangeIcon}`}><Clock size={22} /></div><div><span>Tentatives en cours</span><strong>{nombreEnLigne}</strong><small>Apprenants en ligne</small></div></article>
            <article className={styles.statCard}><div className={`${styles.statIcon} ${styles.blueIcon}`}><Eye size={22} /></div><div><span>Hors ligne</span><strong>{nombreHorsLigne}</strong><small>Activité récente ou interrompue</small></div></article>
            <article className={styles.statCard}><div className={`${styles.statIcon} ${styles.blueIcon}`}><CheckCircle2 size={22} /></div><div><span>Quiz réussis</span><strong>{tentativesReussies.length}</strong><small>Tentatives réussies</small></div></article>
            <article className={styles.statCard}><div className={`${styles.statIcon} ${styles.orangeIcon}`}><Award size={22} /></div><div><span>Certificats à examiner</span><strong>{certificatsEnAttente.length}</strong><small>Demandes en attente</small></div></article>
          </section>

          {afficherFormFormation && (
            <form className={styles.creationForm} onSubmit={creerFormation}>
              <div className={styles.formHeading}><div><h3>Créer une formation</h3><p>Renseignez les informations de votre nouvelle formation.</p></div><button type="button" className={styles.closeButton} onClick={() => setAfficherFormFormation(false)}>×</button></div>
              <div className={styles.formGrid}>
                <label className={styles.fullWidth}>Titre de la formation *<input type="text" value={formationEnCours.titre} onChange={(e) => setFormationEnCours((p) => ({ ...p, titre: e.target.value }))} placeholder="Ex : Développement web avec React" required /></label>
                <label className={styles.fullWidth}>Description<textarea value={formationEnCours.description} onChange={(e) => setFormationEnCours((p) => ({ ...p, description: e.target.value }))} placeholder="Décrivez brièvement cette formation..." rows={3} /></label>
                <label>Date de début *<input type="date" value={formationEnCours.dateDebut} onChange={(e) => setFormationEnCours((p) => ({ ...p, dateDebut: e.target.value }))} required /></label>
                <label>Date de fin<input type="date" value={formationEnCours.dateFin} min={formationEnCours.dateDebut || undefined} onChange={(e) => setFormationEnCours((p) => ({ ...p, dateFin: e.target.value }))} /></label>
              </div>
              <div className={styles.formActions}><button type="button" className={styles.cancelButton} onClick={() => setAfficherFormFormation(false)}>Annuler</button><button type="submit" className={styles.primaryButton} disabled={creationFormation}>{creationFormation ? "Création..." : "Créer la formation"}</button></div>
            </form>
          )}

          <section className={styles.quickSection}>
            <div className={styles.sectionHeading}><div><span className={styles.sectionEyebrow}>ACCÈS RAPIDE</span><h2>Gérer mes activités</h2></div></div>
            <div className={styles.quickGrid}>
              <Link href="/dashboard/formateur/formations" className={styles.quickCard}><div className={styles.quickIcon}><BookOpen size={22} /></div><div><strong>Mes formations</strong><span>{formations.length} formation(s) — créer, voir, modifier</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
              <Link href="/dashboard/formateur/modules" className={styles.quickCard}><div className={styles.quickIcon}><Layers size={22} /></div><div><strong>Gérer les modules</strong><span>Organiser les contenus de vos formations</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
              <Link href="/dashboard/formateur/quiz" className={styles.quickCard}><div className={styles.quickIcon}><FileText size={22} /></div><div><strong>Créer un quiz</strong><span>Préparer des évaluations pour les apprenants</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
              <Link href="/dashboard/formateur/tentatives" className={styles.quickCard}><div className={styles.quickIcon}><Clock size={22} /></div><div><strong>Suivre les tentatives</strong><span>Voir qui a passé les quiz et combien de fois — résultats inclus</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
              <Link href="/dashboard/formateur/certificats" className={styles.quickCard}><div className={styles.quickIcon}><Trophy size={22} /></div><div><strong>Certifications</strong><span>{certificatsEnAttente.length} en attente · {certificatsValides.length} validé(s)</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
            </div>
          </section>

          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div><span className={styles.sectionEyebrow}>VOTRE CONTENU</span><h2>Aperçu de mes formations</h2><p>Les 3 dernières. La liste complète est sur la page Formations.</p></div>
              <Link href="/dashboard/formateur/formations" className={styles.primaryButton}>Tout voir →</Link>
            </div>
            <div className={styles.listToolbar}>
              <div><strong>Recherche rapide</strong><span>{formations.length} formation(s)</span></div>
              <div className={styles.searchWrap}><Search size={16} /><input type="search" className={styles.searchInput} placeholder="Rechercher une formation..." value={recherche} onChange={(e) => setRecherche(e.target.value)} /></div>
            </div>
            {chargement ? (
              <div className={styles.loadingState}><div className={styles.loader}></div><p>Chargement de vos formations...</p></div>
            ) : formationsFiltrees.length === 0 ? (
              <div className={styles.emptyState}><div className={styles.emptyIcon}><BookOpen size={44} /></div><h3>{recherche ? "Aucune formation trouvée" : "Vous n'avez pas encore de formation"}</h3><p>{recherche ? "Essayez avec un autre mot-clé." : "Commencez par créer votre première formation."}</p>{!recherche && <button type="button" className={styles.primaryButton} onClick={ouvrirFormulaireFormation}>+ Créer ma première formation</button>}</div>
            ) : (
              <div className={styles.formationList}>
                {formationsFiltrees.slice(0, 3).map((formation) => {
                  const mods = obtenirModules(formation.numFormation);
                  const actif = estActif(formation);
                  return (
                    <article className={styles.formationCard} key={formation.numFormation}>
                      <div className={styles.formationCardHeader}>
                        <div className={styles.formationTitleGroup}><div className={styles.formationIcon}><BookOpen size={20} /></div><div><h3>{formation.titre}</h3><span>Formation #{formation.numFormation}</span></div></div>
                        <span className={`${styles.statusBadge} ${!actif ? styles.statusPending : mods.length > 0 ? styles.statusReady : styles.statusPending}`}>{!actif ? "Désactivée par l'admin" : mods.length > 0 ? "Contenu disponible" : "À compléter"}</span>
                      </div>
                      {!actif && <div className={styles.errorMessage}><span>!</span>Votre formation &quot;{formation.titre}&quot; a été désactivée par l&apos;administrateur.</div>}
                      <p className={styles.formationDescription}>{formation.description || "Aucune description renseignée."}</p>
                      <div className={styles.formationMeta}><span><strong>Début :</strong> {formaterDate(formation.dateDebut)}</span><span><strong>Fin :</strong> {formaterDate(formation.dateFin)}</span><span><strong>{mods.length}</strong> module(s)</span></div>
                      <div className={styles.formationFooter}>
                        <Link href="/dashboard/formateur/formations" className={styles.manageLink}>Gérer cette formation →</Link>
                        <button type="button" className={styles.deleteFormationButton} onClick={() => supprimerFormation(formation.numFormation)} disabled={!actif}>{!actif ? "Suppression bloquée — désactivée" : "Supprimer la formation"}</button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}><div><span className={styles.sectionEyebrow}>SUIVI DES APPRENANTS</span><h2>Dernières tentatives</h2><p>{nombreEnLigne} en ligne · {nombreHorsLigne} hors ligne — mise à jour toutes les 5 secondes</p></div><Link href="/dashboard/formateur/tentatives" className={styles.primaryButton}>Tout voir →</Link></div>
            <div className={styles.lessonList}>
              {tentatives.length === 0 ? <div className={styles.noLessons}>Aucune tentative pour le moment.</div> : tentatives.slice(0, 3).map((t, i) => {
                const etat = obtenirEtatTentative(t);
                return (
                  <div className={styles.lessonItem} key={t.idTentative ?? i}>
                    <div className={styles.lessonInfo}><strong>{obtenirNomApprenant(t)}</strong><span>Question {t.questionActuelle ?? "—"} · {t.nbReponsesDonnees ?? 0} réponse(s) · Dernière activité : {formaterHeure(t.derniereActivite)}</span></div>
                    <span className={`${styles.statusBadge} ${etat === "hors_ligne" ? styles.statusPending : styles.statusReady}`}>{etat === "en_ligne" ? "En ligne" : etat === "hors_ligne" ? "A quitté l'onglet" : `Terminée${t.score != null ? ` (${t.score}%)` : ""}`}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <footer className={styles.footer}><span>Learning Pro</span><span>Votre espace de formation et d&apos;apprentissage</span></footer>
        </div>
      </main>

      <nav className={styles.bottomNav}>
        <Link href="/dashboard/formateur" className={`${styles.bottomNavLink} ${styles.active}`}><LayoutDashboard size={20} /><span>Accueil</span></Link>
        <Link href="/dashboard/formateur/formations" className={styles.bottomNavLink}><BookOpen size={20} /><span>Formations</span></Link>
        <Link href="/dashboard/formateur/modules" className={styles.bottomNavLink}><Layers size={20} /><span>Modules</span></Link>
        <Link href="/dashboard/formateur/quiz" className={styles.bottomNavLink}><FileText size={20} /><span>Quiz</span></Link>
        <Link href="/dashboard/formateur/certificats" className={styles.bottomNavLink}><Trophy size={20} /><span>Certificats</span></Link>
      </nav>

      {/* ===== CHATBOT ===== */}
      {!chatOuvert ? (
        <button type="button" onClick={() => setChatOuvert(true)} style={{ position: "fixed", bottom: 88, right: 16, zIndex: 9998, background: "#1877f2", color: "#fff", border: "none", borderRadius: "50px", padding: "14px 20px", fontSize: 15, fontWeight: 700, cursor: "pointer", boxShadow: "0 4px 20px rgba(0,0,0,0.3)", display: "flex", alignItems: "center", gap: 8 }}>
          <Sparkles size={18} /> Learning Pro AI
        </button>
      ) : (
        <div style={{ position: "fixed", bottom: 88, right: 16, zIndex: 9998, width: 390, maxWidth: "calc(100vw - 32px)", background: "#fff", borderRadius: 16, boxShadow: "0 8px 30px rgba(0,0,0,0.3)", display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ background: "#1877f2", color: "#fff", padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}><Bot size={20} /><div><strong style={{ display: "block", fontSize: 15 }}>Learning Pro AI</strong><small style={{ opacity: 0.85 }}>Vraie IA • Groq • En ligne</small></div></div>
            <button type="button" onClick={() => setChatOuvert(false)} style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "#fff", borderRadius: "50%", width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={16} /></button>
          </div>

          <div ref={chatScrollRef} style={{ height: 340, overflowY: "auto", padding: 12, display: "flex", flexDirection: "column", gap: 8, background: "#f0f2f5" }}>
            {chatMessages.map((m, i) => (
              <div key={i} style={{ alignSelf: m.role === "ia" ? "flex-start" : "flex-end", background: m.role === "ia" ? "#fff" : "#1877f2", color: m.role === "ia" ? "#111" : "#fff", padding: "9px 12px", borderRadius: 12, maxWidth: "88%", fontSize: 14, whiteSpace: "pre-line", lineHeight: 1.4, boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>{m.texte}</div>
            ))}
            {chatLoading && <small style={{ color: "#65676b" }}>L&apos;IA écrit...</small>}

            {derniereFormationIA && (
              <div style={{ background: "#e7f3ff", border: "1px solid #b3d4fc", padding: 10, borderRadius: 10, fontSize: 13 }}>
                <strong>✅ Formation générée : {derniereFormationIA.titre}</strong>
                <p style={{ margin: "4px 0 8px", color: "#444" }}>{derniereFormationIA.modules?.length || 0} module(s) — Elle sera créée pour de vrai dans Mes formations.</p>
                <button type="button" onClick={utiliserFormationIA} disabled={creationIAEnCours} style={{ width: "100%", background: creationIAEnCours ? "#94a3b8" : "#1877f2", color: "#fff", border: "none", borderRadius: 8, padding: "9px", cursor: creationIAEnCours ? "not-allowed" : "pointer", fontWeight: 700 }}>{creationIAEnCours ? "Création en cours..." : "→ Utiliser cette formation"}</button>
              </div>
            )}
            {dernierModuleIA && (
              <div style={{ background: "#fef3c7", border: "1px solid #fcd34d", padding: 10, borderRadius: 10, fontSize: 13 }}>
                <strong>✅ Module généré : {dernierModuleIA.titre}</strong>
                <p style={{ margin: "4px 0 8px", color: "#444" }}>{dernierModuleIA.contenus?.length || 0} contenu(s) — 1 PDF + 1 VIDÉO + 1 LINK — Vérifie avant d&apos;ajouter.</p>
                <button type="button" onClick={utiliserModuleIA} style={{ width: "100%", background: "#d97706", color: "#fff", border: "none", borderRadius: 8, padding: "9px", cursor: "pointer", fontWeight: 700 }}>→ Utiliser ce module</button>
              </div>
            )}
            {dernierQuizIA && (
              <div style={{ background: "#e7f3ff", border: "1px solid #b3d4fc", padding: 10, borderRadius: 10, fontSize: 13 }}>
                <strong>✅ Quiz généré : {dernierQuizIA.topic} ({dernierQuizIA.questions.length} questions)</strong>
                <p style={{ margin: "4px 0 8px", color: "#444" }}>Vérifie les questions dans la page de création avant de sauvegarder.</p>
                <button type="button" onClick={utiliserQuizIA} style={{ width: "100%", background: "#1877f2", color: "#fff", border: "none", borderRadius: 8, padding: "9px", cursor: "pointer", fontWeight: 700 }}>→ Utiliser dans un quiz</button>
              </div>
            )}
          </div>

          <div style={{ display: "flex", gap: 6, padding: "8px 10px 0", flexWrap: "wrap" }}>
            {exemplesIA.map((ex) => (
              <button key={ex} type="button" onClick={() => setChatMessage(ex)} style={{ background: "#f0f2f5", border: "1px solid #e4e6eb", borderRadius: 16, padding: "5px 10px", fontSize: 12, cursor: "pointer" }}>{ex}</button>
            ))}
          </div>

          <form onSubmit={envoyerMessageIA} style={{ display: "flex", gap: 8, padding: 10, borderTop: "1px solid #e4e6eb" }}>
            <input value={chatMessage} onChange={(e) => setChatMessage(e.target.value)} placeholder="Ex : Crée une formation sur Python..." style={{ flex: 1, border: "1px solid #ddd", borderRadius: 20, padding: "9px 12px", fontSize: 14 }} />
            <button type="submit" disabled={chatLoading} style={{ background: "#1877f2", color: "#fff", border: "none", borderRadius: "50%", width: 40, height: 40, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Send size={18} /></button>
          </form>
        </div>
      )}

      {showProfil && (
        <div className={styles.profilOverlay} onClick={() => setShowProfil(false)}>
          <div className={styles.profilModal} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.profilClose} onClick={() => setShowProfil(false)}><X size={20} /></button>
            <div className={styles.profilHeader}>
              <div className={styles.profilPhotoWrap}>
                {photoAffichee ? <img src={photoAffichee} alt="Profil" className={styles.profilPhoto} /> : <div className={styles.profilAvatar}>{initiale}</div>}
                <button type="button" className={styles.profilCamera} onClick={() => fileRef.current?.click()}><Camera size={16} /></button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={changerPhoto} />
              </div>
              <h2>{nomComplet}</h2><span className={styles.profilRole}>Formateur</span>
            </div>
            <div className={styles.profilInfos}>
              <div className={styles.profilRow}><User size={18} /><div><small>Nom complet</small><strong>{nomComplet}</strong></div></div>
              <div className={styles.profilRow}><Mail size={18} /><div><small>Adresse email</small><strong>{emailFormateur || "Non renseignée"}</strong></div></div>
              <div className={styles.profilRow}><GraduationCap size={18} /><div><small>Rôle</small><strong>Formateur</strong></div></div>
              <div className={styles.profilRow}><BookOpen size={18} /><div><small>Formations créées</small><strong>{formations.length}</strong></div></div>
              <div className={styles.profilRow}><Layers size={18} /><div><small>Modules créés</small><strong>{nombreModules}</strong></div></div>
            </div>
            <Link href="/dashboard/formateur/profil" className={styles.profilFullButton}>Voir mon profil complet</Link>
            <button type="button" className={styles.profilLogout} onClick={fermerSession}><LogOut size={18} /> Se déconnecter</button>
          </div>
        </div>
      )}
    </div>
  );
}