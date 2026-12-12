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
} from "lucide-react";
import styles from "./formateur.module.css";

/* Icone Assistant IA : bulle + etincelles */
/* Version SANS JSX et SANS destructuring : c'est elle qui causait les erreurs ligne 34-39 */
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
  } catch {
    throw new ApiError("Impossible de contacter le serveur. Vérifiez le backend.");
  }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 || response.status === 403) throw new ApiError(data.message || "Accès refusé. Veuillez vous reconnecter.", response.status);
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
  return {
    ...u, prenom, nom, nomComplet,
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

function normaliserModulesIA(formationIA) {
  const brut = formationIA?.modules || formationIA?.Modules || formationIA?.chapitres || formationIA?.lessons || [];
  if (!Array.isArray(brut)) return [];
  return brut.map((m, i) => {
    let contenuObj = m.contenu;
    if (typeof contenuObj === "string") {
      try { contenuObj = JSON.parse(contenuObj); }
      catch { contenuObj = { type: "texte", texte: contenuObj, blocs: [] }; }
    }
    if (Array.isArray(contenuObj)) contenuObj = { type: "texte", texte: "", blocs: [], contenus: contenuObj };
    if (!contenuObj || typeof contenuObj !== "object") contenuObj = { type: "texte", texte: "", blocs: [] };
    const ressourcesBrutes =
      Array.isArray(contenuObj.contenus) && contenuObj.contenus.length
        ? contenuObj.contenus
        : (m.contenus || m.resources || m.ressources || m.liens || []);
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
  const estActifLien = (href) => pathname === href ? styles.active : "";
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
    } catch (err) {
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
    } catch (err) {
      setMessages((p) => [...p, { role: "ia", texte: "Désolé, je n'arrive pas à joindre le serveur IA 😅 Vérifie que le backend est bien lancé, puis réessaie." }]);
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
        setCreationIA(false); setProgressionIA(""); return;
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
        afficherMessage(`Formation créée, mais ${echecs.length} module(s) non créé(s) : ${echecs.join(" | ")}${infoQuizFinal}${erreurQuizFinal ? ` Quiz final non créé : ${erreurQuizFinal}` : ""}`, "erreur");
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
      afficherMessage(`La formation "${formation.titre}" a été désactivée par l'administrateur. Vous ne pouvez pas lui ajouter de module.`, "erreur");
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
      <aside className={styles.sidebar}>
        <Link href="/dashboard/formateur" className={styles.logo}><span className={styles.logoIcon}>L</span><span>LEARNING <strong>PRO</strong></span></Link>
        <div className={styles.sidebarLabel}>Menu principal</div>
        <nav className={styles.navigation}>
          <Link href="/dashboard/formateur" className={`${styles.navLink} ${estActifLien("/dashboard/formateur")}`}><LayoutDashboard size={20} /> Tableau de bord</Link>
          <Link href="/dashboard/formateur/formations" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/formations")}`}><BookOpen size={20} /> Mes formations</Link>
          <Link href="/dashboard/formateur/modules" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/modules")}`}><Layers size={20} /> Mes modules</Link>
          <Link href="/dashboard/formateur/quiz" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/quiz")}`}><FileText size={20} /> Quiz et évaluations</Link>
          <Link href="/dashboard/formateur/tentatives" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/tentatives")}`}><Clock size={20} /> Tentatives des apprenants</Link>
          <Link href="/dashboard/formateur/certificats" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/certificats")}`}><Trophy size={20} /> Certifications</Link>
          <Link href="/dashboard/formateur/profil" className={`${styles.navLink} ${estActifLien("/dashboard/formateur/profil")}`}><User size={20} /> Mon profil</Link>
          <button type="button" className={`${styles.navLink} ${styles.navAssistant}`} onClick={() => setChatOuvert(true)}><IconeIA size={20} /> Assistant IA<span className={styles.navAssistantDot} /></button>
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
          <div><span className={styles.topbarSubtitle}>Votre espace de travail</span><h1>Tableau de bord</h1></div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <div ref={notifRef} className={styles.notifWrap}>
              <button type="button" onClick={basculerNotifications} aria-label="Notifications" title="Notifications" className={`${styles.notifButton} ${showNotifications ? styles.notifButtonOpen : ""}`}>
                <Bell size={20} strokeWidth={2.1} />
                {badgeNotifications && <span className={styles.notifBadge}>{badgeNotifications}</span>}
              </button>
              {showNotifications && (
                <div className={styles.notifPanel}>
                  <div className={styles.notifHead}>
                    <strong>Notifications</strong>
                    <button type="button" className={styles.notifClose} onClick={() => setShowNotifications(false)} aria-label="Fermer"><X size={18} /></button>
                  </div>
                  {notifications.length === 0 ? (
                    <p className={styles.notifEmpty}>Aucune notification pour le moment.</p>
                  ) : (
                    notifications.map((n) => (
                      <Link key={n.id} href={n.lien} onClick={() => setShowNotifications(false)} className={`${styles.notifItem} ${notificationsVues.includes(n.id) ? "" : styles.notifItemNew}`}>
                        <span className={`${styles.notifIcon} ${n.type === "desactivee" ? styles.notifIconDesactivee : n.type === "inscription" ? styles.notifIconInscription : styles.notifIconCertificat}`}>
                          {n.type === "desactivee" ? <ShieldAlert size={18} /> : n.type === "inscription" ? <Users size={18} /> : <Award size={18} />}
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
            <button type="button" className={styles.topAssistantButton} onClick={() => setChatOuvert(true)}><IconeIA size={18} /> Assistant IA<span className={styles.assistantDot} /></button>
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
              <span className={styles.welcomeTag}>Espace formateur</span>
              <h2>Créez vos formations.</h2>
              <p>Créez vos formations, organisez vos modules, suivez les évaluations et validez les certificats de vos apprenants.</p>
              <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                <button type="button" className={styles.welcomeButton} onClick={ouvrirFormulaireFormation}><Plus size={18} /> Créer une formation</button>
                <button type="button" className={styles.welcomeAssistantButton} onClick={() => setChatOuvert(true)}><IconeIA size={18} /> Demander à l&apos;assistant IA</button>
              </div>
            </div>
            <div className={styles.welcomeDecoration}>
              <div className={styles.decorationCircle}><GraduationCap size={48} /></div>
              <div className={styles.decorationText}><strong>Enseignez.</strong><strong>Partagez.</strong><strong>Faites progresser.</strong></div>
            </div>
          </section>

          {erreur && <div className={styles.errorMessage}><AlertTriangle size={18} />{erreur}<button type="button" onClick={() => setErreur("")}><X size={16} /></button></div>}
          {succes && <div className={styles.successMessage}><CheckCircle2 size={18} />{succes}<button type="button" onClick={() => setSucces("")}><X size={16} /></button></div>}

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
              <div className={styles.formHeading}><div><h3>Créer une formation</h3><p>Renseignez les informations de votre nouvelle formation.</p></div><button type="button" className={styles.closeButton} onClick={() => setAfficherFormFormation(false)}><X size={18} /></button></div>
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
            <div className={styles.sectionHeading}><div><span className={styles.sectionEyebrow}>Accès rapide</span><h2>Gérer mes activités</h2></div></div>
            <div className={styles.quickGrid}>
              <Link href="/dashboard/formateur/formations" className={styles.quickCard}><div className={styles.quickIcon}><BookOpen size={22} /></div><div><strong>Mes formations</strong><span>{formations.length} formation(s) — créer, voir, modifier</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
              <Link href="/dashboard/formateur/modules" className={styles.quickCard}><div className={styles.quickIcon}><Layers size={22} /></div><div><strong>Gérer les modules</strong><span>Organiser les contenus de vos formations</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
              <Link href="/dashboard/formateur/quiz" className={styles.quickCard}><div className={styles.quickIcon}><FileText size={22} /></div><div><strong>Créer un quiz</strong><span>Préparer des évaluations pour les apprenants</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
              <Link href="/dashboard/formateur/tentatives" className={styles.quickCard}><div className={styles.quickIcon}><Clock size={22} /></div><div><strong>Suivre les tentatives</strong><span>Voir qui a passé les quiz et combien de fois — résultats inclus</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
              <Link href="/dashboard/formateur/certificats" className={styles.quickCard}><div className={styles.quickIcon}><Trophy size={22} /></div><div><strong>Certifications</strong><span>{certificatsEnAttente.length} en attente · {certificatsValides.length} validé(s)</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></Link>
              <button type="button" className={styles.quickCard} onClick={() => setChatOuvert(true)}><div className={styles.quickIcon}><IconeIA size={22} /></div><div><strong>Assistant IA</strong><span>Générer une formation, un module ou un quiz</span></div><span className={styles.quickArrow}><ArrowRight size={18} /></span></button>
            </div>
          </section>

          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div><span className={styles.sectionEyebrow}>Votre contenu</span><h2>Aperçu de mes formations</h2><p>Les 3 dernières. La liste complète est sur la page Formations.</p></div>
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
                      {!actif && <div className={styles.errorMessage}><AlertTriangle size={18} />Votre formation &quot;{formation.titre}&quot; a été désactivée par l&apos;administrateur.</div>}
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
            <div className={styles.sectionHeading}><div><span className={styles.sectionEyebrow}>Suivi des apprenants</span><h2>Dernières tentatives</h2><p>{nombreEnLigne} en ligne · {nombreHorsLigne} hors ligne — mise à jour toutes les 5 secondes</p></div><Link href="/dashboard/formateur/tentatives" className={styles.primaryButton}>Tout voir →</Link></div>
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
        <Link href="/dashboard/formateur" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur")}`}><LayoutDashboard size={20} /><span>Accueil</span></Link>
        <Link href="/dashboard/formateur/formations" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/formations")}`}><BookOpen size={20} /><span>Formations</span></Link>
        <Link href="/dashboard/formateur/modules" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/modules")}`}><Layers size={20} /><span>Modules</span></Link>
        <Link href="/dashboard/formateur/quiz" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/quiz")}`}><FileText size={20} /><span>Quiz</span></Link>
        <Link href="/dashboard/formateur/certificats" className={`${styles.bottomNavLink} ${estActifLien("/dashboard/formateur/certificats")}`}><Trophy size={20} /><span>Certificats</span></Link>
        <button type="button" className={`${styles.bottomNavLink} ${chatOuvert ? styles.active : ""}`} onClick={() => setChatOuvert(true)}><IconeIA size={20} /><span>Assistant</span></button>
      </nav>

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

      {!chatOuvert && (
        <button type="button" className={styles.chatFab} onClick={() => setChatOuvert(true)} title="Ouvrir l'assistant IA">
          <span className={styles.aiBadge}><IconeIA size={22} /></span><span>Assistant IA</span><span className={styles.chatFabDot} />
        </button>
      )}
      {chatOuvert && (
        <div className={styles.chatBox}>
          <div className={styles.chatHeader}>
            <div className={styles.chatHeaderTitle}><span className={styles.chatHeaderIcon}><IconeIA size={22} /></span><div><strong>Assistant IA</strong><small>Formation • Module • Quiz{compteIA?.nom || compteIA?.prenom ? ` • ${[compteIA.prenom, compteIA.nom].filter(Boolean).join(" ")}` : ""}</small></div></div>
            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
              <button type="button" onClick={effacerHistoriqueIA} disabled={effacementHistorique} className={styles.chatClose} title="Effacer l'historique de ce chat" aria-label="Effacer l'historique">{effacementHistorique ? "..." : "Effacer"}</button>
              <button type="button" onClick={() => setChatOuvert(false)} className={styles.chatClose} aria-label="Fermer l'assistant"><X size={18} /></button>
            </div>
          </div>
          {compteIA?.email && (
            <div style={{ padding: "6px 12px", fontSize: 12, color: "#65676b", borderBottom: "1px solid #e4e6eb" }}>
              Connecté en tant que : <strong style={{ color: "#1c1e21" }}>{compteIA.email}</strong> — cet historique appartient à ce compte uniquement.
            </div>
          )}
          <div style={{ padding: "8px 12px", borderBottom: "1px solid #e4e6eb", display: "flex", flexDirection: "column", gap: 4 }}>
            <label style={{ fontSize: 12, color: "#65676b" }}>Formation concernée (pour ajouter un module ou créer son quiz final)</label>
            <select value={formationCibleIA} onChange={(e) => setFormationCibleIA(e.target.value)} style={{ padding: "6px 8px", border: "1px solid #e4e6eb", borderRadius: 8, background: "#fff", color: "#1c1e21", fontSize: 13 }}>
              <option value="">Aucune (nouvelle formation)</option>
              {formations.filter(estActif).map((f) => (
                <option key={f.numFormation} value={f.numFormation}>{f.titre}</option>
              ))}
            </select>
          </div>
          <div className={styles.chatMessages}>
            {messages.map((m, i) => (
              <div key={i} className={m.role === "moi" ? styles.msgMoi : styles.msgIA} style={{ whiteSpace: "pre-wrap" }}>{m.texte}</div>
            ))}
            {chatLoading && <div className={styles.msgIA}>L&apos;IA écrit...</div>}
            <div ref={chatFinRef} />
          </div>
          {derniereFormationIA && (
            <div className={styles.chatAction}>
              <p>Formation prête : <strong>{derniereFormationIA.titre}</strong> — {normaliserModulesIA(derniereFormationIA).length} module(s)</p>
              {!creationIA && (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, margin: "6px 0 10px", fontSize: 13 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <input type="checkbox" checked={quizFinalAuto} onChange={(e) => setQuizFinalAuto(e.target.checked)} />
                    Générer aussi le quiz final (pour le certificat)
                  </label>
                  {quizFinalAuto && (
                    <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                      <input type="number" min={3} max={30} value={nbQuestionsFinal} onChange={(e) => setNbQuestionsFinal(e.target.value)} style={{ width: 64, padding: "5px 8px", border: "1px solid #e4e6eb", borderRadius: 8 }} />
                      <span>questions</span>
                      <select value={difficulteFinal} onChange={(e) => setDifficulteFinal(e.target.value)} style={{ padding: "5px 8px", border: "1px solid #e4e6eb", borderRadius: 8, background: "#fff" }}>
                        <option value="mixte">Difficulté mixte</option>
                        <option value="facile">Facile</option>
                        <option value="moyen">Moyen</option>
                        <option value="difficile">Difficile</option>
                      </select>
                    </div>
                  )}
                </div>
              )}
              {creationIA && <p style={{ color: "#4a6b8a" }}>{progressionIA}</p>}
              <button type="button" onClick={utiliserFormationIA} disabled={creationIA} className={styles.primaryButton}>
                {creationIA ? "Création en cours..." : "Utiliser cette formation"}
              </button>
            </div>
          )}
          {dernierModuleIA && (
            <div className={styles.chatAction}>
              <p>Module prêt : <strong>{dernierModuleIA.titreModule || dernierModuleIA.titre}</strong></p>
              {creationIA && <p style={{ color: "#4a6b8a" }}>{progressionIA}</p>}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button type="button" onClick={ajouterModuleIAALaFormation} disabled={creationIA || !formationCibleIA} title={formationCibleIA ? "Ajouter ce module à la formation choisie" : "Choisis d'abord la formation concernée en haut du chat"} className={styles.primaryButton}>
                  {creationIA ? "Ajout en cours..." : "Ajouter à la formation choisie"}
                </button>
                <button type="button" onClick={utiliserModuleIA} className={styles.primaryButton}>Utiliser ce module</button>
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
            const nb = (d) => qs.filter((q) => q.difficulte === d).length;
            const f = formations.find((x) => String(x.numFormation) === String(dernierQuizFinalIA.numFormation));
            return (
              <div className={styles.chatAction}>
                <p>Quiz final prêt{f ? <> pour <strong>{f.titre}</strong></> : null} : <strong>{qs.length} questions</strong> ({nb("facile")} facile(s), {nb("moyen")} moyenne(s), {nb("difficile")} difficile(s))</p>
                <button type="button" onClick={enregistrerQuizFinalIA} disabled={enregistrementIA} className={styles.primaryButton}>
                  {enregistrementIA ? "Enregistrement..." : "Enregistrer comme quiz final"}
                </button>
              </div>
            );
          })()}
          <form onSubmit={envoyerMessageChat} className={styles.chatForm}>
            <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ex : Crée une formation sur Python..." />
            <button type="submit" disabled={chatLoading} aria-label="Envoyer"><Send size={18} /></button>
          </form>
        </div>
      )}
    </div>
  );
}