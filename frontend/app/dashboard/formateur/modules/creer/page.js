"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./creer.module.css";
import { obtenirApiFormateur } from "@/lib/api";
const API = obtenirApiFormateur();

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("token") || sessionStorage.getItem("token") || "";
}

// --- BLOC : texte / code / exercice à trou / resume ---
const NOUVEAU_BLOC = () => ({
  type: "texte",
  titre: "",
  texte: "",
  code: "",
  langage: "javascript",
  consigne: "",
  // Exercice à trou — comme capture 2 : print ____ ("Welcome")
  codeAvant: "",
  codeApres: "",
  options: ["print", "send"],
  bonneReponse: "print",
  // Résumé — comme capture 3 : Leçons à retenir
  points: [""],
  prochaineLecon: "",
});

const NOUVELLE_QUESTION = () => ({
  question: "",
  options: ["", "", "", ""],
  bonneReponse: 0,
});

function FormulaireCreation() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const parametreFormation = searchParams.get("numFormation");

  const [formations, setFormations] = useState([]);
  const [modulesExistants, setModulesExistants] = useState([]);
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
    let actif = true;
    async function chargerFormations() {
      try {
        const token = getToken();
        if (!token) throw new Error("Session expirée. Veuillez vous reconnecter.");
        const response = await fetch(`${API}/formations`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Impossible de charger les formations.");
        const liste = Array.isArray(data) ? data : Array.isArray(data.formations) ? data.formations : [];
        if (!actif) return;
        setFormations(liste);
        if (parametreFormation && liste.some((f) => String(f.numFormation) === String(parametreFormation))) {
          setForm((ancien) => ({ ...ancien, numFormation: String(parametreFormation) }));
        }
      } catch (error) {
        if (actif) setErreur(error.message);
      } finally {
        if (actif) setChargement(false);
      }
    }
    chargerFormations();
    return () => { actif = false; };
  }, [parametreFormation]);

  useEffect(() => {
    let actif = true;
    async function chargerModules() {
      if (!form.numFormation) {
        setModulesExistants([]);
        setChargementModules(false);
        return;
      }
      setChargementModules(true);
      try {
        const response = await fetch(
          `${API}/modules?numFormation=${encodeURIComponent(form.numFormation)}`,
          { headers: { Authorization: `Bearer ${getToken()}` }, cache: "no-store" }
        );
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Impossible de charger les modules.");
        const liste = Array.isArray(data) ? data : Array.isArray(data.modules) ? data.modules : [];
        const modules = liste
          .filter((m) => String(m.numFormation) === String(form.numFormation))
          .sort((a, b) => Number(a.ordre) - Number(b.ordre));
        if (!actif) return;
        setModulesExistants(modules);
        const prochainOrdre = modules.reduce((max, m) => Math.max(max, Number(m.ordre) || 0), 0) + 1;
        setForm((ancien) => ({ ...ancien, ordre: String(prochainOrdre) }));
      } catch (error) {
        if (actif) { setModulesExistants([]); setErreur(error.message); }
      } finally {
        if (actif) setChargementModules(false);
      }
    }
    chargerModules();
    return () => { actif = false; };
  }, [form.numFormation]);

  const modifierForm = (e) => {
    const { name, value } = e.target;
    if (name === "numFormation") {
      setModulesExistants([]);
      setForm((ancien) => ({ ...ancien, numFormation: value, ordre: "1" }));
    } else {
      setForm((ancien) => ({ ...ancien, [name]: value }));
    }
    setErreur(""); setSucces("");
  };

  // --- Blocs ---
  const modifierBloc = (index, field, value) => {
    setBlocs((prev) => prev.map((b, i) => (i === index ? { ...b, [field]: value } : b)));
  };
  const ajouterBloc = (type = "texte") => setBlocs((prev) => [...prev, { ...NOUVEAU_BLOC(), type }]);
  const supprimerBloc = (index) => {
    if (blocs.length === 1) return;
    setBlocs((prev) => prev.filter((_, i) => i !== index));
  };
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
  // Exercice à trou : options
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
  // Résumé : points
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

  // --- Quiz ---
  const modifierQuiz = (index, field, value) => {
    setQuizFin((prev) => prev.map((q, i) => (i === index ? { ...q, [field]: value } : q)));
  };
  const modifierOption = (qIndex, oIndex, value) => {
    setQuizFin((prev) => prev.map((q, i) => {
      if (i !== qIndex) return q;
      const options = [...q.options]; options[oIndex] = value;
      return { ...q, options };
    }));
  };
  const ajouterQuestion = () => setQuizFin((prev) => [...prev, NOUVELLE_QUESTION()]);
  const supprimerQuestion = (index) => {
    if (quizFin.length === 1) return;
    setQuizFin((prev) => prev.filter((_, i) => i !== index));
  };

  const enregistrer = async (e) => {
    e.preventDefault();
    setErreur(""); setSucces("");
    if (!getToken()) { setErreur("Session expirée. Veuillez vous reconnecter."); return; }
    if (!form.numFormation) { setErreur("Veuillez sélectionner une formation."); return; }
    if (!form.titreModule.trim()) { setErreur("Le titre du module est obligatoire."); return; }
    if (form.titreModule.trim().length > 150) { setErreur("Le titre ne doit pas dépasser 150 caractères."); return; }
    if (form.descriptionModule.length > 255) { setErreur("La description ne doit pas dépasser 255 caractères."); return; }

    const ordre = Number(form.ordre);
    if (!Number.isInteger(ordre) || ordre < 1) { setErreur("L'ordre doit être un entier positif."); return; }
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

      // On nettoie les blocs avant envoi : options / points sans vides
      const blocsNettoyes = blocsValides.map((b) => ({
        ...b,
        options: (b.options || []).map((o) => String(o).trim()).filter(Boolean),
        points: (b.points || []).map((p) => String(p).trim()).filter(Boolean),
      }));

      contenu = {
        type: "texte",
        texte: blocsNettoyes.map((b) => b.texte || b.consigne || b.code || (b.points || []).join(" ")).join("\n\n"),
        blocs: blocsNettoyes,
        quizFin: quizValide,
      };
    } else {
      if (!form.urlContenu.trim()) { setErreur("Veuillez ajouter le lien du contenu."); return; }
      contenu = { type: form.typeContenu, url: form.urlContenu.trim() };
    }

    setEnvoi(true);
    try {
      const response = await fetch(`${API}/modules`, {
        method: "POST",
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
      if (!response.ok) throw new Error(data.message || "Erreur pendant la création du module.");
      setSucces("Module créé avec succès !");
      router.push(`/dashboard/formateur/modules?formation=${form.numFormation}`);
      router.refresh();
    } catch (error) {
      setErreur(error.message);
    } finally {
      setEnvoi(false);
    }
  };

  if (chargement) {
    return (
      <main className={styles.page}>
        <div className={styles.container}>
          <div className={styles.emptyLessons}>Chargement des formations...</div>
        </div>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div>
            <Link href="/dashboard/formateur/modules" className={styles.back}>← Retour aux modules</Link>
            <span className={styles.eyebrow}>ESPACE FORMATEUR • STYLE SOLOLEARN</span>
            <h1>Créer un module</h1>
            <p>Crée un module comme SoloLearn : leçons + quiz de fin pour débloquer le module suivant.</p>
          </div>
          <div className={styles.headerActions}>
            <Link href="/dashboard/formateur" className={styles.dashboardButton}><span>⌂</span> Tableau de bord</Link>
            <div className={styles.headerIcon}>✦</div>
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
            <div className={styles.sectionHeading}>
              <div className={styles.sectionNumber}>01</div>
              <div><h2>Formation et organisation</h2><p>Choisissez la formation et l&apos;ordre de votre module.</p></div>
            </div>
            <div className={styles.formGrid}>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span>Formation associée <b>*</b></span>
                <select name="numFormation" value={form.numFormation} onChange={modifierForm} disabled={envoi} required>
                  <option value="">Sélectionner une formation</option>
                  {formations.map((f) => (<option key={f.numFormation} value={f.numFormation}>{f.titre}</option>))}
                </select>
              </label>
              {formationSelectionnee && (
                <div className={`${styles.formationInfo} ${styles.fullWidth}`}>
                  <div className={styles.formationIcon}>📚</div>
                  <div><span>FORMATION SÉLECTIONNÉE</span><strong>{formationSelectionnee.titre}</strong><small>{modulesExistants.length} module(s) existant(s)</small></div>
                </div>
              )}
              <label className={styles.field}>
                <span>Ordre du module <b>*</b></span>
                <input type="number" name="ordre" min="1" value={form.ordre} onChange={modifierForm} disabled={!form.numFormation || envoi} required />
                <small>Le numéro suivant est proposé automatiquement.</small>
              </label>
              <div className={styles.orderHelp}><span>💡</span><p>Les modules sont organisés dans l&apos;ordre choisi pour suivre progressivement la formation.</p></div>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span>Titre du module <b>*</b></span>
                <input type="text" name="titreModule" maxLength="150" placeholder="Ex. : Introduction au HTML" value={form.titreModule} onChange={modifierForm} required />
                <small>{form.titreModule.length}/150 caractères</small>
              </label>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span>Description du module</span>
                <textarea name="descriptionModule" maxLength="255" rows="3" placeholder="Décrivez brièvement ce module..." value={form.descriptionModule} onChange={modifierForm} />
                <small>{form.descriptionModule.length}/255 caractères</small>
              </label>
            </div>
          </section>

          {form.numFormation && (
            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <div className={styles.sectionNumber}>02</div>
                <div><h2>Modules de la formation</h2><p>Consultez les modules déjà présents dans cette formation.</p></div>
              </div>
              {chargementModules ? (
                <div className={styles.loadingModules}><div className={styles.spinner}></div>Chargement des modules...</div>
              ) : modulesExistants.length > 0 ? (
                <div className={styles.lessonList}>
                  {modulesExistants.map((m) => (
                    <div className={styles.lessonItem} key={m.codeModule}>
                      <div className={styles.lessonNumber}>{String(m.ordre).padStart(2, "0")}</div>
                      <div className={styles.lessonDetails}><strong>{m.titreModule}</strong><span>Module {m.ordre}</span></div>
                      <span className={styles.lessonStatus}>Déjà créé</span>
                    </div>
                  ))}
                  <div className={styles.newLesson}><span>＋</span><div><strong>Nouveau module</strong><small>Ordre proposé : {form.ordre || "1"}</small></div></div>
                </div>
              ) : (
                <div className={styles.emptyLessons}><span>📚</span><strong>Aucun module pour le moment</strong><p>Cette formation est prête à recevoir son premier module.</p><small>Le premier module aura l&apos;ordre 1.</small></div>
              )}
            </section>
          )}

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <div className={styles.sectionNumber}>03</div>
              <div><h2>Contenu pédagogique</h2><p>Choisissez un type, puis créez les leçons.</p></div>
            </div>

            <div className={styles.typeGrid}>
              {[
                { v: "video", e: "🎥", t: "Vidéo", d: "YouTube / lien vidéo" },
                { v: "pdf", e: "📄", t: "PDF", d: "Document PDF" },
                { v: "url", e: "🔗", t: "Lien externe", d: "Site / ressource" },
                { v: "texte", e: "📝", t: "Texte SoloLearn", d: "Texte + Code + Exercice + Quiz" },
              ].map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  className={`${styles.typeCard} ${form.typeContenu === opt.v ? styles.typeActive : ""}`}
                  onClick={() => setForm((a) => ({ ...a, typeContenu: opt.v }))}
                >
                  <span className={styles.typeEmoji}>{opt.e}</span>
                  <strong>{opt.t}</strong>
                  <small>{opt.d}</small>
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
                  <small>{form.typeContenu === "video" ? "Ajoutez le lien de la vidéo YouTube ou d'une autre plateforme." : form.typeContenu === "pdf" ? "Ajoutez un lien vers un PDF accessible en ligne." : "Ajoutez le lien vers le site ou la ressource pédagogique."}</small>
                </label>
              </div>
            ) : (
              <div>
                <div className={styles.blocHint}>
                  <strong>🧩 Leçons du module — {blocs.length}</strong>
                  <span>Chaque bloc = une leçon SoloLearn. L&apos;apprenant les lit dans l&apos;ordre : Texte → Code → Exercice → Résumé.</span>
                </div>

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

                    <label className={styles.field}>
                      <span>Titre de la leçon</span>
                      <input type="text" placeholder={bloc.type === "texte" ? "Ex : C'est quoi une variable ?" : bloc.type === "code" ? "Ex : Exemple de code" : bloc.type === "exercice" ? "Ex : À toi de jouer" : "Ex : Leçons à retenir"} value={bloc.titre} onChange={(e) => modifierBloc(i, "titre", e.target.value)} />
                    </label>

                    {bloc.type === "texte" && (
                      <label className={styles.field}>
                        <span>Texte du cours <b>*</b></span>
                        <textarea rows="5" placeholder="Écris ton cours ici... Ex : Un programme informatique est une suite d'instructions..." value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} />
                      </label>
                    )}
                    {bloc.type === "code" && (
                      <>
                        <label className={styles.field}>
                          <span>Explication (optionnel)</span>
                          <textarea rows="2" placeholder="Explique le code... Ex : Voici un exemple avec print()" value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} />
                        </label>
                        <div className={styles.formGrid}>
                          <label className={styles.field}>
                            <span>Langage</span>
                            <select value={bloc.langage} onChange={(e) => modifierBloc(i, "langage", e.target.value)}>
                              <option value="javascript">JavaScript</option>
                              <option value="python">Python</option>
                              <option value="html">HTML</option>
                              <option value="css">CSS</option>
                              <option value="java">Java</option>
                              <option value="php">PHP</option>
                              <option value="sql">SQL</option>
                            </select>
                          </label>
                          <label className={`${styles.field} ${styles.fullWidth}`}>
                            <span>Code <b>*</b></span>
                            <textarea className={styles.codeInput} rows="6" placeholder={"print('Welcome to our website')"} value={bloc.code} onChange={(e) => modifierBloc(i, "code", e.target.value)} />
                          </label>
                        </div>
                      </>
                    )}
                    {bloc.type === "exercice" && (
                      <>
                        <label className={styles.field}>
                          <span>Consigne <b>*</b></span>
                          <textarea rows="2" placeholder="Ex : Complete the line of code below so that it prints 'Welcome to our website'..." value={bloc.consigne} onChange={(e) => modifierBloc(i, "consigne", e.target.value)} />
                        </label>
                        <label className={styles.field}>
                          <span>Texte / aide (optionnel)</span>
                          <textarea rows="2" placeholder="Indice..." value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} />
                        </label>
                        <div className={styles.formGrid}>
                          <label className={styles.field}>
                            <span>Code avant le trou</span>
                            <input type="text" placeholder="Ex : (vide si le trou est au début)" value={bloc.codeAvant || ""} onChange={(e) => modifierBloc(i, "codeAvant", e.target.value)} />
                          </label>
                          <label className={styles.field}>
                            <span>Code après le trou <b>*</b></span>
                            <input type="text" placeholder={"Ex : (\"Welcome to our website\")"} value={bloc.codeApres || ""} onChange={(e) => modifierBloc(i, "codeApres", e.target.value)} />
                            <small>L&apos;apprenant verra : ____ {bloc.codeApres || "(\"Welcome\")"}</small>
                          </label>
                        </div>
                        <label className={styles.field}>
                          <span>Options cliquables <b>*</b></span>
                          {(bloc.options || []).map((opt, oi) => (
                            <div key={oi} className={styles.optionRow} style={{ marginBottom: 6 }}>
                              <input type="text" placeholder={oi === 0 ? "print" : oi === 1 ? "send" : `Option ${oi + 1}`} value={opt} onChange={(e) => modifierOptionBloc(i, oi, e.target.value)} />
                              <button type="button" className={styles.deleteBtn} onClick={() => supprimerOptionBloc(i, oi)}>✖</button>
                            </div>
                          ))}
                          <button type="button" className={styles.addBtn} onClick={() => ajouterOptionBloc(i)}>+ Ajouter une option</button>
                        </label>
                        <label className={styles.field}>
                          <span>Bonne réponse <b>*</b></span>
                          <select value={bloc.bonneReponse || ""} onChange={(e) => modifierBloc(i, "bonneReponse", e.target.value)}>
                            <option value="">-- Choisir la bonne réponse --</option>
                            {(bloc.options || []).filter((o) => o?.trim()).map((o, oi) => (
                              <option key={oi} value={o}>{o}</option>
                            ))}
                          </select>
                          <small>Doit être exactement une des options ci-dessus. L&apos;apprenant clique dessus puis sur Vérifier.</small>
                        </label>
                        <div className={styles.blocHint}>
                          <span>👀 Aperçu apprenant : <b>{bloc.codeAvant} ____ {bloc.codeApres}</b> + boutons [{(bloc.options || []).filter(Boolean).join(" / ")}]</span>
                        </div>
                      </>
                    )}
                    {bloc.type === "resume" && (
                      <>
                        <label className={styles.field}>
                          <span>Points à retenir <b>*</b></span>
                          {(bloc.points || []).map((pt, pi) => (
                            <div key={pi} className={styles.optionRow} style={{ marginBottom: 6 }}>
                              <span>🌟</span>
                              <input type="text" placeholder="Ex : print() est utilisé pour afficher un message à l'écran" value={pt} onChange={(e) => modifierPointBloc(i, pi, e.target.value)} />
                              <button type="button" className={styles.deleteBtn} onClick={() => supprimerPointBloc(i, pi)}>✖</button>
                            </div>
                          ))}
                          <button type="button" className={styles.addBtn} onClick={() => ajouterPointBloc(i)}>+ Ajouter un point</button>
                        </label>
                        <label className={styles.field}>
                          <span>Dans la prochaine leçon...</span>
                          <textarea rows="2" placeholder="Ex : tu apprendras à écrire du code pour stocker des informations et les utiliser." value={bloc.prochaineLecon || ""} onChange={(e) => modifierBloc(i, "prochaineLecon", e.target.value)} />
                          <small>Affiché dans l&apos;encadré ℹ️ à la fin du résumé.</small>
                        </label>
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
              <div className={styles.sectionHeading}>
                <div className={styles.sectionNumber}>04</div>
                <div><h2>Quiz de fin de module 🏆</h2><p>Pour débloquer le module suivant. Pas de tentative, juste réussir pour passer.</p></div>
              </div>

              <div className={styles.quizInfo}>
                <span>🔒</span>
                <p><strong>Comment ça marche ?</strong> L&apos;apprenant lit les leçons, passe ce quiz, et si il réussit, le module suivant se débloque. Sinon il peut réessayer.</p>
              </div>

              {quizFin.map((q, qi) => (
                <div key={qi} className={styles.quizCard}>
                  <div className={styles.blocHead}>
                    <span className={styles.blocNum}>Question {qi + 1}</span>
                    {quizFin.length > 1 && <button type="button" className={styles.deleteBtn} onClick={() => supprimerQuestion(qi)}>🗑</button>}
                  </div>
                  <label className={styles.field}>
                    <span>Question <b>*</b></span>
                    <input type="text" placeholder="Ex : C'est quoi une variable ?" value={q.question} onChange={(e) => modifierQuiz(qi, "question", e.target.value)} />
                  </label>
                  <div className={styles.optionsGrid}>
                    {q.options.map((opt, oi) => (
                      <label key={oi} className={`${styles.optionRow} ${q.bonneReponse === oi ? styles.optionCorrect : ""}`}>
                        <input type="radio" name={`bonne-${qi}`} checked={q.bonneReponse === oi} onChange={() => modifierQuiz(qi, "bonneReponse", oi)} />
                        <span>{["A", "B", "C", "D"][oi]}</span>
                        <input type="text" placeholder={`Option ${["A", "B", "C", "D"][oi]}`} value={opt} onChange={(e) => modifierOption(qi, oi, e.target.value)} />
                        {q.bonneReponse === oi && <b className={styles.badgeCorrect}>✓ Bonne réponse</b>}
                      </label>
                    ))}
                  </div>
                  <small className={styles.quizHelp}>Coche la bonne réponse. L&apos;apprenant doit réussir pour débloquer le module suivant.</small>
                </div>
              ))}
              <button type="button" className={styles.addBtn} onClick={ajouterQuestion}>＋ Ajouter une question</button>
            </section>
          )}

          <footer className={styles.footer}>
            <Link href="/dashboard/formateur/modules" className={styles.cancelButton}>Annuler</Link>
            <button type="submit" className={styles.submitButton} disabled={envoi || chargement || chargementModules}>
              {envoi ? "Enregistrement..." : "Créer le module →"}
            </button>
          </footer>
        </form>
      </div>
    </main>
  );
}

export default function CreerModulePage() {
  return (
    <Suspense fallback={<main className={styles.page}><p>Chargement de l&apos;éditeur...</p></main>}>
      <FormulaireCreation />
    </Suspense>
  );
}