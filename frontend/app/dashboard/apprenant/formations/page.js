"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import styles from "./formations.module.css";

import { obtenirApiApprenant } from "@/lib/api";
const API = obtenirApiApprenant();
const SERVEUR = "";

function Icon({ name, size = 18 }) {
  let emoji = "📚";
  if (name === "search") emoji = "🔍";
  if (name === "calendar") emoji = "📅";
  if (name === "clock") emoji = "🕐";
  if (name === "check") emoji = "✔️";
  if (name === "lock") emoji = "🔒";
  if (name === "play") emoji = "▶️";
  if (name === "file") emoji = "📄";
  if (name === "video") emoji = "🎬";
  if (name === "link") emoji = "🔗";
  if (name === "arrow") emoji = "➡️";
  if (name === "back") emoji = "⬅️";
  if (name === "chevron") emoji = "›";
  if (name === "close") emoji = "✖️";
  if (name === "award") emoji = "🏆";
  if (name === "layers") emoji = "📚";
  if (name === "refresh") emoji = "🔄";
  if (name === "graduation") emoji = "🎓";
  if (name === "checkCircle") emoji = "✅";
  if (name === "alert") emoji = "⚠️";
  return (
    <span style={{ fontSize: size, lineHeight: 1 }}>{emoji}</span>
  );
}

function obtenirToken() {
  if (typeof window === "undefined") return "";
  return (
    sessionStorage.getItem("token") ||
    localStorage.getItem("token") ||
    ""
  );
}

async function requete(url, options = {}) {
  const token = obtenirToken();
  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };
  if (
    typeof FormData === "undefined" ||
    !(options.body instanceof FormData)
  ) {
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
    throw new Error(
      data.message || data.erreur || "Une erreur est survenue."
    );
  }
  return data;
}

function liste(data, cle) {
  if (Array.isArray(data)) return data;
  if (cle && Array.isArray(data?.[cle])) return data[cle];
  if (Array.isArray(data?.formations)) return data.formations;
  if (Array.isArray(data?.modules)) return data.modules;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function obtenirUrl(url) {
  if (!url) return "";
  const valeur = String(url).trim();
  if (
    valeur.startsWith("http://") ||
    valeur.startsWith("https://") ||
    valeur.startsWith("blob:")
  ) {
    return valeur;
  }
  return `${SERVEUR}/${valeur.replace(/^\/+/, "")}`;
}

function lireContenuModule(module) {
  let raw =
    module?.contenu ??
    module?.urlContenu ??
    module?.cheminFichier ??
    module?.fichier ??
    module?.mediaUrl ??
    "";
  if (typeof raw === "object" && raw !== null) return raw;
  if (typeof raw === "string" && raw.trim().startsWith("{")) {
    try {
      return JSON.parse(raw);
    } catch {
      return { type: "url", url: raw };
    }
  }
  if (typeof raw === "string" && raw.trim()) {
    return { type: "url", url: raw.trim() };
  }
  return { type: "", url: "" };
}

function obtenirContenu(module) {
  const c = lireContenuModule(module);
  const url = c.url ?? c.src ?? c.path ?? c.chemin ?? c.fichier ?? "";
  return obtenirUrl(url);
}

function obtenirType(module, url) {
  const c = lireContenuModule(module);
  const t = String(c.type || module?.typeContenu || "").toLowerCase();
  if (t === "texte" || t === "code" || t === "exercice") return "texte";
  if (t.includes("pdf")) return "pdf";
  if (t.includes("video")) return "video";
  if (t.includes("lien") || t.includes("link") || t.includes("url")) {
    return "lien";
  }
  const chemin = String(url || "").split("?")[0].toLowerCase();
  if (chemin.endsWith(".pdf")) return "pdf";
  if (
    chemin.endsWith(".mp4") ||
    chemin.endsWith(".webm") ||
    chemin.endsWith(".ogg") ||
    chemin.endsWith(".mov")
  ) {
    return "video";
  }
  if (
    url?.includes("youtube.com") ||
    url?.includes("youtu.be") ||
    url?.includes("vimeo.com")
  ) {
    return "video";
  }
  return "lien";
}

function obtenirBlocs(module) {
  const c = lireContenuModule(module);
  if (Array.isArray(c.blocs) && c.blocs.length) return c.blocs;
  if (c.type === "texte" || c.type === "code" || c.type === "exercice") {
    return [
      {
        type: c.type,
        titre: c.titre || "",
        texte: c.texte || "",
        code: c.code || "",
        langage: c.langage || "javascript",
        consigne: c.consigne || ""
      }
    ];
  }
  return [];
}

function obtenirQuizFin(module) {
  const c = lireContenuModule(module);
  if (Array.isArray(c.quizFin)) return c.quizFin;
  return [];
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
    if (id) return `https://www.youtube.com/embed/${id}`;
    return "";
  } catch {
    return "";
  }
}

function obtenirVimeoEmbed(url) {
  const match = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (match) return `https://player.vimeo.com/video/${match[1]}`;
  return "";
}

function obtenirDriveEmbed(url) {
  const match = url.match(/drive\.google\.com\/file\/d\/([^/]+)/);
  if (match) return `https://drive.google.com/file/d/${match[1]}/preview`;
  return "";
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
  if (!quiz || typeof quiz !== "object") return null;
  if (quiz.codeQuiz) return quiz;
  return null;
}

function estVerrouille(listeModulesTries, index) {
  if (index === 0) return false;
  return !estTermine(listeModulesTries[index - 1]);
}

function QuizModule({ quiz, onReussi }) {
  const [reponses, setReponses] = useState({});
  const [resultat, setResultat] = useState(null);
  const [reussi, setReussi] = useState(false);

  if (!quiz.length) return null;

  const verifier = () => {
    let bon = 0;
    quiz.forEach((q, i) => {
      if (Number(reponses[i]) === Number(q.bonneReponse)) bon++;
    });
    const ok = bon === quiz.length;
    setResultat({ score: bon, total: quiz.length, reussi: ok });
    setReussi(ok);
    if (ok && onReussi) onReussi();
  };

  return (
    <section className={styles.contentCard}>
      <div className={styles.contentHeading}>
        <span className={styles.contentIcon}>
          <Icon name="award" />
        </span>
        <div>
          <h2>Quiz de fin de module</h2>
          <p>
            Reussis toutes les questions pour terminer ce module. Tu peux
            reessayer sans limite, ce quiz n&apos;est pas note.
          </p>
        </div>
      </div>

      {quiz.map((q, qi) => (
        <div key={qi} className={styles.quizQuestion}>
          <strong>
            Question {qi + 1} : {q.question}
          </strong>
          <div className={styles.quizOptions}>
            {(q.options || []).map((opt, oi) => {
              const estChoisie = Number(reponses[qi]) === oi;
              const estBonne =
                resultat && Number(q.bonneReponse) === oi;
              const estFausse =
                resultat &&
                estChoisie &&
                Number(reponses[qi]) !== Number(q.bonneReponse);
              let classeOption = styles.quizOption;
              if (estChoisie) classeOption += " " + styles.quizOptionActive;
              if (estBonne) classeOption += " " + styles.quizOptionCorrect;
              if (estFausse) classeOption += " " + styles.quizOptionWrong;
              return (
                <label key={oi} className={classeOption}>
                  <input
                    type="radio"
                    name={`q-${qi}`}
                    checked={estChoisie}
                    onChange={() => {
                      setReponses((p) => ({ ...p, [qi]: oi }));
                      setResultat(null);
                    }}
                  />
                  <span>{["A", "B", "C", "D"][oi]}.</span> {opt}
                </label>
              );
            })}
          </div>
        </div>
      ))}

      {resultat ? (
        <div
          className={
            resultat.reussi ? styles.messageSuccess : styles.messageError
          }
        >
          {resultat.reussi
            ? `Bravo ! ${resultat.score}/${resultat.total} - Tu peux terminer le module.`
            : `${resultat.score}/${resultat.total} - Reessaie, tu peux y arriver !`}
        </div>
      ) : null}

      {!reussi ? (
        <button
          type="button"
          className={styles.primaryButton}
          onClick={verifier}
          disabled={Object.keys(reponses).length < quiz.length}
        >
          {Object.keys(reponses).length < quiz.length
            ? `Reponds a toutes les questions (${Object.keys(reponses).length}/${quiz.length})`
            : "Verifier mes reponses"}
        </button>
      ) : (
        <div className={styles.messageSuccess}>
          <Icon name="checkCircle" />
          Quiz reussi - passe a Terminer le module
        </div>
      )}
    </section>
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
          <span className={styles.emptyIcon}>
            <Icon name="file" size={28} />
          </span>
          <h3>Contenu indisponible</h3>
          <p>Ce module ne contient pas encore de lecon.</p>
        </div>
      );
    }
    return (
      <div>
        <section className={styles.contentCard}>
          <div className={styles.contentHeading}>
            <span className={styles.contentIcon}>
              <Icon name="book" />
            </span>
            <div>
              <h2>Lecons du module</h2>
              <p>Lis les lecons dans l&apos;ordre, comme sur SoloLearn.</p>
            </div>
          </div>
          {blocs.map((b, i) => (
            <article key={i} className={styles.leconCard}>
              <span className={styles.leconBadge}>
                {b.type === "code"
                  ? "Code"
                  : b.type === "exercice"
                    ? "Exercice"
                    : "Texte"}
                {" - Lecon "}
                {i + 1}
              </span>
              {b.titre ? <h3>{b.titre}</h3> : null}
              {b.type === "texte" && b.texte ? (
                <p className={styles.leconTexte}>{b.texte}</p>
              ) : null}
              {b.type === "code" ? (
                <div>
                  {b.texte ? (
                    <p className={styles.leconTexte}>{b.texte}</p>
                  ) : null}
                  <div className={styles.leconCodeHead}>
                    <span>{b.langage || "code"}</span>
                  </div>
                  <pre className={styles.leconCode}>{b.code}</pre>
                </div>
              ) : null}
              {b.type === "exercice" ? (
                <div>
                  {b.consigne ? (
                    <p className={styles.leconTexte}>
                      <strong>Consigne :</strong> {b.consigne}
                    </p>
                  ) : null}
                  {b.texte ? (
                    <p className={styles.leconTexte}>{b.texte}</p>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))}
        </section>
        <QuizModule quiz={quizFin} onReussi={onQuizReussi} />
      </div>
    );
  }

  if (!url) {
    return (
      <div className={styles.contentEmpty}>
        <span className={styles.emptyIcon}>
          <Icon name="file" size={28} />
        </span>
        <h3>Contenu indisponible</h3>
        <p>
          Ce module ne contient pas encore de document ou de ressource.
        </p>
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
            <span className={styles.contentIcon}>
              <Icon name="video" />
            </span>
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
        </section>
      );
    }
    return (
      <section className={styles.contentCard}>
        <div className={styles.contentHeading}>
          <span className={styles.contentIcon}>
            <Icon name="video" />
          </span>
          <div>
            <h2>Vidéo du module</h2>
            <p>Regardez la vidéo pour apprendre le contenu du module.</p>
          </div>
        </div>
        <video controls preload="metadata" className={styles.videoPlayer}>
          <source src={url} />
          Votre navigateur ne prend pas en charge la lecture vidéo.
        </video>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.resourceLink}
        >
          Ouvrir la vidéo dans un nouvel onglet
          <Icon name="arrow" size={16} />
        </a>
      </section>
    );
  }

  if (type === "pdf") {
    return (
      <section className={styles.contentCard}>
        <div className={styles.contentHeading}>
          <span className={styles.contentIcon}>
            <Icon name="file" />
          </span>
          <div>
            <h2>Document PDF</h2>
            <p>Consultez le support pédagogique de ce module.</p>
          </div>
        </div>
        <div className={styles.pdfContainer}>
          <iframe src={url} title={module.titreModule || "Document PDF"} />
        </div>
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.resourceLink}
        >
          Ouvrir ou télécharger le PDF
          <Icon name="arrow" size={16} />
        </a>
      </section>
    );
  }

  return (
    <section className={styles.contentCard}>
      <div className={styles.contentHeading}>
        <span className={styles.contentIcon}>
          <Icon name="link" />
        </span>
        <div>
          <h2>Ressource externe</h2>
          <p>Consultez cette ressource pour apprendre le contenu du module.</p>
        </div>
      </div>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={styles.resourceLink}
      >
        Consulter la ressource
        <Icon name="arrow" size={16} />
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
            String(item.codeModule ?? item.idModule ?? item.id) ===
            String(moduleId)
        );
        if (!resultat) {
          throw new Error("Module introuvable ou non accessible.");
        }
        const formationAssociee = formations.find(
          (item) =>
            String(item.numFormation) === String(resultat.numFormation)
        );
        const modulesDeLaFormation = modules
          .filter(
            (m) => String(m.numFormation) === String(resultat.numFormation)
          )
          .sort(
            (a, b) => (Number(a.ordre) || 0) - (Number(b.ordre) || 0)
          );
        let moduleCharge = resultat;
        if (estTermine(resultat)) setQuizReussi(true);
        if (!estTermine(resultat)) {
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
      setErreur(
        "Reussis d'abord le quiz de fin de module pour terminer ce module."
      );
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
      setModule((current) => ({
        ...current,
        statut: "terminee",
        termine: true,
        suiviModule: resultat.suiviModule || {
          ...(current.suiviModule || {}),
          statut: "terminee"
        }
      }));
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
          <Icon name="back" />
          Retour aux formations
        </button>
      </main>
    );
  }

  if (!module) return null;

  const indexModule = modulesFormation.findIndex(
    (m) => String(m.codeModule ?? m.idModule ?? m.id) === String(moduleId)
  );
  const verrouille =
    indexModule > 0 && !estTermine(modulesFormation[indexModule - 1]);

  const url = obtenirContenu(module);
  const type = obtenirType(module, url);
  const termine = estTermine(module);
  const quizFin = obtenirQuizFin(module);
  const doitFaireQuiz = quizFin.length > 0 && !termine && !quizReussi;

  let labelType = "Lien externe";
  if (type === "video") labelType = "Vidéo";
  if (type === "pdf") labelType = "Document PDF";
  if (type === "texte") labelType = "Texte SoloLearn";

  let nomIconeType = "link";
  if (type === "video") nomIconeType = "video";
  if (type === "pdf") nomIconeType = "file";
  if (type === "texte") nomIconeType = "book";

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
          <span className={styles.emptyIcon}>
            <Icon name="lock" size={28} />
          </span>
          <h3>Module verrouillé</h3>
          <p>
            Termines d&apos;abord le module précédent pour débloquer
            celui-ci.
          </p>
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
                <p>
                  {module.descriptionModule || "Aucune description disponible."}
                </p>
              </div>
              <span
                className={
                  styles.statusBadge +
                  " " +
                  (termine ? styles.statusDone : styles.statusProgress)
                }
              >
                <Icon name={termine ? "checkCircle" : "clock"} size={15} />
                {termine ? "Terminé" : "En cours"}
              </span>
            </div>
            {formation ? (
              <p className={styles.formationReference}>
                <Icon name="book" size={16} />
                Formation : <strong>{obtenirNomFormation(formation)}</strong>
              </p>
            ) : null}
            <span className={styles.contentType}>
              <Icon name={nomIconeType} size={15} />
              {labelType}
            </span>
          </header>

          {erreur ? (
            <div className={styles.messageError} role="alert">
              <Icon name="alert" />
              {erreur}
            </div>
          ) : null}

          {message ? (
            <div className={styles.messageSuccess} role="status">
              <Icon name="checkCircle" />
              {message}
            </div>
          ) : null}

          <ModuleContenu
            module={module}
            onQuizReussi={() => setQuizReussi(true)}
          />

          <section className={styles.completionPanel}>
            <div>
              <h2>
                {termine ? "Module validé" : "Vous avez terminé ce module ?"}
              </h2>
              <p>
                {termine
                  ? "Votre progression a été enregistrée."
                  : doitFaireQuiz
                    ? "Reussis d'abord le quiz de fin de module ci-dessus pour débloquer le bouton."
                    : "Cliquez sur le bouton lorsque vous avez consulté le contenu pédagogique."}
              </p>
            </div>
            <button
              type="button"
              className={
                termine ? styles.completedButton : styles.primaryButton
              }
              onClick={terminerModule}
              disabled={termine || terminaison || doitFaireQuiz}
            >
              {termine ? (
                <span
                  style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                >
                  <Icon name="checkCircle" />
                  Module terminé
                </span>
              ) : terminaison ? (
                "Enregistrement..."
              ) : doitFaireQuiz ? (
                <span
                  style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                >
                  <Icon name="lock" />
                  Quiz requis
                </span>
              ) : (
                <span
                  style={{ display: "inline-flex", alignItems: "center", gap: 8 }}
                >
                  <Icon name="check" />
                  Terminer le module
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
    map.set(String(formation.numFormation), {
      ...formation,
      inscrit: false
    });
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
    if (
      !window.confirm(
        "Voulez-vous vraiment vous désinscrire de cette formation ?"
      )
    ) {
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
      (module) =>
        String(module.numFormation) === String(formation.numFormation)
    );
    const map = new Map();
    [...depuisFormation, ...depuisApi].forEach((module) => {
      const id = module.codeModule ?? module.idModule ?? module.id;
      if (id !== undefined && id !== null) {
        map.set(String(id), {
          ...(map.get(String(id)) || {}),
          ...module
        });
      }
    });
    return Array.from(map.values()).sort(
      (a, b) => (Number(a.ordre) || 0) - (Number(b.ordre) || 0)
    );
  };

  const formationsFiltrees = formations.filter((formation) => {
    const titre = String(
      formation.titre ?? formation.nomFormation ?? ""
    ).toLowerCase();
    const description = String(formation.description ?? "").toLowerCase();
    const terme = recherche.toLowerCase();
    const correspondRecherche =
      titre.includes(terme) || description.includes(terme);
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

      {erreur ? (
        <div className={styles.messageError} role="alert">
          <Icon name="alert" />
          <span>{erreur}</span>
          <button
            type="button"
            onClick={() => setErreur("")}
            aria-label="Fermer le message"
          >
            <Icon name="close" size={17} />
          </button>
        </div>
      ) : null}

      <section className={styles.overview}>
        <article className={styles.overviewCard}>
          <span className={styles.overviewIcon}>
            <Icon name="book" size={21} />
          </span>
          <div>
            <strong>{formations.length}</strong>
            <span>Formations disponibles</span>
          </div>
        </article>
        <article className={styles.overviewCard}>
          <span className={styles.overviewIcon}>
            <Icon name="graduation" size={21} />
          </span>
          <div>
            <strong>{nombreInscrites}</strong>
            <span>Mes inscriptions</span>
          </div>
        </article>
        <article className={styles.overviewCard}>
          <span className={styles.overviewIcon}>
            <Icon name="layers" size={21} />
          </span>
          <div>
            <strong>
              {formations
                .filter((item) => item.inscrit)
                .reduce(
                  (total, item) =>
                    total + Number(item.modulesTermines || 0),
                  0
                )}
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
          {recherche ? (
            <button
              type="button"
              onClick={() => setRecherche("")}
              aria-label="Effacer la recherche"
            >
              <Icon name="close" size={16} />
            </button>
          ) : null}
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
          <span className={styles.emptyIcon}>
            <Icon name="search" size={27} />
          </span>
          <h2>Aucune formation trouvée</h2>
          <p>Essayez de modifier votre recherche ou votre filtre.</p>
        </section>
      ) : (
        <div className={styles.grid}>
          {formationsFiltrees.map((formation, index) => {
            const id = formation.numFormation;
            const listeModules = modulesFormation(formation);
            const ouverte = String(formationActive) === String(id);
            const modulesTermines = Number(
              formation.modulesTermines ??
                listeModules.filter(estTermine).length
            );
            const totalModules = Number(
              formation.totalModules ?? listeModules.length
            );
            const progression = Math.max(
              0,
              Math.min(
                100,
                Number(
                  formation.progression ??
                    (totalModules > 0
                      ? (modulesTermines / totalModules) * 100
                      : 0)
                )
              )
            );
            const tousModulesTermines =
              formation.tousModulesTermines === true ||
              (totalModules > 0 && modulesTermines >= totalModules);
            const quizFinal = obtenirQuizFinal(formation);
            const quizFinalAccessible =
              formation.inscrit && tousModulesTermines && Boolean(quizFinal);
            return (
              <article className={styles.formationCard} key={id ?? index}>
                <div className={styles.formationCardHeader}>
                  <span className={styles.formationIcon}>
                    <Icon name="book" size={23} />
                  </span>
                  <span
                    className={
                      styles.enrollmentBadge +
                      " " +
                      (formation.inscrit
                        ? styles.enrolled
                        : styles.available)
                    }
                  >
                    {formation.inscrit ? "Inscrit" : "Disponible"}
                  </span>
                </div>
                <h2>{obtenirNomFormation(formation)}</h2>
                <p className={styles.formationDescription}>
                  {formation.description || "Aucune description disponible."}
                </p>
                <div className={styles.formationDates}>
                  {formation.dateDebut ? (
                    <span>
                      <Icon name="calendar" size={15} />
                      Début : {String(formation.dateDebut).slice(0, 10)}
                    </span>
                  ) : null}
                  {formation.dateFin ? (
                    <span>
                      <Icon name="calendar" size={15} />
                      Fin : {String(formation.dateFin).slice(0, 10)}
                    </span>
                  ) : null}
                </div>
                <div className={styles.moduleCount}>
                  <Icon name="layers" size={16} />
                  {listeModules.length} module(s)
                </div>
                {formation.inscrit ? (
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
                      <div
                        className={styles.progressFill}
                        style={{ width: `${progression}%` }}
                      />
                    </div>
                    <span className={styles.progressCaption}>
                      {modulesTermines} module(s) terminé(s) sur {totalModules}
                    </span>
                  </div>
                ) : null}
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
                      {actionEnCours === String(id)
                        ? "En cours..."
                        : "Se désinscrire"}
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
                    {actionEnCours === String(id)
                      ? "Inscription..."
                      : "S'inscrire à la formation"}
                  </button>
                )}
                {formation.inscrit && ouverte ? (
                  <div className={styles.modulesPanel}>
                    <div className={styles.panelHeading}>
                      <div>
                        <span className={styles.eyebrow}>PROGRAMME</span>
                        <h3>Modules de la formation</h3>
                      </div>
                      <span className={styles.moduleTotal}>
                        {listeModules.length} module(s)
                      </span>
                    </div>
                    {listeModules.length === 0 ? (
                      <div className={styles.emptyModules}>
                        Aucun module n&apos;a encore été ajouté à cette formation.
                      </div>
                    ) : (
                      <div className={styles.moduleList}>
                        {listeModules.map((module, moduleIndex) => {
                          const moduleId =
                            module.codeModule ??
                            module.idModule ??
                            module.id;
                          const type = obtenirType(
                            module,
                            obtenirContenu(module)
                          );
                          const statut = obtenirStatut(module);
                          const verrouille = estVerrouille(
                            listeModules,
                            moduleIndex
                          );
                          let labelType = "Lien externe";
                          if (type === "video") labelType = "Vidéo";
                          if (type === "pdf") labelType = "PDF";
                          if (type === "texte") labelType = "Texte SoloLearn";
                          let nomIcone = "link";
                          if (type === "video") nomIcone = "video";
                          if (type === "pdf") nomIcone = "file";
                          if (type === "texte") nomIcone = "book";
                          let labelStatut = "Non commencé";
                          if (statut === "terminee") labelStatut = "Terminé";
                          if (statut === "en_cours") labelStatut = "En cours";
                          let classeStatut = styles.statusPending;
                          if (statut === "terminee") classeStatut = styles.statusDone;
                          if (statut === "en_cours") classeStatut = styles.statusProgress;
                          let nomIconeStatut = "lock";
                          if (statut === "terminee") nomIconeStatut = "checkCircle";
                          if (statut === "en_cours") nomIconeStatut = "clock";
                          return (
                            <article
                              key={moduleId ?? moduleIndex}
                              className={
                                styles.moduleItem +
                                " " +
                                (verrouille ? styles.moduleLocked : "")
                              }
                            >
                              <div className={styles.moduleNumber}>
                                {String(module.ordre || moduleIndex + 1).padStart(2, "0")}
                              </div>
                              <div className={styles.moduleInfo}>
                                <h4>
                                  {module.titreModule || "Module sans titre"}
                                </h4>
                                <p>
                                  {module.descriptionModule ||
                                    "Aucune description disponible."}
                                </p>
                                <div className={styles.moduleMeta}>
                                  <span>
                                    <Icon name={nomIcone} size={14} />
                                    {labelType}
                                  </span>
                                  {verrouille ? (
                                    <span
                                      className={
                                        styles.statusBadge +
                                        " " +
                                        styles.statusPending
                                      }
                                    >
                                      <Icon name="lock" size={13} />
                                      Verrouillé
                                    </span>
                                  ) : (
                                    <span
                                      className={
                                        styles.statusBadge + " " + classeStatut
                                      }
                                    >
                                      <Icon name={nomIconeStatut} size={13} />
                                      {labelStatut}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <button
                                type="button"
                                className={styles.moduleOpenButton}
                                disabled={verrouille}
                                title={
                                  verrouille
                                    ? "Termine le module précédent pour débloquer"
                                    : "Ouvrir le module"
                                }
                                onClick={() => {
                                  if (!verrouille) {
                                    router.push(
                                      `/dashboard/apprenant/formations?id=${encodeURIComponent(
                                        moduleId
                                      )}`
                                    );
                                  }
                                }}
                                aria-label={`Ouvrir le module ${module.titreModule || ""}`}
                              >
                                <Icon
                                  name={verrouille ? "lock" : "chevron"}
                                  size={19}
                                />
                              </button>
                            </article>
                          );
                        })}
                      </div>
                    )}
                    <section className={styles.finalQuizPanel}>
                      <div className={styles.finalQuizIcon}>
                        <Icon name="award" size={23} />
                      </div>
                      <div className={styles.finalQuizInfo}>
                        <span className={styles.eyebrow}>ÉVALUATION FINALE</span>
                        <h3>{quizFinal?.nomQuiz || "Quiz final de la formation"}</h3>
                        {quizFinalAccessible ? (
                          <p>
                            Tous les modules sont terminés. Vous pouvez maintenant
                            passer le quiz final.
                          </p>
                        ) : !tousModulesTermines ? (
                          <p>
                            Terminez tous les modules pour déverrouiller cette
                            évaluation.
                          </p>
                        ) : (
                          <p>
                            Le quiz final n&apos;a pas encore été créé pour cette
                            formation.
                          </p>
                        )}
                      </div>
                      {quizFinalAccessible ? (
                        <button
                          type="button"
                          className={styles.finalQuizButton}
                          onClick={() =>
                            router.push(
                              `/dashboard/apprenant/quiz?codeQuiz=${encodeURIComponent(
                                quizFinal.codeQuiz
                              )}`
                            )
                          }
                        >
                          Passer le quiz
                          <Icon name="arrow" size={16} />
                        </button>
                      ) : (
                        <span className={styles.lockedLabel}>
                          <Icon name="lock" size={15} />
                          Verrouillé
                        </span>
                      )}
                    </section>
                  </div>
                ) : null}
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
  if (moduleId) {
    return <ModuleDetail moduleId={moduleId} />;
  }
  return <CatalogueFormations />;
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