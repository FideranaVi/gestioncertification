"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft, LayoutDashboard, Video, FileText, Link2, Type,
  Code2, PenLine, Sparkles, Plus, Trash2, ChevronUp, ChevronDown,
  Check, AlertTriangle, Trophy,
} from "lucide-react";
import styles from "./modifier.module.css";
import { obtenirApiFormateur } from "@/lib/api";
const API = obtenirApiFormateur();

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("token") || sessionStorage.getItem("token") || "";
}

const NOUVEAU_BLOC = (type = "texte") => ({
  type, titre: "", texte: "", code: "", langage: "",
  consigne: "", codeAvant: "", codeApres: "",
  options: ["", ""], bonneReponse: "",
  points: [""], prochaineLecon: "",
});
const NOUVELLE_QUESTION = () => ({ question: "", options: ["", "", "", ""], bonneReponse: 0 });

// Normalise un ancien module -> nouveau format blocs
function normaliserBlocs(contenu) {
  if (!contenu) return [NOUVEAU_BLOC("texte")];
  if (Array.isArray(contenu.blocs) && contenu.blocs.length) {
    return contenu.blocs.map((b) => ({
      type: b.type || "texte",
      titre: b.titre || "",
      texte: b.texte || "",
      code: b.code || "",
      langage: String(b.langage || ""),
      consigne: b.consigne || "",
      codeAvant: b.codeAvant || "",
      codeApres: b.codeApres || "",
      options: Array.isArray(b.options) && b.options.length ? b.options : ["", ""],
      bonneReponse: b.bonneReponse || "",
      points: Array.isArray(b.points) && b.points.length ? b.points : [""],
      prochaineLecon: b.prochaineLecon || "",
    }));
  }
  // Ancien format : un seul texte
  return [{ ...NOUVEAU_BLOC("texte"), texte: String(contenu.texte || contenu.contenu || "") }];
}
function normaliserQuiz(contenu) {
  if (contenu?.quizFin?.length) {
    return contenu.quizFin.map((q) => ({
      question: q.question || "",
      options: Array.isArray(q.options) && q.options.length === 4 ? q.options : ["", "", "", ""],
      bonneReponse: Number(q.bonneReponse) || 0,
    }));
  }
  return [NOUVELLE_QUESTION()];
}

function FormulaireModification() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const idModule = searchParams.get("id") || searchParams.get("numModule") || searchParams.get("codeModule");

  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");
  const [succes, setSucces] = useState("");
  const [form, setForm] = useState({ titreModule: "", descriptionModule: "", ordre: "1", numFormation: "", typeContenu: "texte", urlContenu: "" });
  const [blocs, setBlocs] = useState([NOUVEAU_BLOC("texte")]);
  const [quizFin, setQuizFin] = useState([NOUVELLE_QUESTION()]);
  const isTexte = form.typeContenu === "texte";

  useEffect(() => {
    let actif = true;
    async function charger() {
      if (!idModule) { setErreur("Module introuvable."); setChargement(false); return; }
      try {
        const res = await fetch(`${API}/modules/${idModule}`, { headers: { Authorization: `Bearer ${getToken()}` }, cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Impossible de charger le module.");
        const m = data.module || data;
        let contenu = m.contenu;
        if (typeof contenu === "string") { try { contenu = JSON.parse(contenu); } catch { contenu = { type: "texte", texte: contenu }; } }
        if (!actif) return;
        setForm({
          titreModule: m.titreModule || "",
          descriptionModule: m.descriptionModule || "",
          ordre: String(m.ordre || "1"),
          numFormation: String(m.numFormation || ""),
          typeContenu: contenu?.type || "texte",
          urlContenu: contenu?.url || "",
        });
        setBlocs(normaliserBlocs(contenu));
        setQuizFin(normaliserQuiz(contenu));
      } catch (e) { if (actif) setErreur(e.message); }
      finally { if (actif) setChargement(false); }
    }
    charger();
    return () => { actif = false; };
  }, [idModule]);

  const modifierForm = (e) => {
    const { name, value } = e.target;
    setForm((a) => ({ ...a, [name]: value }));
    setErreur(""); setSucces("");
  };
  const modifierBloc = (i, field, value) => setBlocs((p) => p.map((b, j) => (j === i ? { ...b, [field]: value } : b)));
  const ajouterBloc = (type = "texte") => setBlocs((p) => [...p, NOUVEAU_BLOC(type)]);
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
    if (!form.titreModule.trim()) return setErreur("Le titre du module est obligatoire.");
    let contenu;
    if (isTexte) {
      const valides = blocs.filter((b) => b.texte?.trim() || b.code?.trim() || b.consigne?.trim() || b.titre?.trim() || (b.points || []).some((p) => p?.trim()) || b.prochaineLecon?.trim() || b.codeApres?.trim() || (b.options || []).some((o) => o?.trim()));
      if (!valides.length) return setErreur("Ajoute au moins une leçon.");
      for (const b of valides) {
        if (b.type === "texte" && !b.texte.trim()) return setErreur("Chaque leçon Texte doit avoir du texte.");
        if (b.type === "code" && !b.code.trim()) return setErreur("Chaque leçon Code doit avoir du code.");
        if (b.type === "exercice" && !b.consigne.trim()) return setErreur("Chaque exercice doit avoir une consigne.");
        if (b.type === "exercice" && !(b.options || []).filter((o) => o?.trim()).length) return setErreur("Chaque exercice doit avoir des options.");
        if (b.type === "exercice" && !b.bonneReponse?.trim()) return setErreur("Choisis la bonne réponse de chaque exercice.");
        if (b.type === "resume" && !(b.points || []).some((p) => p?.trim())) return setErreur("Le résumé doit avoir au moins 1 point.");
      }
      const quizValide = quizFin.filter((q) => q.question.trim() && q.options.every((o) => o.trim()));
      if (!quizValide.length) return setErreur("Ajoute au moins une question complète pour le quiz de fin.");
      const nettoyes = valides.map((b) => ({
        ...b,
        langage: String(b.langage || "").trim(),
        options: (b.options || []).map((o) => String(o).trim()).filter(Boolean),
        points: (b.points || []).map((p) => String(p).trim()).filter(Boolean),
      }));
      contenu = { type: "texte", texte: nettoyes.map((b) => b.texte || b.consigne || b.code || (b.points || []).join(" ")).join("\n\n"), blocs: nettoyes, quizFin: quizValide };
    } else {
      if (!form.urlContenu.trim()) return setErreur("Ajoute le lien du contenu.");
      contenu = { type: form.typeContenu, url: form.urlContenu.trim() };
    }
    setEnvoi(true);
    try {
      const res = await fetch(`${API}/modules/${idModule}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ titreModule: form.titreModule.trim(), descriptionModule: form.descriptionModule.trim(), ordre: Number(form.ordre), numFormation: Number(form.numFormation), contenu }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Erreur pendant la modification.");
      setSucces("Module modifié avec succès !");
      router.push(`/dashboard/formateur/modules?formation=${form.numFormation}`);
      router.refresh();
    } catch (err) { setErreur(err.message); }
    finally { setEnvoi(false); }
  };

  if (chargement) return (<main className={styles.page}><div className={styles.container}><div className={styles.emptyLessons}>Chargement du module...</div></div></main>);

  const TYPE_CONTENU = [
    { v: "texte", Icon: Type, t: "Texte SoloLearn", d: "Texte + Code + Exercice + Quiz" },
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
            <span className={styles.eyebrow}>ESPACE FORMATEUR</span>
            <h1>Modifier un module</h1>
            <p>Modifie tes leçons, ton quiz. Tout est libre, tu écris ce que tu veux.</p>
          </div>
          <Link href="/dashboard/formateur" className={styles.dashboardButton}><LayoutDashboard size={16} /> Tableau de bord</Link>
        </header>

        {erreur && <div className={styles.alertError}><AlertTriangle size={16} /> {erreur}</div>}
        {succes && <div className={styles.alertSuccess}><Check size={16} /> {succes}</div>}

        <form onSubmit={enregistrer}>
          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <div className={styles.sectionNumber}>01</div>
              <div><h2>Infos du module</h2></div>
            </div>
            <div className={styles.formGrid}>
              <label className={styles.field}>
                <span>Ordre <b>*</b></span>
                <input type="number" name="ordre" min="1" value={form.ordre} onChange={modifierForm} required />
              </label>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span>Titre du module <b>*</b></span>
                <input type="text" name="titreModule" maxLength="150" placeholder="Écris le titre du module..." value={form.titreModule} onChange={modifierForm} required />
              </label>
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span>Description</span>
                <textarea name="descriptionModule" maxLength="255" rows="2" placeholder="En 1 phrase, ce que l'apprenant va apprendre..." value={form.descriptionModule} onChange={modifierForm} />
              </label>
            </div>
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeading}>
              <div className={styles.sectionNumber}>02</div>
              <div><h2>Contenu</h2></div>
            </div>
            <div className={styles.typeGrid}>
              {TYPE_CONTENU.map(({ v, Icon, t, d }) => (
                <button key={v} type="button" className={`${styles.typeCard} ${form.typeContenu === v ? styles.typeActive : ""}`} onClick={() => setForm((a) => ({ ...a, typeContenu: v }))}>
                  <span className={styles.typeEmoji}><Icon size={24} /></span>
                  <strong>{t}</strong><small>{d}</small>
                  {form.typeContenu === v && <span className={styles.typeCheck}><Check size={14} /></span>}
                </button>
              ))}
            </div>

            {!isTexte ? (
              <label className={`${styles.field} ${styles.fullWidth}`}>
                <span>Lien <b>*</b></span>
                <input type="url" name="urlContenu" value={form.urlContenu} onChange={modifierForm} required />
              </label>
            ) : (
              <div>
                <div className={styles.blocHint}><strong>Leçons — {blocs.length}</strong><span>Dans l&apos;ordre que tu choisis.</span></div>
                {blocs.map((bloc, i) => (
                  <div key={i} className={styles.blocCard}>
                    <div className={styles.blocHead}>
                      <span className={styles.blocNum}>Leçon {i + 1}</span>
                      <div className={styles.blocTypes}>
                        {TYPE_BLOC.map(({ v, Icon, t }) => (
                          <button key={v} type="button" className={`${styles.miniType} ${bloc.type === v ? styles.miniActive : ""}`} onClick={() => modifierBloc(i, "type", v)}>
                            <Icon size={14} /> {t}
                          </button>
                        ))}
                      </div>
                      <div className={styles.blocActions}>
                        <button type="button" onClick={() => deplacerBloc(i, -1)} disabled={i === 0}><ChevronUp size={16} /></button>
                        <button type="button" onClick={() => deplacerBloc(i, 1)} disabled={i === blocs.length - 1}><ChevronDown size={16} /></button>
                        {blocs.length > 1 && <button type="button" className={styles.deleteBtn} onClick={() => supprimerBloc(i)}><Trash2 size={16} /></button>}
                      </div>
                    </div>
                    <label className={styles.field}>
                      <span>Titre de la leçon</span>
                      <input type="text" placeholder="Écris le titre de la leçon..." value={bloc.titre} onChange={(e) => modifierBloc(i, "titre", e.target.value)} />
                    </label>
                    {bloc.type === "texte" && (
                      <label className={styles.field}><span>Texte du cours <b>*</b></span>
                        <textarea rows="5" placeholder="Écris ton cours ici..." value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} />
                      </label>
                    )}
                    {bloc.type === "code" && (
                      <>
                        <label className={styles.field}><span>Explication (optionnel)</span>
                          <textarea rows="2" placeholder="Explique ce que fait le code..." value={bloc.texte} onChange={(e) => modifierBloc(i, "texte", e.target.value)} />
                        </label>
                        <div className={styles.formGrid}>
                          <label className={styles.field}><span>Langage / Logiciel</span>
                            <input type="text" placeholder="Écris ce que tu veux : C, Rust, Go, Kotlin, Dart, Word, Excel..." value={bloc.langage || ""} onChange={(e) => modifierBloc(i, "langage", e.target.value)} />
                            <small>Champ libre — tu écris ce que tu veux.</small>
                          </label>
                          <label className={`${styles.field} ${styles.fullWidth}`}><span>Code <b>*</b></span>
                            <textarea className={styles.codeInput} rows="6" placeholder="Écris ton code / ta formule ici..." value={bloc.code} onChange={(e) => modifierBloc(i, "code", e.target.value)} />
                          </label>
                        </div>
                      </>
                    )}
                    {bloc.type === "exercice" && (
                      <>
                        <label className={styles.field}><span>Consigne <b>*</b></span>
                          <textarea rows="2" placeholder="Écris la consigne..." value={bloc.consigne} onChange={(e) => modifierBloc(i, "consigne", e.target.value)} />
                        </label>
                        <div className={styles.formGrid}>
                          <label className={styles.field}><span>Code avant le trou</span>
                            <input type="text" value={bloc.codeAvant || ""} onChange={(e) => modifierBloc(i, "codeAvant", e.target.value)} />
                          </label>
                          <label className={styles.field}><span>Code après le trou</span>
                            <input type="text" value={bloc.codeApres || ""} onChange={(e) => modifierBloc(i, "codeApres", e.target.value)} />
                          </label>
                        </div>
                        <label className={styles.field}><span>Options cliquables <b>*</b></span>
                          {(bloc.options || []).map((opt, oi) => (
                            <div key={oi} className={styles.optionRow} style={{ marginBottom: 6 }}>
                              <input type="text" placeholder={`Option ${oi + 1}`} value={opt} onChange={(e) => modifierListe(i, "options", oi, e.target.value)} />
                              <button type="button" className={styles.deleteBtn} onClick={() => supprimerListe(i, "options", oi)}>×</button>
                            </div>
                          ))}
                          <button type="button" className={styles.addBtn} onClick={() => ajouterListe(i, "options")}>+ Ajouter une option</button>
                        </label>
                        <label className={styles.field}><span>Bonne réponse <b>*</b></span>
                          <select value={bloc.bonneReponse || ""} onChange={(e) => modifierBloc(i, "bonneReponse", e.target.value)}>
                            <option value="">-- Choisir --</option>
                            {(bloc.options || []).filter((o) => o?.trim()).map((o, oi) => <option key={oi} value={o}>{o}</option>)}
                          </select>
                        </label>
                      </>
                    )}
                    {bloc.type === "resume" && (
                      <>
                        <label className={styles.field}><span>Points à retenir <b>*</b></span>
                          {(bloc.points || []).map((pt, pi) => (
                            <div key={pi} className={styles.optionRow} style={{ marginBottom: 6 }}>
                              <Sparkles size={16} />
                              <input type="text" placeholder="Écris un point à retenir..." value={pt} onChange={(e) => modifierListe(i, "points", pi, e.target.value)} />
                              <button type="button" className={styles.deleteBtn} onClick={() => supprimerListe(i, "points", pi)}>×</button>
                            </div>
                          ))}
                          <button type="button" className={styles.addBtn} onClick={() => ajouterListe(i, "points")}>+ Ajouter un point</button>
                        </label>
                        <label className={styles.field}><span>Dans la prochaine leçon...</span>
                          <textarea rows="2" placeholder="Écris ce que l'apprenant verra après..." value={bloc.prochaineLecon || ""} onChange={(e) => modifierBloc(i, "prochaineLecon", e.target.value)} />
                        </label>
                      </>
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
                <div className={styles.sectionNumber}>03</div>
                <div><h2>Quiz de fin de module</h2></div>
              </div>
              <div className={styles.quizInfo}><Trophy size={18} /><p>Pour débloquer le module suivant.</p></div>
              {quizFin.map((q, qi) => (
                <div key={qi} className={styles.quizCard}>
                  <div className={styles.blocHead}>
                    <span className={styles.blocNum}>Question {qi + 1}</span>
                    {quizFin.length > 1 && <button type="button" className={styles.deleteBtn} onClick={() => supprimerQuestion(qi)}><Trash2 size={16} /></button>}
                  </div>
                  <label className={styles.field}><span>Question <b>*</b></span>
                    <input type="text" placeholder="Écris ta question..." value={q.question} onChange={(e) => modifierQuiz(qi, "question", e.target.value)} />
                  </label>
                  <div className={styles.optionsGrid}>
                    {q.options.map((opt, oi) => (
                      <label key={oi} className={`${styles.optionRow} ${q.bonneReponse === oi ? styles.optionCorrect : ""}`}>
                        <input type="radio" name={`bonne-${qi}`} checked={q.bonneReponse === oi} onChange={() => modifierQuiz(qi, "bonneReponse", oi)} />
                        <span>{["A", "B", "C", "D"][oi]}</span>
                        <input type="text" placeholder={`Option ${["A", "B", "C", "D"][oi]}`} value={opt} onChange={(e) => modifierOption(qi, oi, e.target.value)} />
                        {q.bonneReponse === oi && <b className={styles.badgeCorrect}><Check size={13} /> Bonne réponse</b>}
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <button type="button" className={styles.addBtn} onClick={ajouterQuestion}>+ Ajouter une question</button>
            </section>
          )}

          <footer className={styles.footer}>
            <Link href="/dashboard/formateur/modules" className={styles.cancelButton}>Annuler</Link>
            <button type="submit" className={styles.submitButton} disabled={envoi || chargement}>{envoi ? "Enregistrement..." : "Enregistrer les modifications →"}</button>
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