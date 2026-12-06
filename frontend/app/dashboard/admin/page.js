"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  Bell,
  UserCheck,
  Sparkles,
  Clock,
  Trash2,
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

function extraireListe(data, cle) {
  if (Array.isArray(data)) return data;
  for (const key of [cle, "utilisateurs", "formations", "data"]) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  return [];
}

function formatDate(date) {
  if (!date) return "—";
  const valeur = new Date(date);
  if (Number.isNaN(valeur.getTime()) || valeur.getTime() === 0) return "—";
  return valeur.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateHeure(date) {
  if (!date) return "";
  const v = new Date(date);
  if (Number.isNaN(v.getTime())) return "";
  const auj = new Date();
  const memeJour = v.toDateString() === auj.toDateString();
  const hier = new Date(auj);
  hier.setDate(auj.getDate() - 1);
  if (memeJour) return `Aujourd'hui, ${v.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
  if (v.toDateString() === hier.toDateString()) return `Hier, ${v.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`;
  return v.toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "numeric" }) + " à " + v.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

function estActif(item) {
  return item.actif !== false && item.statut !== "inactif" && item.etat !== "desactive";
}

function initialesDe(nomComplet) {
  if (!nomComplet) return "A";
  return nomComplet.split(" ").filter(Boolean).slice(0, 2).map((mot) => mot.charAt(0).toUpperCase()).join("");
}

function nomCompletDe(u) {
  return u.nomComplet || [u.nom, u.prenom].filter(Boolean).join(" ") || u.nom || u.email || "Utilisateur";
}

function idDe(u) {
  return u.idUtilisateur || u.id || u._id;
}

function roleDe(u) {
  return (u.role || "").toLowerCase();
}

function classeRole(role) {
  if (role === "admin") return styles.badgeGray;
  if (role === "formateur") return styles.badgeBlue;
  return styles.badgeLight;
}

function idFormation(f) {
  return f.numFormation ?? f.idFormation ?? f.id ?? f._id;
}

function titreFormation(f) {
  return f.titre || f.nom || `Formation #${idFormation(f)}`;
}

function nomFormateurFormation(f) {
  const form = f.formateur || f.Formateur || f.utilisateur || f.auteur || {};
  const nom = [form.nom, form.prenom].filter(Boolean).join(" ") || form.nomComplet || f.nomFormateur || f.nomCompletFormateur || "";
  return nom || "Un formateur";
}

function formaterBadgeNotifications(nombre) {
  if (nombre <= 0) return "";
  if (nombre > 15) return "15+";
  return String(nombre);
}

function lireListeLocale(cle) {
  try {
    return JSON.parse(localStorage.getItem(cle) || "[]");
  } catch {
    return [];
  }
}

const CLE_HISTORIQUE = "adminNotificationsHistorique";

export default function AdminDashboard() {
  const router = useRouter();
  const [utilisateurs, setUtilisateurs] = useState([]);
  const [formations, setFormations] = useState([]);
  const [stats, setStats] = useState(null);
  const [admin] = useState(() => construireProfilAdminInitial());
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [recherche, setRecherche] = useState("");
  const [filtre, setFiltre] = useState("tous");
  const [menuMobile, setMenuMobile] = useState(false);
  const [menuProfil, setMenuProfil] = useState(false);
  const [afficherTout, setAfficherTout] = useState(false);
  const [utilisateurVoir, setUtilisateurVoir] = useState(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [filtreNotif, setFiltreNotif] = useState("toutes");
  // HISTORIQUE : chargé depuis localStorage, donc il survit au retour sur le dashboard
  const [notifications, setNotifications] = useState(() => {
    if (typeof window === "undefined") return [];
    return lireListeLocale(CLE_HISTORIQUE);
  });
  const [notificationsVues, setNotificationsVues] = useState(() => {
    if (typeof window === "undefined") return [];
    return lireListeLocale("notificationsVuesAdmin");
  });
  const notifRef = useRef(null);
  const connusRef = useRef({ formations: null, utilisateurs: null });

  function charger() {
    const token = getToken();
    setChargement(true);
    Promise.resolve()
      .then(() =>
        Promise.all([
          requete(`${API}/utilisateurs`, token),
          requete(`${API}/statistiques`, token).catch(() => null),
          requete(`${API}/formations`, token).catch(() => []),
        ])
      )
      .then(([dataUsers, dataStats, dataFormations]) => {
        setUtilisateurs(extraireListe(dataUsers, "utilisateurs"));
        setStats(dataStats);
        setFormations(extraireListe(dataFormations, "formations"));
        setErreur("");
      })
      .catch((err) => {
        setUtilisateurs([]);
        setErreur(err.message);
      })
      .finally(() => setChargement(false));
  }

  function detecterNouveautes(nouvellesFormations, nouveauxUtilisateurs) {
    const connusFormations = lireListeLocale("adminConnusFormations");
    const connusUtilisateurs = lireListeLocale("adminConnusUtilisateurs");
    const premierChargement = connusRef.current.formations === null && connusFormations.length === 0 && connusUtilisateurs.length === 0;
    const idsFormations = nouvellesFormations.map((f) => String(idFormation(f)));
    const idsUtilisateurs = nouveauxUtilisateurs.map((u) => String(idDe(u)));
    if (premierChargement) {
      connusRef.current = { formations: idsFormations, utilisateurs: idsUtilisateurs };
      localStorage.setItem("adminConnusFormations", JSON.stringify(idsFormations));
      localStorage.setItem("adminConnusUtilisateurs", JSON.stringify(idsUtilisateurs));
      return;
    }
    const maintenant = new Date().toISOString();
    const nouvelles = [];
    nouvellesFormations.forEach((f) => {
      if (!connusFormations.includes(String(idFormation(f)))) {
        nouvelles.push({
          id: `formation-${idFormation(f)}`,
          type: "formation",
          titre: `${nomFormateurFormation(f)} a créé une formation`,
          texte: `"${titreFormation(f)}" — nouvelle formation à superviser.`,
          lien: "/dashboard/admin/formations",
          lienTexte: "Voir les formations →",
          date: maintenant,
        });
      }
    });
    nouveauxUtilisateurs.forEach((u) => {
      if (!connusUtilisateurs.includes(String(idDe(u)))) {
        const role = roleDe(u);
        nouvelles.push({
          id: `utilisateur-${idDe(u)}`,
          type: role === "formateur" ? "formateur" : role === "apprenant" ? "apprenant" : "utilisateur",
          titre:
            role === "formateur"
              ? `Nouveau formateur : ${nomCompletDe(u)}`
              : role === "apprenant"
                ? `Nouvel apprenant inscrit : ${nomCompletDe(u)}`
                : `Nouvel utilisateur inscrit : ${nomCompletDe(u)}`,
          texte: role === "formateur" ? "Un formateur vient de s'inscrire / a été créé." : "Nouvelle inscription sur la plateforme.",
          lien: "/dashboard/admin/utilisateurs",
          lienTexte: "Voir les utilisateurs →",
          date: maintenant,
        });
      }
    });
    if (nouvelles.length > 0) {
      setNotifications((prev) => {
        const existants = new Set(prev.map((n) => n.id));
        const aAjouter = nouvelles.filter((n) => !existants.has(n.id));
        const fusion = [...aAjouter, ...prev].slice(0, 100);
        try { localStorage.setItem(CLE_HISTORIQUE, JSON.stringify(fusion)); } catch {}
        return fusion;
      });
    }
    connusRef.current = { formations: idsFormations, utilisateurs: idsUtilisateurs };
    localStorage.setItem("adminConnusFormations", JSON.stringify(idsFormations));
    localStorage.setItem("adminConnusUtilisateurs", JSON.stringify(idsUtilisateurs));
  }

  useEffect(() => {
    const token = getToken();
    let annule = false;
    const chargerTout = () =>
      Promise.all([
        requete(`${API}/utilisateurs`, token),
        requete(`${API}/statistiques`, token).catch(() => null),
        requete(`${API}/formations`, token).catch(() => []),
      ])
        .then(([dataUsers, dataStats, dataFormations]) => {
          if (annule) return;
          const listeUsers = extraireListe(dataUsers, "utilisateurs");
          const listeFormations = extraireListe(dataFormations, "formations");
          setUtilisateurs(listeUsers);
          setStats(dataStats);
          setFormations(listeFormations);
          setErreur("");
          detecterNouveautes(listeFormations, listeUsers);
        })
        .catch((err) => {
          if (!annule) {
            setUtilisateurs([]);
            setErreur(err.message);
          }
        })
        .finally(() => {
          if (!annule) setChargement(false);
        });
    chargerTout();
    const intervalle = setInterval(chargerTout, 5000);
    return () => {
      annule = true;
      clearInterval(intervalle);
    };
  }, []);

  useEffect(() => {
    if (!showNotifications) return;
    const fermer = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifications(false);
    };
    document.addEventListener("mousedown", fermer);
    return () => document.removeEventListener("mousedown", fermer);
  }, [showNotifications]);

  const notificationsNonVues = notifications.filter((n) => !notificationsVues.includes(n.id));
  const badgeNotifications = formaterBadgeNotifications(notificationsNonVues.length);
  const notificationsAffichees = filtreNotif === "nonLues" ? notificationsNonVues : notifications;

  // FIX : fusion, jamais écrasé avec [] — si aucune notif chargée, on ne touche à rien
  function marquerNotificationsVues() {
    if (notifications.length === 0) return;
    setNotificationsVues((prev) => {
      const fusion = Array.from(new Set([...prev, ...notifications.map((n) => n.id)]));
      try { localStorage.setItem("notificationsVuesAdmin", JSON.stringify(fusion)); } catch {}
      return fusion;
    });
  }

  function basculerNotifications() {
    if (!showNotifications) {
      setShowNotifications(true);
      setFiltreNotif("toutes");
      marquerNotificationsVues();
    } else {
      setShowNotifications(false);
    }
  }

  function effacerHistorique() {
    if (!confirm("Effacer tout l'historique des notifications ?")) return;
    setNotifications([]);
    setNotificationsVues([]);
    try {
      localStorage.removeItem(CLE_HISTORIQUE);
      localStorage.removeItem("notificationsVuesAdmin");
    } catch {}
  }

  async function basculerUtilisateur(u) {
    const token = getToken();
    const id = idDe(u);
    const nouvelEtat = !estActif(u);
    if (!confirm(`${nouvelEtat ? "Activer" : "Désactiver"} l'utilisateur "${nomCompletDe(u)}" ?`)) return;
    try {
      await requete(`${API}/utilisateurs/${id}/statut`, token, {
        method: "PATCH",
        body: JSON.stringify({ actif: nouvelEtat }),
      });
      setUtilisateurs((prev) => prev.map((x) => (idDe(x) === id ? { ...x, actif: nouvelEtat } : x)));
      if (utilisateurVoir && idDe(utilisateurVoir) === id) {
        setUtilisateurVoir((prev) => ({ ...prev, actif: nouvelEtat }));
      }
    } catch (err) {
      alert(err.message);
    }
  }

  function deconnexion() {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    router.push("/connexion");
  }

  const totalUtilisateurs = stats?.totalUtilisateurs ?? utilisateurs.length;
  const totalFormateurs = stats?.totalFormateurs ?? utilisateurs.filter((u) => roleDe(u) === "formateur").length;
  const totalApprenants = stats?.totalApprenants ?? utilisateurs.filter((u) => roleDe(u) === "apprenant").length;
  const totalFormations = stats?.totalFormations ?? formations.length;
  const totalModules = stats?.totalModules ?? 0;
  const totalActifs = stats?.totalActifs ?? utilisateurs.filter(estActif).length;

  const utilisateursFiltres = useMemo(() => {
    return [...utilisateurs]
      .filter((u) => {
        const texte = `${nomCompletDe(u)} ${u.email || ""} ${u.role || ""}`.toLowerCase();
        const okRecherche = texte.includes(recherche.toLowerCase());
        const actif = estActif(u);
        const okFiltre =
          filtre === "tous" ||
          (filtre === "actif" && actif) ||
          (filtre === "inactif" && !actif) ||
          (filtre === "formateur" && roleDe(u) === "formateur") ||
          (filtre === "apprenant" && roleDe(u) === "apprenant") ||
          (filtre === "admin" && roleDe(u) === "admin");
        return okRecherche && okFiltre;
      })
      .sort((a, b) => {
        const dateA = new Date(a.dateCreation || a.createdAt || 0);
        const dateB = new Date(b.dateCreation || b.createdAt || 0);
        if (dateB - dateA !== 0) return dateB - dateA;
        return (idDe(b) || 0) - (idDe(a) || 0);
      });
  }, [utilisateurs, recherche, filtre]);

  const utilisateursAffiches = afficherTout ? utilisateursFiltres : utilisateursFiltres.slice(0, 5);

  return (
    <div className={styles.dashboard}>
      <div ref={notifRef} style={{ position: "fixed", top: "12px", right: "12px", zIndex: 9999 }}>
        <button
          type="button"
          onClick={basculerNotifications}
          aria-label="Notifications"
          title="Notifications"
          style={{
            position: "relative",
            width: "44px",
            height: "44px",
            borderRadius: "50%",
            border: "2px solid #fff",
            cursor: "pointer",
            background: showNotifications ? "#1877f2" : "#e4e6eb",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 2px 10px rgba(0,0,0,0.25)",
          }}
        >
          <Bell size={22} color={showNotifications ? "#fff" : "#111"} strokeWidth={2.2} />
          {badgeNotifications && (
            <span
              style={{
                position: "absolute",
                top: "-6px",
                right: "-6px",
                background: "#e11d48",
                color: "#fff",
                borderRadius: "999px",
                minWidth: "22px",
                height: "22px",
                padding: "0 5px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "12px",
                fontWeight: "800",
                border: "2px solid #fff",
              }}
            >
              {badgeNotifications}
            </span>
          )}
        </button>
        {showNotifications && (
          <div
            style={{
              position: "fixed",
              top: "64px",
              right: "12px",
              width: "380px",
              maxWidth: "calc(100vw - 24px)",
              maxHeight: "520px",
              overflowY: "auto",
              background: "#fff",
              borderRadius: "12px",
              boxShadow: "0 8px 30px rgba(0,0,0,0.25)",
              zIndex: 9999,
              padding: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <strong style={{ fontSize: "18px", color: "#111" }}>Notifications</strong>
              <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                {notifications.length > 0 && (
                  <button type="button" onClick={effacerHistorique} title="Effacer l'historique" style={{ border: "none", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center" }}>
                    <Trash2 size={16} color="#65676b" />
                  </button>
                )}
                <button type="button" onClick={() => setShowNotifications(false)} style={{ border: "none", background: "transparent", cursor: "pointer" }}>
                  <X size={18} color="#111" />
                </button>
              </div>
            </div>

            {/* ONGLETS HISTORIQUE - comme Facebook */}
            <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
              <button
                type="button"
                onClick={() => setFiltreNotif("toutes")}
                style={{
                  border: "none", cursor: "pointer", borderRadius: "999px", padding: "6px 12px", fontSize: "13px", fontWeight: "600",
                  background: filtreNotif === "toutes" ? "#e7f3ff" : "#f0f2f5", color: filtreNotif === "toutes" ? "#1877f2" : "#111",
                }}
              >
                Toutes ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltreNotif("nonLues")}
                style={{
                  border: "none", cursor: "pointer", borderRadius: "999px", padding: "6px 12px", fontSize: "13px", fontWeight: "600",
                  background: filtreNotif === "nonLues" ? "#e7f3ff" : "#f0f2f5", color: filtreNotif === "nonLues" ? "#1877f2" : "#111",
                }}
              >
                Non lues ({notificationsNonVues.length})
              </button>
            </div>

            {notificationsAffichees.length === 0 ? (
              <p style={{ color: "#65676b", fontSize: "14px" }}>
                {filtreNotif === "nonLues" ? "Aucune notification non lue. Tout est lu." : "Aucune notification pour le moment. L'historique s'affichera ici."}
              </p>
            ) : (
              notificationsAffichees.map((n) => (
                <Link
                  key={n.id}
                  href={n.lien}
                  onClick={() => setShowNotifications(false)}
                  style={{
                    display: "flex",
                    gap: "10px",
                    textDecoration: "none",
                    color: "#111",
                    padding: "10px 8px",
                    borderRadius: "8px",
                    background: notificationsVues.includes(n.id) ? "#fff" : "#f0f2f5",
                  }}
                >
                  <span
                    style={{
                      width: "36px",
                      height: "36px",
                      minWidth: "36px",
                      borderRadius: "50%",
                      background: n.type === "formation" ? "#dbeafe" : n.type === "formateur" ? "#fef3c7" : "#dcfce7",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {n.type === "formation" ? (
                      <BookOpen size={18} color="#1877f2" />
                    ) : n.type === "formateur" ? (
                      <GraduationCap size={18} color="#d97706" />
                    ) : n.type === "apprenant" ? (
                      <UserCheck size={18} color="#16a34a" />
                    ) : (
                      <Sparkles size={18} color="#16a34a" />
                    )}
                  </span>
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: "block", fontWeight: "600", fontSize: "14px" }}>{n.titre}</span>
                    <span style={{ display: "block", fontSize: "13px", color: "#65676b" }}>{n.texte}</span>
                    {n.date && (
                      <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "#8a8d91", marginTop: "4px" }}>
                        <Clock size={12} /> {formatDateHeure(n.date)}
                      </span>
                    )}
                    <span style={{ display: "block", fontSize: "13px", color: "#1877f2", marginTop: "4px" }}>{n.lienTexte}</span>
                  </span>
                  {!notificationsVues.includes(n.id) && (
                    <span style={{ width: "8px", height: "8px", minWidth: "8px", borderRadius: "50%", background: "#1877f2", marginTop: "6px" }} />
                  )}
                </Link>
              ))
            )}
          </div>
        )}
      </div>

      {menuMobile && <div className={styles.overlay} onClick={() => setMenuMobile(false)} />}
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
            <button className={styles.refreshButton} title="Actualiser" onClick={charger} disabled={chargement}>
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
                      <span>
                        <Mail size={12} /> {admin.email || "Email indisponible"}
                      </span>
                      <span>
                        <ShieldCheck size={12} /> Administrateur
                      </span>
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
          <div className={styles.pageHead}>
            <div>
              <span className={styles.eyebrow}>Supervision uniquement</span>
              <h2>Vue d&apos;ensemble</h2>
              <p>L&apos;admin supervise la plateforme. Il ne gère ni les certificats, ni les quiz. Il active / désactive utilisateurs et formations.</p>
            </div>
            <Link href="/dashboard/admin/utilisateurs/ajouter" className={styles.backButton}>
              + Créer un formateur
            </Link>
          </div>

          {erreur && <div className={styles.errorMessage}>{erreur}</div>}

          <div className={styles.stats}>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <Users size={22} />
              </div>
              <div>
                <span>Utilisateurs</span>
                <strong>{chargement ? "..." : totalUtilisateurs}</strong>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <GraduationCap size={22} />
              </div>
              <div>
                <span>Formateurs</span>
                <strong>{chargement ? "..." : totalFormateurs}</strong>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <User size={22} />
              </div>
              <div>
                <span>Apprenants</span>
                <strong>{chargement ? "..." : totalApprenants}</strong>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <BookOpen size={22} />
              </div>
              <div>
                <span>Formations</span>
                <strong>{chargement ? "..." : totalFormations}</strong>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <Layers size={22} />
              </div>
              <div>
                <span>Modules</span>
                <strong>{chargement ? "..." : totalModules}</strong>
              </div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statIcon}>
                <ShieldCheck size={22} />
              </div>
              <div>
                <span>Utilisateurs actifs</span>
                <strong>{chargement ? "..." : totalActifs}</strong>
              </div>
            </div>
          </div>

          <div className={styles.listBox}>
            <div className={styles.listHead}>
              <div>
                <h3>Utilisateurs récents</h3>
                <p>{afficherTout ? `${utilisateursFiltres.length} utilisateur(s)` : "Les 5 derniers inscrits"}</p>
              </div>
              <span className={styles.count}>{utilisateurs.length} au total</span>
            </div>

            <div className={styles.filters}>
              <div className={styles.searchBox}>
                <Search size={18} />
                <input type="text" placeholder="Rechercher un nom, un email, un rôle..." value={recherche} onChange={(e) => setRecherche(e.target.value)} />
              </div>
              <select value={filtre} onChange={(e) => setFiltre(e.target.value)}>
                <option value="tous">Tous</option>
                <option value="actif">Actifs</option>
                <option value="inactif">Inactifs</option>
                <option value="formateur">Formateurs</option>
                <option value="apprenant">Apprenants</option>
                <option value="admin">Admins</option>
              </select>
              <button className={styles.refreshButton2} onClick={charger}>
                <RefreshCw size={16} /> Actualiser
              </button>
            </div>

            {chargement ? (
              <div className={styles.emptyState}>
                <p>Chargement des utilisateurs...</p>
              </div>
            ) : utilisateursFiltres.length === 0 ? (
              <div className={styles.emptyState}>
                <Users size={28} />
                <p>Aucun utilisateur trouvé.</p>
              </div>
            ) : (
              <>
                <div className={styles.userList}>
                  {utilisateursAffiches.map((u) => {
                    const actif = estActif(u);
                    const role = roleDe(u) || "apprenant";
                    return (
                      <div className={styles.userRow} key={idDe(u)}>
                        <div className={styles.userMain}>
                          <div className={styles.userAvatar}>{initialesDe(nomCompletDe(u))}</div>
                          <div className={styles.userInfos}>
                            <strong>{nomCompletDe(u)}</strong>
                            <span>{u.email || "Email indisponible"}</span>
                            <span className={styles.userMeta}>Inscrit le {formatDate(u.dateCreation || u.createdAt)}</span>
                          </div>
                        </div>
                        <div className={styles.userActions}>
                          <span className={`${styles.badge} ${classeRole(role)}`}>{role === "admin" ? "Admin" : role === "formateur" ? "Formateur" : "Apprenant"}</span>
                          <span className={`${styles.badge} ${actif ? styles.badgeBlue : styles.badgeGray}`}>{actif ? "Actif" : "Inactif"}</span>
                          <button type="button" onClick={() => basculerUtilisateur(u)} className={styles.toggleButton}>
                            <Power size={14} /> {actif ? "Désactiver" : "Activer"}
                          </button>
                          <button type="button" onClick={() => setUtilisateurVoir(u)} className={styles.detailLink}>
                            <Eye size={14} /> Voir
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
                {utilisateursFiltres.length > 5 && (
                  <div className={styles.voirToutWrap}>
                    <button type="button" className={styles.voirToutBtn} onClick={() => setAfficherTout((v) => !v)}>
                      {afficherTout ? "Voir moins — 5 derniers" : `Voir tout (${utilisateursFiltres.length})`}
                    </button>
                    <span className={styles.voirToutInfo}>{afficherTout ? "Tous les utilisateurs affichés" : `Affichage de ${utilisateursAffiches.length} sur ${utilisateursFiltres.length}`}</span>
                  </div>
                )}
              </>
            )}
          </div>

          <div className={styles.quickLinks}>
            <Link href="/dashboard/admin/utilisateurs" className={styles.quickCard}>
              <Users size={20} />
              <div>
                <strong>Gestion utilisateurs</strong>
                <span>Liste complète, Activer / Désactiver</span>
              </div>
              <ArrowRight size={16} />
            </Link>
            <Link href="/dashboard/admin/formations" className={styles.quickCard}>
              <BookOpen size={20} />
              <div>
                <strong>Gestion formations</strong>
                <span>Liste formations, Activer / Désactiver</span>
              </div>
              <ArrowRight size={16} />
            </Link>
          </div>

          <footer className={styles.footer}>
            <span>© 2026 Learning Pro</span>
            <span>Administration de la plateforme</span>
          </footer>
        </div>
      </main>

      {utilisateurVoir && (
        <div className={styles.modalOverlay} onClick={() => setUtilisateurVoir(null)}>
          <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <div className={styles.modalAvatar}>{initialesDe(nomCompletDe(utilisateurVoir))}</div>
              <div>
                <h3>{nomCompletDe(utilisateurVoir)}</h3>
                <p>Utilisateur n° {idDe(utilisateurVoir) || "—"}</p>
              </div>
              <button className={styles.modalClose} onClick={() => setUtilisateurVoir(null)}>
                <X size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <div className={styles.modalBadges}>
                <span className={`${styles.badge} ${classeRole(roleDe(utilisateurVoir))}`}>
                  {roleDe(utilisateurVoir) === "admin" ? "Admin" : roleDe(utilisateurVoir) === "formateur" ? "Formateur" : "Apprenant"}
                </span>
                <span className={`${styles.badge} ${estActif(utilisateurVoir) ? styles.badgeBlue : styles.badgeGray}`}>{estActif(utilisateurVoir) ? "Actif" : "Inactif"}</span>
              </div>
              <div className={styles.detailBox}>
                <Mail size={16} />
                <div>
                  <span>Email</span>
                  <strong>{utilisateurVoir.email || "—"}</strong>
                </div>
              </div>
              <div className={styles.detailGrid}>
                <div className={styles.detailBox}>
                  <User size={16} />
                  <div>
                    <span>Nom</span>
                    <strong>{utilisateurVoir.nom || "—"}</strong>
                  </div>
                </div>
                <div className={styles.detailBox}>
                  <User size={16} />
                  <div>
                    <span>Prénom</span>
                    <strong>{utilisateurVoir.prenom || "—"}</strong>
                  </div>
                </div>
                <div className={styles.detailBox}>
                  <Calendar size={16} />
                  <div>
                    <span>Inscrit le</span>
                    <strong>{formatDate(utilisateurVoir.dateCreation || utilisateurVoir.createdAt)}</strong>
                  </div>
                </div>
                <div className={styles.detailBox}>
                  <ShieldCheck size={16} />
                  <div>
                    <span>Rôle</span>
                    <strong>{roleDe(utilisateurVoir) || "—"}</strong>
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.modalActions}>
              <button type="button" className={styles.modalCancel} onClick={() => setUtilisateurVoir(null)}>
                Fermer
              </button>
              <button type="button" className={styles.toggleButton} onClick={() => basculerUtilisateur(utilisateurVoir)}>
                <Power size={14} /> {estActif(utilisateurVoir) ? "Désactiver" : "Activer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}