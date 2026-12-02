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
import styles from "./formations.module.css";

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
  for (const key of ["formations", "data"]) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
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

function estActif(item) {
  return item.actif !== false && item.statut !== "inactif" && item.etat !== "desactive";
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

export default function AdminFormations() {
  const [formations, setFormations] = useState([]);
  const [stats, setStats] = useState(null);
  const [admin, setAdmin] = useState({ nom: "Administrateur", email: "", photo: "" });
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("tous");
  const [menuMobile, setMenuMobile] = useState(false);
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
    const email = payload.email || stocke.email || localStorage.getItem("email") || "";
    const photo =
      stocke.photo || stocke.photoProfil || stocke.avatar || payload.photo || payload.photoProfil || localStorage.getItem("photoProfil") || "";
    setAdmin({ nom, email, photo });
  }

  async function charger() {
    setChargement(true);
    setErreur("");
    const token = getToken();
    if (token) construireProfilAdmin(token);
    try {
      const [dataFormations, dataStats] = await Promise.all([
        requete(`${API}/formations`, token),
        requete(`${API}/statistiques`, token).catch(() => null),
      ]);
      setFormations(extraireListe(dataFormations));
      setStats(dataStats);
    } catch (err) {
      setFormations([]);
      setErreur(err.message);
    }
    setChargement(false);
  }

  // Pas de setState direct dans l'effect -> pas d'erreur ESLint
  useEffect(() => {
    const timer = setTimeout(() => {
      charger();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  function deconnexion() {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/connexion";
  }

  const total = formations.length;
  const totalActifs = formations.filter(estActif).length;
  const totalInactifs = total - totalActifs;

  const formationsFiltrees = formations.filter((f) => {
    const texte = `${f.titre || ""} ${f.description || ""} ${f.nomFormateur || ""}`.toLowerCase();
    const okRecherche = texte.includes(recherche.toLowerCase());
    const actif = estActif(f);
    const okFiltre = filtre === "tous" || (filtre === "actif" && actif) || (filtre === "inactif" && !actif);
    return okRecherche && okFiltre;
  });

  return (
    <div className={styles.dashboard}>
      {menuMobile && <div className={styles.overlay} onClick={() => setMenuMobile(false)} />}
      <aside className={`${styles.sidebar} ${menuMobile ? styles.sidebarOpen : ""}`}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}><GraduationCap size={26} /></div>
          <div className={styles.logoText}>
            <h2>Learning Pro</h2>
            <span>Administration</span>
          </div>
          <button className={styles.closeSidebar} onClick={() => setMenuMobile(false)} aria-label="Fermer le menu"><X size={20} /></button>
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
            <span className={styles.profilSidebarRole}><ShieldCheck size={13} /> Administrateur</span>
            <span className={styles.profilSidebarEmail}>{admin.email || "Email indisponible"}</span>
          </div>
          <ChevronRight size={16} className={styles.profilSidebarFleche} />
        </Link>
        <div className={styles.menuLabel}>MENU PRINCIPAL</div>
        <nav className={styles.navigation}>
          <Link href="/dashboard/admin" className={styles.navLink}><LayoutDashboard size={20} /><span>Tableau de bord</span></Link>
          <Link href="/dashboard/admin/utilisateurs" className={styles.navLink}><Users size={20} /><span>Gestion utilisateurs</span></Link>
          <Link href="/dashboard/admin/formations" className={`${styles.navLink} ${styles.active}`}><BookOpen size={20} /><span>Gestion formations</span></Link>
          <Link href="/dashboard/admin/utilisateurs/ajouter" className={styles.navLink}><UserPlus size={20} /><span>Créer un formateur</span></Link>
          <Link href="/dashboard/admin/profil" className={styles.navLink}><User size={20} /><span>Mon profil</span></Link>
        </nav>
        <div className={styles.sidebarBottom}>
          <div className={styles.adminCard}>
            <div className={styles.adminAvatar}><ShieldCheck size={21} /></div>
            <div className={styles.adminInfo}><strong>Administrateur</strong><span>Gestion de plateforme</span></div>
          </div>
          <button className={styles.logoutButton} onClick={deconnexion}><LogOut size={20} /><span>Déconnexion</span></button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <button className={styles.menuMobileButton} onClick={() => setMenuMobile(true)} aria-label="Ouvrir le menu"><Menu size={20} /></button>
            <div>
              <span className={styles.headerSubtitle}>Administration</span>
              <h1>Gestion formations</h1>
            </div>
          </div>
          <div className={styles.headerRight}>
            <button className={styles.refreshButton} title="Actualiser" onClick={charger} disabled={chargement}><RefreshCw size={18} /></button>
            <div className={styles.profileWrap}>
              <button type="button" className={styles.profile} onClick={() => setMenuProfil((v) => !v)}>
                {admin.photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={admin.photo} alt={admin.nom} className={styles.profilePhoto} />
                ) : (
                  <div className={styles.profileAvatar}>{initialesDe(admin.nom)}</div>
                )}
                <div className={styles.profileText}><strong>{admin.nom}</strong><span>Administrateur</span></div>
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
                    <div><strong>{admin.nom}</strong><span><Mail size={12} /> {admin.email || "Email indisponible"}</span><span><ShieldCheck size={12} /> Administrateur</span></div>
                  </div>
                  <Link href="/dashboard/admin/profil" className={styles.profileMenuLink} onClick={() => setMenuProfil(false)}><User size={17} /> Voir mon profil</Link>
                  <button type="button" className={styles.profileMenuLogout} onClick={deconnexion}><LogOut size={17} /> Déconnexion</button>
                </div>
              )}
            </div>
          </div>
        </header>

        <div className={styles.content}>
          <div className={styles.pageHead}>
            <div>
              <span className={styles.eyebrow}>Supervision uniquement</span>
              <h2>Formations</h2>
              <p>L&apos;admin ne modifie pas le contenu. Le formateur gère modules et quiz. Ici tu fais juste Activer / Désactiver.</p>
            </div>
            <Link href="/dashboard/admin" className={styles.backButton}>← Retour tableau de bord</Link>
          </div>

          {erreur && <div className={styles.errorMessage}>{erreur}</div>}

          <div className={styles.stats}>
            <div className={styles.statCard}>
              <div className={styles.statIcon}><BookOpen size={22} /></div>
              <div><span>Total formations</span><strong>{chargement ? "..." : stats?.totalFormations ?? total}</strong></div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}><ShieldCheck size={22} /></div>
              <div><span>Actives</span><strong>{chargement ? "..." : totalActifs}</strong></div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}><Layers size={22} /></div>
              <div><span>Modules</span><strong>{chargement ? "..." : stats?.totalModules ?? 0}</strong></div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}><Users size={22} /></div>
              <div><span>Inactives</span><strong>{chargement ? "..." : totalInactifs}</strong></div>
            </div>
          </div>

          <div className={styles.listBox}>
            <div className={styles.listHead}>
              <div>
                <h3>Liste des formations</h3>
                <p>{formationsFiltrees.length} formation(s) affichée(s)</p>
              </div>
              <span className={styles.count}>{total} au total</span>
            </div>

            <div className={styles.filters}>
              <div className={styles.searchBox}>
                <Search size={18} />
                <input type="text" placeholder="Rechercher une formation..." value={recherche} onChange={(e) => setRecherche(e.target.value)} />
              </div>
              <select value={filtre} onChange={(e) => setFiltre(e.target.value)}>
                <option value="tous">Tous</option>
                <option value="actif">Actifs</option>
                <option value="inactif">Inactifs</option>
              </select>
              <button className={styles.refreshButton2} onClick={charger}><RefreshCw size={16} /> Actualiser</button>
            </div>

            {chargement ? (
              <div className={styles.emptyState}><p>Chargement des formations...</p></div>
            ) : formationsFiltrees.length === 0 ? (
              <div className={styles.emptyState}>
                <BookOpen size={28} />
                <p>Aucune formation trouvée.</p>
              </div>
            ) : (
              <div className={styles.formationList}>
                {formationsFiltrees.map((f, index) => {
                  const actif = estActif(f);
                  return (
                    <div className={styles.formationRow} key={f.numFormation || f.id || index}>
                      <div className={styles.formationMain}>
                        <div className={styles.formationAvatar}><BookOpen size={18} /></div>
                        <div className={styles.formationInfos}>
                          <strong>{f.titre || f.description || "Formation"}</strong>
                          <span>{f.description && f.titre ? f.description : ""}</span>
                          <span className={styles.formationMeta}>
                            {f.nomFormateur || f.formateurNom ? `Formateur : ${f.nomFormateur || f.formateurNom} • ` : ""}
                            {f.dateDebut ? `${formatDate(f.dateDebut)}` : ""}{f.dateFin ? ` → ${formatDate(f.dateFin)}` : ""}
                          </span>
                        </div>
                      </div>
                      <div className={styles.formationActions}>
                        <span className={`${styles.badge} ${actif ? styles.badgeBlue : styles.badgeGray}`}>{actif ? "Actif" : "Inactif"}</span>
                        <span className={styles.date}>{formatDate(f.dateCreation || f.createdAt)}</span>
                        <button type="button" onClick={() => basculerFormation(f)} className={styles.toggleButton}>
                          <Power size={14} /> {actif ? "Désactiver" : "Activer"}
                        </button>
                        <Link href="/dashboard/admin" className={styles.detailLink}>Voir <ArrowRight size={14} /></Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <footer className={styles.footer}>
            <span>© 2026 Learning Pro</span>
            <span>Administration de la plateforme</span>
          </footer>
        </div>
      </main>
    </div>
  );
}