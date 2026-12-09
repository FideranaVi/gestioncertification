"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  User,
  Mail,
  LogOut,
  Camera,
  X,
  ChevronDown,
  LayoutDashboard,
  BarChart3,
  Award,
} from "lucide-react";
import styles from "./apprenant.module.css";

import { obtenirApiApprenant } from "@/lib/api";
const API = obtenirApiApprenant();

// --- Ta logique, inchangée ---
function estTermine(statut) {
  const s = String(statut || "").toLowerCase();
  return s === "termine" || s === "terminé" || s === "completed" || s === "fini" || s === "valide";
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
  const [onglet, setOnglet] = useState("encours");
  const [showMenu, setShowMenu] = useState(false);
  const [showProfil, setShowProfil] = useState(false);
  const [photoProfil, setPhotoProfil] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("photoProfil") || "";
  });
  const fileRef = useRef(null);
  const menuRef = useRef(null);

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

  useEffect(() => {
    const fermer = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false);
    };
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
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
    const certificatsListe = dashboard?.certificats || dashboard?.listeCertificats || [];

    const formationsInscrites = formations.filter(estInscrit);
    const baseFormations = formationsInscrites.length > 0 || formations.length === 0 ? formationsInscrites : formations;
    // Formations disponibles = celles où je ne suis PAS inscrit
    const formationsDisponibles = formations.filter((f) => !estInscrit(f));

    let modulesTermines = 0;
    let quizDebloques = 0;
    baseFormations.forEach((f) => {
      modulesDe(f).forEach((m) => {
        const termine = estTermine(m.statut) || estTermine(m.etat) || m.termine === true || m.progression === 100;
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
      formationsInscrites: stats.nombreFormationsInscrites ?? stats.nombreFormations ?? baseFormations.length,
      modulesTermines: stats.modulesTermines ?? stats.nombreModulesTermines ?? stats.modulesTermine ?? modulesTermines,
      quizDisponibles: stats.quizDisponibles ?? stats.nombreQuizDisponibles ?? stats.quizDebloques ?? quizDebloques,
      quizTermines: stats.tentativesTerminees ?? stats.quizTermines ?? stats.nombreQuizTermines ?? tentatives.filter((t) => estTermine(t.statut)).length,
      certificats: stats.nombreCertificats ?? (Array.isArray(certificatsListe) ? certificatsListe.length : 0),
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
  const nomComplet = `${utilisateur.nom || ""} ${utilisateur.prenom || ""}`.trim();
  const initiale = utilisateur.nom?.charAt(0)?.toUpperCase() || utilisateur.prenom?.charAt(0)?.toUpperCase() || "A";
  const photoAffichee = utilisateur.photo || utilisateur.picture || photoProfil;

  const avecProgression = formations.map((f, index) => {
    const mods = modulesDe(f);
    const termines = mods.filter((m) => estTermine(m.statut) || estTermine(m.etat) || m.termine === true || m.progression === 100).length;
    const total = mods.length || Number(f.nombreModules) || Number(f.totalModules) || 0;
    const pct = total > 0 ? Math.round((termines / total) * 100) : (Number(f.progression) || 0);
    const estTerminee = total > 0 ? termines >= total : pct >= 100;
    return { ...f, _key: f.numFormation ?? index, _termines: termines, _total: total, _pct: pct, _estTerminee: estTerminee };
  });

  const enCours = avecProgression.filter((f) => !f._estTerminee);
  const terminees = avecProgression.filter((f) => f._estTerminee);
  const listeAffichee = onglet === "encours" ? enCours : terminees;
  const aContinuer = enCours[0] || terminees[0] || null;
  const resteListe = listeAffichee.filter((f) => f._key !== aContinuer?._key);

  const iconeFormation = (titre) => {
    const t = String(titre || "").toLowerCase();
    if (t.includes("python")) return "🐍";
    if (t.includes("c++") || t.includes("c#") || t.includes("java")) return "💻";
    if (t.includes("ia") || t.includes("donnée") || t.includes("data")) return "📊";
    if (t.includes("html") || t.includes("web")) return "🌐";
    return "📚";
  };

  const nomCertificat = (c) => c.titreFormation || c.formation?.titre || c.titre || c.nomFormation || "Certificat";
  const dateCertificat = (c) => c.dateObtention || c.dateValidation || c.dateCreation || c.createdAt || "";

  return (
    <div className={styles.page}>
      {/* ===== SIDEBAR FIXE À GAUCHE (ne bouge pas au défilement) ===== */}
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <Link href="/dashboard/apprenant" className={styles.logo}>
            <span className={styles.logoIcon}>L</span>
            <span>LEARNING <strong>PRO</strong></span>
          </Link>

          <nav className={styles.topNav}>
            <Link href="/dashboard/apprenant" className={`${styles.topNavLink} ${styles.topNavActive}`}>
              <LayoutDashboard size={20} /> Tableau de bord
            </Link>
            <Link href="/dashboard/apprenant/formations" className={styles.topNavLink}>
              <BookOpen size={20} /> Mes formations
            </Link>
            <Link href="/dashboard/apprenant/resultats" className={styles.topNavLink}>
              <BarChart3 size={20} /> Mes résultats
            </Link>
            <Link href="/dashboard/apprenant/certificats" className={styles.topNavLink}>
              <Award size={20} /> Mes certificats
            </Link>
            <Link href="/dashboard/apprenant/profil" className={styles.topNavLink}>
              <User size={20} /> Mon profil
            </Link>
          </nav>

          <div className={styles.topRight}>
            <div className={styles.profileWrap} ref={menuRef}>
              <button type="button" className={styles.avatarButton} onClick={() => setShowMenu((v) => !v)}>
                {photoAffichee ? <img src={photoAffichee} alt="Profil" className={styles.avatarImg} /> : <span className={styles.avatar}>{initiale}</span>}
                <span className={styles.profileText}>
                  <strong>{nomComplet || "Apprenant"}</strong>
                  <small>{utilisateur.email || "Apprenant"}</small>
                </span>
                <ChevronDown size={16} />
              </button>
              {showMenu && (
                <div className={styles.dropdown}>
                  <div className={styles.dropdownName}>{nomComplet || "Apprenant"}</div>
                  <button type="button" className={styles.dropdownItem} onClick={() => { setShowMenu(false); setShowProfil(true); }}>Aller au profil</button>
                  <Link href="/dashboard/apprenant/profil" className={styles.dropdownItem} onClick={() => setShowMenu(false)}>Paramètres</Link>
                  <Link href="/dashboard/apprenant/formations" className={styles.dropdownItem} onClick={() => setShowMenu(false)}>Aide</Link>
                  <button type="button" className={`${styles.dropdownItem} ${styles.dropdownLogout}`} onClick={deconnecter}>Se déconnecter</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ===== CONTENU ===== */}
      <main className={styles.main}>
        <h1 className={styles.title}>Mes cours</h1>

        <div className={styles.tabs}>
          <button type="button" className={onglet === "encours" ? styles.tabActive : styles.tab} onClick={() => setOnglet("encours")}>
            En cours <span className={styles.tabCount}>{enCours.length}</span>
          </button>
          <button type="button" className={onglet === "termine" ? styles.tabActive : styles.tab} onClick={() => setOnglet("termine")}>
            Terminé <span className={styles.tabCount}>{terminees.length}</span>
          </button>
        </div>

        {listeAffichee.length === 0 ? (
          <div className={styles.emptyState}>
            <span className={styles.emptyIcon}><BookOpen size={44} /></span>
            <strong>{onglet === "encours" ? "Aucun cours en cours" : "Aucun cours terminé"}</strong>
            <p>{onglet === "encours" ? "Inscris-toi à une formation pour commencer." : "Termine un cours pour le voir ici."}</p>
            <Link href="/dashboard/apprenant/formations" className={styles.primaryButton}>Découvrir les formations</Link>
          </div>
        ) : (
          <>
            {/* ===== FORMATION À SUIVRE ===== */}
            {aContinuer && onglet === "encours" && (
              <div className={styles.featured}>
                <div className={styles.featuredTop}>
                  <div className={styles.featuredInfo}>
                    <span className={styles.featuredIcon}>{iconeFormation(aContinuer.titre)}</span>
                    <div>
                      <small className={styles.continuerLabel}>CONTINUER</small>
                      <strong className={styles.featuredTitle}>{aContinuer.titre}</strong>
                    </div>
                  </div>
                  <div className={styles.featuredActions}>
                    <Link href={`/dashboard/apprenant/formations?formation=${aContinuer.numFormation ?? ""}`} className={styles.resumeButton}>Reprendre →</Link>
                    <span className={styles.dots}>⋯</span>
                  </div>
                </div>
                <div className={styles.featuredPct}>
                  <strong>{aContinuer._pct}%</strong>
                  <span>{aContinuer._termines} sur {aContinuer._total} leçons</span>
                </div>
                <div className={styles.progressTrack}><div className={styles.progressFill} style={{ width: `${aContinuer._pct}%` }} /></div>
              </div>
            )}

            {/* ===== MES AUTRES COURS ===== */}
            <div className={styles.courseList}>
              {(onglet === "encours" ? resteListe : listeAffichee).map((f) => (
                <Link key={f._key} href={`/dashboard/apprenant/formations?formation=${f.numFormation ?? ""}`} className={styles.courseCard}>
                  <span className={styles.courseIcon}>{iconeFormation(f.titre)}</span>
                  <div className={styles.courseInfo}>
                    <strong>{f.titre}</strong>
                    <small>{f._termines} sur {f._total} leçons</small>
                  </div>
                  <div className={styles.courseRight}>
                    <div className={styles.miniProgress}><div className={styles.miniFill} style={{ width: `${f._pct}%` }} /></div>
                    <span className={styles.miniPct}>{f._pct}%</span>
                    <span className={styles.dots}>⋯</span>
                  </div>
                  {f._estTerminee && <span className={styles.doneBadge}><CheckCircle2 size={16} /> Terminé</span>}
                </Link>
              ))}
            </div>
          </>
        )}

        {/* ===== FORMATIONS DISPONIBLES — en bas ===== */}
        {calculs.formationsDisponibles.length > 0 && (
          <section className={styles.dispoSection}>
            <div className={styles.dispoHead}>
              <h2>Formations disponibles</h2>
              <Link href="/dashboard/apprenant/formations">Voir tout</Link>
            </div>
            <div className={styles.courseList}>
              {calculs.formationsDisponibles.map((f, i) => {
                const mods = modulesDe(f);
                const total = mods.length || Number(f.nombreModules) || Number(f.totalModules) || 0;
                return (
                  <Link key={f.numFormation ?? i} href={`/dashboard/apprenant/formations?formation=${f.numFormation ?? ""}`} className={styles.courseCard}>
                    <span className={styles.courseIcon}>{iconeFormation(f.titre)}</span>
                    <div className={styles.courseInfo}>
                      <strong>{f.titre}</strong>
                      <small>{total > 0 ? `${total} leçon(s)` : "Formation disponible"}</small>
                    </div>
                    <span className={styles.dispoBtn}>Commencer →</span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        <footer className={styles.footer}>© {new Date().getFullYear()} Learning Pro. Tous droits réservés.</footer>
      </main>

      {/* ===== PROFIL SIMPLIFIÉ ===== */}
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
              <p className={styles.profilEmail}>{utilisateur.email || "Non renseignée"}</p>
              <div className={styles.profilChiffres}>
                <span><strong>{calculs.formationsInscrites}</strong> formation(s)</span>
                <span><strong>{calculs.modulesTermines}</strong> module(s) terminé(s)</span>
                <span><strong>{calculs.certificats}</strong> certificat(s)</span>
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
                  <Link key={f._key} href={`/dashboard/apprenant/formations?formation=${f.numFormation ?? ""}`} className={styles.profilCourse}>
                    <span className={styles.profilCourseIcon}>{iconeFormation(f.titre)}</span>
                    <div className={styles.profilCourseInfo}>
                      <strong>{f.titre}</strong>
                      <small>{f._estTerminee ? "Terminé" : "En cours"} • {f._termines} sur {f._total} leçons • {f._pct}%</small>
                    </div>
                    <span className={styles.profilPlay}>▷</span>
                  </Link>
                ))
              )}
              <Link href="/dashboard/apprenant/formations" className={styles.profilOutlineBtn}>Parcourir les cours</Link>
            </div>

            <div className={styles.profilSection}>
              <div className={styles.profilSectionHead}>
                <h3>Certificats</h3>
                <Link href="/dashboard/apprenant/certificats">Voir tout</Link>
              </div>
              {calculs.certificatsListe.length > 0 ? (
                <div className={styles.certGrid}>
                  {calculs.certificatsListe.slice(0, 3).map((c, i) => (
                    <Link key={c.idCertificat || c.numCertificat || i} href="/dashboard/apprenant/certificats" className={styles.certCard}>
                      <span className={styles.certIcon}>🏆</span>
                      <strong>{nomCertificat(c)}</strong>
                      {dateCertificat(c) && <small>{new Date(dateCertificat(c)).toLocaleDateString("fr-FR")}</small>}
                    </Link>
                  ))}
                </div>
              ) : (
                <div className={styles.profilVide}>
                  <p>{calculs.certificats > 0 ? `${calculs.certificats} certificat(s) validé(s).` : "Aucun certificat pour le moment."}</p>
                  <Link href="/dashboard/apprenant/certificats" className={styles.profilOutlineBtn}>Voir mes certificats</Link>
                </div>
              )}
            </div>

            <div className={styles.profilInfos}>
              <div className={styles.profilRow}><User size={18} /><div><small>Nom complet</small><strong>{nomComplet || "Non renseigné"}</strong></div></div>
              <div className={styles.profilRow}><Mail size={18} /><div><small>Adresse email</small><strong>{utilisateur.email || "Non renseignée"}</strong></div></div>
              <div className={styles.profilRow}><GraduationCap size={18} /><div><small>Rôle</small><strong>Apprenant</strong></div></div>
            </div>

            <Link href="/dashboard/apprenant/profil" className={styles.profilFullButton}>Voir mon profil complet</Link>
            <button type="button" className={styles.profilLogout} onClick={deconnecter}><LogOut size={18} /> Se déconnecter</button>
          </div>
        </div>
      )}
    </div>
  );
}