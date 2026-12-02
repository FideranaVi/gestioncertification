"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft, UserPlus, Eye, EyeOff, ShieldCheck,
  LayoutDashboard, Users, BookOpen, User, LogOut,
  GraduationCap, Menu, X, Plus, ChevronRight,
} from "lucide-react";
import styles from "./ajouter.module.css";

import { obtenirApiAdmin } from "@/lib/api";
const API = obtenirApiAdmin();

function getToken() {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem("token") ||
    sessionStorage.getItem("token") ||
    ""
  );
}

async function lireReponse(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { message: text || "Réponse invalide du serveur." };
  }
}

export default function AjouterUtilisateurPage() {
  const router = useRouter();
  const [menuMobile, setMenuMobile] = useState(false);

  const [formulaire, setFormulaire] = useState({
    nom: "",
    prenom: "",
    email: "",
    role: "apprenant",
    pwd: "",
  });

  const [confirmation, setConfirmation] = useState("");
  const [afficherPwd, setAfficherPwd] = useState(false);
  const [afficherConfirmation, setAfficherConfirmation] = useState(false);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");

  function modifierChamp(e) {
    setFormulaire((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  }

  async function ajouterUtilisateur(e) {
    e.preventDefault();
    setErreur("");

    if (!formulaire.nom.trim() || !formulaire.prenom.trim() || !formulaire.email.trim()) {
      setErreur("Nom, prénom et email sont obligatoires.");
      return;
    }

    if (formulaire.pwd.length < 8) {
      setErreur("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    if (formulaire.pwd !== confirmation) {
      setErreur("Les deux mots de passe ne correspondent pas.");
      return;
    }

    try {
      setEnregistrement(true);

      const token = getToken();
      if (!token) {
        throw new Error("Session expirée. Veuillez vous reconnecter.");
      }

      const response = await fetch(`${API}/utilisateurs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nom: formulaire.nom.trim(),
          prenom: formulaire.prenom.trim(),
          email: formulaire.email.trim(),
          role: formulaire.role,
          pwd: formulaire.pwd,
        }),
      });

      const data = await lireReponse(response);

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status} : ${data.message || data.erreur || "Impossible de créer cet utilisateur."}`
        );
      }

      router.push("/dashboard/admin/utilisateurs");
      router.refresh();
    } catch (error) {
      setErreur(error.message || "Une erreur est survenue.");
    } finally {
      setEnregistrement(false);
    }
  }

  function deconnexion() {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");
    localStorage.removeItem("utilisateur");
    localStorage.removeItem("user");
    router.push("/connexion");
  }

  return (
    <div className={styles.layout}>
      {menuMobile && <div className={styles.overlay} onClick={() => setMenuMobile(false)} />}

      {/* ===== SIDEBAR ===== */}
      <aside className={`${styles.sidebar} ${menuMobile ? styles.sidebarOpen : ""}`}>
        <div className={styles.logo}>
          <div className={styles.logoIcon}><GraduationCap size={22} /></div>
          <div className={styles.logoText}><strong>Learning Pro</strong><span>Administration</span></div>
          <button className={styles.closeSidebar} onClick={() => setMenuMobile(false)} aria-label="Fermer"><X size={18} /></button>
        </div>

        <p className={styles.menuLabel}>MENU</p>
        <nav className={styles.navigation}>
          <Link href="/dashboard/admin" className={styles.navLink}><LayoutDashboard size={19} /><span>Tableau de bord</span></Link>
          <Link href="/dashboard/admin/utilisateurs" className={styles.navLink}><Users size={19} /><span>Utilisateurs</span></Link>
          <Link href="/dashboard/admin/formations" className={styles.navLink}><BookOpen size={19} /><span>Formations</span></Link>
          <Link href="/dashboard/admin/utilisateurs/ajouter" className={`${styles.navLink} ${styles.active}`}><Plus size={19} /><span>Ajouter un utilisateur</span></Link>
          <Link href="/dashboard/admin/profil" className={styles.navLink}><User size={19} /><span>Mon profil</span></Link>
        </nav>

        <div className={styles.sidebarBottom}>
          <div className={styles.adminMini}>
            <div className={styles.adminAvatar}><ShieldCheck size={18} /></div>
            <div><strong>Administrateur</strong><span>Gestion plateforme</span></div>
          </div>
          <button className={styles.logoutButton} onClick={deconnexion}><LogOut size={18} /><span>Déconnexion</span></button>
        </div>
      </aside>

      {/* ===== MAIN ===== */}
      <div className={styles.main}>
        <header className={styles.topBar}>
          <button className={styles.menuBtn} onClick={() => setMenuMobile(true)} aria-label="Ouvrir le menu"><Menu size={20} /></button>
          <div className={styles.topBarTitle}>
            <span>Administration / Utilisateurs / Ajouter</span>
            <h1>Ajouter un utilisateur</h1>
          </div>
          <Link href="/dashboard/admin/utilisateurs" className={styles.backButton}>
            <ArrowLeft size={17} /> Retour à la liste
          </Link>
        </header>

        <main className={styles.content}>
          <p className={styles.subtitle}>Créez un nouveau compte sur la plateforme Learning Pro.</p>

          <section className={styles.formCard}>
            <div className={styles.formHeader}>
              <div className={styles.formIcon}><UserPlus size={20} /></div>
              <div>
                <h2>Informations du compte</h2>
                <p>Remplissez les informations du nouvel utilisateur.</p>
              </div>
            </div>

            {erreur && <div className={styles.error}>{erreur}</div>}

            <form onSubmit={ajouterUtilisateur}>
              <div className={styles.grid}>
                <div className={styles.field}>
                  <label htmlFor="nom">Nom *</label>
                  <input id="nom" name="nom" value={formulaire.nom} onChange={modifierChamp} placeholder="Entrez le nom" required />
                </div>

                <div className={styles.field}>
                  <label htmlFor="prenom">Prénom *</label>
                  <input id="prenom" name="prenom" value={formulaire.prenom} onChange={modifierChamp} placeholder="Entrez le prénom" required />
                </div>

                <div className={styles.field}>
                  <label htmlFor="email">Adresse email *</label>
                  <input id="email" name="email" type="email" value={formulaire.email} onChange={modifierChamp} placeholder="exemple@email.com" required />
                </div>

                <div className={styles.field}>
                  <label htmlFor="role">Rôle *</label>
                  <select id="role" name="role" value={formulaire.role} onChange={modifierChamp} required>
                    <option value="apprenant">Apprenant</option>
                    <option value="formateur">Formateur</option>
                    <option value="admin">Administrateur</option>
                  </select>
                  <small>Le rôle détermine les autorisations du compte.</small>
                </div>

                <div className={styles.field}>
                  <label htmlFor="pwd">Mot de passe *</label>
                  <div className={styles.passwordField}>
                    <input id="pwd" name="pwd" type={afficherPwd ? "text" : "password"} value={formulaire.pwd} onChange={modifierChamp} placeholder="Minimum 8 caractères" minLength={8} autoComplete="new-password" required />
                    <button type="button" onClick={() => setAfficherPwd((v) => !v)}>
                      {afficherPwd ? <EyeOff size={17} /> : <Eye size={17} />}
                      {afficherPwd ? "Masquer" : "Afficher"}
                    </button>
                  </div>
                </div>

                <div className={styles.field}>
                  <label htmlFor="confirmation">Confirmer le mot de passe *</label>
                  <div className={styles.passwordField}>
                    <input id="confirmation" type={afficherConfirmation ? "text" : "password"} value={confirmation} onChange={(e) => setConfirmation(e.target.value)} placeholder="Répétez le mot de passe" autoComplete="new-password" required />
                    <button type="button" onClick={() => setAfficherConfirmation((v) => !v)}>
                      {afficherConfirmation ? <EyeOff size={17} /> : <Eye size={17} />}
                      {afficherConfirmation ? "Masquer" : "Afficher"}
                    </button>
                  </div>
                </div>
              </div>

              <div className={styles.formActions}>
                <Link href="/dashboard/admin/utilisateurs" className={styles.cancelButton}>Annuler</Link>
                <button type="submit" className={styles.submitButton} disabled={enregistrement}>
                  <ShieldCheck size={17} />
                  {enregistrement ? "Création en cours..." : "Créer l'utilisateur"}
                </button>
              </div>
            </form>
          </section>

          <footer className={styles.footer}><span>© 2026 Learning Pro</span><Link href="/dashboard/admin/utilisateurs">Retour à la liste <ChevronRight size={14} /></Link></footer>
        </main>
      </div>
    </div>
  );
}