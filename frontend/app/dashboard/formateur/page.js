"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import styles from "./formateur.module.css";

const API = process.env.NEXT_PUBLIC_API_URL || "https://gestioncertification-backend.onrender.com";

export default function FormateurDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [formations, setFormations] = useState([]);
  const [modules, setModules] = useState([]);
  const [quiz, setQuiz] = useState([]);
  const [tentatives, setTentatives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [showNotif, setShowNotif] = useState(false);
  const [notifVues, setNotifVues] = useState(false);
  const [chatOuvert, setChatOuvert] = useState(false);
  const [messages, setMessages] = useState([
    { role: "ia", texte: "Bonjour 👋 Comment je peux t'aider ? Formation, module ou quiz ?" },
  ]);
  const [message, setMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [derniereFormationIA, setDerniereFormationIA] = useState(null);
  const [dernierModuleIA, setDernierModuleIA] = useState(null);
  const [dernierQuizIA, setDernierQuizIA] = useState(null);
  const chatFinRef = useRef(null);

  useEffect(() => {
    chatFinRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOuvert]);

  const headers = () => {
    const token = localStorage.getItem("token");
    return { "Content-Type": "application/json", Authorization: `Bearer ${token}` };
  };

  useEffect(() => {
    const token = localStorage.getItem("token");
    const u = JSON.parse(localStorage.getItem("user") || "null");
    if (!token || !u) return router.push("/connexion");
    if (u.role !== "formateur") return router.push("/dashboard");
    setUser(u);
    chargerTout();
  }, []);

  async function chargerTout() {
    try {
      const [f, m, q, t, n] = await Promise.all([
        fetch(`${API}/api/formateur/formations`, { headers: headers() }).then((r) => r.json()).catch(() => []),
        fetch(`${API}/api/formateur/modules`, { headers: headers() }).then((r) => r.json()).catch(() => []),
        fetch(`${API}/api/formateur/quiz`, { headers: headers() }).then((r) => r.json()).catch(() => []),
        fetch(`${API}/api/formateur/tentatives`, { headers: headers() }).then((r) => r.json()).catch(() => []),
        fetch(`${API}/api/formateur/notifications`, { headers: headers() }).then((r) => r.json()).catch(() => []),
      ]);
      setFormations(Array.isArray(f) ? f : f.formations || []);
      setModules(Array.isArray(m) ? m : m.modules || []);
      setQuiz(Array.isArray(q) ? q : q.quiz || []);
      setTentatives(Array.isArray(t) ? t : t.tentatives || []);
      setNotifications(Array.isArray(n) ? n : n.notifications || []);
    } catch (e) {
      console.log(e);
    } finally {
      setLoading(false);
    }
  }

  const stats = useMemo(() => {
    const enAttente = tentatives.filter((x) => x.statut === "en_attente" || x.statut === "en attente").length;
    const apprenants = new Set(tentatives.map((x) => x.idApprenant)).size;
    return { formations: formations.length, modules: modules.length, quiz: quiz.length, apprenants, enAttente };
  }, [formations, modules, quiz, tentatives]);

  const nbNotifNonLues = notifications.filter((n) => !n.lu).length;

  async function envoyerMessage(e) {
    e?.preventDefault();
    if (!message.trim() || chatLoading) return;
    const texte = message.trim();
    setMessage("");
    setMessages((p) => [...p, { role: "moi", texte }]);
    setChatLoading(true);
    try {
      const res = await fetch(`${API}/api/ai/chat`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({ message: texte }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Erreur IA");
      setMessages((p) => [...p, { role: "ia", texte: data.reponse }]);
      if (data.action === "creer_formation" && data.formation) setDerniereFormationIA(data.formation);
      if (data.action === "creer_module" && data.module) setDernierModuleIA(data.module);
      if (data.action === "generer_quiz" && data.questions) setDernierQuizIA(data.questions);
    } catch (err) {
      setMessages((p) => [...p, { role: "ia", texte: "❌ " + err.message }]);
    } finally {
      setChatLoading(false);
    }
  }

  async function utiliserFormationIA() {
    if (!derniereFormationIA) return;
    try {
      const res = await fetch(`${API}/api/formateur/formations`, {
        method: "POST",
        headers: headers(),
        body: JSON.stringify({
          titre: String(derniereFormationIA.titre || "").slice(0, 100),
          description: String(derniereFormationIA.description || "").slice(0, 250),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Impossible de créer la formation");
      const idFormation = data.idFormation || data.formation?.idFormation || data.id;
      for (const m of derniereFormationIA.modules || []) {
        await fetch(`${API}/api/formateur/modules`, {
          method: "POST",
          headers: headers(),
          body: JSON.stringify({
            titre: String(m.titre || "").slice(0, 100),
            description: String(m.description || "").slice(0, 250),
            idFormation,
            contenus: (m.contenus || []).map((c) => ({
              type: c.type,
              titre: String(c.titre || "").slice(0, 100),
              description: String(c.description || "").slice(0, 250),
              lienSuggere: c.lienSuggere || "",
            })),
          }),
        });
      }
      alert("✅ Formation créée avec ses modules !");
      setDerniereFormationIA(null);
      setChatOuvert(false);
      chargerTout();
    } catch (err) {
      alert("❌ Impossible de créer la formation de l'IA : " + err.message);
    }
  }

  async function utiliserModuleIA() {
    if (!dernierModuleIA) return;
    localStorage.setItem("moduleIA", JSON.stringify(dernierModuleIA));
    router.push("/dashboard/formateur/modules/creer?ia=1");
  }

  async function utiliserQuizIA() {
    if (!dernierQuizIA) return;
    localStorage.setItem("quizIA", JSON.stringify(dernierQuizIA));
    router.push("/dashboard/formateur/quiz/creer?ia=1");
  }

  function deconnecter() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/connexion");
  }

  if (loading) return <div className={styles.loadingState}><div className={styles.loader} /><p>Chargement...</p></div>;

  const initiale = `${user?.nom?.[0] || "F"}${user?.prenom?.[0] || ""}`.toUpperCase();

  return (
    <div className={styles.dashboard}>
      {/* ===== SIDEBAR PC - TON ANCIEN DESIGN ===== */}
      <aside className={styles.sidebar}>
        <Link href="/dashboard/formateur" className={styles.logo}>
          <span className={styles.logoIcon}>L</span>
          <span>Learning <strong>Pro</strong></span>
        </Link>

        <p className={styles.sidebarLabel}>MENU</p>
        <nav className={styles.navigation}>
          <Link href="/dashboard/formateur" className={`${styles.navLink} ${styles.active}`}>🏠 Accueil</Link>
          <Link href="/dashboard/formateur/formations" className={styles.navLink}>📚 Formations</Link>
          <Link href="/dashboard/formateur/modules" className={styles.navLink}>📄 Modules</Link>
          <Link href="/dashboard/formateur/quiz" className={styles.navLink}>📝 Quiz</Link>
          <Link href="/dashboard/formateur/certificats" className={styles.navLink}>🏆 Certificats</Link>
          <Link href="/dashboard/formateur/resultats" className={styles.navLink}>📊 Résultats</Link>
        </nav>

        <div className={styles.sidebarBottom}>
          <Link href="/dashboard/formateur/profil" className={styles.profileMiniButton}>
            <div className={styles.sidebarProfile}>
              <span className={styles.avatar}>{initiale}</span>
              <div className={styles.profileInfo}>
                <strong>{user?.nom} {user?.prenom}</strong>
                <span>Formateur</span>
              </div>
            </div>
          </Link>
          <button onClick={deconnecter} className={styles.logoutButton}>↩ Déconnexion</button>
        </div>
      </aside>

      {/* ===== MAIN ===== */}
      <div className={styles.main}>
        <header className={styles.topbar}>
          <div>
            <span className={styles.topbarSubtitle}>TABLEAU DE BORD • FORMATEUR</span>
            <h1>Bonjour, {user?.prenom} 👋</h1>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <button onClick={() => { setShowNotif(!showNotif); setNotifVues(true); }} style={{ position: "relative", background: "#eef1f4", border: "none", width: 40, height: 40, borderRadius: "50%", cursor: "pointer", fontSize: 17 }}>
              🔔 {nbNotifNonLues > 0 && !notifVues && <span style={{ position: "absolute", top: -4, right: -4, background: "#c0392b", color: "#fff", fontSize: 11, fontWeight: 700, minWidth: 18, height: 18, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px" }}>{nbNotifNonLues}</span>}
            </button>
            <Link href="/dashboard/formateur/profil" className={styles.topProfileButton}>
              <div className={styles.topbarUser}>
                <span className={styles.avatarSmall}>{initiale}</span>
                <div><strong>{user?.nom} {user?.prenom}</strong><span>Formateur</span></div>
              </div>
            </Link>
          </div>
          {showNotif && (
            <div style={{ position: "absolute", top: 72, right: 28, width: 320, maxWidth: "calc(100vw - 32px)", background: "#fff", border: "1px solid #dfe3e8", borderRadius: 14, boxShadow: "0 12px 32px rgba(0,0,0,.14)", padding: 14, zIndex: 60 }}>
              <h3 style={{ margin: "0 0 10px", fontSize: 15 }}>Notifications</h3>
              {notifications.length === 0 ? <p style={{ color: "#65676b", fontSize: 13, margin: 0 }}>Aucune notification</p> : notifications.slice(0, 10).map((n, i) => (
                <div key={i} style={{ padding: "9px 0", borderBottom: "1px solid #eef1f4", fontSize: 13 }}>
                  <p style={{ margin: "0 0 3px" }}>{n.message || n.titre}</p>
                  <small style={{ color: "#65676b" }}>{n.dateCreation ? new Date(n.dateCreation).toLocaleDateString("fr-FR") : ""}</small>
                </div>
              ))}
            </div>
          )}
        </header>

        <main className={styles.content}>
          {/* WELCOME - TON ANCIEN STYLE */}
          <section className={styles.welcome}>
            <div className={styles.welcomeText}>
              <span className={styles.welcomeTag}>VUE D&apos;ENSEMBLE</span>
              <h2>Voici un aperçu de tes formations</h2>
              <p>Voici un aperçu de tes formations et de l&apos;activité de tes apprenants.</p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <Link href="/dashboard/formateur/formations/creer" className={styles.welcomeButton}>+ Nouvelle formation</Link>
                <Link href="/dashboard/formateur/quiz/creer" className={styles.welcomeButton} style={{ background: "#fff", color: "#4a6b8a", border: "1.5px solid #4a6b8a" }}>+ Nouveau quiz</Link>
              </div>
            </div>
            <div className={styles.welcomeDecoration}>
              <div className={styles.decorationCircle}><span style={{ fontSize: 34 }}>📚</span></div>
              <div className={styles.decorationText}><strong>{stats.formations} formations</strong><span>{stats.apprenants} apprenants</span></div>
            </div>
          </section>

          {/* STATS - TON ANCIEN STYLE, 4 CARTES */}
          <section className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span className={`${styles.statIcon} ${styles.blueIcon}`}>📚</span>
              <div><span>Formations</span><strong>{stats.formations}</strong><small>Total créées</small></div>
            </div>
            <div className={styles.statCard}>
              <span className={`${styles.statIcon} ${styles.purpleIcon}`}>📄</span>
              <div><span>Modules</span><strong>{stats.modules}</strong><small>PDF, vidéo, liens</small></div>
            </div>
            <div className={styles.statCard}>
              <span className={`${styles.statIcon} ${styles.blueIcon}`}>📝</span>
              <div><span>Quiz</span><strong>{stats.quiz}</strong><small>Évaluations</small></div>
            </div>
            <div className={styles.statCard}>
              <span className={`${styles.statIcon} ${styles.orangeIcon}`}>⏳</span>
              <div><span>En attente</span><strong>{stats.enAttente}</strong><small>Certificats à valider</small></div>
            </div>
          </section>

          {/* ACCÈS RAPIDE - TON ANCIEN STYLE */}
          <section className={styles.quickSection}>
            <div className={styles.sectionHeading}>
              <div><span className={styles.sectionEyebrow}>ACCÈS RAPIDE</span><h2>Que veux-tu faire ?</h2><p>Gère tes formations, modules, quiz et certificats.</p></div>
            </div>
            <div className={styles.quickGrid}>
              <Link href="/dashboard/formateur/formations" className={styles.quickCard}><span className={styles.quickIcon}>📚</span><div><strong>Formations</strong><span>Gérer mes formations</span></div><span className={styles.quickArrow}>›</span></Link>
              <Link href="/dashboard/formateur/modules" className={styles.quickCard}><span className={styles.quickIcon}>📄</span><div><strong>Modules</strong><span>PDF, vidéo, liens</span></div><span className={styles.quickArrow}>›</span></Link>
              <Link href="/dashboard/formateur/quiz" className={styles.quickCard}><span className={styles.quickIcon}>📝</span><div><strong>Quiz</strong><span>Créer et gérer</span></div><span className={styles.quickArrow}>›</span></Link>
              <Link href="/dashboard/formateur/certificats" className={styles.quickCard}><span className={styles.quickIcon}>🏆</span><div><strong>Certificats</strong><span>Valider / Refuser</span></div><span className={styles.quickArrow}>›</span></Link>
            </div>
          </section>

          {/* FORMATIONS RÉCENTES - TON ANCIEN STYLE */}
          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div><span className={styles.sectionEyebrow}>MES FORMATIONS</span><h2>Formations récentes</h2><p>Tes dernières formations créées.</p></div>
              <Link href="/dashboard/formateur/formations" className={styles.primaryButton}>Voir tout</Link>
            </div>
            {formations.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>📚</div>
                <h3>Aucune formation pour le moment</h3>
                <p>Crée ta première formation pour commencer.</p>
                <Link href="/dashboard/formateur/formations/creer" className={styles.primaryButton}>Créer ma première formation</Link>
              </div>
            ) : (
              <div className={styles.formationList}>
                {formations.slice(0, 5).map((f) => (
                  <div key={f.idFormation} className={styles.formationCard}>
                    <div className={styles.formationCardHeader}>
                      <div className={styles.formationTitleGroup}>
                        <span className={styles.formationIcon}>📚</span>
                        <div><h3>{f.titre}</h3><span>Formation</span></div>
                      </div>
                      <span className={`${styles.statusBadge} ${styles.statusReady}`}>Publiée</span>
                    </div>
                    <p className={styles.formationDescription}>{String(f.description || "").slice(0, 140)}{f.description?.length > 140 ? "..." : ""}</p>
                    <div className={styles.formationFooter}>
                      <Link href={`/dashboard/formateur/formations/${f.idFormation}`} className={styles.manageLink}>Gérer →</Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* À VALIDER - TON ANCIEN STYLE */}
          <section className={styles.formationsSection}>
            <div className={styles.sectionHeading}>
              <div><span className={styles.sectionEyebrow}>À VALIDER</span><h2>Certificats en attente</h2><p>Tentatives à valider ou refuser.</p></div>
              <Link href="/dashboard/formateur/certificats" className={styles.primaryButton}>Voir tout</Link>
            </div>
            {tentatives.length === 0 ? (
              <p className={styles.noLessons}>Aucune tentative pour le moment.</p>
            ) : (
              <div className={styles.lessonList}>
                {tentatives.slice(0, 5).map((t, i) => (
                  <div key={i} className={styles.lessonItem}>
                    <div className={styles.lessonInfo}>
                      <strong>{t.nomApprenant || t.apprenant || "Apprenant"}</strong>
                      <span>{t.titreQuiz || t.titreFormation || "Quiz"} • Score : {t.score ?? t.note ?? "-"}</span>
                    </div>
                    <span className={`${styles.statusBadge} ${styles.statusPending}`}>{t.statut || "En attente"}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <div className={styles.footer}><span>Learning Pro • Dashboard Formateur</span><span>{new Date().getFullYear()}</span></div>
        </main>
      </div>

      {/* BOTTOM NAV MOBILE - TON ANCIEN STYLE */}
      <nav className={styles.bottomNav}>
        <Link href="/dashboard/formateur" className={`${styles.bottomNavLink} ${styles.active}`}>🏠<span>Accueil</span></Link>
        <Link href="/dashboard/formateur/formations" className={styles.bottomNavLink}>📚<span>Formations</span></Link>
        <Link href="/dashboard/formateur/quiz" className={styles.bottomNavLink}>📝<span>Quiz</span></Link>
        <Link href="/dashboard/formateur/certificats" className={styles.bottomNavLink}>🏆<span>Certificats</span></Link>
        <Link href="/dashboard/formateur/profil" className={styles.bottomNavLink}>👤<span>Profil</span></Link>
      </nav>

      {/* CHAT - JUSTE BOUTON FLOTTANT */}
      {!chatOuvert && (
        <button className={styles.chatFab} onClick={() => setChatOuvert(true)} title="Assistant IA">✨</button>
      )}
      {chatOuvert && (
        <div className={styles.chatBox}>
          <div className={styles.chatHeader}>
            <div><strong>Assistant</strong><small>Formation • Module • Quiz</small></div>
            <button onClick={() => setChatOuvert(false)} className={styles.chatClose}>✕</button>
          </div>
          <div className={styles.chatMessages}>
            {messages.map((m, i) => (
              <div key={i} className={m.role === "moi" ? styles.msgMoi : styles.msgIA}>{m.texte}</div>
            ))}
            {chatLoading && <div className={styles.msgIA}>L&apos;IA écrit...</div>}
            <div ref={chatFinRef} />
          </div>
          {derniereFormationIA && (
            <div className={styles.chatAction}>
              <p>Formation prête : <strong>{derniereFormationIA.titre}</strong></p>
              <button onClick={utiliserFormationIA} className={styles.primaryButton}>Utiliser cette formation</button>
            </div>
          )}
          {dernierModuleIA && (
            <div className={styles.chatAction}>
              <p>Module prêt : <strong>{dernierModuleIA.titre}</strong></p>
              <button onClick={utiliserModuleIA} className={styles.primaryButton}>Utiliser ce module</button>
            </div>
          )}
          {dernierQuizIA && (
            <div className={styles.chatAction}>
              <p>Quiz prêt : <strong>{dernierQuizIA.length} questions</strong></p>
              <button onClick={utiliserQuizIA} className={styles.primaryButton}>Utiliser dans un quiz</button>
            </div>
          )}
          <form onSubmit={envoyerMessage} className={styles.chatForm}>
            <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ex : Crée une formation sur Python..." />
            <button type="submit" disabled={chatLoading}>➤</button>
          </form>
        </div>
      )}
    </div>
  );
}