"use client";

import { useEffect, useMemo, useState } from "react";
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
  Eye,
  Calendar,
  FileText,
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

function construireProfilAdminInitial() {
  if (typeof window === "undefined") return { nom: "Administrateur", email: "", photo: "" };
  const token = getToken();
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
  return { nom, email, photo };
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

function nomFormateurDe(f) {
  return (
    f.nomFormateur ||
    f.formateurNom ||
    f.formateur?.nomComplet ||
    [f.formateur?.nom, f.formateur?.prenom].filter(Boolean).join(" ") ||
    f.nomCreateur ||
    f.createurNom ||
    f.auteurNom ||
    "Formateur non renseigné"
  );
}

function idFormateurDe(f) {
  return f.idFormateur || f.formateurId || f.formateur?.idUtilisateur || f.formateur?.id || nomFormateurDe(f);
}

export default function AdminFormations() {
  const [formations, setFormations] = useState([]);
  const [stats, setStats] = useState(null);
  // Profil calculé dans l'initialisation, PAS dans un useEffect
  const [admin] = useState(() => construireProfilAdminInitial());
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("tous");
  const [menuMobile, setMenuMobile] = useState(false);
  const [menuProfil, setMenuProfil] = useState(false);
  const [afficherTout, setAfficherTout] = useState(false);
  const [formationVoir, setFormationVoir] = useState(null);

  // Pour le bouton Actualiser uniquement, pas pour l'effect
  function charger() {
    const token = getToken();
    setChargement(true);
    Promise.resolve()
      .then(() =>
        Promise.all([
          requete(`${API}/formations`, token),
          requete(`${API}/statistiques`, token).catch(() => null),
        ])
      )
      .then(([dataFormations, dataStats]) => {
        setFormations(extraireListe(dataFormations));
        setStats(dataStats);
        setErreur("");
      })
      .catch((err) => {
        setFormations([]);
        setErreur(err.message);
      })
      .finally(() => setChargement(false));
  }

  // Effect sans AUCUN appel à une fonction qui fait setState, juste Promise.then()
  useEffect(() => {
    const token = getToken();
    let annule = false;

    Promise.resolve()
      .then(() =>
        Promise.all([
          requete(`${API}/formations`, token),
          requete(`${API}/statistiques`, token).catch(() => null),
        ])
      )
      .then(([dataFormations, dataStats]) => {
        if (annule) return;
        setFormations(extraireListe(dataFormations));
        setStats(dataStats);
        setErreur("");
      })
      .catch((err) => {
        if (!annule) {
          setFormations([]);
          setErreur(err.message);
        }
      })
      .finally(() => {
        if (!annule) setChargement(false);
      });

    return () => {
      annule = true;
    };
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
      if (formationVoir && (formationVoir.numFormation || formationVoir.id) === id) {
        setFormationVoir((prev) => ({ ...prev, actif: nouvelEtat }));
      }
    } catch (err) { alert(err.message); }
  }

  function deconnexion() {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    window.location.href = "/connexion";
  }

  const total = formations.length;
  const totalActifs = formations.filter(estActif).length;
  const totalInactifs = total - totalActifs;

  const formationsFiltrees = useMemo(() => {
    return [...formations]
      .filter((f) => {
        const texte = `${f.titre || ""} ${f.description || ""} ${nomFormateurDe(f)}`.toLowerCase();
        const okRecherche = texte.includes(recherche.toLowerCase());
        const actif = estActif(f);
        const okFiltre = filtre === "tous" || (filtre === "actif" && actif) || (filtre === "inactif" && !actif);
        return okRecherche && okFiltre;
      })
      .sort((a, b) => {
        const dateA = new Date(a.dateCreation || a.createdAt || a.dateDebut || 0);
        const dateB = new Date(b.dateCreation || b.createdAt || b.dateDebut || 0);
        if (dateB - dateA !== 0) return dateB - dateA;
        return (b.numFormation || b.id || 0) - (a.numFormation || a.id || 0);
      });
  }, [formations, recherche, filtre]);

  const formationsAffichees = afficherTout ? formationsFiltrees : formationsFiltrees.slice(0, 5);

  const nbFormationsFormateur = formationVoir
    ? formations.filter((f) => idFormateurDe(f) === idFormateurDe(formationVoir)).length
    : 0;

  const autresFormationsFormateur = formationVoir
    ? formations.filter(
        (f) =>
          idFormateurDe(f) === idFormateurDe(formationVoir) &&
          (f.numFormation || f.id) !== (formationVoir.numFormation || formationVoir.id)
      )
    : [];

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
                <p>{afficherTout ? `${formationsFiltrees.length} formation(s)` : "Les 5 dernières ajoutées"}</p>
              </div>
              <span className={styles.count}>{total} au total</span>
            </div>

            <div className={styles.filters}>
              <div className={styles.searchBox}>
                <Search size={18} />
                <input type="text" placeholder="Rechercher une formation, un formateur..." value={recherche} onChange={(e) => setRecherche(e.target.value)} />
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
              <>
                <div className={styles.formationList}>
                  {formationsAffichees.map((f, index) => {
                    const actif = estActif(f);
                    return (
                      <div className={styles.formationRow} key={f.numFormation || f.id || index}>
                        <div className={styles.formationMain}>
                          <div className={styles.formationAvatar}><BookOpen size={18} /></div>
                          <div className={styles.formationInfos}>
                            <strong>{f.titre || f.description || "Formation"}</strong>
                            <span>{f.description && f.titre ? f.description : ""}</span>
                            <span className={styles.formationMeta}>
                              {`Formateur : ${nomFormateurDe(f)} • `}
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
                          <button type="button" onClick={() => setFormationVoir(f)} className={styles.detailLink}>
                            <Eye size={14} /> Voir
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {formationsFiltrees.length > 5 && (
                  <div className={styles.voirToutWrap}>
                    <button type="button" className={styles.voirToutBtn} onClick={() => setAfficherTout((v) => !v)}>
                      {afficherTout ? "Voir moins — 5 dernières" : `Voir tout (${formationsFiltrees.length})`}
                    </button>
                    <span className={styles.voirToutInfo}>
                      {afficherTout ? "Toutes les formations affichées" : `Affichage de ${formationsAffichees.length} sur ${formationsFiltrees.length}`}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>

          <footer className={styles.footer}>
            <span>© 2026 Learning Pro</span>
            <span>Administration de la plateforme</span>
          </footer>
        </div>
      </main>

      {formationVoir && (
        <div className={styles.modalOverlay} onClick={() => setFormationVoir(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <div className={styles.modalAvatar}><BookOpen size={20} /></div>
              <div>
                <h3>{formationVoir.titre || formationVoir.description || "Formation"}</h3>
                <p>Formation n° {formationVoir.numFormation || formationVoir.id || "—"}</p>
              </div>
              <button className={styles.modalClose} onClick={() => setFormationVoir(null)}><X size={18} /></button>
            </div>

            <div className={styles.modalBody}>
              <span className={`${styles.badge} ${estActif(formationVoir) ? styles.badgeBlue : styles.badgeGray}`}>
                {estActif(formationVoir) ? "Actif" : "Inactif"}
              </span>

              <div className={styles.detailBox}>
                <FileText size={16} />
                <div>
                  <span>Description</span>
                  <strong>{formationVoir.description || "Aucune description"}</strong>
                </div>
              </div>

              <div className={styles.detailGrid}>
                <div className={styles.detailBox}>
                  <Calendar size={16} />
                  <div><span>Date début</span><strong>{formatDate(formationVoir.dateDebut)}</strong></div>
                </div>
                <div className={styles.detailBox}>
                  <Calendar size={16} />
                  <div><span>Date fin</span><strong>{formatDate(formationVoir.dateFin)}</strong></div>
                </div>
                <div className={styles.detailBox}>
                  <Calendar size={16} />
                  <div><span>Créée le</span><strong>{formatDate(formationVoir.dateCreation || formationVoir.createdAt)}</strong></div>
                </div>
                <div className={styles.detailBox}>
                  <GraduationCap size={16} />
                  <div><span>Nb formations du formateur</span><strong>{nbFormationsFormateur} formation(s)</strong></div>
                </div>
              </div>

              <div className={styles.formateurBox}>
                <div className={styles.formateurAvatar}>{initialesDe(nomFormateurDe(formationVoir))}</div>
                <div className={styles.formateurInfos}>
                  <span>Formateur</span>
                  <strong>{nomFormateurDe(formationVoir)}</strong>
                  <p>Ce formateur a créé {nbFormationsFormateur} formation(s) sur la plateforme.</p>
                </div>
              </div>

              {autresFormationsFormateur.length > 0 && (
                <div className={styles.autresBox}>
                  <h4>Autres formations de ce formateur</h4>
                  {autresFormationsFormateur.map((autre) => (
                    <button
                      key={autre.numFormation || autre.id}
                      type="button"
                      className={styles.autreRow}
                      onClick={() => setFormationVoir(autre)}
                    >
                      <span>{autre.titre || autre.description || "Formation"}</span>
                      <span className={`${styles.badge} ${estActif(autre) ? styles.badgeBlue : styles.badgeGray}`}>{estActif(autre) ? "Actif" : "Inactif"}</span>
                      <ArrowRight size={14} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className={styles.modalActions}>
              <button type="button" className={styles.modalCancel} onClick={() => setFormationVoir(null)}>Fermer</button>
              <button type="button" className={styles.toggleButton} onClick={() => basculerFormation(formationVoir)}>
                <Power size={14} /> {estActif(formationVoir) ? "Désactiver" : "Activer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}