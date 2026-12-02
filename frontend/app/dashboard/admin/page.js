"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  GraduationCap,
  ShieldCheck,
  Search,
  ArrowRight,
  ExternalLink,
  LogOut,
  Menu,
  X,
  RefreshCw,
  User,
  Mail,
  ChevronRight,
  BookOpen,
  Layers,
  Power,
} from "lucide-react";
import styles from "./admin.module.css";

import { obtenirApiAdmin } from "@/lib/api";
const API = obtenirApiAdmin();

function getToken() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("token") || localStorage.getItem("token");
}

function lirePayload(token) {
  try {
    const partie = token.split(".")[1];
    const base64 = partie.replace(/-/g, "+").replace(/_/g, "/");
    const decoded = atob(base64);
    const bytes = Uint8Array.from(decoded, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return {};
  }
}

function lireUtilisateurStocke() {
  try {
    const brut =
      localStorage.getItem("utilisateur") ||
      localStorage.getItem("user") ||
      sessionStorage.getItem("utilisateur") ||
      sessionStorage.getItem("user");
    if (!brut) return {};
    return JSON.parse(brut) || {};
  } catch {
    return {};
  }
}

async function requete(url, token, options = {}) {
  const response = await fetch(url, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.method ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
    ...options,
  });
  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} : ${data.message || text || "Erreur serveur"}`);
  }
  return data;
}

function extraireListe(data) {
  if (Array.isArray(data)) return data;
  for (const key of ["utilisateurs", "users", "formations", "data"]) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
}

function nomUtilisateur(user) {
  const nom = (user.nom || "").trim().toUpperCase();
  let prenom = (user.prenom || "").trim();
  if (prenom) prenom = prenom.charAt(0).toUpperCase() + prenom.slice(1).toLowerCase();
  const complet = [nom, prenom].filter(Boolean).join(" ");
  return complet || user.nomComplet || user.name || "Utilisateur";
}

function initialesDe(nomComplet) {
  if (!nomComplet) return "A";
  return nomComplet
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((mot) => mot.charAt(0).toUpperCase())
    .join("");
}

function initiales(user) {
  const prenom = user.prenom || "";
  const nom = user.nom || "";
  const value = `${nom.charAt(0)}${prenom.charAt(0)}`.toUpperCase();
  return value.trim() || "U";
}

function formatDate(date) {
  if (!date) return "—";
  const valeur = new Date(date);
  if (Number.isNaN(valeur.getTime())) return "—";
  return valeur.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function roleLabel(role) {
  switch ((role || "").toLowerCase()) {
    case "admin":
    case "administrateur":
      return "Administrateur";
    case "formateur":
      return "Formateur";
    case "apprenant":
      return "Apprenant";
    default:
      return role || "Utilisateur";
  }
}

function estActif(item) {
  return item.actif !== false && item.statut !== "inactif" && item.etat !== "desactive";
}

export default function AdminDashboard() {
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [formations, setFormations] = useState([]);
  const [stats, setStats] = useState(null);
  const [admin, setAdmin] = useState({
    nom: "Administrateur",
    email: "",
    photo: "",
    role: "Administrateur",
  });
  const [chargement, setChargement] = useState(true);
  const [erreurUtilisateur, setErreurUtilisateur] = useState("");
  const [recherche, setRecherche] = useState("");
  const [rechercheFormation, setRechercheFormation] = useState("");
  const [menuMobile, setMenuMobile] = useState(false);
  const [tokenPresent, setTokenPresent] = useState(false);
  const [menuProfil, setMenuProfil] = useState(false);

  function construireProfilAdmin(token) {
    const payload = token ? lirePayload(token) : {};
    const stocke = lireUtilisateurStocke();
    const nom =
      payload.nomComplet ||
      [payload.nom, payload.prenom].filter(Boolean).join(" ") ||
      [stocke.nom, stocke.prenom].filter(Boolean).join(" ") ||
      stocke.nomComplet ||
      stocke.nom ||
      "Administrateur";
    const email =
      payload.email || stocke.email || localStorage.getItem("email") || "";
    const photo =
      stocke.photo ||
      stocke.photoProfil ||
      stocke.avatar ||
      payload.photo ||
      payload.photoProfil ||
      localStorage.getItem("photoProfil") ||
      "";
    setAdmin({
      nom,
      email,
      photo,
      role: payload.role || stocke.role || "Administrateur",
    });
  }

  async function chargerDashboard() {
    setChargement(true);
    setErreurUtilisateur("");
    const token = getToken();
    setTokenPresent(Boolean(token));
    if (token) construireProfilAdmin(token);
    try {
      const [dataUsers, dataFormations, dataStats] = await Promise.all([
        requete(`${API}/utilisateurs`, token),
        requete(`${API}/formations`, token).catch(() => []),
        requete(`${API}/statistiques`, token).catch(() => null),
      ]);
      setUtilisateurs(extraireListe(dataUsers));
      setFormations(extraireListe(dataFormations));
      setStats(dataStats);
    } catch (err) {
      setUtilisateurs([]);
      setErreurUtilisateur(`DEBUG: ${err.message} | API=${API}/utilisateurs | token=${token ? "present" : "ABSENT"} | role=${lirePayload(token).role || "?"}`);
    }
    setChargement(false);
  }

  useEffect(() => {
    let actif = true;
    async function initialiser() {
      const token = getToken();
      setTokenPresent(Boolean(token));
      if (token) construireProfilAdmin(token);
      try {
        const [dataUsers, dataFormations, dataStats] = await Promise.all([
          requete(`${API}/utilisateurs`, token),
          requete(`${API}/formations`, token).catch(() => []),
          requete(`${API}/statistiques`, token).catch(() => null),
        ]);
        if (!actif) return;
        setUtilisateurs(extraireListe(dataUsers));
        setFormations(extraireListe(dataFormations));
        setStats(dataStats);
      } catch (err) {
        if (!actif) return;
        setErreurUtilisateur(`DEBUG: ${err.message} | API=${API}/utilisateurs | token=${token ? "present" : "ABSENT"} | role=${lirePayload(token).role || "?"}`);
      }
      if (actif) setChargement(false);
    }
    initialiser();
    return () => { actif = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function basculerUtilisateur(user) {
    const token = getToken();
    const id = user.idUtilisateur || user.id;
    const nouvelEtat = !estActif(user);
    if (!confirm(`${nouvelEtat ? "Activer" : "Désactiver"} ${nomUtilisateur(user)} ?`)) return;
    try {
      await requete(`${API}/utilisateurs/${id}/statut`, token, {
        method: "PATCH",
        body: JSON.stringify({ actif: nouvelEtat }),
      });
      setUtilisateurs((prev) => prev.map((u) => (u.idUtilisateur || u.id) === id ? { ...u, actif: nouvelEtat } : u));
    } catch (err) { alert(err.message); }
  }

  async function basculerFormation(formation) {
    const token = getToken();
    const id = formation.numFormation || formation.id;
    const nouvelEtat = !estActif(formation);
    if (!confirm(`${nouvelEtat ? "Activer" : "Désactiver"} la formation "${formation.titre || formation.description}" ?`)) return;
    try {
      await requete(`${API}/formations/${id}/statut`, token, {
        method: "PATCH",
        body: JSON.stringify({ actif: nouvelEtat }),
      });
      setFormations((prev) => prev.map((f) => (f.numFormation || f.id) === id ? { ...f, actif: nouvelEtat } : f));
    } catch (err) { alert(err.message); }
  }

  const formateurs = utilisateurs.filter((u) => (u.role || "").toLowerCase() === "formateur");
  const apprenants = utilisateurs.filter((u) => (u.role || "").toLowerCase() === "apprenant");

  const utilisateursRecents = [...utilisateurs]
    .sort((a, b) => {
      const dateA = new Date(a.dateCreation || a.createdAt || a.dateInscription || 0);
      const dateB = new Date(b.dateCreation || b.createdAt || b.dateInscription || 0);
      return dateB - dateA;
    })
    .slice(0, 5);

  const utilisateursFiltres = utilisateursRecents.filter(
    (u) =>
      nomUtilisateur(u).toLowerCase().includes(recherche.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(recherche.toLowerCase())
  );

  const formationsRecentes = [...formations]
    .sort((a, b) => {
      const dateA = new Date(a.dateCreation || a.createdAt || 0);
      const dateB = new Date(b.dateCreation || b.createdAt || 0);
      return dateB - dateA;
    })
    .slice(0, 5)
    .filter((f) => (f.titre || f.description || "").toLowerCase().includes(rechercheFormation.toLowerCase()));

  const statistiques = [
    { titre: "Utilisateurs", valeur: stats?.totalUtilisateurs ?? utilisateurs.length, description: "Total des comptes", icone: Users },
    { titre: "Formateurs", valeur: stats?.totalFormateurs ?? formateurs.length, description: "Créateurs de formations", icone: GraduationCap },
    { titre: "Apprenants", valeur: stats?.totalApprenants ?? apprenants.length, description: "Membres inscrits", icone: User },
    { titre: "Formations", valeur: stats?.totalFormations ?? formations.length, description: "Total des formations", icone: BookOpen },
    { titre: "Modules", valeur: stats?.totalModules ?? 0, description: "Total des modules", icone: Layers },
    { titre: "Actifs", valeur: stats?.totalUtilisateursActifs ?? utilisateurs.filter(estActif).length, description: "Comptes actifs", icone: ShieldCheck },
  ];

  function deconnexion() {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    window.location.href = "/connexion";
  }

  return (
    <div className={styles.dashboard}>
      {menuMobile && (
        <div className={styles.overlay} onClick={() => setMenuMobile(false)} />
      )}
      <aside className={`${styles.sidebar} ${menuMobile ? styles.sidebarOpen : ""}`}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}>
            <GraduationCap size={26} />
          </div>
          <div className={styles.logoText}>
            <h2>Learning Pro</h2>
            <span>Administration</span>
          </div>
          <button className={styles.closeSidebar} onClick={() => setMenuMobile(false)} aria-label="Fermer le menu">
            <X size={20} />
          </button>
        </div>
        <Link href="/dashboard/admin/profil" className={styles.profilSidebar}>
          {admin.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={admin.photo} alt={admin.nom} className={styles.profilSidebarPhoto} />
          ) : (
            <div className={styles.profilSidebarAvatar}>{initialesDe(admin.nom)}</div>
          )}
          <div className={styles.profilSidebarInfos}>
            <strong>{admin.nom}</strong>
            <span className={styles.profilSidebarRole}>
              <ShieldCheck size={13} /> Administrateur
            </span>
            <span className={styles.profilSidebarEmail}>{admin.email || "Email indisponible"}</span>
          </div>
          <ChevronRight size={16} className={styles.profilSidebarFleche} />
        </Link>
        <div className={styles.menuLabel}>MENU PRINCIPAL</div>
        <nav className={styles.navigation}>
          <Link href="/dashboard/admin" className={`${styles.navLink} ${styles.active}`}>
            <LayoutDashboard size={20} />
            <span>Tableau de bord</span>
          </Link>
          <Link href="/dashboard/admin/utilisateurs" className={styles.navLink}>
            <Users size={20} />
            <span>Gestion utilisateurs</span>
          </Link>
          <Link href="/dashboard/admin/formations" className={styles.navLink}>
            <BookOpen size={20} />
            <span>Gestion formations</span>
          </Link>
          <Link href="/dashboard/admin/utilisateurs/ajouter" className={styles.navLink}>
            <UserPlus size={20} />
            <span>Créer un formateur</span>
          </Link>
          <Link href="/dashboard/admin/profil" className={styles.navLink}>
            <User size={20} />
            <span>Mon profil</span>
          </Link>
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.adminCard}>
            <div className={styles.adminAvatar}>
              <ShieldCheck size={21} />
            </div>
            <div className={styles.adminInfo}>
              <strong>Administrateur</strong>
              <span>Gestion de plateforme</span>
            </div>
          </div>
          <button className={styles.logoutButton} onClick={deconnexion}>
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>
      <main className={styles.main}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <button className={styles.menuMobileButton} onClick={() => setMenuMobile(true)} aria-label="Ouvrir le menu">
              <Menu size={20} />
            </button>
            <div>
              <span className={styles.headerSubtitle}>Administration</span>
              <h1>Tableau de bord</h1>
            </div>
          </div>
          <div className={styles.headerRight}>
            <button className={styles.refreshButton} title="Actualiser" onClick={chargerDashboard} disabled={chargement}>
              <RefreshCw size={18} />
            </button>
            <div className={styles.profileWrap}>
              <button type="button" className={styles.profile} onClick={() => setMenuProfil((v) => !v)}>
                {admin.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={admin.photo} alt={admin.nom} className={styles.profilePhoto} />
                ) : (
                  <div className={styles.profileAvatar}>{initialesDe(admin.nom)}</div>
                )}
                <div className={styles.profileText}>
                  <strong>{admin.nom}</strong>
                  <span>Administrateur</span>
                </div>
              </button>
              {menuProfil && (
                <div className={styles.profileMenu}>
                  <div className={styles.profileMenuHead}>
                    {admin.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={admin.photo} alt={admin.nom} className={styles.profileMenuPhoto} />
                    ) : (
                      <div className={styles.profileMenuAvatar}>{initialesDe(admin.nom)}</div>
                    )}
                    <div>
                      <strong>{admin.nom}</strong>
                      <span><Mail size={12} /> {admin.email || "Email indisponible"}</span>
                      <span><ShieldCheck size={12} /> Administrateur</span>
                    </div>
                  </div>
                  <Link href="/dashboard/admin/profil" className={styles.profileMenuLink} onClick={() => setMenuProfil(false)}>
                    <User size={17} /> Voir mon profil
                  </Link>
                  <button type="button" className={styles.profileMenuLogout} onClick={deconnexion}>
                    <LogOut size={17} /> Déconnexion
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <div className={styles.content}>
          <section className={styles.welcome}>
            <div className={styles.welcomeText}>
              <span className={styles.welcomeBadge}>
                <ShieldCheck size={15} />
                Espace administration
              </span>
              <h2>Bienvenue, {admin.nom} !</h2>
              <p>Gérez les utilisateurs et supervisez les formations de votre plateforme Learning Pro.</p>
              <div className={styles.welcomeProfil}>
                {admin.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={admin.photo} alt={admin.nom} className={styles.welcomePhoto} />
                ) : (
                  <div className={styles.welcomeAvatar}>{initialesDe(admin.nom)}</div>
                )}
                <div className={styles.welcomeProfilInfos}>
                  <strong>{admin.nom}</strong>
                  <span><Mail size={13} /> {admin.email || "Email indisponible"}</span>
                  <span><ShieldCheck size={13} /> Administrateur • Compte vérifié</span>
                </div>
              </div>
              <div className={styles.welcomeActions}>
                <Link href="/dashboard/admin/utilisateurs" className={styles.welcomeButton}>
                  Gérer les utilisateurs
                  <ArrowRight size={17} />
                </Link>
                <Link href="/dashboard/admin/formations" className={styles.welcomeButtonSecondary}>
                  <BookOpen size={17} /> Voir les formations
                </Link>
              </div>
            </div>
            <div className={styles.welcomeIllustration}>
              <div className={styles.illustrationCircle}>
                <GraduationCap size={65} />
              </div>
              <div className={styles.floatingIcon}>
                <Users size={24} />
              </div>
              <div className={styles.floatingIconTwo}>
                <UserPlus size={23} />
              </div>
            </div>
          </section>
          {!tokenPresent && (
            <div className={styles.errorMessage}>
              Aucun token de connexion n&apos;a été trouvé.
            </div>
          )}
          {erreurUtilisateur && (
            <div className={styles.errorMessage}>{erreurUtilisateur}</div>
          )}
          <section className={styles.statsSection}>
            <div className={styles.sectionHeading}>
              <div>
                <h2>Vue d&apos;ensemble</h2>
                <p>Les chiffres essentiels de votre plateforme</p>
              </div>
            </div>
            <div className={styles.statsGrid}>
              {statistiques.map((stat) => {
                const Icone = stat.icone;
                return (
                  <div className={styles.statCard} key={stat.titre}>
                    <div className={styles.statTop}>
                      <div className={styles.statIcon}>
                        <Icone size={23} />
                      </div>
                      <span className={styles.statNumber}>{chargement ? "..." : stat.valeur}</span>
                    </div>
                    <h3>{stat.titre}</h3>
                    <p>{stat.description}</p>
                  </div>
                );
              })}
            </div>
          </section>
          <section className={styles.quickActions}>
            <div className={styles.sectionHeading}>
              <div>
                <h2>Actions rapides</h2>
                <p>Les opérations les plus utilisées</p>
              </div>
            </div>
            <div className={styles.actionGrid}>
              <Link href="/dashboard/admin/utilisateurs/ajouter" className={styles.actionCard}>
                <div className={styles.actionIcon}>
                  <UserPlus size={23} />
                </div>
                <div className={styles.actionText}>
                  <h3>Créer un formateur</h3>
                  <p>Ajouter un nouveau compte formateur</p>
                </div>
                <ExternalLink size={19} />
              </Link>
              <Link href="/dashboard/admin/utilisateurs" className={styles.actionCard}>
                <div className={styles.actionIcon}>
                  <Users size={23} />
                </div>
                <div className={styles.actionText}>
                  <h3>Gérer les utilisateurs</h3>
                  <p>Activer / désactiver les comptes</p>
                </div>
                <ExternalLink size={19} />
              </Link>
              <Link href="/dashboard/admin/formations" className={styles.actionCard}>
                <div className={styles.actionIcon}>
                  <BookOpen size={23} />
                </div>
                <div className={styles.actionText}>
                  <h3>Gérer les formations</h3>
                  <p>Activer / désactiver les formations</p>
                </div>
                <ExternalLink size={19} />
              </Link>
            </div>
          </section>
          <section className={styles.usersSection}>
            <div className={styles.usersHeader}>
              <div className={styles.sectionHeading}>
                <div>
                  <h2>Utilisateurs récents</h2>
                  <p>Les derniers comptes enregistrés</p>
                </div>
              </div>
              <Link href="/dashboard/admin/utilisateurs" className={styles.viewAll}>
                Tout afficher
                <ArrowRight size={16} />
              </Link>
            </div>
            <div className={styles.searchBox}>
              <Search size={18} />
              <input type="text" placeholder="Rechercher un utilisateur..." value={recherche} onChange={(e) => setRecherche(e.target.value)} />
            </div>
            <div className={styles.userList}>
              {chargement ? (
                <div className={styles.emptyState}>
                  <p>Chargement des utilisateurs...</p>
                </div>
              ) : utilisateursFiltres.length === 0 ? (
                <div className={styles.emptyState}>
                  <Users size={25} />
                  <p>Aucun utilisateur trouvé.</p>
                </div>
              ) : (
                utilisateursFiltres.map((user, index) => {
                  const actif = estActif(user);
                  const isAdmin = ["admin", "administrateur"].includes((user.role || "").toLowerCase());
                  return (
                    <div className={styles.userRow} key={user.idUtilisateur || user.id || index}>
                      <div className={styles.userIdentity}>
                        <div className={styles.userAvatar}>{initiales(user)}</div>
                        <div className={styles.userDetails}>
                          <strong>{nomUtilisateur(user)}</strong>
                          <span>{user.email || "Email indisponible"}</span>
                        </div>
                      </div>
                      <div className={styles.userMeta}>
                        <span className={`${styles.roleBadge} ${styles.roleBlue}`}>
                          {roleLabel(user.role)}
                        </span>
                        <span className={`${styles.roleBadge} ${actif ? styles.roleBlue : styles.roleGray}`}>
                          {actif ? "Actif" : "Inactif"}
                        </span>
                        <span className={styles.userDate}>{formatDate(user.dateCreation || user.createdAt || user.dateInscription)}</span>
                        {!isAdmin && (
                          <button type="button" onClick={() => basculerUtilisateur(user)} className={styles.toggleButton}>
                            <Power size={14} /> {actif ? "Désactiver" : "Activer"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
          <section className={styles.usersSection}>
            <div className={styles.usersHeader}>
              <div className={styles.sectionHeading}>
                <div>
                  <h2>Formations récentes</h2>
                  <p>Supervision uniquement — contenu géré par le formateur</p>
                </div>
              </div>
              <Link href="/dashboard/admin/formations" className={styles.viewAll}>
                Tout afficher
                <ArrowRight size={16} />
              </Link>
            </div>
            <div className={styles.searchBox}>
              <Search size={18} />
              <input type="text" placeholder="Rechercher une formation..." value={rechercheFormation} onChange={(e) => setRechercheFormation(e.target.value)} />
            </div>
            <div className={styles.userList}>
              {chargement ? (
                <div className={styles.emptyState}>
                  <p>Chargement des formations...</p>
                </div>
              ) : formationsRecentes.length === 0 ? (
                <div className={styles.emptyState}>
                  <BookOpen size={25} />
                  <p>Aucune formation trouvée.</p>
                </div>
              ) : (
                formationsRecentes.map((f, index) => {
                  const actif = estActif(f);
                  return (
                    <div className={styles.userRow} key={f.numFormation || f.id || index}>
                      <div className={styles.userIdentity}>
                        <div className={styles.userAvatar}><BookOpen size={18} /></div>
                        <div className={styles.userDetails}>
                          <strong>{f.titre || f.description || "Formation"}</strong>
                          <span>{f.description && f.titre ? f.description : ""}{f.dateDebut ? ` • ${formatDate(f.dateDebut)}` : ""}{f.dateFin ? ` → ${formatDate(f.dateFin)}` : ""}</span>
                        </div>
                      </div>
                      <div className={styles.userMeta}>
                        <span className={`${styles.roleBadge} ${actif ? styles.roleBlue : styles.roleGray}`}>
                          {actif ? "Actif" : "Inactif"}
                        </span>
                        <span className={styles.userDate}>{formatDate(f.dateCreation || f.createdAt)}</span>
                        <button type="button" onClick={() => basculerFormation(f)} className={styles.toggleButton}>
                          <Power size={14} /> {actif ? "Désactiver" : "Activer"}
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
          <footer className={styles.footer}>
            <span>© 2026 Learning Pro</span>
            <span>Administration de la plateforme</span>
          </footer>
        </div>
      </main>
    </div>
  );
}