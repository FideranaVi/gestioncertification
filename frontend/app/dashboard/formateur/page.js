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
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState("");
  const [showNotif, setShowNotif] = useState(false);
  const [notifVues, setNotifVues] = useState(false);

  const [chatOuvert, setChatOuvert] = useState(false);
  const [messages, setMessages] = useState([{ role: "ia", texte: "Bonjour 👋 Comment je peux t'aider ? Formation, module ou quiz ?" }]);
  const [message, setMessage] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [derniereFormationIA, setDerniereFormationIA] = useState(null);
  const [dernierModuleIA, setDernierModuleIA] = useState(null);
  const [dernierQuizIA, setDernierQuizIA] = useState(null);
  const chatFinRef = useRef(null);

  useEffect(() => { chatFinRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, chatOuvert]);

  const headers = () => ({ "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` });

  // Récupère un tableau même si le backend renvoie { formations: [] } ou { data: [] }
  const toArray = (d) => {
    if (Array.isArray(d)) return d;
    if (!d) return [];
    return d.formations || d.modules || d.quiz || d.tentatives || d.notifications || d.data || d.rows || [];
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
    setErreur("");
    try {
      const [fRes, mRes, qRes, tRes, nRes] = await Promise.all([
        fetch(`${API}/api/formateur/formations`, { headers: headers() }),
        fetch(`${API}/api/formateur/modules`, { headers: headers() }),
        fetch(`${API}/api/formateur/quiz`, { headers: headers() }),
        fetch(`${API}/api/formateur/tentatives`, { headers: headers() }),
        fetch(`${API}/api/formateur/notifications`, { headers: headers() }),
      ]);

      // Si la route formateur n'existe pas (404) -> on essaie la route générale
      let fData;
      if (fRes.status === 404) {
        const alt = await fetch(`${API}/api/formations`, { headers: headers() });
        fData = await alt.json().catch(() => []);
        if (alt.status === 404) setErreur("Route /api/formateur/formations introuvable sur Render. Redéploie le backend.");
      } else if (!fRes.ok) {
        setErreur(`Formations : erreur ${fRes.status}. Reconnecte-toi (token expiré).`);
        fData = [];
      } else fData = await fRes.json().catch(() => []);

      const mData = mRes.ok ? await mRes.json().catch(() => []) : [];
      const qData = qRes.ok ? await qRes.json().catch(() => []) : [];
      const tData = tRes.ok ? await tRes.json().catch(() => []) : [];
      const nData = nRes.ok ? await nRes.json().catch(() => []) : [];

      setFormations(toArray(fData));
      setModules(toArray(mData));
      setQuiz(toArray(qData));
      setTentatives(toArray(tData));
      setNotifications(toArray(nData));
    } catch (e) {
      console.log(e);
      setErreur("Impossible de joindre le backend. Vérifie que Render backend est Live.");
    } finally { setLoading(false); }
  }

  const stats = useMemo(() => {
    const enAttente = tentatives.filter((x) => x.statut === "en_attente" || x.statut === "en attente" || x.statut === "enAttente").length;
    const apprenants = new Set(tentatives.map((x) => x.idApprenant || x.apprenantId || x.idUtilisateur)).size;
    return { formations: formations.length, modules: modules.length, quiz: quiz.length, apprenants, enAttente };
  }, [formations, modules, quiz, tentatives]);

  const nbNotifNonLues = notifications.filter((n) => !n.lu && !n.vue).length;

  async function envoyerMessage(e) {
    e?.preventDefault();
    if (!message.trim() || chatLoading) return;
    const texte = message.trim();
    setMessage("");
    setMessages((p) => [...p, { role: "moi", texte }]);
    setChatLoading(true);
    try {
      const res = await fetch(`${API}/api/ai/chat`, { method: "POST", headers: headers(), body: JSON.stringify({ message: texte }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || `Erreur IA ${res.status} - vérifie GROQ_API_KEY sur Render`);
      setMessages((p) => [...p, { role: "ia", texte: data.reponse || "Pas de réponse" }]);
      if (data.action === "creer_formation" && data.formation) setDerniereFormationIA(data.formation);
      if (data.action === "creer_module" && data.module) setDernierModuleIA(data.module);
      if (data.action === "generer_quiz" && data.questions) setDernierQuizIA(data.questions);
    } catch (err) { setMessages((p) => [...p, { role: "ia", texte: "❌ " + err.message }]); }
    finally { setChatLoading(false); }
  }

  async function utiliserFormationIA() {
    if (!derniereFormationIA) return;
    try {
      const res = await fetch(`${API}/api/formateur/formations`, { method: "POST", headers: headers(), body: JSON.stringify({ titre: String(derniereFormationIA.titre || "").slice(0, 100), description: String(derniereFormationIA.description || "").slice(0, 250) }) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Impossible de créer la formation");
      const idFormation = data.idFormation || data.formation?.idFormation || data.id;
      for (const m of derniereFormationIA.modules || []) {
        await fetch(`${API}/api/formateur/modules`, { method: "POST", headers: headers(), body: JSON.stringify({ titre: String(m.titre || "").slice(0, 100), description: String(m.description || "").slice(0, 250), idFormation, contenus: (m.contenus || []).map((c) => ({ type: c.type, titre: String(c.titre || "").slice(0, 100), description: String(c.description || "").slice(0, 250), lienSuggere: c.lienSuggere || "" })) }) });
      }
      alert("✅ Formation créée avec ses modules !");
      setDerniereFormationIA(null); setChatOuvert(false); chargerTout();
    } catch (err) { alert("❌ " + err.message); }
  }
  function utiliserModuleIA() { if (!dernierModuleIA) return; localStorage.setItem("moduleIA", JSON.stringify(dernierModuleIA)); router.push("/dashboard/formateur/modules/creer?ia=1"); }
  function utiliserQuizIA() { if (!dernierQuizIA) return; localStorage.setItem("quizIA", JSON.stringify(dernierQuizIA)); router.push("/dashboard/formateur/quiz/creer?ia=1"); }
  function deconnecter() { localStorage.removeItem("token"); localStorage.removeItem("user"); router.push("/connexion"); }

  if (loading) return <div className={styles.loading}>Chargement...</div>;

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.topLeft}>
          <Link href="/dashboard/formateur" className={styles.logo}>Learning Pro</Link>
          <span className={styles.badgeRole}>Formateur</span>
        </div>
        <div className={styles.topRight}>
          <button className={styles.notifBtn} onClick={() => { setShowNotif(!showNotif); setNotifVues(true); }}>🔔 {nbNotifNonLues > 0 && !notifVues && <span className={styles.notifCount}>{nbNotifNonLues}</span>}</button>
          <div className={styles.userInfo}>
            <span className={styles.userName}>{user?.nom} {user?.prenom}</span>
            <button onClick={deconnecter} className={styles.logoutBtn}>Déconnexion</button>
          </div>
        </div>
        {showNotif && (
          <div className={styles.notifPanel}>
            <h3>Notifications</h3>
            {notifications.length === 0 ? <p className={styles.notifVide}>Aucune notification</p> : notifications.slice(0, 10).map((n, i) => (
              <div key={i} className={styles.notifItem}><p>{n.message || n.titre}</p><small>{n.dateCreation ? new Date(n.dateCreation).toLocaleDateString("fr-FR") : ""}</small></div>
            ))}
          </div>
        )}
      </header>

      <main className={styles.main}>
        <section className={styles.header}>
          <div><h1>Bonjour, {user?.prenom} 👋</h1><p>Voici un aperçu de tes formations et de l&apos;activité de tes apprenants.</p></div>
          <div className={styles.headerActions}>
            <Link href="/dashboard/formateur/formations/creer" className={styles.btnPrimary}>+ Nouvelle formation</Link>
            <Link href="/dashboard/formateur/quiz/creer" className={styles.btnSecondary}>+ Nouveau quiz</Link>
          </div>
        </section>

        {erreur && <div className={styles.alertErreur}>⚠️ {erreur}</div>}

        <section className={styles.statsGrid}>
          <div className={styles.statCard}><span className={styles.statIcon}>📚</span><div><strong>{stats.formations}</strong><p>Formations</p></div></div>
          <div className={styles.statCard}><span className={styles.statIcon}>📄</span><div><strong>{stats.modules}</strong><p>Modules</p></div></div>
          <div className={styles.statCard}><span className={styles.statIcon}>📝</span><div><strong>{stats.quiz}</strong><p>Quiz</p></div></div>
          <div className={styles.statCard}><span className={styles.statIcon}>👥</span><div><strong>{stats.apprenants}</strong><p>Apprenants</p></div></div>
          <div className={styles.statCardHighlight}><span className={styles.statIcon}>⏳</span><div><strong>{stats.enAttente}</strong><p>Certificats en attente</p></div><Link href="/dashboard/formateur/certificats" className={styles.statLink}>Voir →</Link></div>
        </section>

        <section className={styles.grid2}>
          <div className={styles.card}>
            <div className={styles.cardHeader}><h2>Mes formations récentes</h2><Link href="/dashboard/formateur/formations">Voir tout →</Link></div>
            {formations.length === 0 ? (
              <div className={styles.empty}><p>Aucune formation pour le moment.</p><Link href="/dashboard/formateur/formations/creer" className={styles.btnPrimary}>Créer ma première formation</Link></div>
            ) : (
              <div className={styles.list}>{formations.slice(0, 5).map((f) => (
                <Link key={f.idFormation || f.id} href={`/dashboard/formateur/formations/${f.idFormation || f.id}`} className={styles.listItem}>
                  <div><strong>{f.titre}</strong><p>{String(f.description || "").slice(0, 90)}{f.description?.length > 90 ? "..." : ""}</p></div><span className={styles.chevron}>›</span>
                </Link>
              ))}</div>
            )}
          </div>
          <div className={styles.card}>
            <div className={styles.cardHeader}><h2>À valider</h2><Link href="/dashboard/formateur/certificats">Voir tout →</Link></div>
            {tentatives.length === 0 ? <div className={styles.empty}><p>Aucune tentative pour le moment.</p></div> : (
              <div className={styles.list}>{tentatives.slice(0, 5).map((t, i) => (
                <div key={i} className={styles.listItem}><div><strong>{t.nomApprenant || t.apprenant || "Apprenant"}</strong><p>{t.titreQuiz || t.titreFormation || "Quiz"} • Score : {t.score ?? t.note ?? "-"}</p></div><span className={styles.badgeAttente}>{t.statut || "En attente"}</span></div>
              ))}</div>
            )}
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}><h2>Accès rapide</h2></div>
          <div className={styles.quickGrid}>
            <Link href="/dashboard/formateur/formations" className={styles.quickItem}><span>📚</span><strong>Formations</strong><p>Gérer mes formations</p></Link>
            <Link href="/dashboard/formateur/modules" className={styles.quickItem}><span>📄</span><strong>Modules</strong><p>PDF, vidéo, liens</p></Link>
            <Link href="/dashboard/formateur/quiz" className={styles.quickItem}><span>📝</span><strong>Quiz</strong><p>Créer et gérer</p></Link>
            <Link href="/dashboard/formateur/certificats" className={styles.quickItem}><span>🏆</span><strong>Certificats</strong><p>Valider / Refuser</p></Link>
            <Link href="/dashboard/formateur/resultats" className={styles.quickItem}><span>📊</span><strong>Résultats</strong><p>Suivre les apprenants</p></Link>
            <Link href="/dashboard/formateur/profil" className={styles.quickItem}><span>👤</span><strong>Profil</strong><p>Mes informations</p></Link>
          </div>
        </section>
      </main>

      <nav className={styles.bottomBar}>
        <Link href="/dashboard/formateur" className={styles.bottomActive}>🏠 Accueil</Link>
        <Link href="/dashboard/formateur/formations">📚 Formations</Link>
        <Link href="/dashboard/formateur/quiz">📝 Quiz</Link>
        <Link href="/dashboard/formateur/certificats">🏆 Certificats</Link>
        <Link href="/dashboard/formateur/profil">👤 Profil</Link>
      </nav>

      {!chatOuvert && <button className={styles.chatFab} onClick={() => setChatOuvert(true)} title="Assistant IA">✨</button>}
      {chatOuvert && (
        <div className={styles.chatBox}>
          <div className={styles.chatHeader}><div><strong>Assistant</strong><small>Formation • Module • Quiz</small></div><button onClick={() => setChatOuvert(false)} className={styles.chatClose}>✕</button></div>
          <div className={styles.chatMessages}>
            {messages.map((m, i) => <div key={i} className={m.role === "moi" ? styles.msgMoi : styles.msgIA}>{m.texte}</div>)}
            {chatLoading && <div className={styles.msgIA}>L&apos;IA écrit...</div>}
            <div ref={chatFinRef} />
          </div>
          {derniereFormationIA && <div className={styles.chatAction}><p>Formation prête : <strong>{derniereFormationIA.titre}</strong></p><button onClick={utiliserFormationIA} className={styles.btnPrimary}>Utiliser cette formation</button></div>}
          {dernierModuleIA && <div className={styles.chatAction}><p>Module prêt : <strong>{dernierModuleIA.titre}</strong></p><button onClick={utiliserModuleIA} className={styles.btnPrimary}>Utiliser ce module</button></div>}
          {dernierQuizIA && <div className={styles.chatAction}><p>Quiz prêt : <strong>{dernierQuizIA.length} questions</strong></p><button onClick={utiliserQuizIA} className={styles.btnPrimary}>Utiliser dans un quiz</button></div>}
          <form onSubmit={envoyerMessage} className={styles.chatForm}><input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ex : Crée une formation sur Python..." /><button type="submit" disabled={chatLoading}>➤</button></form>
        </div>
      )}
    </div>
  );
}