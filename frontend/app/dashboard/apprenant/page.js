
"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  User,
  Mail,
  LogOut,
  Camera,
  X,
  ChevronDown,
  LayoutDashboard,
  BarChart3,
  Award,
  Bell,
  Search,
  Clock3,
  Target,
  BookCheck,
  BellRing,
  Check,
  ArrowRight,
  TrendingUp,
  Sparkles,
  GraduationCap,
  Menu,
  PanelLeftClose,
} from "lucide-react";
import styles from "./apprenant.module.css";
import { obtenirApiApprenant } from "@/lib/api";

const API = obtenirApiApprenant();

function estTermine(statut) {
  const s = String(statut || "").toLowerCase();
  return ["termine", "terminé", "completed", "fini", "valide"].includes(s);
}

function estInscrit(f) {
  if (f.inscrit === true || f.estInscrit === true || f.suivi === true) return true;
  if (f.inscription || f.dateInscription || f.progression != null) return true;
  return false;
}

function modulesDe(f) {
  return f.modules || f.listeModules || [];
}

function quizDeModule(m) {
  return m.quiz || m.listeQuiz || (m.idQuiz ? [m] : []);
}

function lireNotifications() {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("apprenantNotificationsLues") || "[]");
  } catch {
    return [];
  }
}

export default function ApprenantDashboard() {
  const router = useRouter();

  const [dashboard, setDashboard] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [onglet, setOnglet] = useState("encours");
  const [recherche, setRecherche] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfil, setShowProfil] = useState(false);
  const [sidebarOuverte, setSidebarOuverte] = useState(false);
  const [notificationsLues, setNotificationsLues] = useState(lireNotifications);

  const [photoProfil, setPhotoProfil] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("photoProfil") || "";
  });

  const fileRef = useRef(null);
  const menuRef = useRef(null);
  const notificationRef = useRef(null);

  useEffect(() => {
    let annule = false;

    async function chargerDashboard() {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");

        if (!token) {
          throw new Error("Veuillez vous connecter pour accéder au tableau de bord.");
        }

        const response = await fetch(`${API}/dashboard`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          cache: "no-store",
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Impossible de charger le tableau de bord.");
        }

        if (!annule) setDashboard(data);
      } catch (error) {
        if (!annule) setErreur(error.message || "Une erreur est survenue.");
      } finally {
        if (!annule) setChargement(false);
      }
    }

    chargerDashboard();

    return () => {
      annule = true;
    };
  }, []);

  useEffect(() => {
    function fermerMenus(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
    }

    document.addEventListener("mousedown", fermerMenus);
    return () => document.removeEventListener("mousedown", fermerMenus);
  }, []);

  const changerPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith("image/")) return;

    if (file.size > 5 * 1024 * 1024) {
      setErreur("La photo ne doit pas dépasser 5 Mo.");
      e.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPhotoProfil(reader.result);
        localStorage.setItem("photoProfil", reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const deconnecter = () => {
    ["token", "utilisateur", "user"].forEach((key) => {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    });
    router.push("/connexion");
  };

  const calculs = useMemo(() => {
    const formations = dashboard?.formations || [];
    const tentatives = dashboard?.tentatives || [];
    const stats = dashboard?.statistiques || {};
    const certificatsListe = dashboard?.certificats || dashboard?.listeCertificats || [];
    const formationsInscrites = formations.filter(estInscrit);
    const baseFormations =
      formationsInscrites.length > 0 || formations.length === 0
        ? formationsInscrites
        : formations;
    const formationsDisponibles = formations.filter((f) => !estInscrit(f));

    let modulesTermines = 0;
    let quizDebloques = 0;

    baseFormations.forEach((f) => {
      modulesDe(f).forEach((m) => {
        const termine =
          estTermine(m.statut) ||
          estTermine(m.etat) ||
          m.termine === true ||
          m.progression === 100;

        if (termine) {
          modulesTermines += 1;
          quizDebloques += quizDeModule(m).length || 1;
        }
      });
    });

    return {
      formations: baseFormations,
      formationsDisponibles,
      tentatives,
      stats,
      certificatsListe: Array.isArray(certificatsListe) ? certificatsListe : [],
      formationsInscrites:
        stats.nombreFormationsInscrites ??
        stats.nombreFormations ??
        baseFormations.length,
      modulesTermines:
        stats.modulesTermines ??
        stats.nombreModulesTermines ??
        stats.modulesTermine ??
        modulesTermines,
      quizDisponibles:
        stats.quizDisponibles ??
        stats.nombreQuizDisponibles ??
        stats.quizDebloques ??
        quizDebloques,
      quizTermines:
        stats.tentativesTerminees ??
        stats.quizTermines ??
        stats.nombreQuizTermines ??
        tentatives.filter((t) => estTermine(t.statut)).length,
      certificats:
        stats.nombreCertificats ??
        (Array.isArray(certificatsListe) ? certificatsListe.length : 0),
    };
  }, [dashboard]);

  const notifications = useMemo(() => {
    const liste = [];

    if (calculs.formationsDisponibles.length > 0) {
      liste.push({
        id: `formations-${calculs.formationsDisponibles.length}`,
        type: "formation",
        titre: "Nouvelles formations disponibles",
        message: `${calculs.formationsDisponibles.length} formation(s) peuvent être découvertes dans votre espace.`,
        lien: "/dashboard/apprenant/formations",
        date: "À découvrir",
      });
    }

    if (calculs.modulesTermines > 0) {
      liste.push({
        id: `modules-${calculs.modulesTermines}`,
        type: "module",
        titre: "Votre progression avance !",
        message: `Vous avez terminé ${calculs.modulesTermines} module(s). Continuez vos efforts !`,
        lien: "/dashboard/apprenant/formations",
        date: "Votre progression",
      });
    }

    if (calculs.quizTermines > 0) {
      liste.push({
        id: `quiz-${calculs.quizTermines}`,
        type: "quiz",
        titre: "Évaluations effectuées",
        message: `Vous avez terminé ${calculs.quizTermines} tentative(s) de quiz.`,
        lien: "/dashboard/apprenant/resultats",
        date: "Vos résultats",
      });
    }

    if (calculs.certificats > 0) {
      liste.push({
        id: `certificats-${calculs.certificats}`,
        type: "certificat",
        titre: "Vos certificats",
        message: `Vous disposez de ${calculs.certificats} certificat(s) dans votre espace.`,
        lien: "/dashboard/apprenant/certificats",
        date: "Récompenses",
      });
    }

    return liste;
  }, [calculs]);

  const notificationsNonLues = notifications.filter(
    (n) => !notificationsLues.includes(n.id)
  );

  const marquerCommeLue = (id) => {
    setNotificationsLues((precedentes) => {
      const nouvelles = [...new Set([...precedentes, id])];
      localStorage.setItem("apprenantNotificationsLues", JSON.stringify(nouvelles));
      return nouvelles;
    });
  };

  const toutMarquerCommeLu = () => {
    const ids = notifications.map((n) => n.id);
    setNotificationsLues(ids);
    localStorage.setItem("apprenantNotificationsLues", JSON.stringify(ids));
  };

  const iconeFormation = (titre) => {
    const t = String(titre || "").toLowerCase();
    if (t.includes("python")) return "🐍";
    if (t.includes("c++") || t.includes("c#") || t.includes("java")) return "💻";
    if (t.includes("ia") || t.includes("donnée") || t.includes("data")) return "📊";
    if (t.includes("html") || t.includes("web")) return "🌐";
    return "📚";
  };

  const nomCertificat = (c) =>
    c.titreFormation ||
    c.formation?.titre ||
    c.titre ||
    c.nomFormation ||
    "Certificat";

  const dateCertificat = (c) =>
    c.dateObtention || c.dateValidation || c.dateCreation || c.createdAt || "";

  if (chargement) {
    return (
      <div className={styles.loading}>
        <div className={styles.spinner}></div>
        <h3>Learning Pro</h3>
        <p>Chargement de votre espace...</p>
      </div>
    );
  }

  if (erreur) {
    return (
      <div className={styles.errorContainer}>
        <div className={styles.errorIcon}>!</div>
        <h2>Oups !</h2>
        <p>{erreur}</p>
        <Link href="/connexion" className={styles.loginButton}>
          Se connecter
        </Link>
      </div>
    );
  }

  const utilisateur = dashboard?.utilisateur || {};
  const formations = calculs.formations;
  const nomComplet = `${utilisateur.nom || ""} ${utilisateur.prenom || ""}`.trim();
  const initiale =
    utilisateur.nom?.charAt(0)?.toUpperCase() ||
    utilisateur.prenom?.charAt(0)?.toUpperCase() ||
    "A";
  const photoAffichee = utilisateur.photo || utilisateur.picture || photoProfil;

  const avecProgression = formations.map((f, index) => {
    const mods = modulesDe(f);
    const termines = mods.filter(
      (m) =>
        estTermine(m.statut) ||
        estTermine(m.etat) ||
        m.termine === true ||
        m.progression === 100
    ).length;
    const total = mods.length || Number(f.nombreModules) || Number(f.totalModules) || 0;
    const pct =
      total > 0
        ? Math.round((termines / total) * 100)
        : Number(f.progression) || 0;
    const estTerminee = total > 0 ? termines >= total : pct >= 100;

    return {
      ...f,
      _key: f.numFormation ?? index,
      _termines: termines,
      _total: total,
      _pct: pct,
      _estTerminee: estTerminee,
    };
  });

  const enCours = avecProgression.filter((f) => !f._estTerminee);
  const terminees = avecProgression.filter((f) => f._estTerminee);
  const listeAffichee = onglet === "encours" ? enCours : terminees;
  const aContinuer = enCours[0] || terminees[0] || null;

  const normaliser = (valeur) =>
    String(valeur || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const termeRecherche = normaliser(recherche);
  const coursFiltres = listeAffichee.filter((f) =>
    normaliser(f.titre).includes(termeRecherche)
  );
  const coursRestantsFiltres = coursFiltres.filter(
    (f) => f._key !== aContinuer?._key
  );
  const afficherFormationPrincipale =
    aContinuer &&
    onglet === "encours" &&
    normaliser(aContinuer.titre).includes(termeRecherche);
  const formationsDisponiblesFiltrees = calculs.formationsDisponibles.filter((f) =>
    normaliser(f.titre).includes(termeRecherche)
  );

  const nomTypeNotification = (type) => {
    if (type === "formation") return <BookOpen size={19} />;
    if (type === "module") return <CheckCircle2 size={19} />;
    if (type === "quiz") return <BarChart3 size={19} />;
    return <Award size={19} />;
  };

  const fermerSidebar = () => setSidebarOuverte(false);

  return (
    <div className={styles.page}>
      {sidebarOuverte && (
        <button
          type="button"
          className={styles.sidebarBackdrop}
          onClick={fermerSidebar}
          aria-label="Fermer le menu"
        />
      )}

      <aside className={`${styles.sidebar} ${sidebarOuverte ? styles.sidebarOpen : ""}`}>
        <Link href="/dashboard/apprenant" className={styles.logo}>
          <span className={styles.logoIcon}>L</span>
          <span className={styles.logoText}>
            LEARNING <strong>PRO</strong>
          </span>
        </Link>

        <div className={styles.sidebarLabel}>ESPACE APPRENANT</div>

        <nav className={styles.sideNav}>
          <Link
            href="/dashboard/apprenant"
            className={`${styles.sideNavLink} ${styles.sideNavActive}`}
            onClick={fermerSidebar}
          >
            <LayoutDashboard size={20} />
            <span>Tableau de bord</span>
          </Link>

          <Link
            href="/dashboard/apprenant/formations"
            className={styles.sideNavLink}
            onClick={fermerSidebar}
          >
            <BookOpen size={20} />
            <span>Mes formations</span>
          </Link>

          <Link
            href="/dashboard/apprenant/resultats"
            className={styles.sideNavLink}
            onClick={fermerSidebar}
          >
            <BarChart3 size={20} />
            <span>Mes résultats</span>
          </Link>

          <Link
            href="/dashboard/apprenant/certificats"
            className={styles.sideNavLink}
            onClick={fermerSidebar}
          >
            <Award size={20} />
            <span>Mes certificats</span>
          </Link>

          <Link
            href="/dashboard/apprenant/profil"
            className={styles.sideNavLink}
            onClick={fermerSidebar}
          >
            <User size={20} />
            <span>Mon profil</span>
          </Link>
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.sidebarHelp}>
            <span className={styles.sidebarHelpIcon}>
              <GraduationCap size={22} />
            </span>
            <strong>Continuez à apprendre</strong>
            <p>Chaque module vous rapproche de votre objectif.</p>
            <Link href="/dashboard/apprenant/formations" onClick={fermerSidebar}>
              Explorer <ArrowRight size={14} />
            </Link>
          </div>

          <div className={styles.sidebarUser}>
            {photoAffichee ? (
              <Image
                src={photoAffichee}
                alt="Profil"
                width={42}
                height={42}
                unoptimized
                className={styles.sidebarAvatar}
              />
            ) : (
              <span className={styles.sidebarAvatarInitial}>{initiale}</span>
            )}

            <div className={styles.sidebarUserInfo}>
              <strong>{nomComplet || "Apprenant"}</strong>
              <small>Apprenant</small>
            </div>

            <button
              type="button"
              className={styles.sidebarUserMenu}
              onClick={() => setShowProfil(true)}
              aria-label="Ouvrir le profil"
            >
              <ChevronDown size={17} />
            </button>
          </div>

          <button type="button" className={styles.sidebarLogout} onClick={deconnecter}>
            <LogOut size={18} />
            Se déconnecter
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <div className={styles.mobileTopbar}>
          <button
            type="button"
            className={styles.mobileMenuButton}
            onClick={() => setSidebarOuverte(true)}
            aria-label="Ouvrir le menu"
          >
            <Menu size={22} />
          </button>

          <Link href="/dashboard/apprenant" className={styles.mobileLogo}>
            <span className={styles.logoIcon}>L</span>
            LEARNING <strong>PRO</strong>
          </Link>

          <span className={styles.mobileTopbarSpacer} />
        </div>

        <div className={styles.pageHeader}>
          <div>
            <span className={styles.pageEyebrow}>
              <Sparkles size={15} />
              VOTRE ESPACE D&apos;APPRENTISSAGE
            </span>
            <h1>Tableau de bord</h1>
            <p>Retrouvez votre progression et poursuivez votre apprentissage.</p>
          </div>

          <div className={styles.headerActions}>
            <div className={styles.notificationWrap} ref={notificationRef}>
              <button
                type="button"
                className={styles.notificationButton}
                onClick={() => {
                  setShowNotifications((v) => !v);
                  setShowMenu(false);
                }}
                aria-label="Notifications"
                aria-expanded={showNotifications}
              >
                <Bell size={21} />
                {notificationsNonLues.length > 0 && (
                  <span className={styles.notificationBadge}>
                    {notificationsNonLues.length > 9
                      ? "9+"
                      : notificationsNonLues.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className={styles.notificationDropdown}>
                  <div className={styles.notificationHeader}>
                    <div>
                      <strong>Notifications</strong>
                      <small>{notificationsNonLues.length} non lue(s)</small>
                    </div>
                    {notificationsNonLues.length > 0 && (
                      <button
                        type="button"
                        onClick={toutMarquerCommeLu}
                        className={styles.markAllRead}
                      >
                        Tout lire
                      </button>
                    )}
                  </div>

                  <div className={styles.notificationList}>
                    {notifications.length === 0 ? (
                      <div className={styles.notificationEmpty}>
                        <BellRing size={32} />
                        <strong>Aucune notification</strong>
                        <p>Vos actualités apparaîtront ici.</p>
                      </div>
                    ) : (
                      notifications.map((n) => {
                        const lue = notificationsLues.includes(n.id);
                        return (
                          <div
                            key={n.id}
                            className={`${styles.notificationItem} ${
                              !lue ? styles.notificationUnread : ""
                            }`}
                          >
                            <span className={styles.notificationIcon}>
                              {nomTypeNotification(n.type)}
                            </span>
                            <div className={styles.notificationContent}>
                              <strong>{n.titre}</strong>
                              <p>{n.message}</p>
                              <small>{n.date}</small>
                              <div className={styles.notificationActions}>
                                <Link
                                  href={n.lien}
                                  onClick={() => {
                                    marquerCommeLue(n.id);
                                    setShowNotifications(false);
                                  }}
                                >
                                  Consulter <ArrowRight size={13} />
                                </Link>
                                {!lue && (
                                  <button
                                    type="button"
                                    onClick={() => marquerCommeLue(n.id)}
                                  >
                                    <Check size={13} />
                                    Marquer comme lu
                                  </button>
                                )}
                              </div>
                            </div>
                            {!lue && <span className={styles.unreadDot}></span>}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <Link
                    href="/dashboard/apprenant/resultats"
                    className={styles.notificationFooter}
                    onClick={() => setShowNotifications(false)}
                  >
                    Consulter mon activité <ArrowRight size={15} />
                  </Link>
                </div>
              )}
            </div>

            <div className={styles.profileWrap} ref={menuRef}>
              <button
                type="button"
                className={styles.avatarButton}
                onClick={() => {
                  setShowMenu((v) => !v);
                  setShowNotifications(false);
                }}
                aria-expanded={showMenu}
              >
                {photoAffichee ? (
                  <Image
                    src={photoAffichee}
                    alt="Profil"
                    width={42}
                    height={42}
                    unoptimized
                    className={styles.avatarImg}
                  />
                ) : (
                  <span className={styles.avatar}>{initiale}</span>
                )}
                <span className={styles.profileText}>
                  <strong>{nomComplet || "Apprenant"}</strong>
                  <small>{utilisateur.email || "Apprenant"}</small>
                </span>
                <ChevronDown size={16} />
              </button>

              {showMenu && (
                <div className={styles.dropdown}>
                  <div className={styles.dropdownName}>
                    {nomComplet || "Apprenant"}
                  </div>
                  <button
                    type="button"
                    className={styles.dropdownItem}
                    onClick={() => {
                      setShowMenu(false);
                      setShowProfil(true);
                    }}
                  >
                    Mon aperçu de profil
                  </button>
                  <Link
                    href="/dashboard/apprenant/profil"
                    className={styles.dropdownItem}
                    onClick={() => setShowMenu(false)}
                  >
                    Mon profil
                  </Link>
                  <Link
                    href="/dashboard/apprenant/formations"
                    className={styles.dropdownItem}
                    onClick={() => setShowMenu(false)}
                  >
                    Aide et formations
                  </Link>
                  <button
                    type="button"
                    className={`${styles.dropdownItem} ${styles.dropdownLogout}`}
                    onClick={deconnecter}
                  >
                    Se déconnecter
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        <section className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.statBlue}`}>
              <BookOpen size={23} />
            </div>
            <div className={styles.statInfo}>
              <span>Mes formations</span>
              <strong>{calculs.formationsInscrites}</strong>
              <small>Formations inscrites</small>
            </div>
            <TrendingUp className={styles.statDecoration} size={35} />
          </div>

          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.statGreen}`}>
              <BookCheck size={23} />
            </div>
            <div className={styles.statInfo}>
              <span>Modules terminés</span>
              <strong>{calculs.modulesTermines}</strong>
              <small>Modules validés</small>
            </div>
            <CheckCircle2 className={styles.statDecoration} size={35} />
          </div>

          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.statOrange}`}>
              <Target size={23} />
            </div>
            <div className={styles.statInfo}>
              <span>Quiz terminés</span>
              <strong>{calculs.quizTermines}</strong>
              <small>{calculs.quizDisponibles} quiz débloqué(s)</small>
            </div>
            <BarChart3 className={styles.statDecoration} size={35} />
          </div>

          <div className={styles.statCard}>
            <div className={`${styles.statIcon} ${styles.statPurple}`}>
              <Award size={23} />
            </div>
            <div className={styles.statInfo}>
              <span>Certificats</span>
              <strong>{calculs.certificats}</strong>
              <small>Récompenses obtenues</small>
            </div>
            <GraduationCap className={styles.statDecoration} size={35} />
          </div>
        </section>

        <div className={styles.sectionHeading}>
          <div>
            <h2>Mon apprentissage</h2>
            <p>Suivez votre progression et reprenez vos formations.</p>
          </div>
          <Link href="/dashboard/apprenant/formations" className={styles.viewAllLink}>
            Toutes mes formations <ArrowRight size={16} />
          </Link>
        </div>

        <div className={styles.searchSection}>
          <div className={styles.searchBox}>
            <Search size={19} />
            <input
              type="search"
              placeholder="Rechercher une formation..."
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
            />
            {recherche && (
              <button
                type="button"
                onClick={() => setRecherche("")}
                aria-label="Effacer la recherche"
              >
                <X size={17} />
              </button>
            )}
          </div>
          <div className={styles.searchHint}>
            <Clock3 size={15} />
            Continuez à apprendre à votre rythme.
          </div>
        </div>

        <div className={styles.tabs}>
          <button
            type="button"
            className={onglet === "encours" ? styles.tabActive : styles.tab}
            onClick={() => setOnglet("encours")}
          >
            En cours <span className={styles.tabCount}>{enCours.length}</span>
          </button>
          <button
            type="button"
            className={onglet === "termine" ? styles.tabActive : styles.tab}
            onClick={() => setOnglet("termine")}
          >
            Terminées <span className={styles.tabCount}>{terminees.length}</span>
          </button>
        </div>

        {listeAffichee.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}>
              <BookOpen size={44} />
            </span>
            <strong>
              {onglet === "encours" ? "Aucun cours en cours" : "Aucun cours terminé"}
            </strong>
            <p>
              {onglet === "encours"
                ? "Inscris-toi à une formation pour commencer."
                : "Termine un cours pour le voir ici."}
            </p>
            <Link href="/dashboard/apprenant/formations" className={styles.primaryButton}>
              Découvrir les formations
            </Link>
          </div>
        ) : coursFiltres.length === 0 ? (
          <div className={styles.emptyState}>
            <Search size={40} />
            <strong>Aucun résultat trouvé</strong>
            <p>Essayez un autre nom de formation.</p>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={() => setRecherche("")}
            >
              Effacer la recherche
            </button>
          </div>
        ) : (
          <>
            {afficherFormationPrincipale && (
              <div className={styles.featured}>
                <div className={styles.featuredTop}>
                  <div className={styles.featuredInfo}>
                    <span className={styles.featuredIcon}>
                      {iconeFormation(aContinuer.titre)}
                    </span>
                    <div>
                      <small className={styles.continuerLabel}>
                        CONTINUER VOTRE APPRENTISSAGE
                      </small>
                      <strong className={styles.featuredTitle}>
                        {aContinuer.titre}
                      </strong>
                    </div>
                  </div>
                  <div className={styles.featuredActions}>
                    <Link
                      href={`/dashboard/apprenant/formations?formation=${aContinuer.numFormation ?? ""}`}
                      className={styles.resumeButton}
                    >
                      Reprendre <ArrowRight size={16} />
                    </Link>
                  </div>
                </div>
                <div className={styles.featuredPct}>
                  <strong>{aContinuer._pct}%</strong>
                  <span>
                    {aContinuer._termines} sur {aContinuer._total} modules terminés
                  </span>
                </div>
                <div className={styles.progressTrack}>
                  <div
                    className={styles.progressFill}
                    style={{ width: `${aContinuer._pct}%` }}
                  />
                </div>
              </div>
            )}

            {onglet === "encours" && coursRestantsFiltres.length > 0 && (
              <div className={styles.courseSectionTitle}>
                <h3>Mes autres formations</h3>
                <span>{coursRestantsFiltres.length} formation(s)</span>
              </div>
            )}

            {onglet === "termine" && (
              <div className={styles.courseSectionTitle}>
                <h3>Formations terminées</h3>
                <span>{coursFiltres.length} formation(s)</span>
              </div>
            )}

            <div className={styles.courseList}>
              {(onglet === "encours" ? coursRestantsFiltres : coursFiltres).map((f) => (
                <Link
                  key={f._key}
                  href={`/dashboard/apprenant/formations?formation=${f.numFormation ?? ""}`}
                  className={styles.courseCard}
                >
                  <span className={styles.courseIcon}>{iconeFormation(f.titre)}</span>
                  <div className={styles.courseInfo}>
                    <strong>{f.titre}</strong>
                    <small>{f._termines} sur {f._total} modules terminés</small>
                  </div>
                  <div className={styles.courseRight}>
                    <div className={styles.miniProgress}>
                      <div className={styles.miniFill} style={{ width: `${f._pct}%` }} />
                    </div>
                    <span className={styles.miniPct}>{f._pct}%</span>
                  </div>
                  {f._estTerminee && (
                    <span className={styles.doneBadge}>
                      <CheckCircle2 size={16} />
                      Terminé
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </>
        )}

        {calculs.formationsDisponibles.length > 0 && (
          <section className={styles.dispoSection}>
            <div className={styles.dispoHead}>
              <div>
                <h2>Formations disponibles</h2>
                <p>Découvrez de nouveaux domaines de compétences.</p>
              </div>
              <Link href="/dashboard/apprenant/formations">
                Voir tout <ArrowRight size={15} />
              </Link>
            </div>

            {formationsDisponiblesFiltrees.length === 0 ? (
              <div className={styles.profilVide}>
                Aucune formation disponible ne correspond à votre recherche.
              </div>
            ) : (
              <div className={styles.courseList}>
                {formationsDisponiblesFiltrees.map((f, i) => {
                  const mods = modulesDe(f);
                  const total =
                    mods.length || Number(f.nombreModules) || Number(f.totalModules) || 0;

                  return (
                    <Link
                      key={f.numFormation ?? i}
                      href={`/dashboard/apprenant/formations?formation=${f.numFormation ?? ""}`}
                      className={styles.courseCard}
                    >
                      <span className={styles.courseIcon}>{iconeFormation(f.titre)}</span>
                      <div className={styles.courseInfo}>
                        <strong>{f.titre}</strong>
                        <small>
                          {total > 0 ? `${total} module(s)` : "Formation disponible"}
                        </small>
                      </div>
                      <span className={styles.dispoBtn}>
                        Découvrir <ArrowRight size={15} />
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        )}

        <section className={styles.bottomInfo}>
          <div className={styles.bottomInfoIcon}>
            <GraduationCap size={26} />
          </div>
          <div>
            <strong>Continuez vos efforts !</strong>
            <p>
              Chaque module terminé vous rapproche de vos objectifs et de vos certificats.
            </p>
          </div>
          <Link href="/dashboard/apprenant/formations">
            Continuer <ArrowRight size={16} />
          </Link>
        </section>

        <footer className={styles.footer}>
          © {new Date().getFullYear()} Learning Pro. Tous droits réservés.
        </footer>
      </main>

      {showProfil && (
        <div className={styles.profilOverlay} onClick={() => setShowProfil(false)}>
          <div className={styles.profilModal} onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={styles.profilClose}
              onClick={() => setShowProfil(false)}
              aria-label="Fermer"
            >
              <X size={20} />
            </button>

            <div className={styles.profilHeader}>
              <div className={styles.profilPhotoWrap}>
                {photoAffichee ? (
                  <Image
                    src={photoAffichee}
                    alt="Profil"
                    width={92}
                    height={92}
                    unoptimized
                    className={styles.profilPhoto}
                  />
                ) : (
                  <div className={styles.profilAvatar}>{initiale}</div>
                )}
                <button
                  type="button"
                  className={styles.profilCamera}
                  onClick={() => fileRef.current?.click()}
                  aria-label="Changer la photo"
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

              <h2>{nomComplet || "Apprenant"}</h2>
              <span className={styles.profilRole}>Apprenant</span>
              <p className={styles.profilEmail}>{utilisateur.email || "Non renseignée"}</p>

              <div className={styles.profilChiffres}>
                <span>
                  <strong>{calculs.formationsInscrites}</strong> formation(s)
                </span>
                <span>
                  <strong>{calculs.modulesTermines}</strong> module(s) terminé(s)
                </span>
                <span>
                  <strong>{calculs.certificats}</strong> certificat(s)
                </span>
              </div>
            </div>

            <div className={styles.profilSection}>
              <div className={styles.profilSectionHead}>
                <h3>Progression des cours</h3>
                <Link href="/dashboard/apprenant/formations">Gérer</Link>
              </div>

              {avecProgression.length === 0 ? (
                <p className={styles.profilVide}>Aucune formation suivie.</p>
              ) : (
                avecProgression.slice(0, 3).map((f) => (
                  <Link
                    key={f._key}
                    href={`/dashboard/apprenant/formations?formation=${f.numFormation ?? ""}`}
                    className={styles.profilCourse}
                  >
                    <span className={styles.profilCourseIcon}>
                      {iconeFormation(f.titre)}
                    </span>
                    <div className={styles.profilCourseInfo}>
                      <strong>{f.titre}</strong>
                      <small>
                        {f._estTerminee ? "Terminé" : "En cours"} • {f._termines} sur{" "}
                        {f._total} modules • {f._pct}%
                      </small>
                    </div>
                    <span className={styles.profilPlay}>▷</span>
                  </Link>
                ))
              )}

              <Link href="/dashboard/apprenant/formations" className={styles.profilOutlineBtn}>
                Parcourir les cours
              </Link>
            </div>

            <div className={styles.profilSection}>
              <div className={styles.profilSectionHead}>
                <h3>Certificats</h3>
                <Link href="/dashboard/apprenant/certificats">Voir tout</Link>
              </div>

              {calculs.certificatsListe.length > 0 ? (
                <div className={styles.certGrid}>
                  {calculs.certificatsListe.slice(0, 3).map((c, i) => (
                    <Link
                      key={c.idCertificat || c.numCertificat || i}
                      href="/dashboard/apprenant/certificats"
                      className={styles.certCard}
                    >
                      <span className={styles.certIcon}>🏆</span>
                      <strong>{nomCertificat(c)}</strong>
                      {dateCertificat(c) && (
                        <small>
                          {new Date(dateCertificat(c)).toLocaleDateString("fr-FR")}
                        </small>
                      )}
                    </Link>
                  ))}
                </div>
              ) : (
                <div className={styles.profilVide}>
                  <p>
                    {calculs.certificats > 0
                      ? `${calculs.certificats} certificat(s) validé(s).`
                      : "Aucun certificat pour le moment."}
                  </p>
                  <Link
                    href="/dashboard/apprenant/certificats"
                    className={styles.profilOutlineBtn}
                  >
                    Voir mes certificats
                  </Link>
                </div>
              )}
            </div>

            <div className={styles.profilInfos}>
              <div className={styles.profilRow}>
                <User size={18} />
                <div>
                  <small>Nom complet</small>
                  <strong>{nomComplet || "Non renseigné"}</strong>
                </div>
              </div>
              <div className={styles.profilRow}>
                <Mail size={18} />
                <div>
                  <small>Adresse email</small>
                  <strong>{utilisateur.email || "Non renseignée"}</strong>
                </div>
              </div>
              <div className={styles.profilRow}>
                <GraduationCap size={18} />
                <div>
                  <small>Rôle</small>
                  <strong>Apprenant</strong>
                </div>
              </div>
            </div>

            <Link href="/dashboard/apprenant/profil" className={styles.profilFullButton}>
              Voir mon profil complet
            </Link>
            <button type="button" className={styles.profilLogout} onClick={deconnecter}>
              <LogOut size={18} />
              Se déconnecter
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
