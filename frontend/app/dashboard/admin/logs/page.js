"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  LayoutDashboard,
  Users,
  BookOpen,
  UserPlus,
  User,
  ShieldCheck,
  GraduationCap,
  Menu,
  X,
  LogOut,
  RefreshCw,
  Search,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  UserRound,
  ClipboardList,
  Filter,
  AlertCircle
} from "lucide-react";
import styles from "./logs.module.css";
import { obtenirApiAdmin } from "@/lib/api";

const API_ADMIN = obtenirApiAdmin();
const API_JOURNAL = API_ADMIN.replace(/\/admin\/?$/i, "/journal");

const LIMITE = 10;

function getToken() {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem("token") || localStorage.getItem("token");
}

function lireUtilisateur() {
  if (typeof window === "undefined") {
    return { nom: "Administrateur", email: "", photo: "" };
  }

  try {
    const brut =
      localStorage.getItem("utilisateur") ||
      localStorage.getItem("user") ||
      sessionStorage.getItem("utilisateur") ||
      sessionStorage.getItem("user");

    const utilisateur = brut ? JSON.parse(brut) : {};

    return {
      nom:
        [utilisateur.nom, utilisateur.prenom].filter(Boolean).join(" ") ||
        utilisateur.nomComplet ||
        "Administrateur",
      email: utilisateur.email || "",
      photo:
        utilisateur.photo ||
        utilisateur.photoProfil ||
        utilisateur.avatar ||
        ""
    };
  } catch {
    return { nom: "Administrateur", email: "", photo: "" };
  }
}

function initiales(nom) {
  return (
    String(nom || "A")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((mot) => mot.charAt(0).toUpperCase())
      .join("") || "A"
  );
}

function formatDate(date) {
  if (!date) return "—";

  const valeur = new Date(date);

  if (Number.isNaN(valeur.getTime())) return "—";

  return valeur.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatDateHeure(date) {
  if (!date) return "Date inconnue";

  const valeur = new Date(date);

  if (Number.isNaN(valeur.getTime())) return "Date inconnue";

  return (
    valeur.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    }) +
    " à " +
    valeur.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit"
    })
  );
}

function extraireLogs(data) {
  if (Array.isArray(data)) return data;

  return (
    data?.logs ||
    data?.activites ||
    data?.journaux ||
    data?.data ||
    []
  );
}

function nomUtilisateur(log) {
  const utilisateur = log.Utilisateur || log.utilisateur || {};

  return (
    [utilisateur.nom, utilisateur.prenom].filter(Boolean).join(" ") ||
    utilisateur.nomComplet ||
    utilisateur.email ||
    (log.idUtilisateur
      ? `Utilisateur #${log.idUtilisateur}`
      : "Utilisateur supprimé")
  );
}

function typeLisible(type) {
  const types = {
    authentification: "Authentification",
    connexion: "Connexion",
    inscription: "Inscription",
    utilisateur: "Utilisateur",
    formation: "Formation",
    module: "Module",
    quiz: "Quiz",
    certificat: "Certificat",
    securite: "Sécurité",
    systeme: "Système"
  };

  const valeur = String(type || "").toLowerCase();

  return types[valeur] || type || "Autre";
}

function classeType(type) {
  const valeur = String(type || "").toLowerCase();

  if (["connexion", "authentification", "inscription"].includes(valeur)) {
    return styles.typeConnexion;
  }

  if (["utilisateur"].includes(valeur)) {
    return styles.typeUtilisateur;
  }

  if (["formation", "module", "quiz"].includes(valeur)) {
    return styles.typeFormation;
  }

  if (["securite", "systeme"].includes(valeur)) {
    return styles.typeSecurite;
  }

  return styles.typeAutre;
}

export default function AdminLogsPage() {
  const router = useRouter();

  const [admin] = useState(() => lireUtilisateur());
  const [logs, setLogs] = useState([]);
  const [chargement, setChargement] = useState(true);
  const [actualisation, setActualisation] = useState(false);
  const [erreur, setErreur] = useState("");

  const [recherche, setRecherche] = useState("");
  const [typeAction, setTypeAction] = useState("");
  const [dateDebut, setDateDebut] = useState("");
  const [dateFin, setDateFin] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [menuMobile, setMenuMobile] = useState(false);

  const chargerLogs = useCallback(
    async (silencieux = false) => {
      const token = getToken();

      if (!token) {
        setErreur("Votre session a expiré. Veuillez vous reconnecter.");
        setChargement(false);
        return;
      }

      if (silencieux) {
        setActualisation(true);
      } else {
        setChargement(true);
      }

      try {
        const params = new URLSearchParams({
          page: String(page),
          limite: String(LIMITE)
        });

        if (recherche.trim()) {
          params.set("recherche", recherche.trim());
        }

        if (typeAction) {
          params.set("typeAction", typeAction);
        }

        if (dateDebut) {
          params.set("dateDebut", dateDebut);
        }

        if (dateFin) {
          params.set("dateFin", dateFin);
        }

        const response = await fetch(`${API_JOURNAL}?${params.toString()}`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`
          },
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
            data.message || `Erreur serveur HTTP ${response.status}`
          );
        }

        const liste = extraireLogs(data);

        setLogs(liste);

        const pagination = data.pagination || {};

        const nombreTotal =
          pagination.total ??
          data.total ??
          data.nombreTotal ??
          liste.length;

        const pages =
          pagination.totalPages ??
          data.totalPages ??
          Math.max(1, Math.ceil(Number(nombreTotal) / LIMITE));

        setTotal(Number(nombreTotal) || 0);
        setTotalPages(Math.max(1, Number(pages) || 1));
        setErreur("");
      } catch (error) {
        setErreur(error.message || "Impossible de charger les activités.");
        setLogs([]);
        setTotal(0);
        setTotalPages(1);
      } finally {
        setChargement(false);
        setActualisation(false);
      }
    },
    [page, recherche, typeAction, dateDebut, dateFin]
  );

  useEffect(() => {
    const delai = setTimeout(() => {
      chargerLogs();
    }, 350);

    return () => clearTimeout(delai);
  }, [chargerLogs]);

  function deconnexion() {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    router.push("/connexion");
  }

  function reinitialiserFiltres() {
    setRecherche("");
    setTypeAction("");
    setDateDebut("");
    setDateFin("");
    setPage(1);
  }

  const activitesAujourdhui = useMemo(() => {
    const aujourdHui = new Date();

    return logs.filter((log) => {
      const date = new Date(log.dateAction || log.createdAt);

      return (
        !Number.isNaN(date.getTime()) &&
        date.toDateString() === aujourdHui.toDateString()
      );
    }).length;
  }, [logs]);

  const premiereEntree = total === 0 ? 0 : (page - 1) * LIMITE + 1;
  const derniereEntree = Math.min(page * LIMITE, total);

  return (
    <div className={styles.dashboard}>
      {menuMobile && (
        <div
          className={styles.overlay}
          onClick={() => setMenuMobile(false)}
        />
      )}

      <aside
        className={`${styles.sidebar} ${
          menuMobile ? styles.sidebarOpen : ""
        }`}
      >
        <div className={styles.logo}>
          <div className={styles.logoIcon}>
            <GraduationCap size={26} />
          </div>

          <div className={styles.logoText}>
            <h2>Learning Pro</h2>
            <span>Administration</span>
          </div>

          <button
            type="button"
            className={styles.closeSidebar}
            onClick={() => setMenuMobile(false)}
            aria-label="Fermer le menu"
          >
            <X size={20} />
          </button>
        </div>

        <Link
          href="/dashboard/admin/profil"
          className={styles.profilSidebar}
          onClick={() => setMenuMobile(false)}
        >
          {admin.photo ? (
            <img
              src={admin.photo}
              alt={admin.nom}
              className={styles.profilSidebarPhoto}
            />
          ) : (
            <div className={styles.profilSidebarAvatar}>
              {initiales(admin.nom)}
            </div>
          )}

          <div className={styles.profilSidebarInfos}>
            <strong>{admin.nom}</strong>
            <span className={styles.profilSidebarRole}>
              <ShieldCheck size={13} />
              Administrateur
            </span>
            <span className={styles.profilSidebarEmail}>
              {admin.email || "Email indisponible"}
            </span>
          </div>
        </Link>

        <div className={styles.menuLabel}>MENU PRINCIPAL</div>

        <nav className={styles.navigation}>
          <Link
            href="/dashboard/admin"
            className={styles.navLink}
            onClick={() => setMenuMobile(false)}
          >
            <LayoutDashboard size={20} />
            <span>Tableau de bord</span>
          </Link>

          <Link
            href="/dashboard/admin/utilisateurs"
            className={styles.navLink}
            onClick={() => setMenuMobile(false)}
          >
            <Users size={20} />
            <span>Gestion utilisateurs</span>
          </Link>

          <Link
            href="/dashboard/admin/formations"
            className={styles.navLink}
            onClick={() => setMenuMobile(false)}
          >
            <BookOpen size={20} />
            <span>Gestion formations</span>
          </Link>

          <Link
            href="/dashboard/admin/utilisateurs/ajouter"
            className={styles.navLink}
            onClick={() => setMenuMobile(false)}
          >
            <UserPlus size={20} />
            <span>Créer un formateur</span>
          </Link>

          <Link
            href="/dashboard/admin/profil"
            className={styles.navLink}
            onClick={() => setMenuMobile(false)}
          >
            <User size={20} />
            <span>Mon profil</span>
          </Link>

          <Link
            href="/dashboard/admin/logs"
            className={`${styles.navLink} ${styles.active}`}
            onClick={() => setMenuMobile(false)}
          >
            <Activity size={20} />
            <span>Journal d&apos;activités</span>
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

          <button
            type="button"
            className={styles.logoutButton}
            onClick={deconnexion}
          >
            <LogOut size={20} />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      <main className={styles.main}>
        <header className={styles.header}>
          <div className={styles.headerLeft}>
            <button
              type="button"
              className={styles.menuMobileButton}
              onClick={() => setMenuMobile(true)}
              aria-label="Ouvrir le menu"
            >
              <Menu size={20} />
            </button>

            <div>
              <span className={styles.headerSubtitle}>Administration</span>
              <h1>Journal d&apos;activités</h1>
            </div>
          </div>

          <button
            type="button"
            className={styles.refreshButton}
            onClick={() => chargerLogs(true)}
            disabled={chargement || actualisation}
            title="Actualiser les activités"
          >
            <RefreshCw
              size={18}
              className={actualisation ? styles.spinning : ""}
            />
            <span>Actualiser</span>
          </button>
        </header>

        <div className={styles.content}>
          <div className={styles.pageHead}>
            <div>
              <span className={styles.eyebrow}>Supervision et sécurité</span>
              <h2>Historique de la plateforme</h2>
              <p>
                Consultez les actions effectuées par les utilisateurs sur
                Learning Pro.
              </p>
            </div>

            <div className={styles.pageHeadIcon}>
              <Activity size={25} />
            </div>
          </div>

          {erreur && (
            <div className={styles.errorMessage}>
              <AlertCircle size={19} />
              <span>{erreur}</span>
            </div>
          )}

          <section className={styles.stats}>
            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconGreen}`}>
                <ClipboardList size={22} />
              </div>
              <div>
                <span>Activités enregistrées</span>
                <strong>{chargement ? "..." : total}</strong>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconBlue}`}>
                <Clock size={22} />
              </div>
              <div>
                <span>Activités aujourd&apos;hui</span>
                <strong>{chargement ? "..." : activitesAujourdhui}</strong>
              </div>
            </div>

            <div className={styles.statCard}>
              <div className={`${styles.statIcon} ${styles.statIconPurple}`}>
                <UserRound size={22} />
              </div>
              <div>
                <span>Utilisateurs concernés</span>
                <strong>
                  {chargement
                    ? "..."
                    : new Set(
                        logs
                          .map((log) => log.idUtilisateur)
                          .filter(Boolean)
                      ).size}
                </strong>
              </div>
            </div>
          </section>

          <section className={styles.listBox}>
            <div className={styles.listHead}>
              <div>
                <h3>Historique des actions</h3>
                <p>Les événements les plus récents apparaissent en premier.</p>
              </div>

              <span className={styles.count}>
                {total} activité{total > 1 ? "s" : ""}
              </span>
            </div>

            <div className={styles.filters}>
              <div className={styles.searchBox}>
                <Search size={18} />
                <input
                  type="text"
                  placeholder="Rechercher une action, un utilisateur..."
                  value={recherche}
                  onChange={(e) => {
                    setRecherche(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <div className={styles.selectBox}>
                <Filter size={16} />
                <select
                  value={typeAction}
                  onChange={(e) => {
                    setTypeAction(e.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">Tous les types</option>
                  <option value="authentification">Authentification</option>
                  <option value="connexion">Connexion</option>
                  <option value="inscription">Inscription</option>
                  <option value="utilisateur">Utilisateur</option>
                  <option value="formation">Formation</option>
                  <option value="module">Module</option>
                  <option value="quiz">Quiz</option>
                  <option value="certificat">Certificat</option>
                  <option value="securite">Sécurité</option>
                  <option value="systeme">Système</option>
                </select>
              </div>

              <div className={styles.dateFilter}>
                <CalendarDays size={16} />
                <input
                  type="date"
                  aria-label="Date de début"
                  value={dateDebut}
                  onChange={(e) => {
                    setDateDebut(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <div className={styles.dateFilter}>
                <CalendarDays size={16} />
                <input
                  type="date"
                  aria-label="Date de fin"
                  value={dateFin}
                  min={dateDebut || undefined}
                  onChange={(e) => {
                    setDateFin(e.target.value);
                    setPage(1);
                  }}
                />
              </div>

              <button
                type="button"
                className={styles.resetButton}
                onClick={reinitialiserFiltres}
              >
                Réinitialiser
              </button>
            </div>

            {chargement ? (
              <div className={styles.emptyState}>
                <RefreshCw size={25} className={styles.spinning} />
                <p>Chargement du journal d&apos;activités...</p>
              </div>
            ) : logs.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>
                  <Activity size={30} />
                </div>
                <h3>Aucune activité trouvée</h3>
                <p>
                  Aucune action ne correspond aux critères de recherche.
                </p>
                {(recherche || typeAction || dateDebut || dateFin) && (
                  <button
                    type="button"
                    className={styles.resetButton}
                    onClick={reinitialiserFiltres}
                  >
                    Effacer les filtres
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className={styles.tableWrapper}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Utilisateur</th>
                        <th>Action</th>
                        <th>Type</th>
                        <th>Adresse IP</th>
                        <th>Date et heure</th>
                      </tr>
                    </thead>

                    <tbody>
                      {logs.map((log, index) => (
                        <tr key={log.idLog || `${log.action}-${index}`}>
                          <td>
                            <div className={styles.userCell}>
                              <div className={styles.userAvatar}>
                                {initiales(nomUtilisateur(log))}
                              </div>
                              <div className={styles.userInfos}>
                                <strong>{nomUtilisateur(log)}</strong>
                                <span>
                                  {log.idUtilisateur
                                    ? `ID : ${log.idUtilisateur}`
                                    : "Compte indisponible"}
                                </span>
                              </div>
                            </div>
                          </td>

                          <td>
                            <div className={styles.actionCell}>
                              <strong>{log.action || "Action inconnue"}</strong>
                              {log.description && (
                                <span>{log.description}</span>
                              )}
                            </div>
                          </td>

                          <td>
                            <span
                              className={`${styles.typeBadge} ${classeType(
                                log.typeAction
                              )}`}
                            >
                              {typeLisible(log.typeAction)}
                            </span>
                          </td>

                          <td>
                            <span className={styles.ipCell}>
                              <Globe size={14} />
                              {log.adresseIP || "—"}
                            </span>
                          </td>

                          <td>
                            <div className={styles.dateCell}>
                              <strong>
                                {formatDate(log.dateAction || log.createdAt)}
                              </strong>
                              <span>
                                {formatDateHeure(
                                  log.dateAction || log.createdAt
                                ).split(" à ")[1] || ""}
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className={styles.pagination}>
                  <span className={styles.paginationInfo}>
                    Affichage de {premiereEntree} à {derniereEntree} sur{" "}
                    {total} activité{total > 1 ? "s" : ""}
                  </span>

                  <div className={styles.paginationActions}>
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      disabled={page <= 1}
                      aria-label="Page précédente"
                    >
                      <ChevronLeft size={18} />
                    </button>

                    <span>
                      Page <strong>{page}</strong> sur {totalPages}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setPage((p) => Math.min(totalPages, p + 1))
                      }
                      disabled={page >= totalPages}
                      aria-label="Page suivante"
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>

          <footer className={styles.footer}>
            <span>© 2026 Learning Pro</span>
            <span>Journal d&apos;activités — Administration</span>
          </footer>
        </div>
      </main>
    </div>
  );
}