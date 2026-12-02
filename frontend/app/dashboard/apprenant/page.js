"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  FileText,
  CheckCircle2,
  Trophy,
  BarChart3,
  GraduationCap,
  ArrowRight,
  User,
  Mail,
  LogOut,
  Camera,
  X,
  Lock,
} from "lucide-react";
import styles from "./apprenant.module.css";

import { obtenirApiApprenant } from "@/lib/api";
const API = obtenirApiApprenant();

// --- Logique : on ne compte que ce qui est TERMINE / DEBLOQUE ---
function estTermine(statut) {
  const s = String(statut || "").toLowerCase();
  return s === "termine" || s === "terminé" || s === "termine" || s === "completed" || s === "fini" || s === "valide";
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

export default function ApprenantDashboard() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [showProfil, setShowProfil] = useState(false);
  const [photoProfil, setPhotoProfil] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("photoProfil") || "";
  });
  const fileRef = useRef(null);

  useEffect(() => {
    let annule = false;
    const chargerDashboard = async () => {
      try {
        const token = sessionStorage.getItem("token") || localStorage.getItem("token");
        if (!token) throw new Error("Veuillez vous connecter pour accéder au dashboard.");
        const response = await fetch(`${API}/dashboard`, {
          method: "GET",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Impossible de charger le dashboard.");
        if (!annule) setDashboard(data);
      } catch (error) {
        if (!annule) setErreur(error.message);
      } finally {
        if (!annule) setChargement(false);
      }
    };
    chargerDashboard();
    return () => { annule = true; };
  }, []);

  const changerPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result;
      setPhotoProfil(url);
      localStorage.setItem("photoProfil", url);
    };
    reader.readAsDataURL(file);
  };

  const deconnecter = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("utilisateur");
    localStorage.removeItem("user");
    sessionStorage.removeItem("token");
    sessionStorage.removeItem("utilisateur");
    sessionStorage.removeItem("user");
    router.push("/connexion");
  };

  const calculs = useMemo(() => {
    const formations = dashboard?.formations || [];
    const tentatives = dashboard?.tentatives || [];
    const stats = dashboard?.statistiques || {};

    // Formations inscrites seulement, pas toutes les formations disponibles
    const formationsInscrites = formations.filter(estInscrit);
    // Si le backend ne renvoie que les inscrites, on prend tout
    const baseFormations = formationsInscrites.length > 0 || formations.length === 0 ? formationsInscrites : formations;

    let modulesTermines = 0;
    let quizDebloques = 0;

    baseFormations.forEach((f) => {
      modulesDe(f).forEach((m) => {
        const termine = estTermine(m.statut) || estTermine(m.etat) || m.termine === true || m.progression === 100;
        if (termine) {
          modulesTermines += 1;
          // Quiz débloqué UNIQUEMENT si son module est terminé
          quizDebloques += quizDeModule(m).length || 1;
        }
      });
    });

    // Si backend donne déjà les bons chiffres, on les préfère
    const modulesTerminesFinal = stats.modulesTermines ?? stats.nombreModulesTermines ?? stats.modulesTermine ?? modulesTermines;
    const quizDisponiblesFinal = stats.quizDisponibles ?? stats.nombreQuizDisponibles ?? stats.quizDebloques ?? quizDebloques;
    const quizTerminesFinal = stats.tentativesTerminees ?? stats.quizTermines ?? stats.nombreQuizTermines ?? tentatives.filter((t) => estTermine(t.statut)).length;

    return {
      formations: baseFormations,
      tentatives,
      stats,
      formationsInscrites: stats.nombreFormationsInscrites ?? stats.nombreFormations ?? baseFormations.length,
      modulesTermines: modulesTerminesFinal,
      quizDisponibles: quizDisponiblesFinal,
      quizTermines: quizTerminesFinal,
      certificats: stats.nombreCertificats ?? 0,
    };
  }, [dashboard]);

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
        <Link href="/connexion" className={styles.loginButton}>Se connecter</Link>
      </div>
    );
  }

  const utilisateur = dashboard?.utilisateur || {};
  const formations = calculs.formations;
  const tentatives = calculs.tentatives;
  const nomComplet = `${utilisateur.nom || ""} ${utilisateur.prenom || ""}`.trim();
  const initiale = utilisateur.nom?.charAt(0)?.toUpperCase() || "A";
  const photoAffichee = utilisateur.photo || utilisateur.picture || photoProfil;

  // Cartes : JAMAIS de total modules / total quiz
  const cartes = [
    { titre: "Formations inscrites", valeur: calculs.formationsInscrites, icone: <BookOpen size={22} />, lien: "/dashboard/apprenant/formations", sous: "Formations que tu suis" },
    { titre: "Modules terminés", valeur: calculs.modulesTermines, icone: <Layers size={22} />, lien: "/dashboard/apprenant/formations", sous: "Seuls les modules terminés comptent" },
    { titre: "Quiz débloqués", valeur: calculs.quizDisponibles, icone: <FileText size={22} />, lien: "/dashboard/apprenant/quiz", sous: "Débloqué après module terminé" },
    { titre: "Quiz terminés", valeur: calculs.quizTermines, icone: <CheckCircle2 size={22} />, lien: "/dashboard/apprenant/resultats", sous: "Tentatives terminées" },
    { titre: "Certificats", valeur: calculs.certificats, icone: <Trophy size={22} />, lien: "/dashboard/apprenant/certificats", sous: "Validés par le formateur" },
  ];

  const activitesRecentes = [...tentatives]
    .sort((a, b) => new Date(b.dateTentative || 0) - new Date(a.dateTentative || 0))
    .slice(0, 5);

  return (
    <div className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <Link href="/dashboard/apprenant" className={styles.logo}>
          <span className={styles.logoIcon}>L</span>
          <span>LEARNING <strong>PRO</strong></span>
        </Link>
        <div className={styles.menuLabel}>MENU PRINCIPAL</div>
        <nav className={styles.navigation}>
          <Link href="/dashboard/apprenant" className={`${styles.navLink} ${styles.active}`}><LayoutDashboard size={20} /> Tableau de bord</Link>
          <Link href="/dashboard/apprenant/formations" className={styles.navLink}><BookOpen size={20} /> Mes formations</Link>
          <Link href="/dashboard/apprenant/quiz" className={styles.navLink}><FileText size={20} /> Quiz</Link>
          <Link href="/dashboard/apprenant/resultats" className={styles.navLink}><BarChart3 size={20} /> Mes résultats</Link>
          <Link href="/dashboard/apprenant/certificats" className={styles.navLink}><Trophy size={20} /> Mes certificats</Link>
          <Link href="/dashboard/apprenant/profil" className={styles.navLink}><User size={20} /> Mon profil</Link>
        </nav>
        <div className={styles.sidebarBottom}>
          <button type="button" className={styles.profileMiniButton} onClick={() => setShowProfil(true)}>
            <div className={styles.profileMini}>
              {photoAffichee ? <img src={photoAffichee} alt="Profil" className={styles.avatarImg} /> : <div className={styles.avatar}>{initiale}</div>}
              <div className={styles.profileText}><strong>{nomComplet || "Apprenant"}</strong><small>Apprenant • Voir mon profil</small></div>
            </div>
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.topbar}>
          <div><h2>Tableau de bord</h2><p>Votre espace d&apos;apprentissage</p></div>
          <button type="button" className={styles.topProfileButton} onClick={() => setShowProfil(true)}>
            <div className={styles.topProfile}>
              {photoAffichee ? <img src={photoAffichee} alt="Profil" className={styles.avatarImg} /> : <div className={styles.avatar}>{initiale}</div>}
              <div className={styles.profileText}><strong>{nomComplet || "Apprenant"}</strong><small>Apprenant</small></div>
            </div>
          </button>
        </header>

        <section className={styles.content}>
          <section className={styles.welcome}>
            <div className={styles.welcomeContent}>
              <span className={styles.welcomeTag}>ESPACE APPRENANT</span>
              <h1>Bonjour, {utilisateur.prenom || utilisateur.nom || "Apprenant"} !</h1>
              <p>Bienvenue sur votre espace Learning Pro. Termine un module pour débloquer son quiz.</p>
              <Link href="/dashboard/apprenant/formations" className={styles.primaryButton}>Découvrir les formations <ArrowRight size={18} /></Link>
            </div>
            <div className={styles.welcomeIllustration}><GraduationCap size={72} /></div>
          </section>

          <div className={styles.sectionHeader}>
            <div><h2>Vue d&apos;ensemble</h2><p>Voici le résumé de votre apprentissage. Les modules et quiz non terminés ne sont pas comptés.</p></div>
          </div>

          <div className={styles.statsGrid}>
            {cartes.map((carte) => (
              <Link href={carte.lien} key={carte.titre} className={styles.statCard}>
                <div className={styles.statIcon}>{carte.icone}</div>
                <div className={styles.statInfo}><p>{carte.titre}</p><h2>{carte.valeur}</h2><small>{carte.sous}</small></div>
                <span className={styles.statArrow}><ArrowRight size={16} /></span>
              </Link>
            ))}
          </div>

          <div className={styles.bottomGrid}>
            <section className={styles.panel}>
              <div className={styles.panelHeader}>
                <div><h2>Mes formations</h2><p>Formations où tu es inscrit.</p></div>
                <Link href="/dashboard/apprenant/formations">Voir tout <span>→</span></Link>
              </div>
              {formations.length > 0 ? (
                <div className={styles.formationList}>
                  {formations.slice(0, 4).map((formation, index) => {
                    const mods = modulesDe(formation);
                    const termines = mods.filter((m) => estTermine(m.statut) || estTermine(m.etat) || m.termine === true || m.progression === 100).length;
                    const quizDebloque = termines > 0;
                    return (
                      <div className={styles.formationItem} key={formation.numFormation ?? index}>
                        <div className={styles.formationIcon}><FileText size={20} /></div>
                        <div className={styles.formationInfo}>
                          <strong>{formation.titre}</strong>
                          <p>{formation.description || "Aucune description disponible."}</p>
                          <span className={styles.formationProgress}>
                            {termines > 0 ? `${termines} module(s) terminé(s)` : "Aucun module terminé pour l'instant"}
                            {" • "}
                            {quizDebloque ? "Quiz débloqué" : "Quiz verrouillé — termine un module"}
                          </span>
                        </div>
                        {!quizDebloque && <span className={styles.lockBadge}><Lock size={13} /> Quiz verrouillé</span>}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}><BookOpen size={44} /></span>
                  <strong>Aucune formation suivie</strong>
                  <p>Inscris-toi à une formation pour commencer.</p>
                </div>
              )}
            </section>

            <section className={styles.panel}>
              <div className={styles.panelHeader}>
                <div><h2>Activités récentes</h2><p>Vos dernières tentatives de quiz.</p></div>
                <Link href="/dashboard/apprenant/resultats">Voir tout <span>→</span></Link>
              </div>
              {activitesRecentes.length > 0 ? (
                <div className={styles.activityList}>
                  {activitesRecentes.map((tentative, index) => (
                    <div className={styles.activityItem} key={tentative.idTentative ?? index}>
                      <div className={styles.activityIcon}><FileText size={20} /></div>
                      <div className={styles.activityInfo}>
                        <strong>Quiz #{tentative.idQuiz ?? "—"}</strong>
                        <p>{tentative.statut || "En cours"}{" · "}Score : {tentative.score ?? "Non disponible"}</p>
                        <small>{tentative.dateTentative ? new Date(tentative.dateTentative).toLocaleDateString("fr-FR") : "Date non disponible"}</small>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className={styles.emptyState}>
                  <span className={styles.emptyIcon}><FileText size={44} /></span>
                  <strong>Aucune activité récente</strong>
                  <p>Termine un module pour débloquer ton premier quiz.</p>
                </div>
              )}
            </section>
          </div>

          <footer className={styles.footer}>© {new Date().getFullYear()} Learning Pro. Tous droits réservés.</footer>
        </section>
      </main>

      {showProfil && (
        <div className={styles.profilOverlay} onClick={() => setShowProfil(false)}>
          <div className={styles.profilModal} onClick={(e) => e.stopPropagation()}>
            <button type="button" className={styles.profilClose} onClick={() => setShowProfil(false)}><X size={20} /></button>
            <div className={styles.profilHeader}>
              <div className={styles.profilPhotoWrap}>
                {photoAffichee ? <img src={photoAffichee} alt="Profil" className={styles.profilPhoto} /> : <div className={styles.profilAvatar}>{initiale}</div>}
                <button type="button" className={styles.profilCamera} onClick={() => fileRef.current?.click()}><Camera size={16} /></button>
                <input ref={fileRef} type="file" accept="image/*" hidden onChange={changerPhoto} />
              </div>
              <h2>{nomComplet || "Apprenant"}</h2>
              <span className={styles.profilRole}>Apprenant</span>
            </div>
            <div className={styles.profilInfos}>
              <div className={styles.profilRow}><User size={18} /><div><small>Nom complet</small><strong>{nomComplet || "Non renseigné"}</strong></div></div>
              <div className={styles.profilRow}><Mail size={18} /><div><small>Adresse email</small><strong>{utilisateur.email || "Non renseignée"}</strong></div></div>
              <div className={styles.profilRow}><GraduationCap size={18} /><div><small>Rôle</small><strong>Apprenant</strong></div></div>
              <div className={styles.profilRow}><Trophy size={18} /><div><small>Certificats obtenus</small><strong>{calculs.certificats}</strong></div></div>
              <div className={styles.profilRow}><Layers size={18} /><div><small>Modules terminés</small><strong>{calculs.modulesTermines}</strong></div></div>
            </div>
            <Link href="/dashboard/apprenant/profil" className={styles.profilFullButton}>Voir mon profil complet</Link>
            <button type="button" className={styles.profilLogout} onClick={deconnecter}><LogOut size={18} /> Se déconnecter</button>
          </div>
        </div>
      )}
    </div>
  );
}