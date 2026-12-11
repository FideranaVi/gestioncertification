
"use client";

import { Suspense, createElement, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "./formations.module.css";
import { obtenirApiApprenant } from "@/lib/api";

const API = obtenirApiApprenant();

function Icon({ name, size = 18 }) {
  const formes = {
    search: [["circle", { cx: 11, cy: 11, r: 7 }], ["path", { d: "m20 20-3.5-3.5" }]],
    calendar: [["rect", { x: 3, y: 5, width: 18, height: 16, rx: 2 }], ["path", { d: "M8 3v4M16 3v4M3 10h18" }]],
    clock: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "M12 7v5l3 2" }]],
    check: [["path", { d: "m4 12.5 5 5L20 6.5" }]],
    lock: [["rect", { x: 4, y: 11, width: 16, height: 9, rx: 2 }], ["path", { d: "M8 11V8a4 4 0 0 1 8 0v3" }]],
    play: [["path", { d: "m7 4 13 8-13 8V4Z", fill: "currentColor", stroke: "none" }]],
    file: [["path", { d: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" }], ["path", { d: "M14 3v5h5M9 13h6M9 17h6" }]],
    video: [["rect", { x: 3, y: 6, width: 13, height: 12, rx: 2 }], ["path", { d: "m16 10 5-3v10l-5-3" }]],
    link: [["path", { d: "M10 14a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.5 1.5" }], ["path", { d: "M14 10a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.5-1.5" }]],
    arrow: [["path", { d: "M4 12h15M13 6l6 6-6 6" }]],
    back: [["path", { d: "M20 12H5M11 18l-6-6 6-6" }]],
    chevron: [["path", { d: "m9 6 6 6-6 6" }]],
    close: [["path", { d: "M6 6l12 12M18 6 6 18" }]],
    award: [["circle", { cx: 12, cy: 9, r: 6 }], ["path", { d: "M8.5 14 7 22l5-3 5 3-1.5-8" }]],
    layers: [["path", { d: "m12 3 9 5-9 5-9-5 9-5Z" }], ["path", { d: "m3 13 9 5 9-5" }]],
    graduation: [["path", { d: "m2 9 10-5 10 5-10 5L2 9Z" }], ["path", { d: "M6 11.5V16a6 3 0 0 0 12 0v-4.5" }], ["path", { d: "M22 9v5" }]],
    checkCircle: [["circle", { cx: 12, cy: 12, r: 9 }], ["path", { d: "m8.5 12 2.5 2.5 5-5" }]],
    alert: [["path", { d: "M12 3 2 20h20L12 3Z" }], ["path", { d: "M12 10v4M12 17.5v.5" }]],
    code: [["path", { d: "m8 8-4 4 4 4M16 8l4 4-4 4" }]],
    edit: [["path", { d: "M12 20h9" }], ["path", { d: "M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z" }]],
    book: [["path", { d: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20" }], ["path", { d: "M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" }]]
  };

  const enfants = (formes[name] || formes.book).map(([tag, props], index) =>
    createElement(tag, { key: index, ...props })
  );

  return createElement("svg", {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    style: { display: "block", flexShrink: 0 }
  }, enfants);
}

function obtenirToken() {
  if (typeof window === "undefined") return "";
  return sessionStorage.getItem("token") || localStorage.getItem("token") || "";
}

async function requete(url, options = {}) {
  const token = obtenirToken();
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  if (typeof FormData === "undefined" || !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(`${API}${url}`, {
    ...options,
    headers,
    cache: "no-store"
  });

  const texte = await response.text();
  let data = {};

  try {
    data = texte ? JSON.parse(texte) : {};
  } catch {
    data = { message: texte };
  }

  if (!response.ok) {
    throw new Error(data.message || data.erreur || "Une erreur est survenue.");
  }

  return data;
}

function liste(data, cle) {
  if (Array.isArray(data)) return data;
  if (cle && Array.isArray(data?.[cle])) return data[cle];
  if (Array.isArray(data?.formations)) return data.formations;
  if (Array.isArray(data?.modules)) return data.modules;
  if (Array.isArray(data?.data)) return data.data;
  if (Array.isArray(data?.rows)) return data.rows;
  if (Array.isArray(data?.result)) return data.result;
  return [];
}

function parserObjet(valeur) {
  let resultat = valeur;

  for (let i = 0; i < 5; i++) {
    if (typeof resultat !== "string") break;

    const texte = resultat.trim();
    if (!texte) return "";

    try {
      resultat = JSON.parse(texte);
    } catch {
      return resultat;
    }
  }

  return resultat;
}

function obtenirUrl(url) {
  if (!url) return "";

  const valeur = String(url).trim();

  if (/^(https?:\/\/|blob:|data:|file:)/i.test(valeur)) return valeur;
  if (valeur.startsWith("/")) return valeur;

  if (
    /^www\./i.test(valeur) ||
    /^[a-z0-9-]+\.[a-z]{2,}(\/|$)/i.test(valeur)
  ) {
    return `https://${valeur}`;
  }

  return `/${valeur.replace(/^\/+/, "")}`;
}

function lireContenuModule(module) {
  if (!module) return {};

  const source =
    module.contenu ??
    module.urlContenu ??
    module.cheminFichier ??
    module.fichier ??
    module.mediaUrl ??
    module.lien ??
    module.lienSuggere ??
    module.url ??
    "";

  let contenu = parserObjet(source);

  if (typeof contenu === "string") {
    const texte = contenu.trim();
    if (!texte) return {};

    const reparsed = parserObjet(texte);

    if (reparsed && typeof reparsed === "object" && !Array.isArray(reparsed)) {
      contenu = reparsed;
    } else {
      return {
        type: module.typeContenu || module.type || "url",
        url: texte
      };
    }
  }

  if (!contenu || typeof contenu !== "object" || Array.isArray(contenu)) {
    return {};
  }

  if (contenu.contenu !== undefined) {
    const interne = parserObjet(contenu.contenu);

    if (interne && typeof interne === "object" && !Array.isArray(interne)) {
      contenu = { ...contenu, ...interne };
    } else if (typeof interne === "string" && interne.trim()) {
      contenu = { ...contenu, texte: contenu.texte || interne };
    }
  }

  return {
    ...contenu,
    type:
      contenu.type ||
      contenu.typeContenu ||
      module.typeContenu ||
      module.type ||
      "",
    url:
      contenu.url ||
      contenu.src ||
      contenu.path ||
      contenu.chemin ||
      contenu.fichier ||
      contenu.lien ||
      contenu.lienSuggere ||
      contenu.urlContenu ||
      contenu.mediaUrl ||
      module.url ||
      module.urlContenu ||
      module.mediaUrl ||
      module.cheminFichier ||
      module.fichier ||
      module.lien ||
      module.lienSuggere ||
      ""
  };
}

function obtenirContenu(module) {
  const contenu = lireContenuModule(module);

  const url =
    contenu.url ||
    contenu.src ||
    contenu.path ||
    contenu.chemin ||
    contenu.fichier ||
    contenu.lien ||
    contenu.lienSuggere ||
    contenu.urlContenu ||
    contenu.mediaUrl ||
    module?.url ||
    module?.urlContenu ||
    module?.mediaUrl ||
    module?.cheminFichier ||
    module?.fichier ||
    module?.lien ||
    module?.lienSuggere ||
    "";

  return obtenirUrl(url);
}

function obtenirType(module, url = "") {
  const contenu = lireContenuModule(module);

  const type = String(
    contenu.type ||
    contenu.typeContenu ||
    module?.typeContenu ||
    module?.type ||
    ""
  ).toLowerCase().trim();

  if (
    ["texte", "text", "code", "exercice", "resume", "résumé", "lesson"].includes(type) ||
    Array.isArray(contenu.blocs) ||
    Array.isArray(contenu.contenus) ||
    Array.isArray(contenu.contenuBlocs) ||
    Array.isArray(module?.blocs) ||
    Array.isArray(module?.contenus)
  ) {
    return "texte";
  }

  if (type.includes("pdf")) return "pdf";

  if (
    type.includes("video") ||
    ["mp4", "webm", "youtube", "vimeo"].includes(type)
  ) {
    return "video";
  }

  if (
    type.includes("url") ||
    type.includes("lien") ||
    type.includes("link") ||
    type.includes("external")
  ) {
    return "lien";
  }

  const chemin = String(url || "").split("?")[0].toLowerCase();

  if (chemin.endsWith(".pdf")) return "pdf";
  if (/\.(mp4|webm|ogg|mov|m4v)$/i.test(chemin)) return "video";
  if (/youtube\.com|youtu\.be|vimeo\.com/i.test(url)) return "video";

  if (
    contenu.texte ||
    contenu.code ||
    contenu.consigne ||
    contenu.blocs ||
    contenu.contenus
  ) {
    return "texte";
  }

  return url ? "lien" : "texte";
}

function normaliserListeOptions(options) {
  const resultat = parserObjet(options);

  if (Array.isArray(resultat)) return resultat;

  if (typeof resultat === "string" && resultat.trim()) {
    return resultat
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (resultat && typeof resultat === "object") {
    return Object.values(resultat);
  }

  return [];
}

function obtenirTexteOption(option) {
  if (typeof option === "string" || typeof option === "number") {
    return String(option);
  }

  if (option && typeof option === "object") {
    return String(
      option.texte ??
      option.label ??
      option.valeur ??
      option.option ??
      option.reponse ??
      option.code ??
      option.text ??
      ""
    );
  }

  return "";
}

function normaliserBloc(bloc) {
  let donnees = parserObjet(bloc);

  if (!donnees || typeof donnees !== "object" || Array.isArray(donnees)) {
    return null;
  }

  if (donnees.bloc && typeof donnees.bloc === "object") {
    donnees = { ...donnees, ...donnees.bloc };
  }

  if (donnees.contenu !== undefined) {
    const contenuInterne = parserObjet(donnees.contenu);

    if (
      contenuInterne &&
      typeof contenuInterne === "object" &&
      !Array.isArray(contenuInterne)
    ) {
      donnees = { ...donnees, ...contenuInterne };
    } else if (typeof contenuInterne === "string" && !donnees.texte) {
      donnees = { ...donnees, texte: contenuInterne };
    }
  }

  let type = String(
    donnees.type ||
    donnees.typeBloc ||
    donnees.typeContenu ||
    "texte"
  ).toLowerCase().trim();

  if (type.includes("exercice")) type = "exercice";
  else if (type.includes("resume") || type.includes("résumé")) type = "resume";
  else if (type.includes("code")) type = "code";
  else type = "texte";

  const options = normaliserListeOptions(
    donnees.options ??
    donnees.choix ??
    donnees.reponses ??
    donnees.optionsReponse ??
    donnees.choixReponses ??
    []
  );

  const points = normaliserListeOptions(
    donnees.points ?? donnees.listePoints ?? []
  );

  return {
    ...donnees,
    type,
    titre: donnees.titre ?? donnees.nom ?? donnees.titreBloc ?? "",
    texte: donnees.texte ?? donnees.description ?? donnees.contenuTexte ?? "",
    code: donnees.code ?? donnees.exempleCode ?? donnees.codeComplet ?? "",
    langage: donnees.langage ?? donnees.language ?? "javascript",
    consigne: donnees.consigne ?? donnees.instruction ?? donnees.enonce ?? "",
    codeAvant:
      donnees.codeAvant ??
      donnees.codeAvantTrou ??
      donnees.codeInitial ??
      donnees.codeDebut ??
      "",
    codeApres:
      donnees.codeApres ??
      donnees.codeApresTrou ??
      donnees.codeSuite ??
      donnees.codeFin ??
      "",
    options,
    bonneReponse:
      donnees.bonneReponse ??
      donnees.bonne_reponse ??
      donnees.reponseCorrecte ??
      donnees.solution ??
      null,
    points,
    prochaineLecon: donnees.prochaineLecon ?? donnees.prochaine_lecon ?? ""
  };
}

function obtenirBlocs(module) {
  const contenu = lireContenuModule(module);

  let blocs =
    contenu.blocs ??
    contenu.contenus ??
    contenu.contenuBlocs ??
    module?.blocs ??
    module?.contenus ??
    [];

  blocs = parserObjet(blocs);

  if (!Array.isArray(blocs)) {
    blocs = blocs && typeof blocs === "object"
      ? Object.values(blocs)
      : [];
  }

  const resultat = blocs.map(normaliserBloc).filter(Boolean);

  if (resultat.length) return resultat;

  const type = String(contenu.type || "").toLowerCase();

  if (
    ["texte", "code", "exercice", "resume", "résumé"].includes(type) ||
    contenu.texte ||
    contenu.consigne ||
    contenu.codeAvant ||
    contenu.code ||
    contenu.options
  ) {
    const bloc = normaliserBloc({ ...contenu, type: type || "texte" });
    return bloc ? [bloc] : [];
  }

  return [];
}

function obtenirQuizFin(module) {
  const contenu = lireContenuModule(module);
  const quiz = parserObjet(contenu.quizFin ?? contenu.quiz ?? contenu.questionsFin ?? []);
  return Array.isArray(quiz) ? quiz : [];
}

function obtenirYoutubeEmbed(url) {
  try {
    const parsed = new URL(url);
    let id = "";

    if (parsed.hostname.includes("youtu.be")) {
      id = parsed.pathname.split("/").filter(Boolean)[0];
    }

    if (parsed.hostname.includes("youtube.com")) {
      id =
        parsed.searchParams.get("v") ||
        parsed.pathname.split("/").filter(Boolean).pop();
    }

    return id ? `https://www.youtube.com/embed/${id}` : "";
  } catch {
    return "";
  }
}

function obtenirVimeoEmbed(url) {
  const match = String(url).match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match ? `https://player.vimeo.com/video/${match[1]}` : "";
}

function obtenirDriveEmbed(url) {
  const valeur = String(url);
  const fichier = valeur.match(/drive\.google\.com\/file\/d\/([^/?]+)/);
  const ouvert = valeur.match(/[?&]id=([^&]+)/);
  const id = fichier?.[1] || ouvert?.[1];

  return id ? `https://drive.google.com/file/d/${id}/preview` : "";
}

function obtenirNomFormation(formation) {
  return formation?.titre || formation?.nomFormation || "Formation";
}

function estTermine(module) {
  return (
    module?.termine === true ||
    module?.statut === "terminee" ||
    module?.suiviModule?.statut === "terminee"
  );
}

function obtenirStatut(module) {
  if (estTermine(module)) return "terminee";

  if (
    module?.statut === "en_cours" ||
    module?.suiviModule?.statut === "en_cours"
  ) {
    return "en_cours";
  }

  return "non_commence";
}

function obtenirQuizFinal(formation) {
  const quiz = formation?.quizFinal;
  return quiz && typeof quiz === "object" && quiz.codeQuiz ? quiz : null;
}

function estVerrouille(modules, index) {
  return index > 0 && !estTermine(modules[index - 1]);
}

function obtenirBonneReponseIndex(options, bonneReponse) {
  if (
    bonneReponse === null ||
    bonneReponse === undefined ||
    bonneReponse === ""
  ) {
    return options.findIndex(
      (option) =>
        option &&
        typeof option === "object" &&
        (
          option.correcte === true ||
          option.estCorrecte === true ||
          option.bonneReponse === true
        )
    );
  }

  if (typeof bonneReponse === "object") {
    if (bonneReponse.index !== undefined) {
      return obtenirBonneReponseIndex(options, bonneReponse.index);
    }

    bonneReponse = obtenirTexteOption(bonneReponse);
  }

  if (typeof bonneReponse === "number") {
    return Number.isInteger(bonneReponse) &&
      bonneReponse >= 0 &&
      bonneReponse < options.length
      ? bonneReponse
      : -1;
  }

  const attendu = String(bonneReponse).trim();

  const indexTexte = options.findIndex(
    (option) => obtenirTexteOption(option).trim() === attendu
  );

  if (indexTexte >= 0) return indexTexte;

  if (/^[A-Z]$/i.test(attendu)) {
    const indexLettre = attendu.toUpperCase().charCodeAt(0) - 65;
    return indexLettre >= 0 && indexLettre < options.length ? indexLettre : -1;
  }

  if (/^\d+$/.test(attendu)) {
    const nombre = Number(attendu);
    return nombre >= 0 && nombre < options.length ? nombre : -1;
  }

  return -1;
}

function QuizModule({ quiz, onReussi }) {
  const [reponses, setReponses] = useState({});
  const [resultat, setResultat] = useState(null);
  const [reussi, setReussi] = useState(false);

  if (!quiz.length) return null;

  const verifier = () => {
    let bon = 0;

    quiz.forEach((question, index) => {
      const options = normaliserListeOptions(question.options);
      const bonneIndex = obtenirBonneReponseIndex(
        options,
        question.bonneReponse ??
        question.reponseCorrecte ??
        question.bonne_reponse
      );

      if (Number(reponses[index]) === bonneIndex && bonneIndex >= 0) {
        bon++;
      }
    });

    const ok = bon === quiz.length;

    setResultat({ score: bon, total: quiz.length, reussi: ok });
    setReussi(ok);

    if (ok && onReussi) onReussi();
  };

  return (
    <section className={styles.contentCard}>
      <div className={styles.contentHeading}>
        <span className={styles.contentIcon}><Icon name="award" /></span>
        <div>
          <h2>Quiz de fin de module</h2>
          <p>
            Réussis toutes les questions pour terminer ce module.
            Tu peux réessayer sans limite, ce quiz n&apos;est pas noté.
          </p>
        </div>
      </div>

      {quiz.map((question, qi) => {
        const options = normaliserListeOptions(question.options);
        const bonneIndex = obtenirBonneReponseIndex(
          options,
          question.bonneReponse ??
          question.reponseCorrecte ??
          question.bonne_reponse
        );

        return (
          <div key={qi} className={styles.quizQuestion}>
            <strong>
              Question {qi + 1} : {question.question || question.enonce}
            </strong>

            <div className={styles.quizOptions}>
              {options.map((option, oi) => {
                const choisie = Number(reponses[qi]) === oi;
                const bonne = resultat && bonneIndex === oi;
                const fausse = resultat && choisie && bonneIndex !== oi;

                let classe = styles.quizOption;
                if (choisie) classe += ` ${styles.quizOptionActive}`;
                if (bonne) classe += ` ${styles.quizOptionCorrect}`;
                if (fausse) classe += ` ${styles.quizOptionWrong}`;

                return (
                  <label key={oi} className={classe}>
                    <input
                      type="radio"
                      name={`q-${qi}`}
                      checked={choisie}
                      onChange={() => {
                        setReponses((ancien) => ({ ...ancien, [qi]: oi }));
                        setResultat(null);
                      }}
                    />
                    <span>{String.fromCharCode(65 + oi)}.</span>
                    {obtenirTexteOption(option)}
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}

      {resultat && (
        <div className={resultat.reussi ? styles.messageSuccess : styles.messageError}>
          {resultat.reussi
            ? `Bravo ! ${resultat.score}/${resultat.total} - Tu peux terminer le module.`
            : `${resultat.score}/${resultat.total} - Réessaie, tu peux y arriver !`}
        </div>
      )}

      {!reussi ? (
        <button
          type="button"
          className={styles.primaryButton}
          onClick={verifier}
          disabled={Object.keys(reponses).length < quiz.length}
        >
          {Object.keys(reponses).length < quiz.length
            ? `Réponds à toutes les questions (${Object.keys(reponses).length}/${quiz.length})`
            : "Vérifier mes réponses"}
        </button>
      ) : (
        <div className={styles.messageSuccess}>
          <Icon name="checkCircle" />
          Quiz réussi - passe à Terminer le module
        </div>
      )}
    </section>
  );
}

function ExerciceInteractif({ bloc }) {
  const [choix, setChoix] = useState(null);
  const [verifie, setVerifie] = useState(false);
  const [resultatExercice, setResultatExercice] = useState(null);

  const options = normaliserListeOptions(
    bloc.options ??
    bloc.choix ??
    bloc.reponses ??
    bloc.optionsReponse ??
    []
  );

  const bonneReponse =
    bloc.bonneReponse ??
    bloc.reponseCorrecte ??
    bloc.bonne_reponse ??
    bloc.solution ??
    null;

  const bonneReponseIndex = obtenirBonneReponseIndex(options, bonneReponse);

  const codeAvant = String(bloc.codeAvant ?? bloc.codeAvantTrou ?? bloc.codeInitial ?? "");
  const codeApres = String(bloc.codeApres ?? bloc.codeApresTrou ?? bloc.codeSuite ?? "");
  const codeComplet = String(bloc.code ?? bloc.codeComplet ?? "");

  const texteChoisi = choix !== null && options[choix] !== undefined
    ? obtenirTexteOption(options[choix])
    : "";

  const aCodeAvantApres = Boolean(codeAvant || codeApres);

  const verifierReponse = () => {
    if (choix === null) return;

    const option = options[choix];
    let correcte = choix === bonneReponseIndex;

    if (
      option &&
      typeof option === "object" &&
      (
        option.correcte === true ||
        option.estCorrecte === true ||
        option.bonneReponse === true
      )
    ) {
      correcte = true;
    }

    setResultatExercice(correcte);
    setVerifie(true);
  };

  const reinitialiser = () => {
    setChoix(null);
    setVerifie(false);
    setResultatExercice(null);
  };

  const codeAvecTrou = codeComplet
    .replace(/_{3,}/g, texteChoisi || "__________")
    .replace(/\{\{reponse\}\}/gi, texteChoisi || "__________")
    .replace(/\[____+\]/g, texteChoisi || "__________");

  return (
    <div className={styles.exerciseContainer} style={{ marginTop: 16 }}>
      {bloc.consigne && (
        <p className={styles.lessonConsigne}>
          <strong>Consigne :</strong> {bloc.consigne}
        </p>
      )}

      {bloc.texte && (
        <p className={styles.lessonText} style={{ marginTop: 12 }}>
          {bloc.texte}
        </p>
      )}

      {(aCodeAvantApres || codeComplet) && (
        <div
          className={styles.lessonCodeWrap}
          style={{
            display: "block",
            width: "100%",
            marginTop: 16,
            marginBottom: 20,
            overflow: "hidden"
          }}
        >
          <div className={styles.lessonCodeHead}>
            <Icon name="code" size={15} />
            {bloc.langage || "javascript"}
            <span style={{ marginLeft: "auto" }}>Complète le code</span>
          </div>

          <pre
            className={styles.lessonCode}
            style={{
              display: "block",
              whiteSpace: "pre-wrap",
              overflowX: "auto",
              minHeight: 70,
              padding: 18,
              lineHeight: 1.8,
              fontSize: 14
            }}
          >
            {aCodeAvantApres ? (
              <>
                {codeAvant}
                <span
                  style={{
                    display: "inline-block",
                    minWidth: 100,
                    padding: "3px 10px",
                    margin: "2px 4px",
                    borderRadius: 5,
                    border: "1px dashed currentColor",
                    background: choix !== null
                      ? "rgba(34, 197, 94, 0.12)"
                      : "rgba(148, 163, 184, 0.12)",
                    fontWeight: 700
                  }}
                >
                  {choix !== null ? texteChoisi : "__________"}
                </span>
                {codeApres}
              </>
            ) : (
              codeAvecTrou
            )}
          </pre>
        </div>
      )}

      {!aCodeAvantApres && !codeComplet && (
        <div className={styles.contentEmpty}>
          Choisis une réponse pour compléter l&apos;exercice.
        </div>
      )}

      {options.length > 0 ? (
        <div className={styles.exerciseOptions} style={{ marginTop: 18 }}>
          <h3 style={{ marginBottom: 12 }}>Choisis la bonne réponse :</h3>

          <div
            className={styles.quizOptions}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: 10
            }}
          >
            {options.map((option, index) => {
              const selectionne = choix === index;
              const estBonne = bonneReponseIndex === index;

              let classe = styles.quizOption;
              if (selectionne) classe += ` ${styles.quizOptionActive}`;
              if (verifie && estBonne) classe += ` ${styles.quizOptionCorrect}`;
              if (verifie && selectionne && !resultatExercice) {
                classe += ` ${styles.quizOptionWrong}`;
              }

              return (
                <button
                  key={index}
                  type="button"
                  className={classe}
                  disabled={verifie}
                  onClick={() => setChoix(index)}
                  style={{
                    cursor: verifie ? "default" : "pointer",
                    textAlign: "left",
                    width: "100%",
                    minHeight: 46,
                    display: "flex",
                    alignItems: "center",
                    gap: 9
                  }}
                >
                  <strong>{String.fromCharCode(65 + index)}.</strong>
                  <span>{obtenirTexteOption(option)}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className={styles.contentEmpty}>
          Aucune option n&apos;a été reçue pour cet exercice.
        </div>
      )}

      {verifie && (
        <div
          className={resultatExercice ? styles.messageSuccess : styles.messageError}
          role="status"
          style={{ marginTop: 16 }}
        >
          {resultatExercice
            ? "Bravo ! C'est la bonne réponse."
            : "Ce n'est pas la bonne réponse. Tu peux réessayer."}
        </div>
      )}

      {options.length > 0 && (
        !verifie ? (
          <button
            type="button"
            className={styles.primaryButton}
            onClick={verifierReponse}
            disabled={choix === null}
            style={{ marginTop: 18 }}
          >
            Vérifier ma réponse
          </button>
        ) : (
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={reinitialiser}
            style={{ marginTop: 18 }}
          >
            Réessayer
          </button>
        )
      )}
    </div>
  );
}

function LecteurLecons({ blocs, quizFin, onQuizReussi }) {
  const [etape, setEtape] = useState(0);

  const total = blocs.length + (quizFin.length ? 1 : 0);
  const estQuiz = quizFin.length > 0 && etape === blocs.length;
  const bloc = !estQuiz ? blocs[etape] : null;
  const progress = total > 0 ? ((etape + 1) / total) * 100 : 0;

  if (!total) return null;

  const typeBloc = String(bloc?.type || "texte").toLowerCase();

  return (
    <div className={styles.lessonReader}>
      <div className={styles.lessonTopBar}>
        <button
          type="button"
          className={styles.lessonNavBtn}
          onClick={() => setEtape((ancien) => Math.max(0, ancien - 1))}
          disabled={etape === 0}
          aria-label="Leçon précédente"
        >
          ‹
        </button>

        <div className={styles.lessonProgressTrack}>
          <div className={styles.lessonProgressFill} style={{ width: `${progress}%` }} />
        </div>

        <button
          type="button"
          className={styles.lessonNavBtn}
          onClick={() => setEtape((ancien) => Math.min(total - 1, ancien + 1))}
          disabled={etape === total - 1}
          aria-label="Leçon suivante"
        >
          ›
        </button>
      </div>

      <div className={styles.lessonBody}>
        {estQuiz ? (
          <QuizModule quiz={quizFin} onReussi={onQuizReussi} />
        ) : (
          <div>
            <span className={styles.lessonBadge}>
              <Icon
                name={
                  typeBloc === "code"
                    ? "code"
                    : typeBloc === "exercice"
                      ? "edit"
                      : "book"
                }
                size={14}
              />
              {typeBloc === "code"
                ? "Code"
                : typeBloc === "exercice"
                  ? "Exercice"
                  : typeBloc === "resume"
                    ? "Résumé"
                    : "Leçon"}
              {" • "}{etape + 1}/{blocs.length}
            </span>

            {bloc?.titre && <h2 className={styles.lessonTitle}>{bloc.titre}</h2>}

            {typeBloc === "texte" && bloc?.texte && (
              <p className={styles.lessonText}>{bloc.texte}</p>
            )}

            {typeBloc === "code" && (
              <div>
                {bloc.texte && <p className={styles.lessonText}>{bloc.texte}</p>}
                <div className={styles.lessonCodeWrap}>
                  <div className={styles.lessonCodeHead}>{bloc.langage || "code"}</div>
                  <pre className={styles.lessonCode}>{bloc.code || ""}</pre>
                </div>
              </div>
            )}

            {typeBloc === "exercice" && <ExerciceInteractif bloc={bloc} />}

            {typeBloc === "resume" && (
              <div className={styles.lessonText}>
                {bloc.texte || bloc.consigne || ""}
                {bloc.points?.length > 0 && (
                  <ul>
                    {bloc.points.map((point, index) => (
                      <li key={index}>{obtenirTexteOption(point)}</li>
                    ))}
                  </ul>
                )}
                {bloc.prochaineLecon && (
                  <p style={{ marginTop: 16 }}>
                    <strong>Dans la prochaine leçon :</strong> {bloc.prochaineLecon}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {!estQuiz && (
        <div className={styles.lessonFooter}>
          <button
            type="button"
            className={styles.lessonContinueBtn}
            onClick={() => setEtape((ancien) => Math.min(total - 1, ancien + 1))}
          >
            {etape === total - 1 ? "Terminer la leçon" : "Continuer"}
          </button>
        </div>
      )}
    </div>
  );
}

function ModuleContenu({ module, onQuizReussi }) {
  const url = obtenirContenu(module);
  const type = obtenirType(module, url);
  const blocs = obtenirBlocs(module);
  const quizFin = obtenirQuizFin(module);

  if (type === "texte") {
    if (!blocs.length && !quizFin.length) {
      return (
        <div className={styles.contentEmpty}>
          <span className={styles.emptyIcon}><Icon name="file" size={28} /></span>
          <h3>Contenu indisponible</h3>
          <p>Ce module ne contient pas encore de leçon.</p>
        </div>
      );
    }

    return (
      <LecteurLecons
        blocs={blocs}
        quizFin={quizFin}
        onQuizReussi={onQuizReussi}
      />
    );
  }

  if (!url) {
    return (
      <div className={styles.contentEmpty}>
        <span className={styles.emptyIcon}><Icon name="file" size={28} /></span>
        <h3>Contenu indisponible</h3>
        <p>Ce module ne contient pas encore de document ou de ressource.</p>
      </div>
    );
  }

  const youtube = obtenirYoutubeEmbed(url);
  const vimeo = obtenirVimeoEmbed(url);
  const drive = obtenirDriveEmbed(url);

  if (type === "video") {
    if (youtube || vimeo || drive) {
      return (
        <section className={styles.contentCard}>
          <div className={styles.contentHeading}>
            <span className={styles.contentIcon}><Icon name="video" /></span>
            <div>
              <h2>Vidéo du module</h2>
              <p>Regardez attentivement cette ressource pédagogique.</p>
            </div>
          </div>
          <div className={styles.mediaContainer}>
            <iframe
              src={youtube || vimeo || drive}
              title={module.titreModule || "Vidéo du module"}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          </div>
          <a href={url} target="_blank" rel="noopener noreferrer" className={styles.resourceLink}>
            Ouvrir la vidéo dans un nouvel onglet <Icon name="arrow" size={16} />
          </a>
        </section>
      );
    }

    return (
      <section className={styles.contentCard}>
        <div className={styles.contentHeading}>
          <span className={styles.contentIcon}><Icon name="video" /></span>
          <div>
            <h2>Vidéo du module</h2>
            <p>Regardez la vidéo pour apprendre le contenu du module.</p>
          </div>
        </div>
        <video controls preload="metadata" className={styles.videoPlayer}>
          <source src={url} />
          Votre navigateur ne prend pas en charge la lecture vidéo.
        </video>
        <a href={url} target="_blank" rel="noopener noreferrer" className={styles.resourceLink}>
          Ouvrir la vidéo dans un nouvel onglet <Icon name="arrow" size={16} />
        </a>
      </section>
    );
  }

  if (type === "pdf") {
    const urlPdf = drive || url;

    return (
      <section className={styles.contentCard}>
        <div className={styles.contentHeading}>
          <span className={styles.contentIcon}><Icon name="file" /></span>
          <div>
            <h2>Document PDF</h2>
            <p>Consultez le support pédagogique de ce module.</p>
          </div>
        </div>
        <div className={styles.pdfContainer}>
          <iframe src={urlPdf} title={module.titreModule || "Document PDF"} />
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer" className={styles.resourceLink}>
          Ouvrir ou télécharger le PDF <Icon name="arrow" size={16} />
        </a>
      </section>
    );
  }

  return (
    <section className={styles.contentCard}>
      <div className={styles.contentHeading}>
        <span className={styles.contentIcon}><Icon name="link" /></span>
        <div>
          <h2>Ressource externe</h2>
          <p>Consultez cette ressource pour apprendre le contenu de ce module.</p>
        </div>
      </div>

      <div className={styles.mediaContainer}>
        <iframe
          src={drive || url}
          title={module.titreModule || "Ressource du module"}
          loading="lazy"
          referrerPolicy="no-referrer"
        />
      </div>

      <a href={url} target="_blank" rel="noopener noreferrer" className={styles.resourceLink}>
        Consulter la ressource <Icon name="arrow" size={16} />
      </a>
    </section>
  );
}

function ModuleDetail({ moduleId }) {
  const router = useRouter();

  const [module, setModule] = useState(null);
  const [formation, setFormation] = useState(null);
  const [modulesFormation, setModulesFormation] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [terminaison, setTerminaison] = useState(false);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [quizReussi, setQuizReussi] = useState(false);

  useEffect(() => {
    let annule = false;

    async function chargerModule() {
      setChargement(true);
      setErreur("");
      setMessage("");
      setModule(null);
      setFormation(null);
      setModulesFormation([]);
      setQuizReussi(false);

      try {
        const [modulesData, formationsData] = await Promise.all([
          requete("/modules"),
          requete("/formations")
        ]);

        if (annule) return;

        const modules = liste(modulesData, "modules");
        const formations = liste(formationsData, "formations");

        const resultat = modules.find(
          (item) =>
            String(item.codeModule ?? item.idModule ?? item.id) === String(moduleId)
        );

        if (!resultat) {
          throw new Error("Module introuvable ou non accessible.");
        }

        const formationAssociee = formations.find(
          (item) => String(item.numFormation) === String(resultat.numFormation)
        );

        const modulesDeLaFormation = modules
          .filter((item) => String(item.numFormation) === String(resultat.numFormation))
          .sort((a, b) => (Number(a.ordre) || 0) - (Number(b.ordre) || 0));

        const indexModule = modulesDeLaFormation.findIndex(
          (item) =>
            String(item.codeModule ?? item.idModule ?? item.id) === String(moduleId)
        );

        const verrouille =
          indexModule > 0 &&
          !estTermine(modulesDeLaFormation[indexModule - 1]);

        let moduleCharge = resultat;

        if (estTermine(resultat)) {
          setQuizReussi(true);
        } else if (!verrouille) {
          const debut = await requete(
            `/modules/${encodeURIComponent(moduleId)}/commencer`,
            { method: "POST" }
          );

          moduleCharge = {
            ...resultat,
            ...(debut.module || {}),
            suiviModule: debut.suiviModule || resultat.suiviModule,
            statut: debut.suiviModule?.statut || "en_cours"
          };
        }

        if (annule) return;

        setModule(moduleCharge);
        setModulesFormation(modulesDeLaFormation);
        setFormation(formationAssociee || resultat.formation || null);
      } catch (error) {
        if (!annule) setErreur(error.message);
      } finally {
        if (!annule) setChargement(false);
      }
    }

    chargerModule();

    return () => {
      annule = true;
    };
  }, [moduleId]);

  const terminerModule = async () => {
    if (!module || terminaison || estTermine(module)) return;

    if (obtenirQuizFin(module).length > 0 && !quizReussi) {
      setErreur("Réussis d'abord le quiz de fin de module pour terminer ce module.");
      return;
    }

    setErreur("");
    setMessage("");
    setTerminaison(true);

    try {
      const resultat = await requete(
        `/modules/${encodeURIComponent(moduleId)}/terminer`,
        { method: "PUT" }
      );

      setModule((ancien) => ({
        ...ancien,
        statut: "terminee",
        termine: true,
        suiviModule: resultat.suiviModule || {
          ...(ancien.suiviModule || {}),
          statut: "terminee"
        }
      }));

      setModulesFormation((anciens) =>
        anciens.map((item) =>
          String(item.codeModule ?? item.idModule ?? item.id) === String(moduleId)
            ? {
                ...item,
                statut: "terminee",
                termine: true,
                suiviModule: resultat.suiviModule || {
                  ...(item.suiviModule || {}),
                  statut: "terminee"
                }
              }
            : item
        )
      );

      setMessage(
        resultat.message ||
        "Module terminé avec succès. Votre progression a été mise à jour."
      );

      if (resultat.tousModulesTermines) {
        setMessage(
          "Félicitations ! Tous les modules de cette formation sont terminés. Le quiz final est maintenant déverrouillé."
        );
      }
    } catch (error) {
      setErreur(error.message);
    } finally {
      setTerminaison(false);
    }
  };

  if (chargement) {
    return (
      <main className={styles.container}>
        <div className={styles.loading}>
          <span className={styles.spinner} />
          <p>Chargement du module...</p>
        </div>
      </main>
    );
  }

  if (erreur && !module) {
    return (
      <main className={styles.container}>
        <div className={styles.messageError}>
          <Icon name="alert" />
          <span>{erreur}</span>
        </div>
        <button
          type="button"
          className={styles.secondaryButton}
          onClick={() => router.push("/dashboard/apprenant/formations")}
        >
          <Icon name="back" /> Retour aux formations
        </button>
      </main>
    );
  }

  if (!module) return null;

  const indexModule = modulesFormation.findIndex(
    (item) =>
      String(item.codeModule ?? item.idModule ?? item.id) === String(moduleId)
  );

  const verrouille =
    indexModule > 0 && !estTermine(modulesFormation[indexModule - 1]);

  const url = obtenirContenu(module);
  const type = obtenirType(module, url);
  const termine = estTermine(module);
  const quizFin = obtenirQuizFin(module);
  const doitFaireQuiz = quizFin.length > 0 && !termine && !quizReussi;

  const labelType = {
    video: "Vidéo",
    pdf: "Document PDF",
    texte: "Texte",
    lien: "Lien externe"
  }[type] || "Lien externe";

  const nomIconeType = {
    video: "video",
    pdf: "file",
    texte: "book",
    lien: "link"
  }[type] || "link";

  return (
    <main className={styles.container}>
      <button
        type="button"
        className={styles.backButton}
        onClick={() => router.push("/dashboard/apprenant/formations")}
      >
        <Icon name="back" size={17} />
        Retour aux formations
      </button>

      {verrouille ? (
        <div className={styles.contentEmpty}>
          <span className={styles.emptyIcon}><Icon name="lock" size={28} /></span>
          <h3>Module verrouillé</h3>
          <p>Termine d&apos;abord le module précédent pour débloquer celui-ci.</p>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => router.push("/dashboard/apprenant/formations")}
          >
            Voir les modules
          </button>
        </div>
      ) : (
        <div>
          <header className={styles.moduleHeader}>
            <span className={styles.eyebrow}>MODULE DE FORMATION</span>

            <div className={styles.moduleTitleRow}>
              <div>
                <h1>{module.titreModule || "Module sans titre"}</h1>
                <p>{module.descriptionModule || "Aucune description disponible."}</p>
              </div>
              <span className={`${styles.statusBadge} ${termine ? styles.statusDone : styles.statusProgress}`}>
                <Icon name={termine ? "checkCircle" : "clock"} size={15} />
                {termine ? "Terminé" : "En cours"}
              </span>
            </div>

            {formation && (
              <p className={styles.formationReference}>
                <Icon name="book" size={16} />
                Formation : <strong>{obtenirNomFormation(formation)}</strong>
              </p>
            )}

            <span className={styles.contentType}>
              <Icon name={nomIconeType} size={15} />
              {labelType}
            </span>
          </header>

          {erreur && (
            <div className={styles.messageError} role="alert">
              <Icon name="alert" /> {erreur}
            </div>
          )}

          {message && (
            <div className={styles.messageSuccess} role="status">
              <Icon name="checkCircle" /> {message}
            </div>
          )}

          <ModuleContenu
            key={String(moduleId)}
            module={module}
            onQuizReussi={() => setQuizReussi(true)}
          />

          <section className={styles.completionPanel}>
            <div>
              <h2>{termine ? "Module validé" : "Vous avez terminé ce module ?"}</h2>
              <p>
                {termine
                  ? "Votre progression a été enregistrée."
                  : doitFaireQuiz
                    ? "Réussis d'abord le quiz de fin de module ci-dessus pour débloquer le bouton."
                    : "Cliquez sur le bouton lorsque vous avez consulté le contenu pédagogique."}
              </p>
            </div>

            <button
              type="button"
              className={termine ? styles.completedButton : styles.primaryButton}
              onClick={terminerModule}
              disabled={termine || terminaison || doitFaireQuiz}
            >
              {termine ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Icon name="checkCircle" /> Module terminé
                </span>
              ) : terminaison ? (
                "Enregistrement..."
              ) : doitFaireQuiz ? (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Icon name="lock" /> Quiz requis
                </span>
              ) : (
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <Icon name="check" /> Terminer le module
                </span>
              )}
            </button>
          </section>
        </div>
      )}
    </main>
  );
}

function fusionnerFormations(disponibles, inscrites) {
  const map = new Map();

  disponibles.forEach((formation) => {
    map.set(String(formation.numFormation), { ...formation, inscrit: false });
  });

  inscrites.forEach((formation) => {
    const id = String(formation.numFormation);

    map.set(id, {
      ...(map.get(id) || {}),
      ...formation,
      inscrit: true
    });
  });

  return Array.from(map.values());
}

function CatalogueFormations() {
  const router = useRouter();

  const [formations, setFormations] = useState([]);
  const [modules, setModules] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("toutes");
  const [actionEnCours, setActionEnCours] = useState(null);
  const [formationActive, setFormationActive] = useState(null);

  const chargerCatalogue = useCallback(async () => {
    const [disponibles, inscrites, modulesData] = await Promise.all([
      requete("/formations-disponibles"),
      requete("/formations"),
      requete("/modules")
    ]);

    setFormations(
      fusionnerFormations(
        liste(disponibles, "formations"),
        liste(inscrites, "formations")
      )
    );

    setModules(liste(modulesData, "modules"));
  }, []);

  useEffect(() => {
    let annule = false;

    async function initialiser() {
      try {
        const [disponibles, inscrites, modulesData] = await Promise.all([
          requete("/formations-disponibles"),
          requete("/formations"),
          requete("/modules")
        ]);

        if (annule) return;

        setFormations(
          fusionnerFormations(
            liste(disponibles, "formations"),
            liste(inscrites, "formations")
          )
        );

        setModules(liste(modulesData, "modules"));
      } catch (error) {
        if (!annule) setErreur(error.message);
      } finally {
        if (!annule) setChargement(false);
      }
    }

    initialiser();

    return () => {
      annule = true;
    };
  }, []);

  const inscription = async (formation) => {
    const id = formation.numFormation;

    if (!id) {
      setErreur("Identifiant de formation introuvable.");
      return;
    }

    setErreur("");
    setActionEnCours(String(id));

    try {
      await requete(
        `/formations/${encodeURIComponent(id)}/inscription`,
        { method: "POST" }
      );
      await chargerCatalogue();
    } catch (error) {
      setErreur(error.message);
    } finally {
      setActionEnCours(null);
    }
  };

  const desinscription = async (formation) => {
    const id = formation.numFormation;

    if (!id) {
      setErreur("Identifiant de formation introuvable.");
      return;
    }

    if (!window.confirm("Voulez-vous vraiment vous désinscrire de cette formation ?")) {
      return;
    }

    setErreur("");
    setActionEnCours(String(id));

    try {
      await requete(
        `/formations/${encodeURIComponent(id)}/desinscription`,
        { method: "DELETE" }
      );
      await chargerCatalogue();
      setFormationActive(null);
    } catch (error) {
      setErreur(error.message);
    } finally {
      setActionEnCours(null);
    }
  };

  const modulesFormation = (formation) => {
    const depuisFormation = Array.isArray(formation.modules)
      ? formation.modules
      : [];

    const depuisApi = modules.filter(
      (module) => String(module.numFormation) === String(formation.numFormation)
    );

    const map = new Map();

    [...depuisFormation, ...depuisApi].forEach((module) => {
      const id = module.codeModule ?? module.idModule ?? module.id;

      if (id !== undefined && id !== null) {
        const ancien = map.get(String(id)) || {};

        map.set(String(id), {
          ...ancien,
          ...module,
          suiviModule: module.suiviModule || ancien.suiviModule,
          statut: module.statut || ancien.statut,
          termine: module.termine ?? ancien.termine
        });
      }
    });

    return Array.from(map.values()).sort(
      (a, b) => (Number(a.ordre) || 0) - (Number(b.ordre) || 0)
    );
  };

  const formationsFiltrees = formations.filter((formation) => {
    const titre = String(formation.titre ?? formation.nomFormation ?? "").toLowerCase();
    const description = String(formation.description ?? "").toLowerCase();
    const terme = recherche.toLowerCase();

    const correspondRecherche = titre.includes(terme) || description.includes(terme);

    const correspondFiltre =
      filtre === "toutes" ||
      (filtre === "inscrites" && formation.inscrit) ||
      (filtre === "disponibles" && !formation.inscrit);

    return correspondRecherche && correspondFiltre;
  });

  if (chargement) {
    return (
      <main className={styles.container}>
        <div className={styles.loading}>
          <span className={styles.spinner} />
          <p>Chargement des formations...</p>
        </div>
      </main>
    );
  }

  const nombreInscrites = formations.filter((item) => item.inscrit).length;

  return (
    <main className={styles.container}>
      <div className={styles.topBar}>
        <button
          type="button"
          className={styles.backButton}
          onClick={() => router.push("/dashboard/apprenant")}
        >
          <Icon name="back" size={17} />
          Retour au tableau de bord
        </button>
      </div>

      <header className={styles.header}>
        <div className={styles.headerIcon}>
          <Icon name="graduation" size={25} />
        </div>
        <div>
          <span className={styles.eyebrow}>ESPACE APPRENANT</span>
          <h1>Mes formations</h1>
          <p>
            Découvrez les formations, suivez vos modules et mesurez votre
            progression jusqu&apos;à la certification.
          </p>
        </div>
      </header>

      {erreur && (
        <div className={styles.messageError} role="alert">
          <Icon name="alert" />
          <span>{erreur}</span>
          <button type="button" onClick={() => setErreur("")} aria-label="Fermer le message">
            <Icon name="close" size={17} />
          </button>
        </div>
      )}

      <section className={styles.overview}>
        <article className={styles.overviewCard}>
          <span className={styles.overviewIcon}><Icon name="book" size={21} /></span>
          <div><strong>{formations.length}</strong><span>Formations disponibles</span></div>
        </article>

        <article className={styles.overviewCard}>
          <span className={styles.overviewIcon}><Icon name="graduation" size={21} /></span>
          <div><strong>{nombreInscrites}</strong><span>Mes inscriptions</span></div>
        </article>

        <article className={styles.overviewCard}>
          <span className={styles.overviewIcon}><Icon name="layers" size={21} /></span>
          <div>
            <strong>
              {formations
                .filter((item) => item.inscrit)
                .reduce((total, item) => {
                  const listeModules = modulesFormation(item);
                  return total + (
                    listeModules.length
                      ? listeModules.filter(estTermine).length
                      : Number(item.modulesTermines || 0)
                  );
                }, 0)}
            </strong>
            <span>Modules terminés</span>
          </div>
        </article>
      </section>

      <section className={styles.searchPanel}>
        <div className={styles.searchBox}>
          <Icon name="search" size={19} />
          <input
            type="search"
            value={recherche}
            onChange={(event) => setRecherche(event.target.value)}
            placeholder="Rechercher une formation..."
            aria-label="Rechercher une formation"
          />
          {recherche && (
            <button type="button" onClick={() => setRecherche("")} aria-label="Effacer la recherche">
              <Icon name="close" size={16} />
            </button>
          )}
        </div>

        <div className={styles.filters}>
          <button
            type="button"
            className={filtre === "toutes" ? styles.activeFilter : ""}
            onClick={() => setFiltre("toutes")}
          >
            Toutes
          </button>
          <button
            type="button"
            className={filtre === "inscrites" ? styles.activeFilter : ""}
            onClick={() => setFiltre("inscrites")}
          >
            Mes formations
          </button>
          <button
            type="button"
            className={filtre === "disponibles" ? styles.activeFilter : ""}
            onClick={() => setFiltre("disponibles")}
          >
            Disponibles
          </button>
        </div>
      </section>

      {formationsFiltrees.length === 0 ? (
        <section className={styles.emptyState}>
          <span className={styles.emptyIcon}><Icon name="search" size={27} /></span>
          <h2>Aucune formation trouvée</h2>
          <p>Essayez de modifier votre recherche ou votre filtre.</p>
        </section>
      ) : (
        <div className={styles.grid}>
          {formationsFiltrees.map((formation, index) => {
            const id = formation.numFormation;
            const listeModules = modulesFormation(formation);
            const ouverte = String(formationActive) === String(id);

            const modulesTermines = listeModules.length
              ? listeModules.filter(estTermine).length
              : Number(formation.modulesTermines || 0);

            const totalModules = listeModules.length ||
              Number(formation.totalModules || 0);

            const progression = Math.max(
              0,
              Math.min(
                100,
                Number(
                  formation.progression ??
                  (totalModules > 0 ? (modulesTermines / totalModules) * 100 : 0)
                )
              )
            );

            const tousModulesTermines =
              formation.tousModulesTermines === true ||
              (totalModules > 0 && modulesTermines >= totalModules);

            const quizFinal = obtenirQuizFinal(formation);
            const quizFinalAccessible =
              formation.inscrit &&
              tousModulesTermines &&
              Boolean(quizFinal);

            return (
              <article className={styles.formationCard} key={id ?? index}>
                <div className={styles.formationCardHeader}>
                  <span className={styles.formationIcon}><Icon name="book" size={23} /></span>
                  <span className={`${styles.enrollmentBadge} ${formation.inscrit ? styles.enrolled : styles.available}`}>
                    {formation.inscrit ? "Inscrit" : "Disponible"}
                  </span>
                </div>

                <h2>{obtenirNomFormation(formation)}</h2>
                <p className={styles.formationDescription}>
                  {formation.description || "Aucune description disponible."}
                </p>

                <div className={styles.formationDates}>
                  {formation.dateDebut && (
                    <span><Icon name="calendar" size={15} /> Début : {String(formation.dateDebut).slice(0, 10)}</span>
                  )}
                  {formation.dateFin && (
                    <span><Icon name="calendar" size={15} /> Fin : {String(formation.dateFin).slice(0, 10)}</span>
                  )}
                </div>

                <div className={styles.moduleCount}>
                  <Icon name="layers" size={16} />
                  {listeModules.length} module(s)
                </div>

                {formation.inscrit && (
                  <div className={styles.progressSection}>
                    <div className={styles.progressLabels}>
                      <span>Progression de la formation</span>
                      <strong>{Math.round(progression)}%</strong>
                    </div>
                    <div
                      className={styles.progressTrack}
                      role="progressbar"
                      aria-valuenow={Math.round(progression)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Progression de la formation"
                    >
                      <div className={styles.progressFill} style={{ width: `${progression}%` }} />
                    </div>
                    <span className={styles.progressCaption}>
                      {modulesTermines} module(s) terminé(s) sur {totalModules}
                    </span>
                  </div>
                )}

                {formation.inscrit ? (
                  <div className={styles.cardActions}>
                    <button
                      type="button"
                      className={styles.primaryButton}
                      onClick={() => setFormationActive(ouverte ? null : id)}
                    >
                      <Icon name={ouverte ? "close" : "layers"} size={17} />
                      {ouverte ? "Masquer les modules" : "Consulter les modules"}
                    </button>
                    <button
                      type="button"
                      className={styles.textButton}
                      disabled={actionEnCours === String(id)}
                      onClick={() => desinscription(formation)}
                    >
                      {actionEnCours === String(id) ? "En cours..." : "Se désinscrire"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className={styles.primaryButton}
                    disabled={actionEnCours === String(id)}
                    onClick={() => inscription(formation)}
                  >
                    <Icon name="graduation" size={17} />
                    {actionEnCours === String(id) ? "Inscription..." : "S'inscrire à la formation"}
                  </button>
                )}

                {formation.inscrit && ouverte && (
                  <div className={styles.modulesPanel}>
                    <div className={styles.panelHeading}>
                      <div>
                        <span className={styles.eyebrow}>PROGRAMME</span>
                        <h3>Modules de la formation</h3>
                      </div>
                      <span className={styles.moduleTotal}>{listeModules.length} module(s)</span>
                    </div>

                    {listeModules.length === 0 ? (
                      <div className={styles.emptyModules}>
                        Aucun module n&apos;a encore été ajouté à cette formation.
                      </div>
                    ) : (
                      <div className={styles.moduleList}>
                        {listeModules.map((module, moduleIndex) => {
                          const moduleId = module.codeModule ?? module.idModule ?? module.id;
                          const type = obtenirType(module, obtenirContenu(module));
                          const statut = obtenirStatut(module);
                          const verrouille = estVerrouille(listeModules, moduleIndex);

                          const labelType = {
                            video: "Vidéo",
                            pdf: "PDF",
                            texte: "Texte",
                            lien: "Lien externe"
                          }[type] || "Lien externe";

                          const nomIcone = {
                            video: "video",
                            pdf: "file",
                            texte: "book",
                            lien: "link"
                          }[type] || "link";

                          const labelStatut = {
                            terminee: "Terminé",
                            en_cours: "En cours",
                            non_commence: "Non commencé"
                          }[statut];

                          const classeStatut = {
                            terminee: styles.statusDone,
                            en_cours: styles.statusProgress,
                            non_commence: styles.statusPending
                          }[statut];

                          const nomIconeStatut = {
                            terminee: "checkCircle",
                            en_cours: "clock",
                            non_commence: "lock"
                          }[statut];

                          return (
                            <article
                              key={moduleId ?? moduleIndex}
                              className={`${styles.moduleItem} ${verrouille ? styles.moduleLocked : ""}`}
                            >
                              <div className={styles.moduleNumber}>
                                {String(module.ordre || moduleIndex + 1).padStart(2, "0")}
                              </div>

                              <div className={styles.moduleInfo}>
                                <h4>{module.titreModule || "Module sans titre"}</h4>
                                <p>{module.descriptionModule || "Aucune description disponible."}</p>
                                <div className={styles.moduleMeta}>
                                  <span><Icon name={nomIcone} size={14} /> {labelType}</span>
                                  {verrouille ? (
                                    <span className={`${styles.statusBadge} ${styles.statusPending}`}>
                                      <Icon name="lock" size={13} /> Verrouillé
                                    </span>
                                  ) : (
                                    <span className={`${styles.statusBadge} ${classeStatut}`}>
                                      <Icon name={nomIconeStatut} size={13} /> {labelStatut}
                                    </span>
                                  )}
                                </div>
                              </div>

                              <button
                                type="button"
                                className={styles.moduleOpenButton}
                                disabled={verrouille || !moduleId}
                                title={verrouille ? "Termine le module précédent pour débloquer" : "Ouvrir le module"}
                                onClick={() => {
                                  if (!verrouille && moduleId) {
                                    router.push(
                                      `/dashboard/apprenant/formations?id=${encodeURIComponent(moduleId)}`
                                    );
                                  }
                                }}
                                aria-label={`Ouvrir le module ${module.titreModule || ""}`}
                              >
                                <Icon name={verrouille ? "lock" : "chevron"} size={19} />
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    )}

                    <section className={styles.finalQuizPanel}>
                      <div className={styles.finalQuizIcon}><Icon name="award" size={23} /></div>
                      <div className={styles.finalQuizInfo}>
                        <span className={styles.eyebrow}>ÉVALUATION FINALE</span>
                        <h3>{quizFinal?.nomQuiz || "Quiz final de la formation"}</h3>
                        {quizFinalAccessible ? (
                          <p>Tous les modules sont terminés. Vous pouvez maintenant passer le quiz final.</p>
                        ) : !tousModulesTermines ? (
                          <p>Terminez tous les modules pour déverrouiller cette évaluation.</p>
                        ) : (
                          <p>Le quiz final n&apos;a pas encore été créé pour cette formation.</p>
                        )}
                      </div>

                      {quizFinalAccessible ? (
                        <button
                          type="button"
                          className={styles.finalQuizButton}
                          onClick={() => router.push(
                            `/dashboard/apprenant/quiz?codeQuiz=${encodeURIComponent(quizFinal.codeQuiz)}`
                          )}
                        >
                          Passer le quiz <Icon name="arrow" size={16} />
                        </button>
                      ) : (
                        <span className={styles.lockedLabel}>
                          <Icon name="lock" size={15} /> Verrouillé
                        </span>
                      )}
                    </section>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}

function PageFormations() {
  const searchParams = useSearchParams();

  const moduleId =
    searchParams.get("id") ||
    searchParams.get("codeModule") ||
    searchParams.get("module");

  return moduleId
    ? <ModuleDetail moduleId={moduleId} />
    : <CatalogueFormations />;
}

export default function FormationsPage() {
  return (
    <Suspense
      fallback={
        <main className={styles.container}>
          <div className={styles.loading}>
            <span className={styles.spinner} />
            <p>Chargement...</p>
          </div>
        </main>
      }
    >
      <PageFormations />
    </Suspense>
  );
}
