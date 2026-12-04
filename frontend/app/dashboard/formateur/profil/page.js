"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./profil.module.css";
import { obtenirApiFormateur } from "@/lib/api";

const API = obtenirApiFormateur();

export default function ProfilFormateurPage() {
  const router = useRouter();
  const [utilisateur, setUtilisateur] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [photoProfil, setPhotoProfil] = useState(() => {
    if (typeof window === "undefined") return "";
    return localStorage.getItem("photoProfilFormateur") || "";
  });
  const fileRef = useRef(null);

  useEffect(() => {
    const charger = async () => {
      const token = localStorage.getItem("token") || sessionStorage.getItem("token");
      if (!token) { router.replace("/connexion"); return; }

      // 1. Fallback : token, au cas où l'API ne répond pas
      let depuisToken = null;
      try {
        const partie = token.split(".")[1];
        const base64 = partie.replace(/-/g, "+").replace(/_/g, "/");
        depuisToken = JSON.parse(decodeURIComponent(atob(base64).split("").map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, "0")}`).join("")));
      } catch {}

      // 2. Vrai profil depuis le backend — c'est ici qu'on récupère le nom
      try {
        const res = await fetch(`${API}/profil`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          // Supporte { utilisateur: {...} } ou {...} direct
          const u = data.utilisateur || data.user || data.profil || data;
          if (u && (u.nom || u.prenom || u.email)) {
            setUtilisateur(u);
            setChargement(false);
            return;
          }
        }
        // Si /profil ne marche pas, on garde le token
        if (depuisToken) setUtilisateur(depuisToken);
        else setErreur("Impossible de charger le profil.");
      } catch {
        if (depuisToken) setUtilisateur(depuisToken);
        else setErreur("Impossible de charger le profil.");
      } finally {
        setChargement(false);
      }
    };
    charger();
  }, [router]);

  const changerPhoto = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoProfil(reader.result);
      localStorage.setItem("photoProfilFormateur", reader.result);
    };
    reader.readAsDataURL(file);
  };

  if (chargement) {
    return (
      <main className={styles.page}>
        <div className={styles.loading}><div className={styles.spinner} /> Chargement...</div>
      </main>
    );
  }

  // ✅ NOM d'abord, en majuscules : FITIANAJORO Antsa Augustino
  const formatNom = (texte) => String(texte || "").trim().toUpperCase();
  const formatPrenom = (texte) => String(texte || "").trim().toLowerCase().split(/\s+/).filter(Boolean).map((m) => m.charAt(0).toUpperCase() + m.slice(1)).join(" ");
  const nomComplet = [formatNom(utilisateur?.nom), formatPrenom(utilisateur?.prenom)].filter(Boolean).join(" ") || utilisateur?.username || "Formateur";
  const initiale = String(utilisateur?.prenom || utilisateur?.nom || "F").charAt(0).toUpperCase();
  const photoAffichee = utilisateur?.photo || utilisateur?.picture || photoProfil;
  const email = utilisateur?.email || utilisateur?.mail || "-";

  return (
    <main className={styles.page}>
      <div className={styles.topBar}>
        <Link href="/dashboard/formateur" className={styles.back}>← Retour</Link>
        <span className={styles.topTitle}>Profil</span>
        <span className={styles.topSpacer} />
      </div>

      <div className={styles.container}>
        {erreur && <div className={styles.error}>{erreur}</div>}

        <section className={styles.profileCard}>
          <div className={styles.cover}><span>LEARNING PRO</span></div>

          <div className={styles.profileHeader}>
            <div className={styles.photoWrap}>
              {photoAffichee ? <img src={photoAffichee} alt="Profil" className={styles.photo} /> : <div className={styles.avatar}>{initiale}</div>}
              <button type="button" className={styles.camera} onClick={() => fileRef.current?.click()} title="Changer la photo">📷</button>
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={changerPhoto} />
            </div>

            <div className={styles.profileInfo}>
              <h1>{nomComplet} <span className={styles.verified}>✓</span></h1>
              <span className={styles.role}>Formateur</span>
              <p>{email}</p>
            </div>

            <div className={styles.profileActions}>
              <button type="button" className={styles.editButton} onClick={() => fileRef.current?.click()}>Modifier la photo</button>
              <Link href="/dashboard/formateur" className={styles.dashboardButton}>Tableau de bord</Link>
            </div>
          </div>
        </section>

        <section className={styles.infosCard}>
          <h2>Informations</h2>
          <div className={styles.infos}>
            <div className={styles.row}><small>Nom</small><strong>{formatNom(utilisateur?.nom) || "-"}</strong></div>
            <div className={styles.row}><small>Prénom</small><strong>{formatPrenom(utilisateur?.prenom) || "-"}</strong></div>
            <div className={styles.row}><small>Nom complet</small><strong>{nomComplet}</strong></div>
            <div className={styles.row}><small>Email</small><strong>{email}</strong></div>
            <div className={styles.row}><small>Rôle</small><strong>Formateur</strong></div>
            <div className={styles.row}><small>Compte</small><strong>{utilisateur?.username || "-"}</strong></div>
          </div>
          <p className={styles.note}>Ces informations viennent de ton compte formateur dans la base de données.</p>
        </section>
      </div>

      <nav className={styles.bottomNav}>
        <Link href="/dashboard/formateur" className={styles.bottomNavLink}>Tableau de bord</Link>
        <Link href="/dashboard/formateur/formations" className={styles.bottomNavLink}>Formations</Link>
        <Link href="/dashboard/formateur/certificats" className={styles.bottomNavLink}>Certificats</Link>
        <Link href="/dashboard/formateur/profil" className={`${styles.bottomNavLink} ${styles.bottomNavActive}`}>Profil</Link>
      </nav>
    </main>
  );
}