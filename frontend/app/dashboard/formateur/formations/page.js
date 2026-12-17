"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Award, BookOpen, CalendarCheck, CalendarDays, CheckCircle2, ChevronRight, Eye, EyeOff, FileCheck, FilePlus2, GraduationCap, Layers, LayoutDashboard, Lightbulb, Pencil, Plus, RefreshCw, Search, Send, ShieldAlert, Trash2, Users, X } from "lucide-react";
import styles from "./formation.module.css";
import { obtenirApiFormateur } from "@/lib/api";
const API = obtenirApiFormateur();
const INITIAL_FORM = { titre: "", description: "", dateDebut: "", dateFin: "" };

function getToken() {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token") || sessionStorage.getItem("token");
}
function getFormations(data) {
  if (Array.isArray(data)) return data;
  return data?.formations || [];
}
function formatDate(date) {
  if (!date) return "Non définie";
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "Non définie";
  return value.toLocaleDateString("fr-FR");
}
function getToday() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
}
function estActif(formation) {
  if (!formation) return false;
  const v = formation.actif;
  if (v === false || v === 0 || v === "0" || v === "false") return false;
  return formation.statut !== "inactif" && formation.etat !== "desactive";
}
function estPublie(formation) {
  if (!formation) return false;
  const v = formation.publie;
  return v === true || v === 1 || v === "1" || v === "true";
}
function getNombreApprenants(formation) {
  const valeur = formation.nombreApprenants ?? formation.nombreInscrits ?? formation.totalApprenants ?? formation.totalInscrits ?? formation.nbApprenants ?? formation.nbInscrits ?? formation.countApprenants ?? formation.inscriptionsCount;
  if (valeur !== undefined && valeur !== null && !Number.isNaN(Number(valeur))) return Number(valeur);
  if (Array.isArray(formation.apprenants)) return formation.apprenants.length;
  if (Array.isArray(formation.inscriptions)) return formation.inscriptions.length;
  if (Array.isArray(formation.suivis)) return formation.suivis.length;
  return formation._nbApprenants ?? 0;
}
function getQuizFinal(formation) {
  if (formation._quizFinal && typeof formation._quizFinal === "object") return formation._quizFinal;
  if (formation.quizFinal && typeof formation.quizFinal === "object") return formation.quizFinal;
  if (formation.quizFinal === true || formation.hasQuizFinal === true || formation.aQuizFinal === true) return { codeQuiz: formation.codeQuizFinal || null, _existe: true };
  if (formation.quizFinalCount > 0 || formation.nbQuizFinal > 0) return { codeQuiz: formation.codeQuizFinal || null, _existe: true };
  if (Array.isArray(formation.quizzesFinaux) && formation.quizzesFinaux.length > 0) return formation.quizzesFinaux[0];
  if (Array.isArray(formation.quizzes) && formation.quizzes.length > 0) return formation.quizzes.find((q) => q.typeQuiz === "final") || null;
  return null;
}
async function fetchFormations() {
  const token = getToken();
  if (!token) throw new Error("Session expirée. Veuillez vous reconnecter.");
  const res = await fetch(`${API}/formations`, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, cache: "no-store" });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Erreur HTTP ${res.status}`);
  return getFormations(data);
}
async function enrichirAvecInscriptions(formations) {
  const token = getToken();
  if (!token) return formations;
  const manque = formations.some((f) => (f.nombreApprenants ?? f.nombreInscrits ?? f.totalApprenants) === undefined || (f.nombreApprenants ?? f.nombreInscrits ?? f.totalApprenants) === null);
  if (!manque) return formations;
  try {
    const res = await fetch(`${API}/inscriptions`, { headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, cache: "no-store" });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const liste = Array.isArray(data) ? data : data.inscriptions || data.suivis || [];
      if (Array.isArray(liste)) {
        const parFormation = {};
        liste.forEach((ins) => { const id = ins.numFormation ?? ins.formation?.numFormation; if (id != null) parFormation[Number(id)] = (parFormation[Number(id)] || 0) + 1; });
        return formations.map((f) => ({ ...f, _nbApprenants: parFormation[Number(f.numFormation)] ?? 0 }));
      }
    }
  } catch {}
  return formations.map((f) => ({ ...f, _nbApprenants: 0 }));
}
function extraireListeQuiz(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.quiz)) return data.quiz;
  if (Array.isArray(data?.quizzes)) return data.quizzes;
  if (Array.isArray(data?.quizFinal)) return data.quizFinal;
  if (data?.quiz && typeof data.quiz === "object") return [data.quiz];
  return [];
}
async function enrichirAvecQuizFinal(formations) {
  const token = getToken();
  if (!token || !formations.length) return formations;
  const dejaFourni = formations.every((f) => getQuizFinal(f));
  if (dejaFourni) return formations;
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  let tousQuiz = [];
  const endpointsListe = ["/quiz", "/quizzes", "/quiz/final", "/quiz/finaux"];
  for (const url of endpointsListe) {
    try {
      const res = await fetch(`${API}${url}`, { headers, cache: "no-store" });
      if (!res.ok) continue;
      const data = await res.json().catch(() => ({}));
      const liste = extraireListeQuiz(data);
      if (liste.length > 0) { tousQuiz = liste; break; }
    } catch {}
  }
  if (tousQuiz.length === 0) {
    const parFormation = {};
    await Promise.all(formations.map(async (f) => {
      const urls = [`/formations/${f.numFormation}/quiz-final`, `/formations/${f.numFormation}/quiz`, `/quiz/final?numFormation=${f.numFormation}`, `/quiz?numFormation=${f.numFormation}&typeQuiz=final`];
      for (const url of urls) {
        try {
          const res = await fetch(`${API}${url}`, { headers, cache: "no-store" });
          if (!res.ok) continue;
          const data = await res.json().catch(() => ({}));
          const liste = extraireListeQuiz(data);
          if (liste.length > 0) { parFormation[Number(f.numFormation)] = liste[0]; break; }
          if (data?.existe === true || data?.hasQuizFinal === true || data?.aQuizFinal === true) {
            parFormation[Number(f.numFormation)] = { codeQuiz: data.codeQuiz || data.codeQuizFinal || null, _existe: true };
            break;
          }
        } catch {}
      }
    }));
    if (Object.keys(parFormation).length > 0) {
      return formations.map((f) => ({ ...f, _quizFinal: parFormation[Number(f.numFormation)] || null }));
    }
    return formations;
  }
  const quizFinalParFormation = {};
  tousQuiz.forEach((q) => {
    const num = q.numFormation ?? q.formation?.numFormation ?? q.numformation;
    const type = String(q.typeQuiz || q.type || "").toLowerCase();
    const estFinal = type === "final" || q.estFinal === true || /final|certificat|evaluation finale/i.test(q.nomQuiz || "");
    if (num != null && estFinal && !quizFinalParFormation[Number(num)]) quizFinalParFormation[Number(num)] = q;
  });
  return formations.map((f) => ({ ...f, _quizFinal: quizFinalParFormation[Number(f.numFormation)] || null }));
}

export default function FormationsPage() {
  const [formations, setFormations] = useState([]);
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("toutes");
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [modal, setModal] = useState(false);
  const [formationModifiee, setFormationModifiee] = useState(null);
  const [formulaire, setFormulaire] = useState(INITIAL_FORM);
  const [enregistrement, setEnregistrement] = useState(false);
  const [suppression, setSuppression] = useState(null);
  const [publication, setPublication] = useState(null);

  const requete = useCallback(async (url, options = {}) => {
    const token = getToken();
    if (!token) throw new Error("Session expirée. Veuillez vous reconnecter.");
    const res = await fetch(`${API}${url}`, { ...options, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...options.headers }, cache: "no-store" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || `Erreur HTTP ${res.status}`);
    return data;
  }, []);

  const chargerFormations = useCallback(async () => {
    setChargement(true);
    try {
      const resultat = await fetchFormations();
      const avecInscriptions = await enrichirAvecInscriptions(resultat);
      const enrichies = await enrichirAvecQuizFinal(avecInscriptions);
      setFormations(enrichies); setErreur("");
    } catch (e) { setErreur(e.message); } finally { setChargement(false); }
  }, []);

  useEffect(() => {
    let actif = true;
    (async () => {
      try {
        const resultat = await fetchFormations();
        const avecInscriptions = await enrichirAvecInscriptions(resultat);
        const enrichies = await enrichirAvecQuizFinal(avecInscriptions);
        if (actif) { setFormations(enrichies); setErreur(""); }
      } catch (e) { if (actif) setErreur(e.message); } finally { if (actif) setChargement(false); }
    })();
    return () => { actif = false; };
  }, []);

  const nombreLecons = useCallback((formation) => {
    if (Array.isArray(formation.modules)) return formation.modules.length;
    return Number(formation.nombreModules || 0);
  }, []);

  const formationsFiltrees = useMemo(() => {
    const terme = recherche.trim().toLowerCase();
    return formations.filter((f) => {
      const okRecherche = !terme || f.titre?.toLowerCase().includes(terme) || f.description?.toLowerCase().includes(terme);
      const nb = nombreLecons(f);
      const okFiltre = filtre === "toutes" || (filtre === "avecLecons" && nb > 0) || (filtre === "sansLecons" && nb === 0) || (filtre === "publiees" && estPublie(f)) || (filtre === "brouillons" && !estPublie(f));
      return okRecherche && okFiltre;
    });
  }, [formations, recherche, filtre, nombreLecons]);

  const formationsDesactivees = useMemo(() => formations.filter((f) => !estActif(f)), [formations]);
  const totalLecons = formations.reduce((t, f) => t + nombreLecons(f), 0);
  const totalInscriptions = formations.reduce((t, f) => t + (getNombreApprenants(f) || 0), 0);

  const ouvrirCreation = () => { setFormationModifiee(null); setFormulaire({ ...INITIAL_FORM, dateDebut: getToday() }); setErreur(""); setMessage(""); setModal(true); };
  const ouvrirModification = (formation) => {
    if (!estActif(formation)) {
      setErreur(`La formation "${formation.titre}" a été désactivée par l'administrateur. Vous ne pouvez pas la modifier.`);
      return;
    }
    setFormationModifiee(formation);
    setFormulaire({ titre: formation.titre || "", description: formation.description || "", dateDebut: formation.dateDebut ? String(formation.dateDebut).slice(0, 10) : "", dateFin: formation.dateFin ? String(formation.dateFin).slice(0, 10) : "" });
    setErreur(""); setModal(true);
  };
  const fermerModal = () => { if (enregistrement) return; setModal(false); setFormationModifiee(null); setFormulaire(INITIAL_FORM); setErreur(""); };
  const modifierChamp = (e) => { const { name, value } = e.target; setFormulaire((a) => ({ ...a, [name]: value })); };

  const enregistrerFormation = async (e) => {
    e.preventDefault();
    if (formationModifiee && !estActif(formationModifiee)) {
      setErreur(`La formation "${formationModifiee.titre}" a été désactivée par l'administrateur. Vous ne pouvez pas la modifier.`);
      return;
    }
    if (!formulaire.titre.trim()) { setErreur("Le nom de la formation est obligatoire."); return; }
    if (!formulaire.dateDebut) { setErreur("La date de début est obligatoire."); return; }
    if (formulaire.dateFin && formulaire.dateFin < formulaire.dateDebut) { setErreur("La date de fin doit être postérieure à la date de début."); return; }
    setEnregistrement(true); setErreur("");
    const donnees = formationModifiee
      ? { titre: formulaire.titre.trim(), description: formulaire.description.trim() || null, dateDebut: formulaire.dateDebut, dateFin: formulaire.dateFin || null }
      : { titre: formulaire.titre.trim(), description: formulaire.description.trim() || null, dateDebut: formulaire.dateDebut, dateFin: formulaire.dateFin || null, publie: false, actif: true };
    try {
      const data = formationModifiee ? await requete(`/formations/${formationModifiee.numFormation}`, { method: "PUT", body: JSON.stringify(donnees) }) : await requete("/formations", { method: "POST", body: JSON.stringify(donnees) });
      setMessage(data.message || "Formation enregistrée avec succès."); setModal(false); await chargerFormations();
    } catch (err) { setErreur(err.message); } finally { setEnregistrement(false); }
  };

  const supprimerFormation = async (formation) => {
    if (!estActif(formation)) {
      setErreur(`La formation "${formation.titre}" a été désactivée par l'administrateur. Vous ne pouvez pas la supprimer.`);
      return;
    }
    if (!window.confirm(`Voulez-vous vraiment supprimer "${formation.titre}" ?`)) return;
    setSuppression(formation.numFormation); setErreur(""); setMessage("");
    try {
      const data = await requete(`/formations/${formation.numFormation}`, { method: "DELETE" });
      setMessage(data.message || "Formation supprimée avec succès."); await chargerFormations();
    } catch (err) { setErreur(err.message); } finally { setSuppression(null); }
  };

  const basculerPublier = async (formation) => {
    if (!estActif(formation)) {
      setErreur(`La formation "${formation.titre}" a été désactivée par l'administrateur. Vous ne pouvez pas la publier.`);
      return;
    }
    if (!estPublie(formation) && nombreLecons(formation) === 0) {
      setErreur(`Ajoute au moins 1 module à "${formation.titre}" avant de publier.`);
      return;
    }
    if (!window.confirm(estPublie(formation) ? `Mettre "${formation.titre}" en brouillon ? Elle ne sera plus visible pour les apprenants.` : `Publier "${formation.titre}" ? Elle deviendra visible pour les apprenants.`)) return;
    setPublication(formation.numFormation); setErreur(""); setMessage("");
    try {
      const data = await requete(`/formations/${formation.numFormation}/publier`, { method: "PATCH" });
      setMessage(data.message || "Statut de publication mis à jour."); await chargerFormations();
    } catch (err) { setErreur(err.message); } finally { setPublication(null); }
  };

  const lienQuizFinal = (formation) => {
    const quiz = getQuizFinal(formation);
    if (quiz?.codeQuiz) return `/dashboard/formateur/quiz/modifier?codeQuiz=${quiz.codeQuiz}&typeQuiz=final&numFormation=${formation.numFormation}`;
    return `/dashboard/formateur/quiz/creer?numFormation=${formation.numFormation}&typeQuiz=final`;
  };

  const stats = [
    { label: "Formations", valeur: formations.length, Icone: BookOpen },
    { label: "Apprenants inscrits", valeur: totalInscriptions, Icone: Users },
    { label: "Modules", valeur: totalLecons, Icone: Layers },
    { label: "Avec quiz final", valeur: formations.filter((f) => getQuizFinal(f)).length, Icone: FileCheck },
  ];
  const onglets = [["toutes", "Toutes"], ["publiees", "Publiées"], ["brouillons", "Brouillons"], ["avecLecons", "Avec modules"], ["sansLecons", "Sans modules"]];
  const liens = [["", "Dashboard", LayoutDashboard], ["/formations", "Formations", BookOpen], ["/modules", "Modules", Layers], ["/quiz", "Quiz", FileCheck], ["/tentatives", "Suivi", Eye], ["/certificats", "Certificats", Award]];

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <Link href="/dashboard/formateur" className={styles.backLink}><ArrowLeft size={16} /> Dashboard</Link>
        <span className={styles.topTitle}>Mes formations</span>
        <button type="button" className={styles.topAdd} onClick={ouvrirCreation} aria-label="Créer une formation"><Plus size={18} /></button>
      </header>

      <section className={styles.hero}>
        <div className={styles.heroTop}>
          <div><h1>Mes formations</h1><p>Gérez vos formations, suivez les inscriptions et préparez les évaluations finales.</p></div>
          <button type="button" className={styles.addButton} onClick={ouvrirCreation}><Plus size={18} /> Créer une formation</button>
        </div>
        <div className={styles.heroStats}>
          {stats.map(({ label, valeur, Icone }) => (
            <div key={label}><Icone size={22} /><strong>{valeur}</strong><span>{label}</span></div>
          ))}
        </div>
      </section>

      {formationsDesactivees.length > 0 && (
        <div className={styles.error}>
          <strong><ShieldAlert size={16} /> Formation désactivée par l&apos;administrateur :</strong>
          {formationsDesactivees.map((f) => (
            <div key={f.numFormation}>• Votre formation &quot;{f.titre}&quot; a été désactivée. Vous ne pouvez plus la modifier, la supprimer ou gérer son quiz final tant que l&apos;administrateur ne la réactive pas.</div>
          ))}
          <button type="button" onClick={() => chargerFormations()}><RefreshCw size={16} /> Actualiser</button>
        </div>
      )}
      {message && <div className={styles.success}><CheckCircle2 size={18} />{message}<button type="button" onClick={() => setMessage("")}><X size={16} /></button></div>}
      {erreur && !modal && <div className={styles.error}>{erreur}<button type="button" onClick={() => setErreur("")}><X size={16} /></button></div>}

      <section className={styles.content}>
        <div className={styles.toolbar}>
          <div className={styles.searchBox}><Search size={18} /><input type="search" placeholder="Rechercher une formation..." value={recherche} onChange={(e) => setRecherche(e.target.value)} /></div>
          <button type="button" className={styles.refreshButton} onClick={chargerFormations} disabled={chargement}><RefreshCw size={16} /> Actualiser</button>
        </div>
        <div className={styles.tabs}>
          {onglets.map(([cle, nom]) => (
            <button type="button" key={cle} className={filtre === cle ? styles.tabActive : ""} onClick={() => setFiltre(cle)}>{nom}</button>
          ))}
        </div>

        {chargement ? (
          <div className={styles.loading}><div className={styles.spinner}></div><p>Chargement des formations...</p></div>
        ) : formationsFiltrees.length === 0 ? (
          <div className={styles.empty}>
            <div className={styles.emptyIcon}><BookOpen size={40} /></div>
            <h3>{recherche || filtre !== "toutes" ? "Aucun résultat trouvé" : "Aucune formation pour le moment"}</h3>
            <p>{recherche || filtre !== "toutes" ? "Essayez de modifier votre recherche ou votre filtre." : "Commencez par créer votre première formation."}</p>
            {!recherche && filtre === "toutes" && <button type="button" onClick={ouvrirCreation} className={styles.addButton}><Plus size={18} /> Créer ma première formation</button>}
          </div>
        ) : (
          <div className={styles.grid}>
            {formationsFiltrees.map((formation, index) => {
              const inscrits = getNombreApprenants(formation);
              const quizFinal = getQuizFinal(formation);
              const actif = estActif(formation);
              const publie = estPublie(formation);
              return (
                <article className={styles.formationCard} key={formation.numFormation} style={{ "--i": index }}>
                  <div className={styles.cardBanner}>
                    <span className={styles.cardIcon}><GraduationCap size={24} /></span>
                    <span className={styles.cardBadge}>{actif ? (publie ? "Publiée" : "Brouillon") : "Désactivée"}</span>
                    <span className={styles.followersBadge}><Users size={14} /> {inscrits} inscrit{inscrits > 1 ? "s" : ""}</span>
                  </div>
                  <div className={styles.cardBody}>
                    <h3>{formation.titre}</h3>
                    {!actif && <div className={styles.error}><ShieldAlert size={16} /> Désactivée par l&apos;administrateur : modification, suppression et quiz final bloqués.</div>}
                    <p className={styles.description}>{formation.description || "Aucune description disponible."}</p>
                    <div className={styles.cardDetails}>
                      <div><Layers size={16} /> {nombreLecons(formation)} modules</div>
                      <div><CalendarDays size={16} /> Début : {formatDate(formation.dateDebut)}</div>
                      <div><CalendarCheck size={16} /> Fin : {formatDate(formation.dateFin)}</div>
                    </div>
                    <div className={styles.finalQuiz}>
                      <div className={styles.finalQuizInfo}><span className={styles.quizIcon}>{quizFinal ? <CheckCircle2 size={20} /> : <FilePlus2 size={20} />}</span><div><strong>Évaluation finale</strong><span>{quizFinal ? "Un quiz final est déjà associé." : "Aucun quiz final créé."}</span></div></div>
                      {actif ? (
                        <Link href={lienQuizFinal(formation)} className={styles.quizButton}>{quizFinal ? "Modifier le quiz final" : "Créer le quiz final"}<ChevronRight size={15} /></Link>
                      ) : (
                        <span className={styles.quizButton}><ShieldAlert size={16} /> Quiz final bloqué</span>
                      )}
                    </div>
                    <div className={styles.cardActions}>
                      <button type="button" className={styles.publishButton} onClick={() => basculerPublier(formation)} disabled={!actif || publication === formation.numFormation}>{publie ? <EyeOff size={16} /> : <Send size={16} />}{publication === formation.numFormation ? "..." : publie ? "Dépublier" : "Publier"}</button>
                      <button type="button" className={styles.editButton} onClick={() => ouvrirModification(formation)} disabled={!actif}><Pencil size={16} /> Modifier</button>
                      <button type="button" className={styles.deleteButton} onClick={() => supprimerFormation(formation)} disabled={!actif || suppression === formation.numFormation}><Trash2 size={16} />{suppression === formation.numFormation ? "Suppression..." : "Supprimer"}</button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <nav className={styles.bottomNav}>
        {liens.map(([chemin, nom, Icone]) => (
          <Link key={nom} href={`/dashboard/formateur${chemin}`} className={chemin === "/formations" ? styles.navActive : ""}><Icone size={20} /><small>{nom}</small></Link>
        ))}
      </nav>

      {modal && (
        <div className={styles.modalOverlay} onMouseDown={(e) => { if (e.target === e.currentTarget) fermerModal(); }}>
          <section className={styles.modal} role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className={styles.modalHeader}>
              <div><h2 id="modal-title">{formationModifiee ? "Modifier la formation" : "Créer une formation"}</h2><p>Renseignez les informations de votre formation.</p></div>
              <button type="button" className={styles.closeButton} onClick={fermerModal} disabled={enregistrement}><X size={18} /></button>
            </div>
            {erreur && <div className={styles.error}>{erreur}</div>}
            <form onSubmit={enregistrerFormation} className={styles.form}>
              <div className={styles.field}><label htmlFor="titre">Nom de la formation *</label><input id="titre" name="titre" type="text" placeholder="Exemple : Apprendre Python" value={formulaire.titre} onChange={modifierChamp} maxLength={150} required /></div>
              <div className={styles.field}><label htmlFor="description">Description de la formation</label><textarea id="description" name="description" placeholder="Décrivez les objectifs et le contenu..." value={formulaire.description} onChange={modifierChamp} maxLength={255} rows={4} /><small>{formulaire.description.length}/255 caractères</small></div>
              <div className={styles.dateFields}>
                <div className={styles.field}><label htmlFor="dateDebut">Date de début *</label><input id="dateDebut" name="dateDebut" type="date" value={formulaire.dateDebut} onChange={modifierChamp} required /></div>
                <div className={styles.field}><label htmlFor="dateFin">Date de fin</label><input id="dateFin" name="dateFin" type="date" value={formulaire.dateFin} onChange={modifierChamp} min={formulaire.dateDebut || undefined} /></div>
              </div>
              <div className={styles.formInfo}><Lightbulb size={18} /><p>Après la création, vous pourrez organiser les modules, ajouter les leçons et préparer le quiz final.</p></div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelButton} onClick={fermerModal} disabled={enregistrement}>Annuler</button>
                <button type="submit" className={styles.submitButton} disabled={enregistrement}>{enregistrement ? "Enregistrement..." : formationModifiee ? "Enregistrer les modifications" : "Créer la formation"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}