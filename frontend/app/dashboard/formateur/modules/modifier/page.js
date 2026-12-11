// frontend/app/dashboard/formateur/modules/modifier/page.js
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

const TYPES_BLOC = ["texte", "code", "exercice", "resume"];

const NOUVEAU_BLOC = (type = "texte") => ({
  type, titre: "", texte: "", code: "", langage: "",
  consigne: "", codeAvant: "", codeApres: "",
  options: ["", ""], bonneReponse: "",
  points: [""], prochaineLecon: "",
});
const NOUVELLE_QUESTION = () => ({ question: "", options: ["", "", "", ""], bonneReponse: 0 });
const NOUVEAU_CONTENU = (type = "video") => ({ type, titre: "", url: "", description: "" });

// Le backend peut renvoyer contenu en string JSON, en objet, ou en texte brut
function parserContenu(brut) {
  if (!brut) return { type: "texte", texte: "" };
  if (typeof brut === "object") return brut;
  try { return JSON.parse(brut); }
  catch { return { type: "texte", texte: String(brut) }; }
}

// FIX CONTENU : normalise video / pdf / url depuis tous les formats
// Backend nouveau : contenus: [{type:"video", url}]
// Ancien : {type:"video", url} seul
// Ancien IA : {type:"lien", lien} / {type:"link", link} / {type:"document", url}
function normaliserContenus(contenu) {
  if (Array.isArray(contenu?.contenus) && contenu.contenus.length) {
    return contenu.contenus.map((c) => {
      if (typeof c === "string") {
        const url = c.trim();
        let type = "url";
        if (/youtube|youtu\.be|\.mp4|\.webm/i.test(url)) type = "video";
        else if (/\.pdf/i.test(url)) type = "pdf";
        return { type, titre: "", url, description: "" };
      }
      let raw = String(c?.type || c?.typeContenu || "url").toLowerCase().trim();
      if (raw === "lien" || raw === "link") raw = "url";
      if (raw === "document" || raw === "fichier") raw = "pdf";
      if (raw === "youtube") raw = "video";
      if (!["video", "pdf", "url"].includes(raw)) raw = "url";
      return {
        type: raw,
        titre: String(c?.titre || c?.nom || ""),
        url: String(c?.url || c?.lien || c?.link || c?.src || ""),
        description: String(c?.description || ""),
      };
    }).filter((c) => c.url.trim());
  }
  if (Array.isArray(contenu?.ressources) && contenu.ressources.length) {
    return normaliserContenus({ contenus: contenu.ressources });
  }
  if (contenu?.url && ["video", "pdf", "url"].includes(String(contenu?.type || "").toLowerCase())) {
    return [{ type: String(contenu.type).toLowerCase(), titre: String(contenu.titre || ""), url: String(contenu.url), description: String(contenu.description || "") }];
  }
  if (typeof contenu?.texte === "string" && /^https?:\/\//i.test(contenu.texte.trim())) {
    const url = contenu.texte.trim();
    let type = "url";
    if (/youtube|youtu\.be|\.mp4/i.test(url)) type = "video";
    else if (/\.pdf/i.test(url)) type = "pdf";
    return [{ type, titre: "", url, description: "" }];
  }
  return [];
}

function normaliserBlocs(contenu) {
  if (Array.isArray(contenu?.blocs) && contenu.blocs.length) {
    return contenu.blocs.map((b) => {
      // FIX : mappe les anciens types IA cours/lesson/introduction -> texte
      let t = String(b.type || "texte").toLowerCase().trim();
      const map = { cours: "texte", lesson: "texte", lecon: "texte", leçon: "texte", introduction: "texte", chapitre: "texte", article: "texte", text: "texte", texte_long: "texte" };
      if (map[t]) t = map[t];
      return {
        type: TYPES_BLOC.includes(t) ? t : "texte",
        titre: String(b.titre || ""),
        // FIX : b.texte OU b.contenu OU b.description, sinon bloc IA = vide
        texte: String(b.texte ?? b.contenu ?? b.description ?? b.explication ?? ""),
        code: String(b.code || ""),
        langage: String(b.langage || ""),
        consigne: String(b.consigne || b.question || ""),
        codeAvant: String(b.codeAvant || ""),
        codeApres: String(b.codeApres || ""),
        options: Array.isArray(b.options) && b.options.length ? b.options.map((o) => String(typeof o === "string" ? o : o?.libelle ?? o?.texte ?? "")) : ["", ""],
        bonneReponse: String(b.bonneReponse ?? b.solution ?? ""),
        points: Array.isArray(b.points) && b.points.length ? b.points.map((p) => String(p ?? "")) : [""],
        prochaineLecon: String(b.prochaineLecon || ""),
      };
    });
  }
  // Ancien format : un seul texte
  return [{ ...NOUVEAU_BLOC("texte"), texte: String(contenu?.texte || contenu?.contenu || "") }];
}

function normaliserQuiz(contenu) {
  if (Array.isArray(contenu?.quizFin) && contenu.quizFin.length) {
    return contenu.quizFin.map((q) => {
      let options = [];
      let bonneReponse = 0;
      if (Array.isArray(q.options)) {
        options = q.options.map((o) => String(typeof o === "string" ? o : o?.libelle ?? o?.texte ?? ""));
        bonneReponse = Number(q.bonneReponse) || 0;
      } else if (Array.isArray(q.reponses)) {
        options = q.reponses.map((r) => String(typeof r === "string" ? r : r?.libelle ?? r?.texte ?? ""));
        const idx = q.reponses.findIndex((r) => typeof r === "object" && (r?.esCorrect ?? r?.estCorrecte ?? r?.correct ?? r?.isCorrect));
        bonneReponse = idx >= 0 ? idx : 0;
      }
      return {
        question: String(q.question || q.enonce || ""),
        options: [...options, "", "", "", ""].slice(0, 4),
        bonneReponse,
      };
    });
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
  const [contenus, setContenus] = useState([]);
  const [quizFin, setQuizFin] = useState([NOUVELLE_QUESTION()]);
  const isTexte = form.typeContenu === "texte";

  useEffect(() => {
    let actif = true;
    async function charger() {
      if (!idModule) { setErreur("Module introuvable : aucun id dans l'URL (?id=...)."); setChargement(false); return; }
      try {
        const token = getToken();
        if (!token) throw new Error("Session expirée. Veuillez vous reconnecter.");
        const res = await fetch(`${API}/modules/${encodeURIComponent(idModule)}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || data.error || `Erreur serveur ${res.status} : impossible de charger ce module. Vérifie les logs Render du backend pour GET /modules/${idModule}.`);
        const m = data.module || (Array.isArray(data.modules) ? data.modules[0] : null) || data;
        if (!m || (!m.titreModule && !m.numFormation && !m.contenu)) throw new Error("Module introuvable (réponse vide du backend).");
        const contenu = parserContenu(m.contenu);
        const contenusInit = normaliserContenus(contenu);
        const blocsInit = normaliserBlocs(contenu);
        // Si le module n'a QUE video/pdf/url (pas de blocs texte), on affiche ce type
        const aQueExterne = contenusInit.length > 0 && !blocsInit.some((b) => String(b.texte || b.consigne || b.code || "").trim() || (b.points || []).some((p) => String(p || "").trim()));
        if (!actif) return;
        setForm({
          titreModule: String(m.titreModule || ""),
          descriptionModule: String(m.descriptionModule || ""),
          ordre: String(m.ordre || "1"),
          numFormation: String(m.numFormation || ""),
          // FIX : si que externe -> video/pdf/url, sinon texte (blocs + contenus ensemble)
          typeContenu: aQueExterne ? contenusInit[0].type : "texte",
          urlContenu: String(aQueExterne ? contenusInit[0].url : contenusInit[0]?.url || contenu?.url || ""),
        });
        setBlocs(blocsInit);
        setContenus(contenusInit);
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
  const modifierQuiz = (i, field, value) => setQuizFin((p) => p.map((q, j) => (j === i ? { ...q, [field]: value } : q)));
  const modifierOption = (qi, oi, value) => setQuizFin((p) => p.map((q, j) => {
    if (j !== qi) return q;
    const options = [...q.options]; options[oi] = value;
    return { ...q, options };
  }));
  const ajouterQuestion = () => setQuizFin((p) => [...p, NOUVELLE_QUESTION()]);
  const supprimerQuestion = (i) => { if (quizFin.length > 1) setQuizFin((p) => p.filter((_, j) => j !== i)); };

  // Contenus video / pdf / url
  const modifierContenu = (i, field, value) => setContenus((p) => p.map((c, j) => (j === i ? { ...c, [field]: value } : c)));
  const ajouterContenu = (type = "video") => setContenus((p) => [...p, NOUVEAU_CONTENU(type)]);
  const supprimerContenu = (i) => setContenus((p) => p.filter((_, j) => j !== i));

  const enregistrer = async (e) => {
    e.preventDefault();
    setErreur(""); setSucces("");
    if (!getToken()) return setErreur("Session expirée. Veuillez vous reconnecter.");
    if (!form.titreModule.trim()) return setErreur("Le titre du module est obligatoire.");
    const ordre = Number(form.ordre);
    if (!Number.isInteger(ordre) || ordre < 1) return setErreur("L'ordre doit être un entier positif.");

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
          if (b.type === "resume") return b.points.length > 0 || !!b.prochaineLecon.trim() || !!b.texte.trim();
          return false;
        });
      // FIX : en mode texte, on autorise blocs vides SI il y a des contenus video/pdf/url
      const contenusValides = contenus.map((c) => ({
        type: c.type,
        titre: String(c.titre || "").trim(),
        url: String(c.url || "").trim(),
        description: String(c.description || "").trim(),
      })).filter((c) => c.url);
      if (!nettoyes.length && !contenusValides.length) return setErreur("Ajoute au moins une leçon ou une ressource vidéo / PDF / lien.");
      for (let idx = 0; idx < nettoyes.length; idx++) {
        const b = nettoyes[idx]; const n = idx + 1;
        if (!TYPES_BLOC.includes(b.type)) return setErreur(`Leçon ${n} : Type de bloc invalide.`);
        if (b.type === "texte" && !b.texte.trim()) return setErreur(`Leçon ${n} (Texte) : le texte est obligatoire.`);
        if (b.type === "code" && !b.code.trim() && !b.texte.trim()) return setErreur(`Leçon ${n} (Code) : le code est obligatoire.`);
        if (b.type === "exercice" && !b.consigne.trim() && !b.texte.trim()) return setErreur(`Leçon ${n} (Exercice) : la consigne est obligatoire.`);
        if (b.type === "exercice" && b.options.length < 2) return setErreur(`Leçon ${n} (Exercice) : ajoute au moins 2 options.`);
        if (b.type === "exercice" && !b.bonneReponse) return setErreur(`Leçon ${n} (Exercice) : choisis la bonne réponse.`);
        if (b.type === "resume" && !b.points.length && !b.texte.trim()) return setErreur(`Leçon ${n} (Résumé) : ajoute au moins 1 point à retenir.`);
      }
      const quizValide = quizFin
        .map((q) => ({ question: String(q.question || "").trim(), options: (q.options || []).map((o) => String(o || "").trim()), bonneReponse: Number(q.bonneReponse) || 0 }))
        .filter((q) => q.question);
      // FIX : quizFin n'est plus bloquant côté backend, on ne bloque pas si vide
      // Mais si une question est commencée, elle doit être complète
      for (let idx = 0; idx < quizValide.length; idx++) {
        const q = quizValide[idx];
        if (q.options.length !== 4 || q.options.some((o) => !o)) return setErreur(`Question ${idx + 1} du quiz : remplis les 4 options.`);
        if (!Number.isInteger(q.bonneReponse) || q.bonneReponse < 0 || q.bonneReponse > 3) return setErreur(`Question ${idx + 1} du quiz : choisis la bonne réponse.`);
      }
      // FIX CONTENU : on envoie TOUJOURS blocs + contenus + quizFin ensemble
      contenu = {
        type: "texte",
        texte: nettoyes.map((b) => b.texte || b.consigne || b.code || b.points.join(" ")).join("\n\n"),
        blocs: nettoyes,
        contenus: contenusValides,
        quizFin: quizValide,
      };
    } else {
      if (!form.urlContenu.trim()) return setErreur("Ajoute le lien du contenu.");
      // FIX CONTENU : en mode video/pdf/url seul, on garde aussi les blocs existants
      // et on envoie le format unifié {type:"texte", contenus:[...]} que le backend comprend
      const blocsExistants = blocs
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
          if (b.type === "resume") return b.points.length > 0 || !!b.prochaineLecon.trim() || !!b.texte.trim();
          return false;
        });
      contenu = {
        type: "texte",
        texte: blocsExistants.map((b) => b.texte).join("\n"),
        blocs: blocsExistants,
        contenus: [{ type: form.typeContenu, titre: "", url: form.urlContenu.trim(), description: "" }],
        quizFin: [],
      };
    }

    setEnvoi(true);
    try {
      const res = await fetch(`${API}/modules/${encodeURIComponent(idModule)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ titreModule: form.titreModule.trim(), descriptionModule: form.descriptionModule.trim(), ordre, numFormation: Number(form.numFormation), contenu }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || `Erreur serveur ${res.status} pendant la modification. Vérifie les logs Render du backend pour PUT /modules/${idModule}.`);
      setSucces("Module modifié avec succès !");
      router.push(`/dashboard/formateur/modules?formation=${form.numFormation}`);
      router.refresh();
    } catch (err) { setErreur(err.message); }
    finally { setEnvoi(false); }
  };

  if (chargement) return (<main className={styles.page}><div className={styles.container}><div className={styles.emptyLessons}>Chargement du module...</div></div></main>);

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
                <button key={v} type="button" className={`${styles.typeCard} ${form.typeContenu === v ? styles.typeActive : ""}`} onClick={() => {
                  // FIX : quand on passe de video/pdf/url -> texte, on garde l'URL en contenus
                  if (v === "texte" && !isTexte && form.urlContenu.trim()) {
                    setContenus((p) => p.length ? p : [{ type: form.typeContenu, titre: "", url: form.urlContenu.trim(), description: "" }]);
                  }
                  // Quand on passe de texte -> video/pdf/url, on met le 1er contenu en URL principale
                  if (v !== "texte" && isTexte && contenus.length > 0) {
                    setForm((a) => ({ ...a, typeContenu: v, urlContenu: contenus[0].url || "" }));
                    return;
                  }
                  setForm((a) => ({ ...a, typeContenu: v }));
                }}>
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
                        <button type="button" onClick={() => deplacerBloc(i, -1)} disabled={i === 0} title="Monter"><ChevronUp size={16} /></button>
                        <button type="button" onClick={() => deplacerBloc(i, 1)} disabled={i === blocs.length - 1} title="Descendre"><ChevronDown size={16} /></button>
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
                      <div>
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
                      </div>
                    )}
                    {bloc.type === "exercice" && (
                      <div>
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
                      </div>
                    )}
                    {bloc.type === "resume" && (
                      <div>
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

                {/* FIX CONTENU : ressources video / pdf / lien attachées au cours texte */}
                <div className={styles.blocHint} style={{ marginTop: 18 }}><strong>Ressources — {contenus.length}</strong><span>Vidéo / PDF / Lien affichés sous le cours côté apprenant. Optionnel.</span></div>
                {contenus.map((c, i) => (
                  <div key={i} className={styles.blocCard}>
                    <div className={styles.blocHead}>
                      <span className={styles.blocNum}>Ressource {i + 1}</span>
                      <div className={styles.blocTypes}>
                        {[{ v: "video", Icon: Video, t: "Vidéo" }, { v: "pdf", Icon: FileText, t: "PDF" }, { v: "url", Icon: Link2, t: "Lien" }].map(({ v, Icon, t }) => (
                          <button key={v} type="button" className={`${styles.miniType} ${c.type === v ? styles.miniActive : ""}`} onClick={() => modifierContenu(i, "type", v)}>
                            <Icon size={14} /> {t}
                          </button>
                        ))}
                      </div>
                      <div className={styles.blocActions}>
                        <button type="button" className={styles.deleteBtn} onClick={() => supprimerContenu(i)}><Trash2 size={16} /></button>
                      </div>
                    </div>
                    <div className={styles.formGrid}>
                      <label className={styles.field}><span>Titre de la ressource</span>
                        <input type="text" placeholder="Ex : Vidéo d'introduction..." value={c.titre} onChange={(e) => modifierContenu(i, "titre", e.target.value)} />
                      </label>
                      <label className={`${styles.field} ${styles.fullWidth}`}><span>URL <b>*</b></span>
                        <input type="url" placeholder="https://..." value={c.url} onChange={(e) => modifierContenu(i, "url", e.target.value)} />
                      </label>
                    </div>
                  </div>
                ))}
                <div className={styles.addRow}>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterContenu("video")}><Plus size={15} /> Vidéo</button>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterContenu("pdf")}><Plus size={15} /> PDF</button>
                  <button type="button" className={styles.addBtn} onClick={() => ajouterContenu("url")}><Plus size={15} /> Lien</button>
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
                  {q.question.trim() && q.options.some((o) => !String(o || "").trim()) && (
                    <small style={{ color: "#d93025" }}>⚠ Remplis les 4 options pour que cette question soit acceptée.</small>
                  )}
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