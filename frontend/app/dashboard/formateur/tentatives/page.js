"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, RefreshCw, Check, ChevronDown, ChevronUp, LayoutDashboard,
  BookOpen, Layers, Clock, FileText, ClipboardCheck, Trophy, User, Sparkles,
  Eye, EyeOff,
} from "lucide-react";
import styles from "./tentatives.module.css";
import { obtenirApiFormateur } from "@/lib/api";

const API_BASE = obtenirApiFormateur().replace(/\/formateur\/?$/, "");
const API = API_BASE + "/tentatives/formateur";
const API_TENTATIVES = API_BASE + "/tentatives";
const ACTUALISATION_MS = 5000;
const DELAI_HORS_LIGNE_MS = 30000;

function obtenirToken() {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem("token") || localStorage.getItem("token") || "";
}
function dateLisible(date) {
  if (!date) return "—";
  const v = new Date(date);
  return Number.isNaN(v.getTime()) ? "—" : v.toLocaleString("fr-FR");
}
function dureeLisible(sec) {
  const total = Math.max(0, Number(sec || 0));
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  return m > 0 ? `${m} min ${s} s` : `${s} s`;
}
function nomApprenant(t) {
  const a = t.apprenant;
  if (!a) return `Apprenant #${t.idApprenant || "?"}`;
  const nom = String(a.nom || "").trim().toUpperCase();
  let prenom = String(a.prenom || "").trim();
  if (prenom) prenom = prenom.charAt(0).toUpperCase() + prenom.slice(1).toLowerCase();
  return [nom, prenom].filter(Boolean).join(" ") || `Apprenant #${t.idApprenant}`;
}
function obtenirScore(t) {
  if (t.evaluation?.score != null) return Number(t.evaluation.score);
  if (t.score != null) return Number(t.score);
  return null;
}
function typeActiviteTexte(type) {
  const map = { sortie_onglet: "Sortie de l'onglet", sortie_fenetre: "Sortie de la fenêtre", page_quittee: "Page quittée", retour: "Retour sur la page" };
  return map[type] || type || "Activité";
}
function derniereActiviteMs(t) {
  const d = new Date(t.derniereActivite || t.dateTentative || 0).getTime();
  return Number.isNaN(d) ? 0 : d;
}
function estSortie(type) {
  return ["sortie_onglet", "sortie_fenetre", "page_quittee", "sortie", "hors_ecran", "hidden", "blur"].includes(String(type || "").toLowerCase());
}
function activitesTriees(t) {
  const acts = Array.isArray(t.activites) ? [...t.activites] : [];
  acts.sort((a, b) => new Date(a.dateActivite || 0).getTime() - new Date(b.dateActivite || 0).getTime());
  return acts;
}
function derniereActiviteJournal(t) {
  const acts = activitesTriees(t);
  return acts.length ? acts[acts.length - 1] : null;
}
function obtenirNbQuestions(t) {
  const candidats = [t.nbQuestions, t.nombreQuestions, t.totalQuestions, t.nbQuestionsTotal, t.quiz?.nbQuestions, t.quiz?.nombreQuestions, t.quiz?.totalQuestions, Array.isArray(t.quiz?.questions) ? t.quiz.questions.length : null, Array.isArray(t.questions) ? t.questions.length : null];
  for (const v of candidats) { const n = Number(v); if (Number.isFinite(n) && n > 0) return n; }
  return 0;
}
function obtenirNbReponses(t) {
  const directs = [t.nbReponses, t.nombreReponses, t.nbReponsesDonnees, t.reponsesCount];
  for (const v of directs) { const n = Number(v); if (Number.isFinite(n) && n > 0) return n; }
  const tab = t.reponsesSauvegardees || t.reponses || t.reponsesDonnees;
  if (Array.isArray(tab)) {
    const remplies = tab.filter((r) => {
      if (!r) return false;
      if (Array.isArray(r.numReponses)) return r.numReponses.length > 0;
      if (Array.isArray(r.numReponse)) return r.numReponse.length > 0;
      return r.numReponse !== undefined && r.numReponse !== null && r.numReponse !== "";
    }).length;
    if (remplies > 0) return remplies;
    if (tab.length > 0) return tab.length;
  }
  const nbQ = obtenirNbQuestions(t);
  const p = Number(t.progression);
  if (Number.isFinite(p) && p > 0 && nbQ > 0 && p <= nbQ) return Math.floor(p);
  return 0;
}
function obtenirProgression(t) {
  const nbQ = obtenirNbQuestions(t);
  const nbR = obtenirNbReponses(t);
  if (nbQ > 0) return Math.max(0, Math.min(100, Math.round((nbR / nbQ) * 100)));
  const p = Number(t.progression);
  if (Number.isFinite(p) && p > 0 && p <= 100) return Math.max(0, Math.min(100, Math.round(p)));
  return 0;
}
function statutTentative(t, maintenant) {
  const base = String(t.statut || "").toLowerCase();
  const live = String(t.statutLive || "").toLowerCase();
  if (base === "terminee" || base === "terminée" || live === "terminee") return "terminee";
  if (base === "abandonnee" || base === "abandonnée" || live === "abandonnee") return "abandonnee";
  if (live === "hors_ecran" || base === "hors_ecran") {
    const age = maintenant - derniereActiviteMs(t);
    if (age > DELAI_HORS_LIGNE_MS) return "hors_ligne";
    return "hors_ecran";
  }
  if (base === "en_cours" || live === "en_cours") {
    const age = maintenant - derniereActiviteMs(t);
    if (age > DELAI_HORS_LIGNE_MS) return "hors_ligne";
    const derniere = derniereActiviteJournal(t);
    if (derniere && estSortie(derniere.type)) return "hors_ecran";
    if (t.horsEcran === true) return "hors_ecran";
    return "en_cours";
  }
  return "en_cours";
}
function statutTexte(s) {
  if (s === "terminee") return "Terminée";
  if (s === "hors_ecran") return "Hors écran";
  if (s === "hors_ligne") return "Hors ligne";
  if (s === "abandonnee") return "Abandonnée";
  return "En cours";
}
function classeStatut(s) {
  if (s === "terminee") return styles.terminee;
  if (s === "hors_ecran") return styles.hors_ecran;
  if (s === "hors_ligne") return styles.hors_ligne;
  if (s === "abandonnee") return styles.abandonnee;
  return styles.en_cours;
}
function toInputDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function ordreStatut(s) {
  if (s === "en_cours") return 0;
  if (s === "hors_ecran") return 1;
  if (s === "hors_ligne") return 2;
  if (s === "abandonnee") return 3;
  return 4;
}

/* ✅ Analyse IA, style inline, CSS pas touché */
const S = {
  boite: { marginTop: 12, padding: 14, borderRadius: 12, border: "1px solid #dbe4f0", background: "#f7faff" },
  entete: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" },
  titre: { display: "flex", alignItems: "center", gap: 7, fontWeight: 700, color: "#1e3a5f" },
  actions: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", marginLeft: "auto" },
  bouton: { display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 9, border: "none", background: "#2563eb", color: "#fff", fontWeight: 600, cursor: "pointer", fontSize: 13, lineHeight: 1 },
  boutonMasquer: { display: "inline-flex", alignItems: "center", gap: 7, padding: "8px 14px", borderRadius: 9, border: "1px solid #c7d7ee", background: "#ffffff", color: "#1e3a5f", fontWeight: 600, cursor: "pointer", fontSize: 13, lineHeight: 1 },
  boutonDesactive: { opacity: 0.6, cursor: "wait" },
  badge: (couleur, fond) => ({ padding: "4px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700, color: couleur, background: fond }),
  texte: { marginTop: 10, color: "#334155", lineHeight: 1.55, fontSize: 14 },
  texteMasque: { marginTop: 10, color: "#64748b", lineHeight: 1.55, fontSize: 13, fontStyle: "italic" },
  label: { marginTop: 12, fontWeight: 700, color: "#1e3a5f", fontSize: 13 },
  liste: { margin: "5px 0 0", paddingLeft: 18, color: "#334155", fontSize: 14, lineHeight: 1.55 },
  erreur: { marginTop: 10, color: "#b91c1c", fontSize: 14 },
  source: { marginTop: 10, fontSize: 12, color: "#94a3b8" },
};
function couleurRisque(niveau) {
  if (niveau === "eleve") return ["#b91c1c", "#fee2e2", "Risque élevé"];
  if (niveau === "moyen") return ["#b45309", "#fef3c7", "Risque moyen"];
  return ["#15803d", "#dcfce7", "Risque faible"];
}
function texteRecommandation(r) {
  const map = { valider: "✅ Recommandation IA : valider", a_verifier: "⚠ Recommandation IA : à vérifier", invalider: "⛔ Recommandation IA : invalider", refaire: "🔁 Recommandation IA : faire refaire" };
  return map[r] || "⚠ Recommandation IA : à vérifier";
}

export default function TentativesFormateurPage() {
  const router = useRouter();
  const [tentatives, setTentatives] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("toutes");
  const [formationSelectionnee, setFormationSelectionnee] = useState("toutes");
  const [detailsOuverts, setDetailsOuverts] = useState({});
  const [actualisation, setActualisation] = useState(null);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const [validationsEnCours, setValidationsEnCours] = useState({});
  const [messagesValidation, setMessagesValidation] = useState({});
  const [periode, setPeriode] = useState("toutes");
  const [dateDebut, setDateDebut] = useState("");
  const [dateFin, setDateFin] = useState("");
  const [analysesIA, setAnalysesIA] = useState({});
  const [analysesEnCours, setAnalysesEnCours] = useState({});
  const [erreursAnalyse, setErreursAnalyse] = useState({});
  // ✅ NOUVEAU : masquer / afficher l'analyse IA, par tentative
  const [analysesMasquees, setAnalysesMasquees] = useState({});
  const requeteEnCours = useRef(false);
  const pageActive = useRef(true);

  const chargerTentatives = useCallback(async (force) => {
    if (requeteEnCours.current && !force) return null;
    requeteEnCours.current = true;
    const token = obtenirToken();
    if (!token) { requeteEnCours.current = false; router.push("/connexion"); return null; }
    try {
      const res = await fetch(API, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" }, cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!pageActive.current) return null;
      if (res.status === 401 || res.status === 403) { router.push("/connexion"); return null; }
      if (!res.ok) throw new Error(data.message || "Impossible de récupérer les tentatives.");
      const liste = Array.isArray(data.tentatives) ? data.tentatives : [];
      setTentatives(liste); setErreur(""); setActualisation(new Date());
      return liste;
    } catch (e) {
      if (pageActive.current) setErreur(e.message || "Erreur de récupération.");
      return null;
    } finally {
      requeteEnCours.current = false;
      if (pageActive.current) setChargement(false);
    }
  }, [router]);

  useEffect(() => {
    pageActive.current = true;
    chargerTentatives(true);
    const poll = setInterval(() => chargerTentatives(false), ACTUALISATION_MS);
    const horloge = setInterval(() => setMaintenant(Date.now()), 1000);
    return () => { pageActive.current = false; clearInterval(poll); clearInterval(horloge); };
  }, [chargerTentatives]);

  const changerPeriode = (valeur) => {
    setPeriode(valeur);
    const now = new Date();
    if (valeur === "toutes") { setDateDebut(""); setDateFin(""); return; }
    if (valeur === "aujourd_hui") { const j = toInputDate(now); setDateDebut(j); setDateFin(j); return; }
    if (valeur === "7_jours") { const debut = new Date(now); debut.setDate(debut.getDate() - 6); setDateDebut(toInputDate(debut)); setDateFin(toInputDate(now)); return; }
    if (valeur === "30_jours") { const debut = new Date(now); debut.setDate(debut.getDate() - 29); setDateDebut(toInputDate(debut)); setDateFin(toInputDate(now)); return; }
    if (valeur === "ce_mois") { setDateDebut(toInputDate(new Date(now.getFullYear(), now.getMonth(), 1))); setDateFin(toInputDate(now)); return; }
  };
  const reinitialiserFiltresDate = () => { setPeriode("toutes"); setDateDebut(""); setDateFin(""); };

  const formations = useMemo(() => {
    const map = new Map();
    tentatives.forEach((t) => { if (t.formation?.numFormation) map.set(Number(t.formation.numFormation), t.formation.titre || "Formation sans titre"); });
    return Array.from(map.entries()).map(([id, titre]) => ({ id: String(id), titre }));
  }, [tentatives]);

  const stats = useMemo(() => {
    const compte = (s) => tentatives.filter((t) => statutTentative(t, maintenant) === s).length;
    return { total: tentatives.length, enCours: compte("en_cours"), horsEcran: compte("hors_ecran"), horsLigne: compte("hors_ligne"), terminees: compte("terminee"), abandonnees: compte("abandonnee"), sorties: tentatives.reduce((a, t) => a + Number(t.nbSorties || t.nbSortiesEcran || 0), 0) };
  }, [tentatives, maintenant]);

  const filtrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    const debutMs = dateDebut ? new Date(dateDebut + "T00:00:00").getTime() : null;
    const finMs = dateFin ? new Date(dateFin + "T23:59:59").getTime() : null;
    const liste = tentatives.filter((t) => {
      if (filtre !== "toutes") {
        if (filtre === "avec_sorties") { if (Number(t.nbSorties || t.nbSortiesEcran || 0) <= 0) return false; }
        else if (statutTentative(t, maintenant) !== filtre) return false;
      }
      if (formationSelectionnee !== "toutes" && Number(t.formation?.numFormation) !== Number(formationSelectionnee)) return false;
      if (debutMs !== null || finMs !== null) {
        const d = new Date(t.dateTentative || 0).getTime();
        if (Number.isNaN(d)) return false;
        if (debutMs !== null && d < debutMs) return false;
        if (finMs !== null && d > finMs) return false;
      }
      if (!terme) return true;
      const textes = [nomApprenant(t), t.apprenant?.email, t.quiz?.nomQuiz, t.formation?.titre, t.statut];
      return textes.some((x) => String(x || "").toLowerCase().includes(terme));
    });
    liste.sort((a, b) => {
      const sa = statutTentative(a, maintenant);
      const sb = statutTentative(b, maintenant);
      if (ordreStatut(sa) !== ordreStatut(sb)) return ordreStatut(sa) - ordreStatut(sb);
      return derniereActiviteMs(b) - derniereActiviteMs(a);
    });
    return liste;
  }, [tentatives, recherche, filtre, formationSelectionnee, maintenant, dateDebut, dateFin]);

  const validerCertificat = async (tentative, decision) => {
    const id = tentative.idTentative;
    if (!id || validationsEnCours[id]) return;
    const token = obtenirToken();
    if (!token) { router.push("/connexion"); return; }
    if (!window.confirm(decision === "valider" ? "Valider le certificat de cet apprenant ?" : "Refuser le certificat de cet apprenant ?")) return;
    setValidationsEnCours((p) => ({ ...p, [id]: true }));
    setMessagesValidation((p) => ({ ...p, [id]: "" }));
    try {
      const res = await fetch(`${API_TENTATIVES}/${id}/certificat`, { method: "PATCH", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ decision }) });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) { router.push("/connexion"); return; }
      if (!res.ok) throw new Error(data.message || "Impossible de traiter le certificat.");
      const nouveauStatut = decision === "valider" ? "validee" : "annulee";
      setTentatives((prev) => prev.map((t) => t.idTentative === id ? { ...t, certificat: { ...(t.certificat || {}), statutCertificat: nouveauStatut }, statutCertificat: nouveauStatut } : t));
      await chargerTentatives(true);
      setMessagesValidation((p) => ({ ...p, [id]: data.message || (decision === "valider" ? "Certificat validé." : "Certificat refusé.") }));
    } catch (e) {
      await chargerTentatives(true);
      setMessagesValidation((p) => ({ ...p, [id]: e.message }));
    } finally {
      setValidationsEnCours((p) => ({ ...p, [id]: false }));
    }
  };

  const analyserIA = async (tentative, forcer = false) => {
    const id = tentative.idTentative;
    if (!id || analysesEnCours[id]) return;
    const token = obtenirToken();
    if (!token) { router.push("/connexion"); return; }
    setAnalysesEnCours((p) => ({ ...p, [id]: true }));
    setErreursAnalyse((p) => ({ ...p, [id]: "" }));
    try {
      const res = await fetch(`${API_TENTATIVES}/formateur/${id}/analyser-ia`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ forcer }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401 || res.status === 403) { router.push("/connexion"); return; }
      if (!res.ok) throw new Error(data.message || "Analyse IA impossible.");
      setAnalysesIA((p) => ({ ...p, [id]: data }));
      // ✅ nouvelle analyse = toujours affichée, même si l'ancienne était masquée
      setAnalysesMasquees((p) => ({ ...p, [id]: false }));
    } catch (e) {
      setErreursAnalyse((p) => ({ ...p, [id]: e.message || "Analyse IA impossible." }));
    } finally {
      setAnalysesEnCours((p) => ({ ...p, [id]: false }));
    }
  };

  // ✅ NOUVEAU
  const toggleAnalyseIA = (id) => setAnalysesMasquees((p) => ({ ...p, [id]: !p[id] }));

  const toggleDetails = (id) => setDetailsOuverts((p) => ({ ...p, [id]: !p[id] }));
  const recharger = () => { setChargement(true); chargerTentatives(true); };

  if (chargement && tentatives.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.chargement}><div className={styles.spinner}></div><p>Chargement des tentatives...</p></div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <div className={styles.topBarInner}>
          <Link href="/dashboard/formateur" className={styles.retour}><ArrowLeft size={17} /> Dashboard</Link>
          <div className={styles.topBarTitre}>
            <span className={styles.eyebrow}>Espace formateur</span>
            <h1>Suivi des tentatives</h1>
          </div>
          <button type="button" className={styles.boutonActualiser} onClick={recharger} disabled={chargement}><RefreshCw size={16} /> Actualiser</button>
        </div>
        <p className={styles.sousTitre}>Qui fait le quiz en ce moment, qui est hors écran, qui a changé d&apos;onglet.</p>
      </div>

      {erreur && (
        <div className={styles.erreur}><strong>Erreur :</strong> {erreur}<button type="button" onClick={recharger}>Réessayer</button></div>
      )}

      <div className={styles.statistiques}>
        <div className={styles.statCard}><span className={styles.statLabel}>Total</span><strong>{stats.total}</strong></div>
        <div className={styles.statCard}><span className={styles.statLabel}>En cours</span><strong className={styles.statEnCours}>{stats.enCours}</strong></div>
        <div className={styles.statCard}><span className={styles.statLabel}>Hors écran</span><strong>{stats.horsEcran}</strong></div>
        <div className={styles.statCard}><span className={styles.statLabel}>Hors ligne</span><strong>{stats.horsLigne}</strong></div>
        <div className={styles.statCard}><span className={styles.statLabel}>Terminées</span><strong>{stats.terminees}</strong></div>
        <div className={styles.statCard}><span className={styles.statLabel}>Abandonnées</span><strong>{stats.abandonnees}</strong></div>
        <div className={styles.statCard}><span className={styles.statLabel}>Sorties</span><strong>{stats.sorties}</strong></div>
      </div>

      <section className={styles.filtres}>
        <div className={styles.filtreRecherche}>
          <label htmlFor="recherche">Rechercher</label>
          <input id="recherche" type="search" value={recherche} onChange={(e) => setRecherche(e.target.value)} placeholder="Apprenant, quiz, formation..." />
        </div>
        <div className={styles.filtreFormation}>
          <label htmlFor="formation">Formation</label>
          <select id="formation" value={formationSelectionnee} onChange={(e) => setFormationSelectionnee(e.target.value)}>
            <option value="toutes">Toutes les formations</option>
            {formations.map((f) => <option key={f.id} value={f.id}>{f.titre}</option>)}
          </select>
        </div>
        <div className={styles.filtreFormation}>
          <label htmlFor="periode">Période</label>
          <select id="periode" value={periode} onChange={(e) => changerPeriode(e.target.value)}>
            <option value="toutes">Toutes les dates</option>
            <option value="aujourd_hui">Aujourd&apos;hui</option>
            <option value="7_jours">7 derniers jours</option>
            <option value="30_jours">30 derniers jours</option>
            <option value="ce_mois">Ce mois</option>
            <option value="personnalise">Personnalisée</option>
          </select>
        </div>
        <div className={styles.filtreFormation}>
          <label htmlFor="dateDebut">Date début</label>
          <input id="dateDebut" type="date" value={dateDebut} onChange={(e) => { setDateDebut(e.target.value); setPeriode("personnalise"); }} max={dateFin || undefined} />
        </div>
        <div className={styles.filtreFormation}>
          <label htmlFor="dateFin">Date fin</label>
          <input id="dateFin" type="date" value={dateFin} onChange={(e) => { setDateFin(e.target.value); setPeriode("personnalise"); }} min={dateDebut || undefined} />
        </div>
        {(dateDebut || dateFin) && (
          <div className={styles.filtreFormation} style={{ justifyContent: "flex-end" }}>
            <label>&nbsp;</label>
            <button type="button" className={styles.boutonActualiser} onClick={reinitialiserFiltresDate}>Effacer les dates</button>
          </div>
        )}
      </section>

      <nav className={styles.filtresStatut}>
        {[["toutes", "Toutes"], ["en_cours", "En cours"], ["hors_ecran", "Hors écran"], ["hors_ligne", "Hors ligne"], ["terminee", "Terminées"], ["abandonnee", "Abandonnées"], ["avec_sorties", "Avec sorties"]].map(([value, label]) => (
          <button key={value} type="button" className={filtre === value ? styles.filtreActif : styles.filtreBouton} onClick={() => setFiltre(value)}>{label}</button>
        ))}
      </nav>

      <div className={styles.infoActualisation}>
        <span className={styles.pointLive}></span>
        Actualisation automatique toutes les 5 secondes
        {actualisation && <span className={styles.dateActualisation}>Dernière mise à jour : {dateLisible(actualisation)}</span>}
      </div>

      <section className={styles.liste}>
        {filtrees.length === 0 ? (
          <div className={styles.vide}>
            <h3>Aucune tentative trouvée</h3>
            <p>
              {filtre === "en_cours" ? "Personne ne fait le quiz en ce moment."
                : filtre === "hors_ligne" ? "Personne n'est hors ligne en ce moment. Les tentatives terminées ne s'affichent pas ici."
                : "Les tentatives des apprenants apparaîtront ici dès qu'ils commenceront un quiz."}
            </p>
          </div>
        ) : filtrees.map((t) => {
          const id = t.idTentative;
          const statut = statutTentative(t, maintenant);
          const score = obtenirScore(t);
          const resultat = String(t.evaluation?.resultat || t.resultat || "").toLowerCase();
          const reussie = ["reussi", "réussi", "reussie", "réussie"].includes(resultat);
          const cert = t.certificat || {};
          const certStatut = String(cert.statutCertificat || cert.statut || t.statutCertificat || "").toLowerCase();
          const certValide = ["valide", "validé", "validee", "validée"].includes(certStatut);
          const certRefuse = ["refuse", "refusé", "refusee", "refusée", "annulee", "annulée", "annule", "rejete", "rejeté"].includes(certStatut);
          const ouvert = Boolean(detailsOuverts[id]);
          const activites = activitesTriees(t);
          const nbQuestions = obtenirNbQuestions(t);
          const nbReponses = obtenirNbReponses(t);
          const progression = obtenirProgression(t);
          const sorties = Number(t.nbSorties || t.nbSortiesEcran || 0);
          const tempsHorsEcran = Number(t.tempsHorsEcran || 0);
          const analyseData = analysesIA[id];
          const analyse = analyseData?.analyse;
          const analyseMasquee = Boolean(analysesMasquees[id]);
          const [risqueCouleur, risqueFond, risqueTexte] = analyse ? couleurRisque(analyse.niveauRisque) : ["", "", ""];
          return (
            <article className={styles.tentativeCard} key={id}>
              <div className={styles.cardHeader}>
                <div className={styles.identite}>
                  <div className={styles.avatar}>{nomApprenant(t).slice(0, 1).toUpperCase()}</div>
                  <div>
                    <h3>{nomApprenant(t)} {statut === "en_cours" && <span className={styles.dotEnLigne}>En ligne</span>}</h3>
                    <p>{t.apprenant?.email || `ID apprenant : ${t.idApprenant}`}</p>
                  </div>
                </div>
                <span className={`${styles.statut} ${classeStatut(statut)}`}>{statutTexte(statut)}</span>
              </div>

              {statut === "hors_ecran" && (
                <div className={styles.alerteSorties}>
                  <strong>Hors écran / Changement d&apos;onglet</strong>
                  <span>Le dernier événement = sortie. Pas de retour. Sorties : {sorties} · Temps hors écran : {dureeLisible(tempsHorsEcran)}</span>
                </div>
              )}
              {statut === "hors_ligne" && (
                <div className={styles.alerteSorties}>
                  <strong>Hors ligne</strong>
                  <span>Plus de 30 secondes sans activité. Dernière activité : {dateLisible(t.derniereActivite)}</span>
                </div>
              )}

              <div className={styles.infosQuiz}>
                <div><span className={styles.label}>Quiz</span><strong>{t.quiz?.nomQuiz || "Quiz"}</strong></div>
                <div><span className={styles.label}>Formation</span><strong>{t.formation?.titre || "Formation non identifiée"}</strong></div>
                <div><span className={styles.label}>Module</span><strong>{t.moduleInfo?.titreModule || (t.quiz?.typeQuiz === "final" ? "Quiz final" : "Non précisé")}</strong></div>
                <div><span className={styles.label}>Début</span><strong>{dateLisible(t.dateTentative)}</strong></div>
              </div>

              <div className={styles.progressionSection}>
                <div className={styles.progressionEntete}><span>Progression des réponses</span><strong>{nbReponses} / {nbQuestions}</strong></div>
                <div className={styles.progressionBarre}><div className={styles.progressionValeur} style={{ width: `${progression}%` }}></div></div>
                <span className={styles.progressionPourcentage}>{progression} %</span>
              </div>

              <div className={styles.resume}>
                <div className={styles.resumeItem}><span>Sorties</span><strong>{sorties}</strong></div>
                <div className={styles.resumeItem}><span>Temps hors écran</span><strong>{dureeLisible(tempsHorsEcran)}</strong></div>
                <div className={styles.resumeItem}><span>Score</span><strong>{score !== null ? `${score} %` : "En attente"}</strong></div>
                <div className={styles.resumeItem}><span>Résultat</span><strong>{reussie ? "Réussi" : resultat === "echoue" || resultat === "échoué" ? "Échoué" : "En attente"}</strong></div>
              </div>

              {/* ✅ Analyse IA + bouton Masquer / Afficher */}
              <div style={S.boite}>
                <div style={S.entete}>
                  <span style={S.titre}><Sparkles size={16} /> Analyse IA de la tentative</span>
                  {analyse && !analyseMasquee && <span style={S.badge(risqueCouleur, risqueFond)}>{risqueTexte} · {analyse.scoreRisque}/100</span>}
                  <div style={S.actions}>
                    {analyse && (
                      <button
                        type="button"
                        style={S.boutonMasquer}
                        onClick={() => toggleAnalyseIA(id)}
                        aria-expanded={!analyseMasquee}
                        title={analyseMasquee ? "Afficher l'analyse IA" : "Masquer l'analyse IA"}
                      >
                        {analyseMasquee ? <Eye size={15} /> : <EyeOff size={15} />}
                        {analyseMasquee ? "Afficher" : "Masquer"}
                      </button>
                    )}
                    <button
                      type="button"
                      style={{ ...S.bouton, ...(analysesEnCours[id] ? S.boutonDesactive : {}) }}
                      onClick={() => analyserIA(t, Boolean(analyse))}
                      disabled={Boolean(analysesEnCours[id])}
                    >
                      <Sparkles size={15} />
                      {analysesEnCours[id] ? "Analyse en cours..." : analyse ? "Ré-analyser" : "Analyser IA"}
                    </button>
                  </div>
                </div>

                {erreursAnalyse[id] && <p style={S.erreur}>{erreursAnalyse[id]}</p>}

                {analyse && analyseMasquee && (
                  <p style={S.texteMasque}>Analyse IA masquée. Clique sur « Afficher » pour la revoir.</p>
                )}

                {analyse && !analyseMasquee && (
                  <>
                    <p style={S.texte}>{analyse.resume}</p>
                    <p style={{ ...S.texte, fontWeight: 700 }}>{texteRecommandation(analyse.recommandation)}</p>
                    {analyse.justification && <p style={S.texte}>{analyse.justification}</p>}
                    {analyse.integrite && (<><div style={S.label}>Intégrité / surveillance</div><p style={S.texte}>{analyse.integrite}</p></>)}
                    {analyse.pointsForts?.length > 0 && (
                      <><div style={S.label}>Points forts</div>
                      <ul style={S.liste}>{analyse.pointsForts.map((p, i) => <li key={i}>{p}</li>)}</ul></>
                    )}
                    {analyse.pointsFaibles?.length > 0 && (
                      <><div style={S.label}>Points faibles / notions à retravailler</div>
                      <ul style={S.liste}>{analyse.pointsFaibles.map((p, i) => <li key={i}>{p}</li>)}</ul></>
                    )}
                    {analyse.actionsFormateur?.length > 0 && (
                      <><div style={S.label}>Actions conseillées</div>
                      <ul style={S.liste}>{analyse.actionsFormateur.map((p, i) => <li key={i}>{p}</li>)}</ul></>
                    )}
                    <p style={S.source}>{analyseData.source || "Learning Pro AI"}{analyseData.sourceIA ? ` · ${analyseData.sourceIA}` : ""}{analyseData.cache ? " · depuis le cache, clique Ré-analyser pour refaire" : ""} — l&apos;IA recommande, c&apos;est toi qui décides.</p>
                  </>
                )}
              </div>

              {statut === "terminee" && reussie && (
                <div className={styles.validationCertificat}>
                  <div className={styles.validationEntete}>
                    <div><strong>Validation du certificat</strong><p>L&apos;apprenant a réussi.{score !== null ? ` Score : ${score} %.` : ""}</p></div>
                    {certValide && <span className={styles.certificatValide}>Certificat validé</span>}
                    {certRefuse && <span className={styles.certificatRefuse}>Certificat refusé</span>}
                    {!certValide && !certRefuse && <span className={styles.certificatAttente}>En attente de validation</span>}
                  </div>
                  {!certValide && !certRefuse && (
                    <div className={styles.actionsCertificat}>
                      <button type="button" className={styles.boutonValiderCertificat} onClick={() => validerCertificat(t, "valider")} disabled={Boolean(validationsEnCours[id])}>{validationsEnCours[id] ? "Traitement..." : <><Check size={16} /> Valider le certificat</>}</button>
                      <button type="button" className={styles.boutonRefuserCertificat} onClick={() => validerCertificat(t, "refuser")} disabled={Boolean(validationsEnCours[id])}>Refuser</button>
                    </div>
                  )}
                  {messagesValidation[id] && <p className={styles.messageValidation}>{messagesValidation[id]}</p>}
                </div>
              )}

              {sorties > 0 && (
                <div className={styles.alerteSorties}>
                  <strong>{sorties} sortie(s) enregistrée(s)</strong>
                  <span>Les changements d&apos;onglet ou de fenêtre figurent dans l&apos;historique.</span>
                </div>
              )}

              <button type="button" className={styles.boutonDetails} onClick={() => toggleDetails(id)} aria-expanded={ouvert}>{ouvert ? <>Masquer les activités <ChevronUp size={16} /></> : <>Voir les activités <ChevronDown size={16} /></>}</button>

              {ouvert && (
                <div className={styles.details}>
                  <h4>Historique des activités</h4>
                  {activites.length === 0 ? (
                    <p className={styles.aucuneActivite}>Aucune activité de surveillance enregistrée.</p>
                  ) : (
                    <div className={styles.timeline}>
                      {activites.map((a, i) => (
                        <div className={styles.activite} key={a.idActivite || i}>
                          <div className={a.type === "retour" ? styles.pointRetour : styles.pointSortie}></div>
                          <div className={styles.activiteContenu}>
                            <strong>{typeActiviteTexte(a.type)}</strong>
                            <span>{dateLisible(a.dateActivite)}</span>
                            {a.dureeSecondes != null && <span>Durée : {dureeLisible(a.dureeSecondes)}</span>}
                          </div>
                        </div>
                  ))}
                    </div>
                  )}
                  <div className={styles.detailsInformations}>
                    <p><strong>ID tentative :</strong> {id}</p>
                    <p><strong>ID quiz :</strong> {t.codeQuiz}</p>
                    <p><strong>Dernière activité :</strong> {dateLisible(t.derniereActivite)}</p>
                    <p><strong>Statut en base :</strong> {t.statut || "Non précisé"}</p>
                    <p><strong>Statut live :</strong> {t.statutLive || "Non précisé"}</p>
                    <p><strong>État interprété :</strong> {statutTexte(statut)}</p>
                    <p><strong>Surveillance :</strong> {t.statutSurveillance || "normal"}</p>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>

      <nav className={styles.bottomBar}>
        <Link href="/dashboard/formateur" className={styles.bottomLink} title="Dashboard"><LayoutDashboard size={18} /><span>Dashboard</span></Link>
        <Link href="/dashboard/formateur/formations" className={styles.bottomLink} title="Formations"><BookOpen size={18} /><span>Formations</span></Link>
        <Link href="/dashboard/formateur/modules" className={styles.bottomLink} title="Modules"><Layers size={18} /><span>Modules</span></Link>
        <Link href="/dashboard/formateur/tentatives" className={`${styles.bottomLink} ${styles.bottomLinkActif}`} title="Tentatives"><Clock size={18} /><span>Tentatives</span></Link>
        <Link href="/dashboard/formateur/quiz" className={styles.bottomLink} title="Quiz"><FileText size={18} /><span>Quiz</span></Link>
        <Link href="/dashboard/formateur/evaluations" className={styles.bottomLink} title="Évaluations"><ClipboardCheck size={18} /><span>Évaluations</span></Link>
        <Link href="/dashboard/formateur/certificats" className={styles.bottomLink} title="Certificats"><Trophy size={18} /><span>Certificats</span></Link>
        <Link href="/dashboard/formateur/profil" className={styles.bottomLink} title="Profil"><User size={18} /><span>Profil</span></Link>
      </nav>
    </div>
  );
}