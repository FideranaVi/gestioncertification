"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard, Users, BookOpen, User, LogOut,
  GraduationCap, Menu, X, Plus, ChevronRight,
  ShieldCheck, ArrowLeft, Pencil,
} from "lucide-react";
import styles from "./modifier.module.css";

import { obtenirApiAdmin } from "@/lib/api";
const API = obtenirApiAdmin();

function getToken() {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("token") || sessionStorage.getItem("token") || "";
}

async function lireReponse(response) {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return { message: text || "Réponse invalide du serveur." };
  }
}

function ModifierFormulaire() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [menuMobile, setMenuMobile] = useState(false);

  const [form, setForm] = useState({
    nom: "",
    prenom: "",
    email: "",
    role: "",
    pwd: "",
  });

  // Erreur id manquant gérée ici, PAS dans le useEffect
  const [chargement, setChargement] = useState(() => !!id);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState(() => (id ? "" : "Identifiant utilisateur manquant."));
  const [succes, setSucces] = useState("");

  // Aucun setState synchrone dans l'effect, tout est dans .then / .catch / .finally
  useEffect(() => {
    if (!id) return;

    let annule = false;

    Promise.resolve()
      .then(() => {
        const token = getToken();
        if (!token) throw new Error("Session expirée. Veuillez vous reconnecter.");
        return fetch(`${API}/utilisateurs/${encodeURIComponent(id)}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
      })
      .then((response) =>
        lireReponse(response).then((data) => ({ response, data }))
      )
      .then(({ response, data }) => {
        if (annule) return;
        if (!response.ok) {
          throw new Error(
            `HTTP ${response.status} : ${data.message || "Impossible de récupérer cet utilisateur."}`
          );
        }
        const utilisateur = data.utilisateur || data;
        let role = (utilisateur.role || "").toLowerCase();
        if (role === "administrateur") role = "admin";
        setForm({
          nom: utilisateur.nom || "",
          prenom: utilisateur.prenom || "",
          email: utilisateur.email || "",
          role: role,
          pwd: "",
        });
      })
      .catch((error) => {
        if (!annule) setErreur(error.message);
      })
      .finally(() => {
        if (!annule) setChargement(false);
      });

    return () => {
      annule = true;
    };
  }, [id]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function modifierUtilisateur(e) {
    e.preventDefault();
    setErreur("");
    setSucces("");

    if (!form.nom.trim() || !form.prenom.trim() || !form.email.trim() || !form.role) {
      setErreur("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    if (form.pwd && form.pwd.length < 8) {
      setErreur("Le mot de passe doit contenir au moins 8 caractères.");
      return;
    }

    try {
      setEnregistrement(true);

      const token = getToken();
      if (!token) {
        throw new Error("Session expirée. Veuillez vous reconnecter.");
      }

      const modifications = {
        nom: form.nom.trim(),
        prenom: form.prenom.trim(),
        email: form.email.trim().toLowerCase(),
        role: form.role,
      };

      if (form.pwd.trim()) {
        modifications.pwd = form.pwd;
      }

      const response = await fetch(`${API}/utilisateurs/${encodeURIComponent(id)}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(modifications),
      });

      const data = await lireReponse(response);

      if (!response.ok) {
        throw new Error(
          `HTTP ${response.status} : ${data.message || "Erreur lors de la modification."}`
        );
      }

      setSucces(data.message || "Utilisateur modifié avec succès.");

      setTimeout(() => {
        router.push("/dashboard/admin/utilisateurs");
        router.refresh();
      }, 1000);
    } catch (error) {
      setErreur(error.message);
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

  if (chargement) {
    return (
      <div className={styles.layout}>
        <div className={styles.loading}><div className={styles.spinner} />Chargement des informations...</div>
      </div>
    );
  }

  if (erreur && !form.nom && !form.prenom && !form.email) {
    return (
      <div className={styles.layout}>
        <div className={styles.main}>
          <div className={styles.content}>
            <div className={styles.error}>{erreur}</div>
            <Link href="/dashboard/admin/utilisateurs" className={styles.backButton}>← Retour aux utilisateurs</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.layout}>
      {menuMobile && <div className={styles.overlay} onClick={() => setMenuMobile(false)} />}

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
          <Link href="/dashboard/admin/utilisateurs/ajouter" className={styles.navLink}><Plus size={19} /><span>Ajouter un utilisateur</span></Link>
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

      <div className={styles.main}>
        <header className={styles.topBar}>
          <button className={styles.menuBtn} onClick={() => setMenuMobile(true)} aria-label="Ouvrir le menu"><Menu size={20} /></button>
          <div className={styles.topBarTitle}>
            <span>Administration / Utilisateurs / Modifier</span>
            <h1>Modifier un utilisateur</h1>
          </div>
          <Link href="/dashboard/admin/utilisateurs" className={styles.backButton}><ArrowLeft size={17} /> Retour</Link>
        </header>

        <main className={styles.content}>
          <p className={styles.subtitle}>Actualisez les informations du compte utilisateur.</p>

          <form onSubmit={modifierUtilisateur} className={styles.form}>
            <div className={styles.formHeader}>
              <div className={styles.avatar}>{form.nom.charAt(0).toUpperCase() || "U"}</div>
              <div>
                <h2>Informations personnelles</h2>
                <p>Compte utilisateur #{id}</p>
              </div>
              <span className={styles.badgeEdit}><Pencil size={13} /> Modification</span>
            </div>

            {erreur && <div className={styles.error} role="alert">{erreur}</div>}
            {succes && <div className={styles.success} role="status">{succes}</div>}

            <div className={styles.grid}>
              <div className={styles.field}>
                <label htmlFor="nom">Nom *</label>
                <input id="nom" name="nom" value={form.nom} onChange={handleChange} placeholder="Nom" required />
              </div>

              <div className={styles.field}>
                <label htmlFor="prenom">Prénom *</label>
                <input id="prenom" name="prenom" value={form.prenom} onChange={handleChange} placeholder="Prénom" required />
              </div>

              <div className={styles.field}>
                <label htmlFor="email">Adresse email *</label>
                <input id="email" name="email" type="email" value={form.email} onChange={handleChange} placeholder="exemple@email.com" required />
              </div>

              <div className={styles.field}>
                <label htmlFor="role">Rôle *</label>
                <select id="role" name="role" value={form.role} onChange={handleChange} required>
                  <option value="">Choisir un rôle</option>
                  <option value="admin">Administrateur</option>
                  <option value="formateur">Formateur</option>
                  <option value="apprenant">Apprenant</option>
                </select>
              </div>
            </div>

            <section className={styles.passwordSection}>
              <h3>Changer le mot de passe</h3>
              <p>Laissez vide pour conserver le mot de passe actuel.</p>
              <div className={styles.field}>
                <label htmlFor="pwd">Nouveau mot de passe</label>
                <input id="pwd" name="pwd" type="password" value={form.pwd} onChange={handleChange} placeholder="Minimum 8 caractères" minLength={8} />
              </div>
            </section>

            <div className={styles.actions}>
              <Link href="/dashboard/admin/utilisateurs" className={styles.cancelButton}>Annuler</Link>
              <button type="submit" className={styles.submitButton} disabled={enregistrement}>
                {enregistrement ? "Enregistrement..." : "Enregistrer les modifications"}
              </button>
            </div>
          </form>

          <footer className={styles.footer}><span>© 2026 Learning Pro</span><Link href="/dashboard/admin/utilisateurs">Retour à la liste <ChevronRight size={14} /></Link></footer>
        </main>
      </div>
    </div>
  );
}

export default function ModifierUtilisateurPage() {
  return (
    <Suspense fallback={<div>Chargement...</div>}>
      <ModifierFormulaire />
    </Suspense>
  );
}