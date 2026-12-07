"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./modifier.module.css";

import { obtenirApiFormateur } from "@/lib/api";
const API = obtenirApiFormateur();

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("token") || sessionStorage.getItem("token") || "";
}

const NOUVEAU_BLOC = () => ({
  type: "texte",
  titre: "",
  texte: "",
  code: "",
  langage: "javascript",
  consigne: "",
  codeAvant: "",
  codeApres: "",
  options: ["print", "send"],
  bonneReponse: "print",
  points: [""],
  prochaineLecon: "",
});

const NOUVELLE_QUESTION = () => ({
  question: "",
  options: ["", "", "", ""],
  bonneReponse: 0,
});

function normaliserBloc(b) {
  if (!b || typeof b !== "object") return NOUVEAU_BLOC();
  const typeRaw = String(b.type || "").toLowerCase();
  return {
    type: ["texte", "code", "exercice", "resume"].includes(typeRaw) ? typeRaw : "texte",
    titre: typeof b.titre === "string" ? b.titre : "",
    texte: typeof b.texte === "string" ? b.texte : "",
    code: typeof b.code === "string" ? b.code : "",
    langage: typeof b.langage === "string" ? b.langage : "javascript",
    consigne: typeof b.consigne === "string" ? b.consigne : "",
    codeAvant: typeof b.codeAvant === "string" ? b.codeAvant : "",
    codeApres: typeof b.codeApres === "string" ? b.codeApres : "",
    options: Array.isArray(b.options) && b.options.length ? b.options.map((o) => String(o ?? "")) : ["print", "send"],
    bonneReponse: typeof b.bonneReponse === "string" ? b.bonneReponse : "",
    points: Array.isArray(b.points) && b.points.length ? b.points.map((p) => String(p ?? "")) : [""],
    prochaineLecon: typeof b.prochaineLecon === "string" ? b.prochaineLecon : "",
  };
}

function normaliserQuestion(q) {
  if (!q || typeof q !== "object") return NOUVELLE_QUESTION();
  const options = Array.isArray(q.options) ? [...q.options, "", "", "", ""].slice(0, 4) : ["", "", "", ""];
  return {
    question: typeof q.question === "string" ? q.question : "",
    options: options.map((o) => String(o ?? "")),
    bonneReponse: Number.isInteger(Number(q.bonneReponse)) ? Number(q.bonneReponse) : 0,
  };
}

function lireContenu(contenu) {
  if (!contenu) return { type: "video", url: "", blocs: [NOUVEAU_BLOC()], quizFin: [NOUVELLE_QUESTION()], texte: "" };

  let data = contenu;
  if (typeof data === "string") {
    try { data = JSON.parse(data); } catch { return { type: "url", url: "", blocs: [NOUVEAU_BLOC()], quizFin: [NOUVELLE_QUESTION()], texte: "" }; }
  }
  if (Array.isArray(data)) return { type: "url", url: "", blocs: [NOUVEAU_BLOC()], quizFin: [NOUVELLE_QUESTION()], texte: "" };
  if (!data || typeof data !== "object") return { type: "video", url: "", blocs: [NOUVEAU_BLOC()], quizFin: [NOUVELLE_QUESTION()], texte: "" };

  const typeRaw = String(data.type || "").toLowerCase();

  if (["texte", "code", "exercice", "resume"].includes(typeRaw)) {
    let blocs = Array.isArray(data.blocs) && data.blocs.length ? data.blocs.map(normaliserBloc) : null;
    if (!blocs) {
      blocs = [normaliserBloc({ type: typeRaw, titre: data.titre || "", texte: data.texte || "", code: data.code || "", langage: data.langage || "javascript", consigne: data.consigne || "" })];
    }
    let quizFin = Array.isArray(data.quizFin) && data.quizFin.length ? data.quizFin.map(normaliserQuestion) : [NOUVELLE_QUESTION()];
    return { type: "texte", url: "", blocs, quizFin, texte: data.texte || "" };
  }

  const type = ["video", "pdf", "url"].includes(typeRaw) ? typeRaw : "video";
  return { type, url: typeof data.url === "string" ? data.url : "", blocs: [NOUVEAU_BLOC()], quizFin: [NOUVELLE_QUESTION()], texte: "" };
}

function FormulaireModification() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");

  const [formations, setFormations] = useState([]);
  const [modulesExistants, setModulesExistants] = useState([]);
  const [moduleOriginal, setModuleOriginal] = useState(null);

  const [chargement, setChargement] = useState(true);
  const [chargementModules, setChargementModules] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");

  const [form, setForm] = useState({
    titreModule: "",
    descriptionModule: "",
    ordre: "1",
    numFormation: "",
    typeContenu: "video",
    urlContenu: ""
  });

  const [blocs, setBlocs] = useState([NOUVEAU_BLOC()]);
  const [quizFin, setQuizFin] = useState([NOUVELLE_QUESTION()]);
  const isTexte = form.typeContenu === "texte";

  const formationSelectionnee = formations.find(
    (formation) => String(formation.numFormation) === String(form.numFormation)
  );

  useEffect(() => {
    const controller = new AbortController();
    let actif = true;

    async function chargerDonnees() {
      try {
        setChargement(true);
        setErreur("");
        const token = getToken();
        if (!token) throw new Error("Session expirée. Veuillez vous reconnecter.");
        if (!id) throw new Error("Identifiant du module introuvable.");
        const headers = { Authorization: `Bearer ${token}` };
        const [reponseFormations, reponseModule] = await Promise.all([
          fetch(`${API}/formations`, { headers, cache: "no-store", signal: controller.signal }),
          fetch(`${API}/modules/${id}`, { headers, cache: "no-store", signal: controller.signal })
        ]);
        const [dataFormations, dataModule] = await Promise.all([
          reponseFormations.json().catch(() => ({})),
          reponseModule.json().catch(() => ({}))
        ]);
        if (!reponseFormations.ok) throw new Error(dataFormations.message || "Impossible de charger les formations.");
        if (!reponseModule.ok) throw new Error(dataModule.message || "Impossible de charger ce module.");
        const listeFormations = Array.isArray(dataFormations) ? dataFormations : Array.isArray(dataFormations.formations) ? dataFormations.formations : [];
        const moduleData = dataModule.module || dataModule;
        if (!moduleData || !moduleData.codeModule) throw new Error("Module introuvable.");
        if (!actif) return;
        const contenu = lireContenu(moduleData.contenu);
        setFormations(listeFormations);
        setModuleOriginal(moduleData);
        setBlocs(contenu.blocs);
        setQuizFin(contenu.quizFin);
        setForm({
          titreModule: moduleData.titreModule || "",
          descriptionModule: moduleData.descriptionModule || "",
          ordre: String(moduleData.ordre || 1),
          numFormation: String(moduleData.numFormation || ""),
          typeContenu: contenu.type,
          urlContenu: contenu.url
        });
      } catch (error) {
        if (actif && error.name !== "AbortError") setErreur(error.message);
      } finally {
        if (actif) setChargement(false);
      }
    }
    chargerDonnees();
    return () => { actif = false; controller.abort(); };
  }, [id]);

  useEffect(() => {
    let actif = true;
    async function chargerModules() {
      if (!form.numFormation || !moduleOriginal) { setModulesExistants([]); setChargementModules(false); return; }
      setChargementModules(true);
      try {
        const response = await fetch(`${API}/modules?numFormation=${encodeURIComponent(form.numFormation)}`, {
          headers: { Authorization: `Bearer ${getToken()}` }, cache: "no-store"
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Impossible de charger les modules.");
        const liste = Array.isArray(data) ? data : Array.isArray(data.modules) ? data.modules : [];
        const modules = liste
          .filter((m) => String(m.numFormation) === String(form.numFormation) && String(m.codeModule) !== String(id))
          .sort((a, b) => Number(a.ordre) - Number(b.ordre));
        if (!actif) return;
        setModulesExistants(modules);
        if (String(form.numFormation) !== String(moduleOriginal.numFormation)) {
          const prochainOrdre = modules.reduce((max, m) => Math.max(max, Number(m.ordre) || 0), 0) + 1;
          setForm((ancien) => ({ ...ancien, ordre: String(prochainOrdre) }));
        }
      } catch (error) {
        if (actif) { setModulesExistants([]); setErreur(error.message); }
      } finally {
        if (actif) setChargementModules(false);
      }
    }
    chargerModules();
    return () => { actif = false; };
  }, [form.numFormation, moduleOriginal, id]);

  const modifierForm = (e) => {
    const { name, value } = e.target;
    setForm((ancien) => ({ ...ancien, [name]: value }));
    setErreur(""); setSucces("");
  };

  const changerFormation = (e) => {
    const numFormation = e.target.value;
    setErreur(""); setSucces(""); setModulesExistants([]);
    const memeFormation = String(numFormation) === String(moduleOriginal?.numFormation);
    setForm((ancien) => ({ ...ancien, numFormation, ordre: memeFormation ? String(moduleOriginal?.ordre || 1) : "1" }));
  };

  // --- Blocs / Quiz ---
  const modifierBloc = (index, field, value) => setBlocs((prev) => prev.map((b, i) => (i === index ? { ...b, [field]: value } : b)));
  const ajouterBloc = (type = "texte") => setBlocs((prev) => [...prev, { ...NOUVEAU_BLOC(), type }]);
  const supprimerBloc = (index) => { if (blocs.length === 1) return; setBlocs((prev) => prev.filter((_, i) => i !== index)); };
  const deplacerBloc = (index, sens) => {
    setBlocs((prev) => {
      const copie = [...prev];
      const cible = index + sens;
      if (cible < 0 || cible >= copie.length) return prev;
      const tmp = copie[index];
      copie[index] = copie[cible];
      copie[cible] = tmp;
      return copie;
    });
  };
  const modifierOptionBloc = (blocIndex, optIndex, value) => {
    setBlocs((prev) => prev.map((b, i) => {
      if (i !== blocIndex) return b;
      const options = [...(b.options || [])];
      options[optIndex] = value;
      return { ...b, options };
    }));
  };
  const ajouterOptionBloc = (blocIndex) => {
    setBlocs((prev) => prev.map((b, i) => (i === blocIndex ? { ...b, options: [...(b.options || []), ""] } : b)));
  };
  const supprimerOptionBloc = (blocIndex, optIndex) => {
    setBlocs((prev) => prev.map((b, i) => {
      if (i !== blocIndex) return b;
      if ((b.options || []).length <= 2) return b;
      return { ...b, options: b.options.filter((_, j) => j !== optIndex) };
    }));
  };
  const modifierPointBloc = (blocIndex, pointIndex, value) => {
    setBlocs((prev) => prev.map((b, i) => {
      if (i !== blocIndex) return b;
      const points = [...(b.points || [])];
      points[pointIndex] = value;
      return { ...b, points };
    }));
  };
  const ajouterPointBloc = (blocIndex) => {
    setBlocs((prev) => prev.map((b, i) => (i === blocIndex ? { ...b, points: [...(b.points || []), ""] } : b)));
  };
  const supprimerPointBloc = (blocIndex, pointIndex) => {
    setBlocs((prev) => prev.map((b, i) => {
      if (i !== blocIndex) return b;
      if ((b.points || []).length <= 1) return b;
      return { ...b, points: b.points.filter((_, j) => j !== pointIndex) };
    }));
  };
  const modifierQuiz = (index, field, value) => setQuizFin((prev) => prev.map((q, i) => (i === index ? { ...q, [field]: value } : q)));
  const modifierOption = (qIndex, oIndex, value) => setQuizFin((prev) => prev.map((q, i) => {
    if (i !== qIndex) return q;
    const options = [...q.options]; options[oIndex] = value;
    return { ...q, options };
  }));
  const ajouterQuestion = () => setQuizFin((prev) => [...prev, NOUVELLE_QUESTION()]);
  const supprimerQuestion = (index) => { if (quizFin.length === 1) return; setQuizFin((prev) => prev.filter((_, i) => i !== index)); };

  const enregistrer = async (e) => {
    e.preventDefault();
    setErreur(""); setSucces("");
    if (!getToken()) { setErreur("Session expirée. Veuillez vous reconnecter."); return; }
    if (!id || !moduleOriginal) { setErreur("Module introuvable."); return; }
    if (!form.numFormation) { setErreur("Veuillez sélectionner une formation."); return; }
    if (!form.titreModule.trim()) { setErreur("Le titre du module est obligatoire."); return; }
    if (form.titreModule.trim().length > 150) { setErreur("Le titre ne doit pas dépasser 150 caractères."); return; }
    if (form.descriptionModule.length > 255) { setErreur("La description ne doit pas dépasser 255 caractères."); return; }

    const ordre = Number(form.ordre);
    if (!Number.isInteger(ordre) || ordre < 1) { setErreur("L'ordre doit être un entier positif."); return; }
    if (chargementModules) { setErreur("Veuillez attendre le chargement des autres modules."); return; }
    if (modulesExistants.some((m) => Number(m.ordre) === ordre)) { setErreur("Cet ordre existe déjà dans cette formation."); return; }

    let contenu;
    if (isTexte) {
      const blocsValides = blocs.filter((b) =>
        b.texte?.trim() || b.code?.trim() || b.consigne?.trim() || b.titre?.trim() ||
        (b.points || []).some((p) => p?.trim()) || b.prochaineLecon?.trim() ||
        b.codeApres?.trim() || (b.options || []).some((o) => o?.trim())
      );
      if (blocsValides.length === 0) { setErreur("Ajoutez au moins un bloc de contenu (texte, code, exercice ou résumé)."); return; }
      for (const b of blocsValides) {
        if (b.type === "texte" && !b.texte.trim()) { setErreur("Chaque bloc texte doit avoir du texte."); return; }
        if (b.type === "code" && !b.code.trim() && !b.texte.trim()) { setErreur("Chaque bloc code doit avoir du code."); return; }
        if (b.type === "exercice" && !b.consigne.trim() && !b.texte.trim() && !b.codeApres.trim()) { setErreur("Chaque exercice doit avoir une consigne."); return; }
        if (b.type === "exercice" && !(b.options || []).some((o) => o?.trim())) { setErreur("Chaque exercice à trou doit avoir au moins 2 options."); return; }
        if (b.type === "exercice" && !b.bonneReponse?.trim()) { setErreur("Chaque exercice à trou doit avoir une bonne réponse."); return; }
        if (b.type === "resume" && !(b.points || []).some((p) => p?.trim())) { setErreur("Le résumé doit avoir au moins 1 point à retenir."); return; }
      }
      const quizValide = quizFin.filter((q) => q.question.trim() && q.options.every((o) => o.trim()));
      if (quizValide.length === 0) { setErreur("Ajoutez au moins une question complète pour le quiz de fin de module."); return; }
      const blocsNettoyes = blocsValides.map((b) => ({
        ...b,
        options: (b.options || []).map((o) => String(o).trim()).filter(Boolean),
        points: (b.points || []).map((p) => String(p).trim()).filter(Boolean),
      }));
      contenu = { type: "texte", texte: blocsNettoyes.map((b) => b.texte || b.consigne || b.code || (b.points || []).join(" ")).join("\n\n"), blocs: blocsNettoyes, quizFin: quizValide };
    } else {
      if (!form.urlContenu.trim()) { setErreur("Veuillez ajouter le lien du contenu pédagogique."); return; }
      contenu = { type: form.typeContenu, url: form.urlContenu.trim() };
    }

    setEnvoi(true);
    try {
      const response = await fetch(`${API}/modules/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({
          titreModule: form.titreModule.trim(),
          descriptionModule: form.descriptionModule.trim(),
          ordre,
          numFormation: Number(form.numFormation),
          contenu,
        })
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || "Erreur pendant la modification du module.");
      setSucces("Module modifié avec succès !");
      router.push(`/dashboard/formateur/modules?formation=${form.numFormation}`);
      router.refresh();
    } catch (error) {
      setErreur(error.message);
    } finally {
      setEnvoi(false);
    }
  };

  if (chargement) {
    return (<main className={styles.page}><div className={styles.container}><div className={styles.emptyLessons}>Chargement du module...</div></div></main>);
  }

  if (erreur && !moduleOriginal) {
    return (
      <main className={styles.page}><div className={styles.container}>
        <div className={styles.alertError}>{erreur}</div>
        <Link href="/dashboard/formateur/modules" className={styles.cancelButton}>← Retour aux modules</Link>
      </div></main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div>
            <Link href="/dashboard/formateur/modules" className={styles.back}>← Retour aux modules</Link>
            <span className={styles.eyebrow}>ESPACE FORMATEUR • STYLE SOLOLEARN</span>
            <h1>Modifier un module</h1>
            <p>Modifiez les leçons, le quiz de fin, le titre, la description et l&apos;ordre.</p>
          </div>
          <div className={styles.headerActions}>
            <Link href="/dashboard/formateur" className={styles.dashboardButton}><span>⌂</span> Tableau de bord</Link>
            <div className={styles.headerIcon}>✎</div>
          </div>
        </header>

        <div className={styles.steps}>
          <div className={`${styles.step} ${styles.active}`}><span>1</span><div><strong>Module</strong><small>Infos</small></div></div>
          <div className={styles.stepLine} />
          <div className={`${styles.step} ${styles.active}`}><span>2</span><div><strong>Contenu</strong><small>{isTexte ? `${blocs.length} leçon(s)` : "Vidéo / PDF / Lien"}</small></div></div>
          <div className={styles.stepLine} />
          <div className={`${styles.step} ${isTexte ? styles.active : ""}`}><span>3</span><div><strong>Quiz</strong><small>{isTexte ? `${quizFin.length} question(s)` : "Pas pour ce type"}</small></div></div>
        </div>

        {erreur && <div className={styles.alertError}>⚠ {erreur}</div>}
        {succes && <div className={styles.alertSuccess}>✓ {succes}</div>}

        <form onSubmit={enregistrer}>
          <section className={styles.section}>
            <div className={styles.sectionHeading}><div className={styles.sectionNumber}>01</div><div><h2>Formation et organisation</h2><p>Modifiez la formation associée et l&apos;ordre du module.</p></div></div>
            <div className={styles.formGrid}>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span>Formation associée <b>*</b></span>
                <select name="numFormation" value={form.numFormation} onChange={changerFormation} disabled={envoi} required>
                  <option value="">Sélectionner une formation</option>
                  {formations.map((f) => (<option key={f.numFormation} value={f.numFormation}>{f.titre}</option>))}
                </select>
              </label>
              {formationSelectionnee && (
                <div className={`${styles.formationInfo} ${styles.fullWidth}`}>
                  <div className={styles.formationIcon}>📚</div>
                  <div><span>FORMATION SÉLECTIONNÉE</span><strong>{formationSelectionnee.titre}</strong><small>{modulesExistants.length} autre(s) module(s)</small></div>
                </div>
              )}
              <label className={styles.field}>
                <span>Ordre du module <b>*</b></span>
                <input type="number" name="ordre" min="1" value={form.ordre} onChange={modifierForm} required />
                <small>Modifiez la position du module dans la formation.</small>
              </label>
              <div className={styles.orderHelp}><span>💡</span><p>Chaque module doit avoir un ordre unique dans la formation.</p></div>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span>Titre du module <b>*</b></span>
                <input type="text" name="titreModule" maxLength="150" value={form.titreModule} onChange={modifierForm} placeholder="Ex. : Introduction au HTML" required />
                <small>{form.titreModule.length}/150 caractères</small>
              </label>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span>Description du module</span>
                <textarea name="descriptionModule" maxLength="255" rows="3" value={form.descriptionModule} onChange={modifierForm} placeholder="Décrivez brièvement ce module..." />
                <small>{form.descriptionModule.length}/255 caractères</small>
              </label>
            </div>
          </section>

          {form.numFormation && (
            <section className={styles.section}>
              <div className={styles.sectionHeading}><div className={styles.sectionNumber}>02</div><div><h2>Modules de la formation</h2><p>Consultez les autres modules de cette formation.</p></div></div>
              {chargementModules ? (
                <div className={styles.loadingModules}>Chargement des modules...</div>
              ) : modulesExistants.length > 0 ? (
                <div className={styles.lessonList}>
                  {modulesExistants.map((m) => (
                    <div className={styles.lessonItem} key={m.codeModule}>
                      <div className={styles.lessonNumber}>{String(m.ordre).padStart(2, "0")}</div>
                      <div className={styles.lessonDetails}><strong>{m.titreModule}</strong><span>Module {m.ordre}</span></div>
                      <span className={styles.lessonStatus}>Autre module</span>
                    </div>
                  ))}
                  <div className={styles.newLesson}><span>✎</span><div><strong>Module en modification</strong><small>Nouvel ordre : {form.ordre}</small></div></div>
                </div>
              ) : (
                <div className={styles.emptyLessons}><span>📚</span><strong>Aucun autre module</strong><p>Ce module est le seul de cette formation pour le moment.</p></div>
              )}
            </section>
          )}

          <section className={styles.section}>
            <div className={styles.sectionHeading}><div className={styles.sectionNumber}>03</div><div><h2>Contenu pédagogique</h2><p>Modifiez le contenu ou passez en mode Texte SoloLearn.</p></div></div>

            <div className={styles.typeGrid}>
              {[
                { v: "video", e: "🎥", t: "Vidéo", d: "YouTube / lien vidéo" },
                { v: "pdf", e: "📄", t: "PDF", d: "Document PDF" },
                { v: "url", e: "🔗", t: "Lien externe", d: "Site / ressource" },
                { v: "texte", e: "📝", t: "Texte SoloLearn", d: "Texte + Code + Exercice + Quiz" },
              ].map((opt) => (
                <button key={opt.v} type="button" className={`${styles.typeCard} ${form.typeContenu === opt.v ? styles.typeActive : ""}`} onClick={() => setForm((a) => ({ ...a, typeContenu: opt.v }))}>
                  <span className={styles.typeEmoji}>{opt.e}</span><strong>{opt.t}</strong><small>{opt.d}</small>
                  {form.typeContenu === opt.v && <span className={styles.typeCheck}>✓</span>}
                </button>
              ))}
            </div>

            {!isTexte ? (
              <div className={styles.formGrid}>
                <label className={`${styles.field} ${styles.fullWidth}`}>
                  <span>{form.typeContenu === "video" ? "Lien de la vidéo" : form.typeContenu === "pdf" ? "Lien du PDF" : "Lien pédagogique"} <b>*</b></span>
                  <input type="url" name="urlContenu" value={form.urlContenu} onChange={modifierForm}
                    placeholder={form.typeContenu === "video" ? "https://www.youtube.com/watch?v=..." : form.typeContenu === "pdf" ? "https://.../document.pdf" : "https://..."} required />
                  <small>{form.typeContenu === "video" ? "Ajoutez le lien vers la vidéo." : form.typeContenu === "pdf" ? "Ajoutez le lien vers un PDF accessible en ligne." : "Ajoutez le lien vers une ressource pédagogique."}</small>
                </label>
              </div>
            ) : (
              <div>
                <div className={styles.blocHint}><strong>🧩 Leçons du module — {blocs.length}</strong><span>Modifiez chaque leçon. L&apos;apprenant les lit dans l&apos;ordre : Texte → Code → Exercice → Résumé.</span></div>
                {blocs.map((bloc, i) => (
                  <div key={i} className={styles.blocCard}>
                    <div className={styles.blocHead}>
                      <span className={styles.blocNum}>Leçon {i + 1}</span>
                      <div className={styles.blocTypes}>
                        {["texte", "code", "exercice", "resume"].map((t) => (
                          <button key={t} type="button" className={`${styles.miniType} ${bloc.type === t ? styles.miniActive : ""}`} onClick={() => modifierBloc(i, "type", t)}>
                            {t === "texte" ? "📝 Texte" : t === "code" ? "💻 Code" : t === "exercice" ? "✏ Exercice" : "⭐ Résumé"}
                          </button>
                        ))}
                      </div>
                      <div className={styles.blocActions}>
                        <button type="button" onClick={() => deplacerBloc(i, -1)} disabled={i === 0} title="Monter">↑</button>
                        <button type="button" onClick={() => deplacerBloc(i, 1)} disabled={i === blocs.length - 1} title="Descendre">↓</button>
                        {blocs.length > 1 && <button type="button" className={styles.deleteBtn} onClick={() => supprimerBloc(i)}>🗑</button>}
                      </div>
                    </div>
                    <label className={styles.field}><span>Titre de la leçon</span><input type="text" value={bloc.titre} onChange={(e) => modifierBloc(i, "titre", e.target.value)} placeholder="Titre de la leçon" /></label>
                    {bloc.type === "texte" && (
                      <label className={styles.field}><span>Texte du cours <b>*</b></span><textarea rows="5" value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} placeholder="Écris ton cours ici..." /></label>
                    )}
                    {bloc.type === "code" && (
                      <>
                        <label className={styles.field}><span>Explication (optionnel)</span><textarea rows="2" value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} placeholder="Explique le code..." /></label>
                        <div className={styles.formGrid}>
                          <label className={styles.field}><span>Langage</span>
                            <select value={bloc.langage} onChange={(e) => modifierBloc(i, "langage", e.target.value)}>
                              <option value="javascript">JavaScript</option><option value="python">Python</option><option value="html">HTML</option><option value="css">CSS</option><option value="java">Java</option><option value="php">PHP</option><option value="sql">SQL</option>
                            </select>
                          </label>
                          <label className={`${styles.field} ${styles.fullWidth}`}><span>Code <b>*</b></span><textarea className={styles.codeInput} rows="6" value={bloc.code} onChange={(e) => modifierBloc(i, "code", e.target.value)} placeholder="Ton code..." /></label>
                        </div>
                      </>
                    )}
                    {bloc.type === "exercice" && (
                      <>
                        <label className={styles.field}><span>Consigne <b>*</b></span><textarea rows="2" value={bloc.consigne} onChange={(e) => modifierBloc(i, "consigne", e.target.value)} placeholder="Ex : Complete the line of code below..." /></label>
                        <label className={styles.field}><span>Texte / aide (optionnel)</span><textarea rows="2" value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} placeholder="Indice..." /></label>
                        <div className={styles.formGrid}>
                          <label className={styles.field}><span>Code avant le trou</span><input type="text" value={bloc.codeAvant || ""} onChange={(e) => modifierBloc(i, "codeAvant", e.target.value)} placeholder="Ex : (vide si trou au début)" /></label>
                          <label className={styles.field}><span>Code après le trou <b>*</b></span><input type="text" value={bloc.codeApres || ""} onChange={(e) => modifierBloc(i, "codeApres", e.target.value)} placeholder={'Ex : ("Welcome to our website")'} /><small>L&apos;apprenant verra : ____ {bloc.codeApres || "(\"Welcome\")"}</small></label>
                        </div>
                        <label className={styles.field}><span>Options cliquables <b>*</b></span>
                          {(bloc.options || []).map((opt, oi) => (
                            <div key={oi} className={styles.optionRow} style={{ marginBottom: 6 }}>
                              <input type="text" value={opt} onChange={(e) => modifierOptionBloc(i, oi, e.target.value)} placeholder={oi === 0 ? "print" : oi === 1 ? "send" : `Option ${oi + 1}`} />
                              <button type="button" className={styles.deleteBtn} onClick={() => supprimerOptionBloc(i, oi)}>✖</button>
                            </div>
                          ))}
                          <button type="button" className={styles.addBtn} onClick={() => ajouterOptionBloc(i)}>+ Ajouter une option</button>
                        </label>
                        <label className={styles.field}><span>Bonne réponse <b>*</b></span>
                          <select value={bloc.bonneReponse || ""} onChange={(e) => modifierBloc(i, "bonneReponse", e.target.value)}>
                            <option value="">-- Choisir la bonne réponse --</option>
                            {(bloc.options || []).filter((o) => o?.trim()).map((o, oi) => (<option key={oi} value={o}>{o}</option>))}
                          </select>
                        </label>
                        <div className={styles.blocHint}><span>👀 Aperçu apprenant : <b>{bloc.codeAvant} ____ {bloc.codeApres}</b> + boutons [{(bloc.options || []).filter(Boolean).join(" / ")}]</span></div>
                      </>
                    )}
                    {bloc.type === "resume" && (
                      <>
                        <label className={styles.field}><span>Points à retenir <b>*</b></span>
                          {(bloc.points || []).map((pt, pi) => (
                            <div key={pi} className={styles.optionRow} style={{ marginBottom: 6 }}>
                              <span>🌟</span>
                              <input type="text" value={pt} onChange={(e) => modifierPointBloc(i, pi, e.target.value)} placeholder="Ex : print() est utilisé pour afficher un message" />
                              <button type="button" className={styles.deleteBtn} onClick={() => supprimerPointBloc(i, pi)}>✖</button>
                            </div>
                          ))}
                          <button type="button" className={styles.addBtn} onClick={() => ajouterPointBloc(i)}>+ Ajouter un point</button>
                        </label>
                        <label className={styles.field}><span>Dans la prochaine leçon...</span><textarea rows="2" value={bloc.prochaineLecon || ""} onChange={(e) => modifierBloc(i, "prochaineLecon", e.target.value)} placeholder="Ex : tu apprendras à stocker des informations..." /><small>Affiché dans l&apos;encadré ℹ️ à la fin du résumé.</small></label>
                      </>
                    )}
                  </div>
                ))}
                <div className={styles.addRow}>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterBloc("texte")}>＋ Texte</button>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterBloc("code")}>＋ Code</button>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterBloc("exercice")}>＋ Exercice à trou</button>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterBloc("resume")}>＋ Résumé</button>
                </div>
              </div>
            )}

            {form.urlContenu.trim() && !isTexte && (
              <div className={styles.formationInfo}>
                <div className={styles.formationIcon}>{form.typeContenu === "video" ? "🎥" : form.typeContenu === "pdf" ? "📄" : "🔗"}</div>
                <div><span>CONTENU DU MODULE</span><strong>{form.typeContenu === "video" ? "Vidéo" : form.typeContenu === "pdf" ? "Document PDF" : "Lien externe"}</strong><small>{form.urlContenu}</small></div>
              </div>
            )}
          </section>

          {isTexte && (
            <section className={styles.section}>
              <div className={styles.sectionHeading}><div className={styles.sectionNumber}>04</div><div><h2>Quiz de fin de module 🏆</h2><p>Pour débloquer le module suivant. Pas de tentative, juste réussir pour passer.</p></div></div>
              <div className={styles.quizInfo}><span>🔒</span><p><strong>Comment ça marche ?</strong> L&apos;apprenant lit les leçons, passe ce quiz, et si il réussit, le module suivant se débloque. Sinon il peut réessayer.</p></div>
              {quizFin.map((q, qi) => (
                <div key={qi} className={styles.quizCard}>
                  <div className={styles.blocHead}>
                    <span className={styles.blocNum}>Question {qi + 1}</span>
                    {quizFin.length > 1 && <button type="button" className={styles.deleteBtn} onClick={() => supprimerQuestion(qi)}>🗑</button>}
                  </div>
                  <label className={styles.field}><span>Question <b>*</b></span><input type="text" value={q.question} onChange={(e) => modifierQuiz(qi, "question", e.target.value)} placeholder="Ex : C'est quoi une variable ?" /></label>
                  <div className={styles.optionsGrid}>
                    {q.options.map((opt, oi) => (
                      <label key={oi} className={`${styles.optionRow} ${q.bonneReponse === oi ? styles.optionCorrect : ""}`}>
                        <input type="radio" name={`bonne-${qi}`} checked={q.bonneReponse === oi} onChange={() => modifierQuiz(qi, "bonneReponse", oi)} />
                        <span>{["A", "B", "C", "D"][oi]}</span>
                        <input type="text" value={opt} onChange={(e) => modifierOption(qi, oi, e.target.value)} placeholder={`Option ${["A", "B", "C", "D"][oi]}`} />
                        {q.bonneReponse === oi && <b className={styles.badgeCorrect}>✓ Bonne réponse</b>}
                      </label>
                    ))}
                  </div>
                  <small className={styles.quizHelp}>Coche la bonne réponse.</small>
                </div>
              ))}
              <button type="button" className={styles.addBtn} onClick={ajouterQuestion}>＋ Ajouter une question</button>
            </section>
          )}

          <footer className={styles.footer}>
            <Link href="/dashboard/formateur/modules" className={styles.cancelButton}>Annuler</Link>
            <button type="submit" className={styles.submitButton} disabled={envoi || chargementModules}>{envoi ? "Enregistrement..." : "Enregistrer les modifications →"}</button>
          </footer>
        </form>
      </div>
    </main>
  );
}

export default function ModifierModulePage() {
  return (
    <Suspense fallback={<main className={styles.page}><p>Chargement de l&apos;éditeur...</p></main>}>
      <FormulaireModification />
    </Suspense>
  );
}