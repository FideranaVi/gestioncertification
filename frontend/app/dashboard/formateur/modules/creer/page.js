"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft, LayoutDashboard, Search, Video, FileText, Link2, Type,
  Code2, PenLine, Sparkles, Plus, Trash2, ChevronUp, ChevronDown,
  Check, AlertTriangle, BookOpen, Layers, Trophy,
  FolderOpen, ListOrdered, ListChecks, GraduationCap, Save, X, Eye,
  Heading1, Hash, AlignLeft, Terminal, Lightbulb, Target, HelpCircle,
  CircleCheck, Library, Briefcase,
} from "lucide-react";
import styles from "./creer.module.css";
import { obtenirApiFormateur } from "@/lib/api";
const API = obtenirApiFormateur();

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("token") || sessionStorage.getItem("token") || "";
}

function categorieDe(f) {
  const c = String(f.categorie || f.category || f.typeFormation || "").toLowerCase();
  const t = String(f.titre || "").toLowerCase();
  const txt = `${c} ${t}`;
  if (/(word|excel|powerpoint|bureautique|office|comptab|gestion)/.test(txt)) return "Bureautique";
  if (/(anglais|français|francais|espagnol|allemand|langue)/.test(txt)) return "Langues";
  if (/(design|photoshop|figma|canva|graphisme)/.test(txt)) return "Design";
  if (/(c\+\+|c#|python|java|javascript|html|css|php|sql|\bc\b|programmation|développement|dev|algo|merise)/.test(txt)) return "Programmation";
  if (c) return c.charAt(0).toUpperCase() + c.slice(1);
  return "Autre";
}
const CATEGORIES = ["Toutes", "Programmation", "Bureautique", "Langues", "Design", "Autre"];

// Types EXACTS acceptés par le backend : ne pas changer ces strings
const TYPES_BLOC = ["texte", "code", "exercice", "resume"];

const NOUVEAU_BLOC = (type = "texte") => ({
  type, titre: "", texte: "", code: "", langage: "",
  consigne: "", codeAvant: "", codeApres: "",
  options: ["", ""], bonneReponse: "",
  points: [""], prochaineLecon: "",
});
const NOUVELLE_QUESTION = () => ({ question: "", options: ["", "", "", ""], bonneReponse: 0 });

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
  const [recherche, setRecherche] = useState("");
  const [categorie, setCategorie] = useState("Toutes");

  const [form, setForm] = useState({ titreModule: "", descriptionModule: "", ordre: "1", numFormation: "", typeContenu: "texte", urlContenu: "" });
  const [blocs, setBlocs] = useState([NOUVEAU_BLOC("texte")]);
  const [quizFin, setQuizFin] = useState([NOUVELLE_QUESTION()]);
  const isTexte = form.typeContenu === "texte";

  const formationSelectionnee = formations.find((f) => String(f.numFormation) === String(form.numFormation));

  const formationsFiltrees = useMemo(() => {
    return formations.filter((f) => {
      if (categorie !== "Toutes" && categorieDe(f) !== categorie) return false;
      if (recherche.trim() && !String(f.titre || "").toLowerCase().includes(recherche.trim().toLowerCase())) return false;
      return true;
    });
  }, [formations, categorie, recherche]);

  useEffect(() => {
    let actif = true;
    async function chargerFormations() {
      try {
        const token = getToken();
        if (!token) throw new Error("Session expirée. Veuillez vous reconnecter.");
        const response = await fetch(`${API}/formations`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.message || "Impossible de charger les formations.");
        const liste = Array.isArray(data) ? data : Array.isArray(data.formations) ? data.formations : [];
        if (!actif) return;
        setFormations(liste);
        if (parametreFormation && liste.some((f) => String(f.numFormation) === String(parametreFormation))) {
          setForm((a) => ({ ...a, numFormation: String(parametreFormation) }));
        }
      } catch (e) { if (actif) setErreur(e.message); }
      finally { if (actif) setChargement(false); }
    }
    chargerFormations();
    return () => { actif = false; };
  }, [parametreFormation]);

  useEffect(() => {
    let actif = true;
    async function chargerModules() {
      if (!form.numFormation) { setModulesExistants([]); setChargementModules(false); return; }
      setChargementModules(true);
      try {
        const res = await fetch(`${API}/modules?numFormation=${encodeURIComponent(form.numFormation)}`, { headers: { Authorization: `Bearer ${getToken()}` }, cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Impossible de charger les modules.");
        const liste = Array.isArray(data) ? data : Array.isArray(data.modules) ? data.modules : [];
        const modules = liste.filter((m) => String(m.numFormation) === String(form.numFormation)).sort((a, b) => Number(a.ordre) - Number(b.ordre));
        if (!actif) return;
        setModulesExistants(modules);
        const prochain = modules.reduce((max, m) => Math.max(max, Number(m.ordre) || 0), 0) + 1;
        setForm((a) => ({ ...a, ordre: String(prochain) }));
      } catch (e) { if (actif) { setModulesExistants([]); setErreur(e.message); } }
      finally { if (actif) setChargementModules(false); }
    }
    chargerModules();
    return () => { actif = false; };
  }, [form.numFormation]);

  const modifierForm = (e) => {
    const { name, value } = e.target;
    if (name === "numFormation") setModulesExistants([]);
    setForm((a) => ({ ...a, [name]: value, ...(name === "numFormation" ? { ordre: "1" } : {}) }));
    setErreur(""); setSucces("");
  };

  // --- Blocs ---
  const modifierBloc = (i, field, value) => setBlocs((p) => p.map((b, j) => (j === i ? { ...b, [field]: value } : b)));
  const ajouterBloc = (type = "texte") => {
    if (!TYPES_BLOC.includes(type)) type = "texte";
    setBlocs((p) => [...p, NOUVEAU_BLOC(type)]);
  };
  const supprimerBloc = (i) => { if (blocs.length > 1) setBlocs((p) => p.filter((_, j) => j !== i)); };
  const deplacerBloc = (i, sens) => setBlocs((p) => {
    const c = [...p]; const t = i + sens;
    if (t < 0 || t >= c.length) return p;
    [c[i], c[t]] = [c[t], c[i]]; return c;
  });
  const modifierListe = (i, champ, idx, value) => setBlocs((p) => p.map((b, j) => {
    if (j !== i) return b;
    const liste = [...(b[champ] || [])]; liste[idx] = value;
    return { ...b, [champ]: liste };
  }));
  const ajouterListe = (i, champ) => setBlocs((p) => p.map((b, j) => (j === i ? { ...b, [champ]: [...(b[champ] || []), ""] } : b)));
  const supprimerListe = (i, champ, idx) => setBlocs((p) => p.map((b, j) => {
    if (j !== i) return b;
    if ((b[champ] || []).length <= 1) return b;
    return { ...b, [champ]: b[champ].filter((_, k) => k !== idx) };
  }));

  // --- Quiz ---
  const modifierQuiz = (i, field, value) => setQuizFin((p) => p.map((q, j) => (j === i ? { ...q, [field]: value } : q)));
  const modifierOption = (qi, oi, value) => setQuizFin((p) => p.map((q, j) => {
    if (j !== qi) return q;
    const options = [...q.options]; options[oi] = value;
    return { ...q, options };
  }));
  const ajouterQuestion = () => setQuizFin((p) => [...p, NOUVELLE_QUESTION()]);
  const supprimerQuestion = (i) => { if (quizFin.length > 1) setQuizFin((p) => p.filter((_, j) => j !== i)); };

  const enregistrer = async (e) => {
    e.preventDefault();
    setErreur(""); setSucces("");
    if (!getToken()) return setErreur("Session expirée. Veuillez vous reconnecter.");
    if (!form.numFormation) return setErreur("Choisis d'abord une formation.");
    if (!form.titreModule.trim()) return setErreur("Le titre du module est obligatoire.");
    const ordre = Number(form.ordre);
    if (!Number.isInteger(ordre) || ordre < 1) return setErreur("L'ordre doit être un entier positif.");
    if (modulesExistants.some((m) => Number(m.ordre) === ordre)) return setErreur("Cet ordre existe déjà dans cette formation.");

    let contenu;
    if (isTexte) {
      const nettoyes = blocs
        .map((b) => ({
          type: String(b.type || "texte").toLowerCase().trim(),
          titre: String(b.titre || "").trim(),
          texte: String(b.texte || ""),
          code: String(b.code || ""),
          langage: String(b.langage || "").trim(),
          consigne: String(b.consigne || ""),
          codeAvant: String(b.codeAvant || ""),
          codeApres: String(b.codeApres || ""),
          options: (b.options || []).map((o) => String(o || "").trim()).filter(Boolean),
          bonneReponse: String(b.bonneReponse || "").trim(),
          points: (b.points || []).map((p) => String(p || "").trim()).filter(Boolean),
          prochaineLecon: String(b.prochaineLecon || ""),
        }))
        .filter((b) => {
          if (b.type === "texte") return !!b.texte.trim();
          if (b.type === "code") return !!b.code.trim() || !!b.texte.trim();
          if (b.type === "exercice") return !!b.consigne.trim() || !!b.texte.trim();
          if (b.type === "resume") return b.points.length > 0 || !!b.prochaineLecon.trim();
          return false;
        });

      if (!nettoyes.length) return setErreur("Ajoute au moins une leçon.");

      for (let idx = 0; idx < nettoyes.length; idx++) {
        const b = nettoyes[idx];
        const n = idx + 1;
        if (!TYPES_BLOC.includes(b.type)) return setErreur(`Leçon ${n} : Type de bloc invalide.`);
        if (b.type === "texte" && !b.texte.trim()) return setErreur(`Leçon ${n} (Texte) : le texte est obligatoire.`);
        if (b.type === "code" && !b.code.trim() && !b.texte.trim()) return setErreur(`Leçon ${n} (Code) : le code est obligatoire.`);
        if (b.type === "exercice" && !b.consigne.trim() && !b.texte.trim()) return setErreur(`Leçon ${n} (Exercice) : la consigne est obligatoire.`);
        if (b.type === "exercice" && b.options.length < 2) return setErreur(`Leçon ${n} (Exercice) : ajoute au moins 2 options.`);
        if (b.type === "exercice" && !b.bonneReponse) return setErreur(`Leçon ${n} (Exercice) : choisis la bonne réponse.`);
        if (b.type === "resume" && !b.points.length) return setErreur(`Leçon ${n} (Résumé) : ajoute au moins 1 point à retenir.`);
      }

      const quizValide = quizFin
        .map((q) => ({
          question: String(q.question || "").trim(),
          options: (q.options || []).map((o) => String(o || "").trim()),
          bonneReponse: Number(q.bonneReponse) || 0,
        }))
        .filter((q) => q.question);

      if (!quizValide.length) return setErreur("Ajoute au moins une question complète pour le quiz de fin.");
      for (let idx = 0; idx < quizValide.length; idx++) {
        const q = quizValide[idx];
        if (q.options.length !== 4 || q.options.some((o) => !o)) {
          return setErreur(`Question ${idx + 1} du quiz : remplis les 4 options.`);
        }
        if (!Number.isInteger(q.bonneReponse) || q.bonneReponse < 0 || q.bonneReponse > 3) {
          return setErreur(`Question ${idx + 1} du quiz : choisis la bonne réponse.`);
        }
      }

      contenu = {
        type: "texte",
        texte: nettoyes.map((b) => b.texte || b.consigne || b.code || b.points.join(" ")).join("\n\n"),
        blocs: nettoyes,
        quizFin: quizValide,
      };
    } else {
      if (!form.urlContenu.trim()) return setErreur("Ajoute le lien du contenu.");
      contenu = { type: form.typeContenu, url: form.urlContenu.trim() };
    }

    setEnvoi(true);
    try {
      const res = await fetch(`${API}/modules`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ titreModule: form.titreModule.trim(), descriptionModule: form.descriptionModule.trim(), ordre, numFormation: Number(form.numFormation), contenu }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Erreur pendant la création du module.");
      setSucces("Module créé avec succès !");
      router.push(`/dashboard/formateur/modules?formation=${form.numFormation}`);
      router.refresh();
    } catch (err) { setErreur(err.message); }
    finally { setEnvoi(false); }
  };

  if (chargement) return (<main className={styles.page}><div className={styles.container}><div className={styles.emptyLessons}><div className={styles.spinner}></div>Chargement des formations...</div></div></main>);

  const TYPE_CONTENU = [
    { v: "texte", Icon: Type, t: "Cours texte", d: "Texte + Code + Exercice + Quiz" },
    { v: "video", Icon: Video, t: "Vidéo", d: "YouTube / lien vidéo" },
    { v: "pdf", Icon: FileText, t: "PDF", d: "Document PDF" },
    { v: "url", Icon: Link2, t: "Lien externe", d: "Site / ressource" },
  ];
  const TYPE_BLOC = [
    { v: "texte", Icon: Type, t: "Texte" },
    { v: "code", Icon: Code2, t: "Code" },
    { v: "exercice", Icon: PenLine, t: "Exercice" },
    { v: "resume", Icon: Sparkles, t: "Résumé" },
  ];

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <header className={styles.header}>
          <div>
            <Link href="/dashboard/formateur/modules" className={styles.back}><ArrowLeft size={16} /> Retour aux modules</Link>
            <div><span className={styles.eyebrow}><GraduationCap size={13} /> Espace formateur</span></div>
            <h1>Créer un module</h1>
            <p>Choisis une formation, écris tes leçons, ajoute le quiz.</p>
          </div>
          <Link href="/dashboard/formateur" className={styles.dashboardButton}><LayoutDashboard size={16} /> Tableau de bord</Link>
        </header>

        <div className={styles.steps}>
          <div className={`${styles.step} ${styles.active}`}><span><Briefcase size={15} /></span><div><strong>Module</strong><small>Infos</small></div></div>
          <div className={styles.stepLine} />
          <div className={`${styles.step} ${styles.active}`}><span><Library size={15} /></span><div><strong>Contenu</strong><small>{isTexte ? `${blocs.length} leçon(s)` : "Vidéo / PDF / Lien"}</small></div></div>
          <div className={styles.stepLine} />
          <div className={`${styles.step} ${isTexte ? styles.active : ""}`}><span><Trophy size={15} /></span><div><strong>Quiz</strong><small>{isTexte ? `${quizFin.length} question(s)` : "Pas pour ce type"}</small></div></div>
        </div>

        {erreur && <div className={styles.alertError}><AlertTriangle size={16} /> {erreur}</div>}
        {succes && <div className={styles.alertSuccess}><CircleCheck size={16} /> {succes}</div>}

        <form onSubmit={enregistrer}>
          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <div className={styles.sectionNumber}><FolderOpen size={20} /></div>
              <div><h2>Dans quelle formation ?</h2><p>Recherche ta formation, puis écris ton module.</p></div>
            </div>

            <div className={styles.searchRow}>
              <span className={styles.searchIcon}><Search size={18} /></span>
              <input type="text" placeholder="Rechercher une formation..." value={recherche} onChange={(e) => setRecherche(e.target.value)} />
            </div>
            <div className={styles.catRow}>
              {CATEGORIES.map((c) => (
                <button key={c} type="button" className={categorie === c ? styles.catActive : styles.cat} onClick={() => setCategorie(c)}>{c}</button>
              ))}
            </div>

            <div className={styles.formGrid}>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span><BookOpen size={14} /> Formation <b>*</b></span>
                <select name="numFormation" value={form.numFormation} onChange={modifierForm} disabled={envoi} required>
                  <option value="">Sélectionner une formation</option>
                  {formationsFiltrees.map((f) => (
                    <option key={f.numFormation} value={f.numFormation}>{f.titre} — {categorieDe(f)}</option>
                  ))}
                </select>
                {formations.length > 0 && formationsFiltrees.length === 0 && <small>Aucune formation dans cette catégorie / recherche.</small>}
              </label>

              {formationSelectionnee && (
                <div className={`${styles.formationInfo} ${styles.fullWidth}`}>
                  <div className={styles.formationIcon}><BookOpen size={20} /></div>
                  <div><span>Formation sélectionnée • {categorieDe(formationSelectionnee)}</span><strong>{formationSelectionnee.titre}</strong><small>{modulesExistants.length} module(s) existant(s)</small></div>
                </div>
              )}
              <label className={styles.field}>
                <span><Hash size={14} /> Ordre du module <b>*</b></span>
                <input type="number" name="ordre" min="1" value={form.ordre} onChange={modifierForm} disabled={!form.numFormation || envoi} required />
                <small>Proposé automatiquement.</small>
              </label>
              <div className={styles.orderHelp}><Layers size={18} /><p>Les modules se suivent dans l&apos;ordre.</p></div>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span><Heading1 size={14} /> Titre du module <b>*</b></span>
                <input type="text" name="titreModule" maxLength="150" placeholder="Écris le titre du module..." value={form.titreModule} onChange={modifierForm} required />
                <small>{form.titreModule.length}/150</small>
              </label>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span><AlignLeft size={14} /> Description</span>
                <textarea name="descriptionModule" maxLength="255" rows="2" placeholder="En 1 phrase, ce que l'apprenant va apprendre..." value={form.descriptionModule} onChange={modifierForm} />
              </label>
            </div>
          </section>

          {form.numFormation && (
            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <div className={styles.sectionNumber}><ListOrdered size={20} /></div>
                <div><h2>Modules déjà dans cette formation</h2><p>Pour ne pas créer 2 fois le même.</p></div>
              </div>
              {chargementModules ? <div className={styles.loadingModules}><div className={styles.spinner}></div>Chargement...</div>
                : modulesExistants.length > 0 ? (
                  <div className={styles.lessonList}>
                    {modulesExistants.map((m) => (
                      <div className={styles.lessonItem} key={m.codeModule || m.numModule || m.ordre}>
                        <div className={styles.lessonNumber}>{String(m.ordre).padStart(2, "0")}</div>
                        <div className={styles.lessonDetails}><strong>{m.titreModule}</strong><span>Module {m.ordre}</span></div>
                        <span className={styles.lessonStatus}><Check size={12} /> Déjà créé</span>
                      </div>
                    ))}
                    <div className={styles.newLesson}><Plus size={18} /><div><strong>Nouveau module</strong><small>Ordre proposé : {form.ordre || "1"}</small></div></div>
                  </div>
                ) : <div className={styles.emptyLessons}><BookOpen size={28} /><strong>Aucun module pour le moment</strong><p>Ce sera le premier module de cette formation.</p></div>}
            </section>
          )}

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <div className={styles.sectionNumber}><Library size={20} /></div>
              <div><h2>Contenu</h2><p>Choisis un type, puis écris les leçons.</p></div>
            </div>

            <div className={styles.typeGrid}>
              {TYPE_CONTENU.map(({ v, Icon, t, d }) => (
                <button key={v} type="button" className={`${styles.typeCard} ${form.typeContenu === v ? styles.typeActive : ""}`} onClick={() => setForm((a) => ({ ...a, typeContenu: v }))}>
                  <span className={styles.typeEmoji}><Icon size={22} /></span>
                  <strong>{t}</strong><small>{d}</small>
                  {form.typeContenu === v && <span className={styles.typeCheck}><Check size={12} /></span>}
                </button>
              ))}
            </div>

            {!isTexte ? (
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span><Link2 size={14} /> {form.typeContenu === "video" ? "Lien de la vidéo" : form.typeContenu === "pdf" ? "Lien du PDF" : "Lien"} <b>*</b></span>
                <input type="url" name="urlContenu" value={form.urlContenu} onChange={modifierForm}
                  placeholder={form.typeContenu === "video" ? "https://www.youtube.com/watch?v=..." : form.typeContenu === "pdf" ? "https://.../document.pdf" : "https://..."} required />
              </label>
            ) : (
              <div>
                <div className={styles.blocHint}><strong>Leçons — {blocs.length}</strong><span>Chaque leçon = un écran pour l&apos;apprenant, dans l&apos;ordre que tu choisis : Texte → Code → Exercice → Résumé.</span></div>

                {blocs.map((bloc, i) => (
                  <div key={i} className={styles.blocCard}>
                    <div className={styles.blocHead}>
                      <span className={styles.blocNum}><ListChecks size={14} /> Leçon {i + 1}</span>
                      <div className={styles.blocTypes}>
                        {TYPE_BLOC.map(({ v, Icon, t }) => (
                          <button key={v} type="button" className={`${styles.miniType} ${bloc.type === v ? styles.miniActive : ""}`} onClick={() => modifierBloc(i, "type", v)}>
                            <Icon size={14} /> {t}
                          </button>
                        ))}
                      </div>
                      <div className={styles.blocActions}>
                        <button type="button" onClick={() => deplacerBloc(i, -1)} disabled={i === 0} title="Monter"><ChevronUp size={16} /></button>
                        <button type="button" onClick={() => deplacerBloc(i, 1)} disabled={i === blocs.length - 1} title="Descendre"><ChevronDown size={16} /></button>
                        {blocs.length > 1 && <button type="button" className={styles.deleteBtn} onClick={() => supprimerBloc(i)} title="Supprimer la leçon"><Trash2 size={16} /></button>}
                      </div>
                    </div>

                    <label className={styles.field}>
                      <span><Heading1 size={14} /> Titre de la leçon</span>
                      <input type="text" placeholder="Écris le titre de la leçon..." value={bloc.titre} onChange={(e) => modifierBloc(i, "titre", e.target.value)} />
                    </label>

                    {bloc.type === "texte" && (
                      <label className={styles.field}><span><AlignLeft size={14} /> Texte du cours <b>*</b></span>
                        <textarea rows="5" placeholder="Écris ton cours ici, en phrases simples..." value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} />
                      </label>
                    )}
                    {bloc.type === "code" && (
                      <div>
                        <label className={styles.field}><span><Lightbulb size={14} /> Explication (optionnel)</span>
                          <textarea rows="2" placeholder="Explique ce que fait le code..." value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} />
                        </label>
                        <div className={styles.formGrid}>
                          <label className={styles.field}><span><Terminal size={14} /> Langage / Logiciel</span>
                            <input type="text" placeholder="Écris ce que tu veux : C, Rust, Go, Kotlin, Dart, Word, Excel..." value={bloc.langage || ""} onChange={(e) => modifierBloc(i, "langage", e.target.value)} />
                            <small>Champ libre — tu écris ce que tu veux.</small>
                          </label>
                          <label className={`${styles.field} ${styles.fullWidth}`}><span><Code2 size={14} /> Code <b>*</b></span>
                            <textarea className={styles.codeInput} rows="6" placeholder="Écris ton code / ta formule ici..." value={bloc.code} onChange={(e) => modifierBloc(i, "code", e.target.value)} />
                          </label>
                        </div>
                      </div>
                    )}
                    {bloc.type === "exercice" && (
                      <div>
                        <label className={styles.field}><span><Target size={14} /> Consigne <b>*</b></span>
                          <textarea rows="2" placeholder="Écris la consigne..." value={bloc.consigne} onChange={(e) => modifierBloc(i, "consigne", e.target.value)} />
                        </label>
                        <div className={styles.formGrid} style={{ marginBottom: 14 }}>
                          <label className={styles.field}><span><Code2 size={14} /> Code avant le trou</span>
                            <input type="text" placeholder="Vide si le trou est au début" value={bloc.codeAvant || ""} onChange={(e) => modifierBloc(i, "codeAvant", e.target.value)} />
                          </label>
                          <label className={styles.field}><span><Code2 size={14} /> Code après le trou</span>
                            <input type="text" placeholder='Ex : ("Bonjour");' value={bloc.codeApres || ""} onChange={(e) => modifierBloc(i, "codeApres", e.target.value)} />
                            <small>L&apos;apprenant verra : ____ {bloc.codeApres || ""}</small>
                          </label>
                        </div>
                        <label className={styles.field}><span><ListChecks size={14} /> Options cliquables <b>*</b></span>
                          {(bloc.options || []).map((opt, oi) => (
                            <div key={oi} className={styles.listRow}>
                              <input type="text" placeholder={`Option ${oi + 1}`} value={opt} onChange={(e) => modifierListe(i, "options", oi, e.target.value)} />
                              <button type="button" className={styles.deleteBtn} onClick={() => supprimerListe(i, "options", oi)} title="Supprimer l'option"><X size={16} /></button>
                            </div>
                          ))}
                          <div><button type="button" className={styles.addBtn} onClick={() => ajouterListe(i, "options")}><Plus size={15} /> Ajouter une option</button></div>
                        </label>
                        <label className={styles.field}><span><CircleCheck size={14} /> Bonne réponse <b>*</b></span>
                          <select value={bloc.bonneReponse || ""} onChange={(e) => modifierBloc(i, "bonneReponse", e.target.value)}>
                            <option value="">-- Choisir --</option>
                            {(bloc.options || []).filter((o) => o?.trim()).map((o, oi) => <option key={oi} value={o}>{o}</option>)}
                          </select>
                        </label>
                        <div className={styles.blocHint}><span><Eye size={13} style={{ verticalAlign: "-2px" }} /> Aperçu apprenant : <b>{bloc.codeAvant} ____ {bloc.codeApres}</b> + boutons [{(bloc.options || []).filter(Boolean).join(" / ")}]</span></div>
                      </div>
                    )}
                    {bloc.type === "resume" && (
                      <div>
                        <label className={styles.field}><span><Sparkles size={14} /> Points à retenir <b>*</b></span>
                          {(bloc.points || []).map((pt, pi) => (
                            <div key={pi} className={styles.listRow}>
                              <Sparkles size={16} />
                              <input type="text" placeholder="Écris un point à retenir..." value={pt} onChange={(e) => modifierListe(i, "points", pi, e.target.value)} />
                              <button type="button" className={styles.deleteBtn} onClick={() => supprimerListe(i, "points", pi)} title="Supprimer le point"><X size={16} /></button>
                            </div>
                          ))}
                          <div><button type="button" className={styles.addBtn} onClick={() => ajouterListe(i, "points")}><Plus size={15} /> Ajouter un point</button></div>
                        </label>
                        <label className={styles.field}><span><ArrowLeft size={14} style={{ transform: "rotate(180deg)" }} /> Dans la prochaine leçon...</span>
                          <textarea rows="2" placeholder="Écris ce que l'apprenant verra après..." value={bloc.prochaineLecon || ""} onChange={(e) => modifierBloc(i, "prochaineLecon", e.target.value)} />
                        </label>
                      </div>
                    )}
                  </div>
                ))}

                <div className={styles.addRow}>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterBloc("texte")}><Plus size={15} /> Texte</button>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterBloc("code")}><Plus size={15} /> Code</button>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterBloc("exercice")}><Plus size={15} /> Exercice</button>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterBloc("resume")}><Plus size={15} /> Résumé</button>
                </div>
              </div>
            )}
          </section>

          {isTexte && (
            <section className={styles.section}>
              <div className={styles.sectionHeading}>
                <div className={styles.sectionNumber}><Trophy size={20} /></div>
                <div><h2>Quiz de fin de module</h2><p>Pour débloquer le module suivant. Pas de tentative, juste réussir pour passer.</p></div>
              </div>
              <div className={styles.quizInfo}><Trophy size={18} /><p><strong>Comment ça marche ?</strong> L&apos;apprenant lit les leçons, passe ce quiz, et s&apos;il réussit, le module suivant se débloque.</p></div>
              {quizFin.map((q, qi) => (
                <div key={qi} className={styles.quizCard}>
                  <div className={styles.blocHead}>
                    <span className={styles.blocNum}><HelpCircle size={14} /> Question {qi + 1}</span>
                    {quizFin.length > 1 && <button type="button" className={styles.deleteBtn} onClick={() => supprimerQuestion(qi)} title="Supprimer la question"><Trash2 size={16} /></button>}
                  </div>
                  <label className={styles.field}><span><HelpCircle size={14} /> Question <b>*</b></span>
                    <input type="text" placeholder="Écris ta question..." value={q.question} onChange={(e) => modifierQuiz(qi, "question", e.target.value)} />
                  </label>
                  <div className={styles.optionsGrid}>
                    {q.options.map((opt, oi) => (
                      <label key={oi} className={`${styles.optionRow} ${q.bonneReponse === oi ? styles.optionCorrect : ""}`}>
                        <input type="radio" name={`bonne-${qi}`} checked={q.bonneReponse === oi} onChange={() => modifierQuiz(qi, "bonneReponse", oi)} />
                        <span>{["A", "B", "C", "D"][oi]}</span>
                        <input type="text" placeholder={`Option ${["A", "B", "C", "D"][oi]}`} value={opt} onChange={(e) => modifierOption(qi, oi, e.target.value)} />
                        {q.bonneReponse === oi && <b className={styles.badgeCorrect}><Check size={12} /> Bonne réponse</b>}
                      </label>
                    ))}
                  </div>
                  {q.question.trim() && q.options.some((o) => !String(o || "").trim()) && (
                    <small className={styles.inlineWarn}><AlertTriangle size={14} /> Remplis les 4 options pour que cette question soit acceptée.</small>
                  )}
                </div>
              ))}
              <button type="button" className={styles.addBtn} onClick={ajouterQuestion}><Plus size={15} /> Ajouter une question</button>
            </section>
          )}

          <footer className={styles.footer}>
            <Link href="/dashboard/formateur/modules" className={styles.cancelButton}><X size={15} /> Annuler</Link>
            <button type="submit" className={styles.submitButton} disabled={envoi || chargement || chargementModules}><Save size={15} /> {envoi ? "Enregistrement..." : "Créer le module"}</button>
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