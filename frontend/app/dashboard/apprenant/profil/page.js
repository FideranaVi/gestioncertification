
"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Camera, Mail, User, Trophy, BookOpen, FileText,
  Pencil, X, Save, LogOut, ChevronDown, Settings,
  Globe, Bell, Palette, Check
} from "lucide-react";
import styles from "./profil.module.css";
import { obtenirApiApprenant } from "@/lib/api";

const API = obtenirApiApprenant();

const traductions = {
  fr: {
    dashboard: "Tableau de bord", formations: "Mes formations", resultats: "Mes résultats",
    certificats: "Mes certificats", profil: "Mon profil", parametres: "Paramètres",
    aide: "Aide", logout: "Se déconnecter", learner: "Apprenant",
    edit: "Modifier mon profil", cancel: "Annuler", save: "Enregistrer",
    saving: "Enregistrement...", name: "Nom", firstName: "Prénom", email: "Email",
    newPassword: "Nouveau mot de passe", optional: "(optionnel)",
    passwordHint: "Laisse vide pour garder l'ancien mot de passe.",
    coursesProgress: "Progression des cours", manage: "Gérer",
    noCourses: "Aucune formation suivie.", completed: "Terminé", inProgress: "En cours",
    lessons: "modules", browse: "Parcourir les formations", seeAll: "Voir tout",
    noCertificates: "Aucun certificat pour le moment.", validated: "certificat(s) validé(s).",
    information: "Informations", quizzesDone: "Quiz terminés", courses: "Formations",
    loading: "Chargement de ton profil...", changePhoto: "Changer la photo",
    settingsTitle: "Paramètres du compte",
    settingsDescription: "Personnalise ton expérience Learning Pro.",
    language: "Langue de l’interface",
    languageDescription: "Choisis la langue utilisée dans ton espace apprenant.",
    appearance: "Apparence",
    appearanceDescription: "Ton espace utilise le thème bleu et violet.",
    blueViolet: "Thème bleu / violet", notifications: "Notifications",
    notificationsDescription: "Choisis les notifications que tu souhaites recevoir.",
    formationNotifications: "Nouvelles formations",
    formationNotificationsDescription: "Être informé lorsqu’une nouvelle formation est publiée.",
    certificateNotifications: "Certificats validés",
    certificateNotificationsDescription: "Être informé lorsqu’un certificat est validé.",
    profileSuccess: "Profil modifié avec succès !",
    required: "Nom, prénom et email sont obligatoires.",
    noAccount: "Non connecté", saveSettings: "Enregistrer les préférences",
    settingsSaved: "Préférences sauvegardées sur cet appareil.",
    viewProfile: "Aller au profil",
    passwordPlaceholder: "Laisse vide si tu ne veux pas changer",
    namePlaceholder: "Ton nom", firstNamePlaceholder: "Ton prénom",
    emailPlaceholder: "ton@email.com", certificate: "Certificat",
    errorProfile: "Impossible de modifier le profil.",
    photoError: "Veuillez sélectionner une image valide."
  },
  en: {
    dashboard: "Dashboard", formations: "My courses", resultats: "My results",
    certificats: "My certificates", profil: "My profile", parametres: "Settings",
    aide: "Help", logout: "Log out", learner: "Learner",
    edit: "Edit my profile", cancel: "Cancel", save: "Save",
    saving: "Saving...", name: "Last name", firstName: "First name", email: "Email",
    newPassword: "New password", optional: "(optional)",
    passwordHint: "Leave empty to keep your current password.",
    coursesProgress: "Course progress", manage: "Manage",
    noCourses: "No courses enrolled.", completed: "Completed", inProgress: "In progress",
    lessons: "modules", browse: "Browse courses", seeAll: "View all",
    noCertificates: "No certificates yet.", validated: "validated certificate(s).",
    information: "Information", quizzesDone: "Quizzes completed", courses: "Courses",
    loading: "Loading your profile...", changePhoto: "Change photo",
    settingsTitle: "Account settings",
    settingsDescription: "Personalize your Learning Pro experience.",
    language: "Interface language",
    languageDescription: "Choose the language used in your learner area.",
    appearance: "Appearance",
    appearanceDescription: "Your space uses the blue and violet theme.",
    blueViolet: "Blue / violet theme", notifications: "Notifications",
    notificationsDescription: "Choose which notifications you want to receive.",
    formationNotifications: "New courses",
    formationNotificationsDescription: "Get notified when a new course is published.",
    certificateNotifications: "Validated certificates",
    certificateNotificationsDescription: "Get notified when a certificate is validated.",
    profileSuccess: "Profile updated successfully!",
    required: "Last name, first name and email are required.",
    noAccount: "Not connected", saveSettings: "Save preferences",
    settingsSaved: "Preferences saved on this device.",
    viewProfile: "Go to profile",
    passwordPlaceholder: "Leave empty if you do not want to change it",
    namePlaceholder: "Your last name", firstNamePlaceholder: "Your first name",
    emailPlaceholder: "your@email.com", certificate: "Certificate",
    errorProfile: "Unable to update the profile.",
    photoError: "Please select a valid image."
  },
  mg: {
    dashboard: "Tabilao fandraisana", formations: "Ny fiofanako",
    resultats: "Ny valim-panadinako", certificats: "Ny mari-pahaizako",
    profil: "Ny mombamomba ahy", parametres: "Fikirana",
    aide: "Fanampiana", logout: "Hivoaka", learner: "Mpianatra",
    edit: "Hanova ny mombamomba ahy", cancel: "Aoka", save: "Tehirizo",
    saving: "Eo am-pitahirizana...", name: "Anarana",
    firstName: "Fanampin'anarana", email: "Email",
    newPassword: "Teny miafina vaovao", optional: "(tsy voatery)",
    passwordHint: "Avelao ho foana raha tsy te hanova teny miafina.",
    coursesProgress: "Fandrosoan'ny fiofanana", manage: "Hitantana",
    noCourses: "Tsy mbola misy fiofanana arahina.", completed: "Vita",
    inProgress: "Eo am-panaovana", lessons: "modules",
    browse: "Hijery fiofanana", seeAll: "Hijery rehetra",
    noCertificates: "Mbola tsy misy mari-pahaizana.",
    validated: "mari-pahaizana voamarina.",
    information: "Mombamomba", quizzesDone: "Quiz vita",
    courses: "Fiofanana", loading: "Eo am-pamenoana ny mombamomba anao...",
    changePhoto: "Hanova sary", settingsTitle: "Fikirana kaonty",
    settingsDescription: "Amboary araka izay itiavanao azy ny Learning Pro.",
    language: "Fitenin'ny rindranasa",
    languageDescription: "Safidio ny fiteny ampiasaina.",
    appearance: "Endrika",
    appearanceDescription: "Mampiasa loko manga sy volomparasy ny sehatra.",
    blueViolet: "Loko manga / volomparasy",
    notifications: "Fampandrenesana",
    notificationsDescription: "Safidio ireo fampandrenesana tianao horaisina.",
    formationNotifications: "Fiofanana vaovao",
    formationNotificationsDescription: "Hampandrenesina rehefa misy fiofanana vaovao.",
    certificateNotifications: "Mari-pahaizana voamarina",
    certificateNotificationsDescription: "Hampandrenesina rehefa voamarina ny mari-pahaizana.",
    profileSuccess: "Voahova soa aman-tsara ny mombamomba anao!",
    required: "Tsy maintsy fenoina ny anarana sy ny email.",
    noAccount: "Tsy tafiditra", saveSettings: "Tehirizo ny safidy",
    settingsSaved: "Voatahiry amin'ity fitaovana ity ny safidy.",
    viewProfile: "Hijery ny mombamomba ahy",
    passwordPlaceholder: "Avelao ho foana raha tsy hanova",
    namePlaceholder: "Ny anaranao", firstNamePlaceholder: "Ny fanampin'anaranao",
    emailPlaceholder: "mailaka@ohatra.com", certificate: "Mari-pahaizana",
    errorProfile: "Tsy afaka nanova ny mombamomba.",
    photoError: "Misafidiana sary mety azafady."
  }
};

function lirePreference(cle, valeurParDefaut) {
  if (typeof window === "undefined") return valeurParDefaut;

  try {
    const valeur = localStorage.getItem(cle);
    return valeur === null ? valeurParDefaut : valeur;
  } catch {
    return valeurParDefaut;
  }
}

function lireNotificationsInitiales() {
  if (typeof window === "undefined") {
    return { formations: true, certificats: true };
  }

  try {
    const prefs = JSON.parse(
      localStorage.getItem("learningProNotifications") || "{}"
    );

    return {
      formations: prefs.formations !== false,
      certificats: prefs.certificats !== false
    };
  } catch {
    return { formations: true, certificats: true };
  }
}

function estTermine(statut) {
  const s = String(statut || "").toLowerCase();
  return ["termine", "terminé", "completed", "fini", "valide"].includes(s);
}

function estInscrit(f) {
  return f.inscrit === true ||
    f.estInscrit === true ||
    f.suivi === true ||
    Boolean(f.inscription || f.dateInscription || f.progression != null);
}

function modulesDe(f) {
  return f.modules || f.listeModules || [];
}

export default function ProfilPage() {
  const router = useRouter();

  const [utilisateur, setUtilisateur] = useState(null);
  const [statistiques, setStatistiques] = useState({});
  const [formations, setFormations] = useState([]);
  const [certificatsListe, setCertificatsListe] = useState([]);
  const [chargement, setChargement] = useState(true);

  const [photoProfil, setPhotoProfil] = useState(() =>
    lirePreference("photoProfil", "")
  );

  const [langue, setLangue] = useState(() => {
    const valeur = lirePreference("learningProLangue", "fr");
    return ["fr", "en", "mg"].includes(valeur) ? valeur : "fr";
  });

  const [notifications, setNotifications] = useState(lireNotificationsInitiales);
  const [preferencesSauvegardees, setPreferencesSauvegardees] = useState(false);

  const [showMenu, setShowMenu] = useState(false);
  const [onglet, setOnglet] = useState("profil");

  const menuRef = useRef(null);
  const fileRef = useRef(null);

  const [enEdition, setEnEdition] = useState(false);
  const [formulaire, setFormulaire] = useState({
    nom: "", prenom: "", email: "", motDePasse: ""
  });
  const [sauvegarde, setSauvegarde] = useState(false);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const t = traductions[langue] || traductions.fr;

  useEffect(() => {
    let actif = true;

    const charger = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        if (!token) throw new Error("Non connecté");

        const res = await fetch(`${API}/dashboard`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Erreur");

        if (!actif) return;

        setUtilisateur(data.utilisateur || {});
        setStatistiques(data.statistiques || {});
        setFormations(Array.isArray(data.formations) ? data.formations : []);
        setCertificatsListe(
          Array.isArray(data.certificats)
            ? data.certificats
            : Array.isArray(data.listeCertificats)
              ? data.listeCertificats
              : []
        );

        setFormulaire({
          nom: data.utilisateur?.nom || "",
          prenom: data.utilisateur?.prenom || "",
          email: data.utilisateur?.email || "",
          motDePasse: ""
        });
      } catch {
        if (actif) router.replace("/connexion");
      } finally {
        if (actif) setChargement(false);
      }
    };

    charger();

    return () => {
      actif = false;
    };
  }, [router]);

  useEffect(() => {
    const fermer = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };

    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, []);

  const changerLangue = (valeur) => {
    setLangue(valeur);
    setPreferencesSauvegardees(false);

    try {
      localStorage.setItem("learningProLangue", valeur);
    } catch {}

    window.dispatchEvent(new CustomEvent("learningProLangueChange", {
      detail: valeur
    }));
  };

  const changerNotification = (cle, valeur) => {
    setNotifications((ancien) => ({
      ...ancien,
      [cle]: valeur
    }));

    setPreferencesSauvegardees(false);
  };

  const sauvegarderPreferences = () => {
    try {
      localStorage.setItem("learningProLangue", langue);
      localStorage.setItem(
        "learningProNotifications",
        JSON.stringify(notifications)
      );

      window.dispatchEvent(new CustomEvent("learningProLangueChange", {
        detail: langue
      }));

      setPreferencesSauvegardees(true);
    } catch {
      setErreur("Impossible de sauvegarder les préférences.");
    }
  };

  const changerPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErreur(t.photoError);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErreur("La photo ne doit pas dépasser 5 Mo.");
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const resultat = reader.result;
      setPhotoProfil(resultat);

      try {
        localStorage.setItem("photoProfil", resultat);
      } catch {
        setErreur("La photo est trop volumineuse pour être sauvegardée.");
      }
    };

    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const ouvrirEdition = () => {
    setFormulaire({
      nom: utilisateur?.nom || "",
      prenom: utilisateur?.prenom || "",
      email: utilisateur?.email || "",
      motDePasse: ""
    });

    setErreur("");
    setMessage("");
    setEnEdition(true);
  };

  const annulerEdition = () => {
    setEnEdition(false);
    setErreur("");
    setMessage("");

    setFormulaire({
      nom: utilisateur?.nom || "",
      prenom: utilisateur?.prenom || "",
      email: utilisateur?.email || "",
      motDePasse: ""
    });
  };

  const sauvegarderProfil = async (e) => {
    e.preventDefault();

    if (sauvegarde) return;

    setErreur("");
    setMessage("");
    setSauvegarde(true);

    try {
      const token = sessionStorage.getItem("token") || localStorage.getItem("token");
      if (!token) throw new Error(t.noAccount);

      const corps = {
        nom: formulaire.nom.trim(),
        prenom: formulaire.prenom.trim(),
        email: formulaire.email.trim()
      };

      if (formulaire.motDePasse.trim()) {
        corps.motDePasse = formulaire.motDePasse.trim();
      }

      if (!corps.nom || !corps.prenom || !corps.email) {
        throw new Error(t.required);
      }

      const routes = [
        `${API}/profil`,
        `${API}/utilisateurs/me`,
        `${API}/dashboard/profil`
      ];

      let derniereErreur = null;
      let reussi = false;

      for (const url of routes) {
        try {
          const res = await fetch(url, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(corps)
          });

          const data = await res.json().catch(() => ({}));

          if (res.ok) {
            const nouveau = data.utilisateur ||
              data.data?.utilisateur ||
              { ...utilisateur, ...corps };

            setUtilisateur((ancien) => ({
              ...ancien,
              ...nouveau,
              nom: corps.nom,
              prenom: corps.prenom,
              email: corps.email
            }));

            reussi = true;
            break;
          }

          if (res.status === 404) {
            derniereErreur = new Error("Route profil non trouvée sur le backend");
            continue;
          }

          throw new Error(data.message || data.error || t.errorProfile);
        } catch (err) {
          if (err.message?.includes("Route profil")) {
            derniereErreur = err;
            continue;
          }

          throw err;
        }
      }

      if (!reussi) {
        throw derniereErreur || new Error(t.errorProfile);
      }

      setMessage(t.profileSuccess);
      setEnEdition(false);
      setFormulaire((f) => ({ ...f, motDePasse: "" }));
    } catch (err) {
      setErreur(err.message || t.errorProfile);
    } finally {
      setSauvegarde(false);
    }
  };

  const deconnecter = () => {
    sessionStorage.removeItem("token");
    localStorage.removeItem("token");
    router.replace("/connexion");
  };

  const avecProgression = useMemo(() => {
    const inscrites = formations.filter(estInscrit);
    const base = inscrites.length > 0 || formations.length === 0
      ? inscrites
      : formations;

    return base.map((f, index) => {
      const mods = modulesDe(f);

      const termines = mods.filter((m) =>
        estTermine(m.statut) ||
        estTermine(m.etat) ||
        m.termine === true ||
        m.progression === 100
      ).length;

      const total = mods.length ||
        Number(f.nombreModules) ||
        Number(f.totalModules) || 0;

      const pct = total > 0
        ? Math.round((termines / total) * 100)
        : Number(f.progression) || 0;

      return {
        ...f,
        _key: f.numFormation ?? index,
        _termines: termines,
        _total: total,
        _pct: pct,
        _estTerminee: total > 0 ? termines >= total : pct >= 100
      };
    });
  }, [formations]);

  if (chargement) {
    return (
      <main className={styles.page}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>{t.loading}</p>
        </div>
      </main>
    );
  }

  const nomComplet = `${utilisateur?.nom || ""} ${utilisateur?.prenom || ""}`.trim();

  const initiale = utilisateur?.nom?.charAt(0)?.toUpperCase() ||
    utilisateur?.prenom?.charAt(0)?.toUpperCase() || "A";

  const photoAffichee = utilisateur?.photo || utilisateur?.picture || photoProfil;
  const nbCertificats = statistiques.nombreCertificats ?? certificatsListe.length;

  const iconeFormation = (titre) => {
    const value = String(titre || "").toLowerCase();

    if (value.includes("python")) return "🐍";
    if (value.includes("c++") || value.includes("c#") || value.includes("java")) return "💻";
    if (value.includes("ia") || value.includes("donnée") || value.includes("data")) return "📊";
    if (value.includes("html") || value.includes("web")) return "🌐";

    return "📚";
  };

  const nomCertificat = (c) =>
    c.titreFormation || c.formation?.titre || c.titre ||
    c.nomFormation || t.certificate;

  const dateCertificat = (c) =>
    c.dateObtention || c.dateValidation || c.dateCreation || c.createdAt || "";

  const photoElement = (classe) => {
    if (photoAffichee) {
      return (
        <Image
          src={photoAffichee}
          alt="Profil"
          width={92}
          height={92}
          unoptimized
          className={classe}
        />
      );
    }

    return <span className={styles.avatar}>{initiale}</span>;
  };

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <Link href="/dashboard/apprenant" className={styles.logo}>
            <span className={styles.logoIcon}>L</span>
            <span>LEARNING <strong>PRO</strong></span>
          </Link>

          <nav className={styles.topNav}>
            <Link href="/dashboard/apprenant" className={styles.topNavLink}>
              {t.dashboard}
            </Link>

            <Link href="/dashboard/apprenant/formations" className={styles.topNavLink}>
              {t.formations}
            </Link>

            <Link href="/dashboard/apprenant/resultats" className={styles.topNavLink}>
              {t.resultats}
            </Link>

            <Link href="/dashboard/apprenant/certificats" className={styles.topNavLink}>
              {t.certificats}
            </Link>

            <button
              type="button"
              className={`${styles.topNavLink} ${onglet === "profil" ? styles.topNavActive : ""}`}
              onClick={() => setOnglet("profil")}
            >
              {t.profil}
            </button>

            <button
              type="button"
              className={`${styles.topNavLink} ${onglet === "parametres" ? styles.topNavActive : ""}`}
              onClick={() => setOnglet("parametres")}
            >
              {t.parametres}
            </button>
          </nav>

          <div className={styles.topRight}>
            <div className={styles.profileWrap} ref={menuRef}>
              <button
                type="button"
                className={styles.avatarButton}
                onClick={() => setShowMenu((v) => !v)}
              >
                {photoAffichee ? (
                  <Image
                    src={photoAffichee}
                    alt="Profil"
                    width={38}
                    height={38}
                    unoptimized
                    className={styles.avatarImg}
                  />
                ) : (
                  <span className={styles.avatar}>{initiale}</span>
                )}

                <ChevronDown size={16} />
              </button>

              {showMenu && (
                <div className={styles.dropdown}>
                  <div className={styles.dropdownName}>
                    {nomComplet || t.learner}
                  </div>

                  <button
                    type="button"
                    className={styles.dropdownItem}
                    onClick={() => {
                      setOnglet("profil");
                      setShowMenu(false);
                    }}
                  >
                    {t.viewProfile}
                  </button>

                  <button
                    type="button"
                    className={styles.dropdownItem}
                    onClick={() => {
                      setOnglet("parametres");
                      setShowMenu(false);
                    }}
                  >
                    {t.parametres}
                  </button>

                  <Link
                    href="/dashboard/apprenant/formations"
                    className={styles.dropdownItem}
                    onClick={() => setShowMenu(false)}
                  >
                    {t.aide}
                  </Link>

                  <button
                    type="button"
                    className={`${styles.dropdownItem} ${styles.dropdownLogout}`}
                    onClick={deconnecter}
                  >
                    {t.logout}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className={styles.container}>
        {erreur && <div className={styles.errorNotice}>{erreur}</div>}
        {message && <div className={styles.successNotice}>{message}</div>}

        {onglet === "profil" ? (
          <>
            <section className={styles.card}>
              <div className={styles.header}>
                <div className={styles.photoWrap}>
                  {photoAffichee ? (
                    <Image
                      src={photoAffichee}
                      alt="Profil"
                      width={92}
                      height={92}
                      unoptimized
                      className={styles.photo}
                    />
                  ) : (
                    <div className={styles.avatarBig}>{initiale}</div>
                  )}

                  <button
                    type="button"
                    className={styles.camera}
                    onClick={() => fileRef.current?.click()}
                    aria-label={t.changePhoto}
                  >
                    <Camera size={16} />
                  </button>

                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={changerPhoto}
                  />
                </div>

                <h1>{nomComplet || t.learner}</h1>
                <span className={styles.role}>{t.learner}</span>
                <p className={styles.emailLine}>{utilisateur?.email || "-"}</p>

                <div className={styles.statsRow}>
                  <div className={styles.statMini}>
                    <strong>{statistiques.nombreFormations ?? avecProgression.length}</strong>
                    <span>{t.courses}</span>
                  </div>

                  <div className={styles.statMini}>
                    <strong>{statistiques.tentativesTerminees ?? 0}</strong>
                    <span>{t.quizzesDone}</span>
                  </div>

                  <div className={styles.statMini}>
                    <strong>{nbCertificats}</strong>
                    <span>{t.certificats}</span>
                  </div>
                </div>

                {!enEdition ? (
                  <button type="button" className={styles.editBtn} onClick={ouvrirEdition}>
                    <Pencil size={16} /> {t.edit}
                  </button>
                ) : (
                  <button type="button" className={styles.cancelBtn} onClick={annulerEdition}>
                    <X size={16} /> {t.cancel}
                  </button>
                )}
              </div>

              {enEdition && (
                <form className={styles.form} onSubmit={sauvegarderProfil}>
                  <div className={styles.fieldRow}>
                    <div className={styles.field}>
                      <label>{t.name}</label>
                      <input
                        type="text"
                        value={formulaire.nom}
                        onChange={(e) => setFormulaire((f) => ({ ...f, nom: e.target.value }))}
                        placeholder={t.namePlaceholder}
                        required
                      />
                    </div>

                    <div className={styles.field}>
                      <label>{t.firstName}</label>
                      <input
                        type="text"
                        value={formulaire.prenom}
                        onChange={(e) => setFormulaire((f) => ({ ...f, prenom: e.target.value }))}
                        placeholder={t.firstNamePlaceholder}
                        required
                      />
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label>{t.email}</label>
                    <input
                      type="email"
                      value={formulaire.email}
                      onChange={(e) => setFormulaire((f) => ({ ...f, email: e.target.value }))}
                      placeholder={t.emailPlaceholder}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label>
                      {t.newPassword} <span className={styles.optional}>{t.optional}</span>
                    </label>

                    <input
                      type="password"
                      value={formulaire.motDePasse}
                      onChange={(e) => setFormulaire((f) => ({ ...f, motDePasse: e.target.value }))}
                      placeholder={t.passwordPlaceholder}
                    />

                    <small className={styles.hint}>{t.passwordHint}</small>
                  </div>

                  <div className={styles.formActions}>
                    <button type="submit" className={styles.saveBtn} disabled={sauvegarde}>
                      <Save size={16} /> {sauvegarde ? t.saving : t.save}
                    </button>

                    <button
                      type="button"
                      className={styles.cancelBtn}
                      onClick={annulerEdition}
                      disabled={sauvegarde}
                    >
                      {t.cancel}
                    </button>
                  </div>
                </form>
              )}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2>{t.coursesProgress}</h2>
                <Link href="/dashboard/apprenant/formations">{t.manage}</Link>
              </div>

              {avecProgression.length === 0 ? (
                <p className={styles.vide}>{t.noCourses}</p>
              ) : (
                avecProgression.slice(0, 3).map((f) => (
                  <Link
                    key={f._key}
                    href={`/dashboard/apprenant/formations?formation=${f.numFormation ?? ""}`}
                    className={styles.courseRow}
                  >
                    <span className={styles.courseIcon}>{iconeFormation(f.titre)}</span>

                    <div className={styles.courseInfo}>
                      <strong>{f.titre}</strong>

                      <small>
                        {f._estTerminee ? t.completed : t.inProgress}
                        {" · "}{f._termines} / {f._total} {t.lessons}
                      </small>

                      <div className={styles.miniBar}>
                        <div
                          className={styles.miniFill}
                          style={{ width: `${f._pct}%` }}
                        />
                      </div>
                    </div>

                    <span className={styles.coursePct}>{f._pct}%</span>
                    <span className={styles.coursePlay}>▷</span>
                  </Link>
                ))
              )}

              <Link href="/dashboard/apprenant/formations" className={styles.outlineBtn}>
                {t.browse}
              </Link>
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2>{t.certificats}</h2>
                <Link href="/dashboard/apprenant/certificats">{t.seeAll}</Link>
              </div>

              {certificatsListe.length > 0 ? (
                <div className={styles.certGrid}>
                  {certificatsListe.slice(0, 3).map((c, i) => (
                    <Link
                      key={c.idCertificat || c.numCertificat || i}
                      href="/dashboard/apprenant/certificats"
                      className={styles.certCard}
                    >
                      <span className={styles.certIcon}>🏆</span>
                      <strong>{nomCertificat(c)}</strong>

                      {dateCertificat(c) && (
                        <small>
                          {new Date(dateCertificat(c)).toLocaleDateString(
                            langue === "en" ? "en-US" : "fr-FR"
                          )}
                        </small>
                      )}
                    </Link>
                  ))}
                </div>
              ) : (
                <div className={styles.vide}>
                  <p>
                    {nbCertificats > 0
                      ? `${nbCertificats} ${t.validated}`
                      : t.noCertificates}
                  </p>

                  <Link href="/dashboard/apprenant/certificats" className={styles.outlineBtn}>
                    {t.seeAll}
                  </Link>
                </div>
              )}
            </section>

            <section className={styles.section}>
              <div className={styles.sectionHead}>
                <h2>{t.information}</h2>
              </div>

              <div className={styles.infos}>
                <div className={styles.row}>
                  <span className={styles.rowIcon}><User size={20} /></span>
                  <div><small>{t.name}</small><strong>{utilisateur?.nom || "-"}</strong></div>
                </div>

                <div className={styles.row}>
                  <span className={styles.rowIcon}><User size={20} /></span>
                  <div><small>{t.firstName}</small><strong>{utilisateur?.prenom || "-"}</strong></div>
                </div>

                <div className={styles.row}>
                  <span className={styles.rowIcon}><Mail size={20} /></span>
                  <div><small>{t.email}</small><strong>{utilisateur?.email || "-"}</strong></div>
                </div>

                <div className={styles.row}>
                  <span className={styles.rowIcon}><BookOpen size={20} /></span>
                  <div>
                    <small>{t.courses}</small>
                    <strong>{statistiques.nombreFormations ?? avecProgression.length}</strong>
                  </div>
                </div>

                <div className={styles.row}>
                  <span className={styles.rowIcon}><FileText size={20} /></span>
                  <div>
                    <small>{t.quizzesDone}</small>
                    <strong>{statistiques.tentativesTerminees ?? 0}</strong>
                  </div>
                </div>

                <div className={styles.row}>
                  <span className={styles.rowIcon}><Trophy size={20} /></span>
                  <div><small>{t.certificats}</small><strong>{nbCertificats}</strong></div>
                </div>
              </div>
            </section>
          </>
        ) : (
          <section className={styles.settingsCard}>
            <div className={styles.settingsHeader}>
              <div className={styles.settingsHeaderIcon}>
                <Settings size={25} />
              </div>

              <div>
                <h1>{t.settingsTitle}</h1>
                <p>{t.settingsDescription}</p>
              </div>
            </div>

            <div className={styles.settingGroup}>
              <div className={styles.settingTitle}>
                <Globe size={20} />

                <div>
                  <h2>{t.language}</h2>
                  <p>{t.languageDescription}</p>
                </div>
              </div>

              <div className={styles.languageChoices}>
                {[
                  { value: "fr", label: "Français", flag: "🇫🇷" },
                  { value: "en", label: "English", flag: "🇬🇧" },
                  { value: "mg", label: "Malagasy", flag: "🇲🇬" }
                ].map((item) => (
                  <button
                    type="button"
                    key={item.value}
                    className={`${styles.languageOption} ${langue === item.value ? styles.languageSelected : ""}`}
                    onClick={() => changerLangue(item.value)}
                  >
                    <span>{item.flag}</span>
                    <strong>{item.label}</strong>
                    {langue === item.value && <Check size={17} />}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.settingGroup}>
              <div className={styles.settingTitle}>
                <Palette size={20} />

                <div>
                  <h2>{t.appearance}</h2>
                  <p>{t.appearanceDescription}</p>
                </div>
              </div>

              <div className={styles.themePreview}>
                <span className={styles.themeSwatches}>
                  <i></i><i></i><i></i>
                </span>

                <strong>{t.blueViolet}</strong>

                <span className={styles.themeActive}>
                  <Check size={16} />
                </span>
              </div>
            </div>

            <div className={styles.settingGroup}>
              <div className={styles.settingTitle}>
                <Bell size={20} />

                <div>
                  <h2>{t.notifications}</h2>
                  <p>{t.notificationsDescription}</p>
                </div>
              </div>

              <label className={styles.toggleRow}>
                <span>
                  <strong>{t.formationNotifications}</strong>
                  <small>{t.formationNotificationsDescription}</small>
                </span>

                <input
                  type="checkbox"
                  checked={notifications.formations}
                  onChange={(e) => changerNotification("formations", e.target.checked)}
                />

                <i></i>
              </label>

              <label className={styles.toggleRow}>
                <span>
                  <strong>{t.certificateNotifications}</strong>
                  <small>{t.certificateNotificationsDescription}</small>
                </span>

                <input
                  type="checkbox"
                  checked={notifications.certificats}
                  onChange={(e) => changerNotification("certificats", e.target.checked)}
                />

                <i></i>
              </label>
            </div>

            <div className={styles.settingsActions}>
              <button
                type="button"
                className={styles.saveBtn}
                onClick={sauvegarderPreferences}
              >
                <Save size={17} /> {t.saveSettings}
              </button>

              {preferencesSauvegardees && (
                <span className={styles.preferencesSaved}>
                  <Check size={16} /> {t.settingsSaved}
                </span>
              )}
            </div>
          </section>
        )}

        <div className={styles.bottomActions}>
          <button type="button" className={styles.logoutBtn} onClick={deconnecter}>
            <LogOut size={16} /> {t.logout}
          </button>
        </div>
      </div>
    </main>
  );
}
