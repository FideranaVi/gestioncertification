"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Camera, Mail, User, Trophy, BookOpen, FileText,
  Pencil, X, Save, LogOut, ChevronDown,
} from "lucide-react";
import styles from "./profil.module.css";

import { obtenirApiApprenant } from "@/lib/api";
const API = obtenirApiApprenant();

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

export default function ProfilPage() {
  const router = useRouter();
  const [utilisateur, setUtilisateur] = useState(null);
  const [statistiques, setStatistiques] = useState({});
  const [formations, setFormations] = useState([]);
  const [certificatsListe, setCertificatsListe] = useState([]);
  const [chargement, setChargement] = useState(true);

  const [photoProfil, setPhotoProfil] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("photoProfil") || "";
  });

  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);
  const fileRef = useRef(null);

  // ===== MODIFIER PROFIL =====
  const [enEdition, setEnEdition] = useState(false);
  const [formulaire, setFormulaire] = useState({ nom: "", prenom: "", email: "", motDePasse: "" });
  const [sauvegarde, setSauvegarde] = useState(false);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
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
        setUtilisateur(data.utilisateur || {});
        setStatistiques(data.statistiques || {});
        setFormations(Array.isArray(data.formations) ? data.formations : []);
        setCertificatsListe(Array.isArray(data.certificats) ? data.certificats : Array.isArray(data.listeCertificats) ? data.listeCertificats : []);
        setFormulaire({
          nom: data.utilisateur?.nom || "",
          prenom: data.utilisateur?.prenom || "",
          email: data.utilisateur?.email || "",
          motDePasse: "",
        });
      } catch {
        router.replace("/connexion");
      } finally {
        setChargement(false);
      }
    };
    charger();
  }, [router]);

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
      setPhotoProfil(reader.result);
      localStorage.setItem("photoProfil", reader.result);
    };
    reader.readAsDataURL(file);
  };

  const ouvrirEdition = () => {
    setFormulaire({
      nom: utilisateur?.nom || "",
      prenom: utilisateur?.prenom || "",
      email: utilisateur?.email || "",
      motDePasse: "",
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
      motDePasse: "",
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
      if (!token) throw new Error("Non connecté");

      const corps = {
        nom: formulaire.nom.trim(),
        prenom: formulaire.prenom.trim(),
        email: formulaire.email.trim(),
      };
      if (formulaire.motDePasse.trim()) corps.motDePasse = formulaire.motDePasse.trim();

      if (!corps.nom || !corps.prenom || !corps.email) throw new Error("Nom, prénom et email sont obligatoires.");

      const routes = [`${API}/profil`, `${API}/utilisateurs/me`, `${API}/dashboard/profil`];
      let derniereErreur = null;
      let reussi = false;

      for (const url of routes) {
        try {
          const res = await fetch(url, {
            method: "PUT",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify(corps),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok) {
            const nouveau = data.utilisateur || data.data?.utilisateur || { ...utilisateur, ...corps };
            setUtilisateur((ancien) => ({ ...ancien, ...nouveau, nom: corps.nom, prenom: corps.prenom, email: corps.email }));
            reussi = true;
            break;
          }
          if (res.status === 404) { derniereErreur = new Error("Route profil non trouvée sur le backend"); continue; }
          throw new Error(data.message || data.error || "Impossible de modifier le profil.");
        } catch (err) {
          if (err.message?.includes("Route profil")) { derniereErreur = err; continue; }
          throw err;
        }
      }

      if (!reussi) throw derniereErreur || new Error("Impossible de modifier le profil. Vérifie la route backend.");

      setMessage("Profil modifié avec succès !");
      setEnEdition(false);
      setFormulaire((f) => ({ ...f, motDePasse: "" }));
    } catch (err) {
      setErreur(err.message || "Impossible de modifier le profil.");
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
    const base = inscrites.length > 0 || formations.length === 0 ? inscrites : formations;
    return base.map((f, index) => {
      const mods = modulesDe(f);
      const termines = mods.filter((m) => estTermine(m.statut) || estTermine(m.etat) || m.termine === true || m.progression === 100).length;
      const total = mods.length || Number(f.nombreModules) || Number(f.totalModules) || 0;
      const pct = total > 0 ? Math.round((termines / total) * 100) : (Number(f.progression) || 0);
      return { ...f, _key: f.numFormation ?? index, _termines: termines, _total: total, _pct: pct, _estTerminee: total > 0 ? termines >= total : pct >= 100 };
    });
  }, [formations]);

  if (chargement) {
    return (
      <main className={styles.page}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Chargement de ton profil...</p>
        </div>
      </main>
    );
  }

  const nomComplet = `${utilisateur?.nom || ""} ${utilisateur?.prenom || ""}`.trim();
  const initiale = utilisateur?.nom?.charAt(0)?.toUpperCase() || utilisateur?.prenom?.charAt(0)?.toUpperCase() || "A";
  const photoAffichee = utilisateur?.photo || utilisateur?.picture || photoProfil;
  const nbCertificats = statistiques.nombreCertificats ?? certificatsListe.length;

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
    <main className={styles.page}>
      {/* ===== BARRE EN HAUT = MÊME QUE DASHBOARD ===== */}
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <Link href="/dashboard/apprenant" className={styles.logo}>
            <span className={styles.logoIcon}>L</span>
            <span>LEARNING <strong>PRO</strong></span>
          </Link>
          <nav className={styles.topNav}>
            <Link href="/dashboard/apprenant" className={styles.topNavLink}>Tableau de bord</Link>
            <Link href="/dashboard/apprenant/formations" className={styles.topNavLink}>Mes formations</Link>
            <Link href="/dashboard/apprenant/resultats" className={styles.topNavLink}>Mes résultats</Link>
            <Link href="/dashboard/apprenant/certificats" className={styles.topNavLink}>Mes certificats</Link>
            <Link href="/dashboard/apprenant/profil" className={`${styles.topNavLink} ${styles.topNavActive}`}>Mon profil</Link>
          </nav>
          <div className={styles.topRight}>
            <div className={styles.profileWrap} ref={menuRef}>
              <button type="button" className={styles.avatarButton} onClick={() => setShowMenu((v) => !v)}>
                {photoAffichee ? <img src={photoAffichee} alt="Profil" className={styles.avatarImg} /> : <span className={styles.avatar}>{initiale}</span>}
                <ChevronDown size={16} />
              </button>
              {showMenu && (
                <div className={styles.dropdown}>
                  <div className={styles.dropdownName}>{nomComplet || "Apprenant"}</div>
                  <Link href="/dashboard/apprenant/profil" className={styles.dropdownItem} onClick={() => setShowMenu(false)}>Aller au profil</Link>
                  <Link href="/dashboard/apprenant/profil" className={styles.dropdownItem} onClick={() => setShowMenu(false)}>Paramètres</Link>
                  <Link href="/dashboard/apprenant/formations" className={styles.dropdownItem} onClick={() => setShowMenu(false)}>Aide</Link>
                  <button type="button" className={`${styles.dropdownItem} ${styles.dropdownLogout}`} onClick={deconnecter}>Se déconnecter</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className={styles.container}>
        {erreur && <div className={styles.errorNotice}>{erreur}</div>}
        {message && <div className={styles.successNotice}>{message}</div>}

        {/* ===== HEADER PROFIL — comme capture 1, sans XP / Abonnés ===== */}
        <section className={styles.card}>
          <div className={styles.header}>
            <div className={styles.photoWrap}>
              {photoAffichee ? (
                <img src={photoAffichee} alt="Profil" className={styles.photo} />
              ) : (
                <div className={styles.avatarBig}>{initiale}</div>
              )}
              <button type="button" className={styles.camera} onClick={() => fileRef.current?.click()} aria-label="Changer la photo">
                <Camera size={16} />
              </button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={changerPhoto} />
            </div>
            <h1>{nomComplet || "Apprenant"}</h1>
            <span className={styles.role}>Apprenant</span>
            <p className={styles.emailLine}>{utilisateur?.email || "-"}</p>

            <div className={styles.statsRow}>
              <div className={styles.statMini}><strong>{statistiques.nombreFormations ?? avecProgression.length}</strong><span>Formations</span></div>
              <div className={styles.statMini}><strong>{statistiques.tentativesTerminees ?? 0}</strong><span>Quiz terminés</span></div>
              <div className={styles.statMini}><strong>{nbCertificats}</strong><span>Certificats</span></div>
            </div>

            {!enEdition ? (
              <button type="button" className={styles.editBtn} onClick={ouvrirEdition}>
                <Pencil size={16} /> Modifier mon profil
              </button>
            ) : (
              <button type="button" className={styles.cancelBtn} onClick={annulerEdition}>
                <X size={16} /> Annuler la modification
              </button>
            )}
          </div>

          {/* ===== FORMULAIRE MODIFIER — ta logique, inchangée ===== */}
          {enEdition && (
            <form className={styles.form} onSubmit={sauvegarderProfil}>
              <div className={styles.fieldRow}>
                <div className={styles.field}>
                  <label>Nom</label>
                  <input type="text" value={formulaire.nom} onChange={(e) => setFormulaire((f) => ({ ...f, nom: e.target.value }))} placeholder="Ton nom" required />
                </div>
                <div className={styles.field}>
                  <label>Prénom</label>
                  <input type="text" value={formulaire.prenom} onChange={(e) => setFormulaire((f) => ({ ...f, prenom: e.target.value }))} placeholder="Ton prénom" required />
                </div>
              </div>
              <div className={styles.field}>
                <label>Email</label>
                <input type="email" value={formulaire.email} onChange={(e) => setFormulaire((f) => ({ ...f, email: e.target.value }))} placeholder="ton@email.com" required />
              </div>
              <div className={styles.field}>
                <label>Nouveau mot de passe <span className={styles.optional}>(optionnel)</span></label>
                <input type="password" value={formulaire.motDePasse} onChange={(e) => setFormulaire((f) => ({ ...f, motDePasse: e.target.value }))} placeholder="Laisse vide si tu ne veux pas changer" />
                <small className={styles.hint}>Laisse vide pour garder l&apos;ancien mot de passe.</small>
              </div>
              <div className={styles.formActions}>
                <button type="submit" className={styles.saveBtn} disabled={sauvegarde}>
                  <Save size={16} /> {sauvegarde ? "Enregistrement..." : "Enregistrer"}
                </button>
                <button type="button" className={styles.cancelBtn} onClick={annulerEdition} disabled={sauvegarde}>Annuler</button>
              </div>
            </form>
          )}
        </section>

        {/* ===== PROGRESSION DES COURS — comme capture 2 ===== */}
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2>Progression des cours</h2>
            <Link href="/dashboard/apprenant/formations">Gérer</Link>
          </div>
          {avecProgression.length === 0 ? (
            <p className={styles.vide}>Aucune formation suivie.</p>
          ) : (
            avecProgression.slice(0, 3).map((f) => (
              <Link key={f._key} href={`/dashboard/apprenant/formations?formation=${f.numFormation ?? ""}`} className={styles.courseRow}>
                <span className={styles.courseIcon}>{iconeFormation(f.titre)}</span>
                <div className={styles.courseInfo}>
                  <strong>{f.titre}</strong>
                  <small>{f._estTerminee ? "Terminé" : "En cours"} • {f._termines} sur {f._total} leçons</small>
                  <div className={styles.miniBar}><div className={styles.miniFill} style={{ width: `${f._pct}%` }} /></div>
                </div>
                <span className={styles.coursePct}>{f._pct}%</span>
                <span className={styles.coursePlay}>▷</span>
              </Link>
            ))
          )}
          <Link href="/dashboard/apprenant/formations" className={styles.outlineBtn}>Parcourir les cours</Link>
        </section>

        {/* ===== CERTIFICATS — comme capture 3 ===== */}
        <section className={styles.section}>
          <div className={styles.sectionHead}>
            <h2>Certificats</h2>
            <Link href="/dashboard/apprenant/certificats">Voir tout</Link>
          </div>
          {certificatsListe.length > 0 ? (
            <div className={styles.certGrid}>
              {certificatsListe.slice(0, 3).map((c, i) => (
                <Link key={c.idCertificat || c.numCertificat || i} href="/dashboard/apprenant/certificats" className={styles.certCard}>
                  <span className={styles.certIcon}>🏆</span>
                  <strong>{nomCertificat(c)}</strong>
                  {dateCertificat(c) && <small>{new Date(dateCertificat(c)).toLocaleDateString("fr-FR")}</small>}
                </Link>
              ))}
            </div>
          ) : (
            <div className={styles.vide}>
              <p>{nbCertificats > 0 ? `${nbCertificats} certificat(s) validé(s).` : "Aucun certificat pour le moment."}</p>
              <Link href="/dashboard/apprenant/certificats" className={styles.outlineBtn}>Voir mes certificats</Link>
            </div>
          )}
        </section>

        {/* ===== INFOS — que ce qui existe dans ton code ===== */}
        <section className={styles.section}>
          <div className={styles.sectionHead}><h2>Informations</h2></div>
          <div className={styles.infos}>
            <div className={styles.row}><span className={styles.rowIcon}><User size={20} /></span><div><small>Nom</small><strong>{utilisateur?.nom || "-"}</strong></div></div>
            <div className={styles.row}><span className={styles.rowIcon}><User size={20} /></span><div><small>Prénom</small><strong>{utilisateur?.prenom || "-"}</strong></div></div>
            <div className={styles.row}><span className={styles.rowIcon}><Mail size={20} /></span><div><small>Email</small><strong>{utilisateur?.email || "-"}</strong></div></div>
            <div className={styles.row}><span className={styles.rowIcon}><BookOpen size={20} /></span><div><small>Formations</small><strong>{statistiques.nombreFormations ?? avecProgression.length}</strong></div></div>
            <div className={styles.row}><span className={styles.rowIcon}><FileText size={20} /></span><div><small>Quiz terminés</small><strong>{statistiques.tentativesTerminees ?? 0}</strong></div></div>
            <div className={styles.row}><span className={styles.rowIcon}><Trophy size={20} /></span><div><small>Certificats</small><strong>{nbCertificats}</strong></div></div>
          </div>
        </section>

        <div className={styles.bottomActions}>
          <button type="button" className={styles.logoutBtn} onClick={deconnecter}>
            <LogOut size={16} /> Se déconnecter
          </button>
        </div>
      </div>
    </main>
  );
}