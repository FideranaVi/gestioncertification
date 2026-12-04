"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function VerifyPage() {
  const { numero } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!numero) return;
    fetch(`https://gestioncertification-backend.onrender.com/api/certificats/verify/${numero}`)
      .then(r => r.json())
      .then(d => setData(d))
      .catch(() => setData({ valide: false }))
      .finally(() => setLoading(false));
  }, [numero]);

  if (loading) return <main style={{ padding: 40, textAlign: "center", fontFamily: "sans-serif" }}>Vérification...</main>;

  if (!data?.valide) {
    return (
      <main style={{ maxWidth: 500, margin: "60px auto", padding: 24, textAlign: "center", fontFamily: "sans-serif", background: "#fff", borderRadius: 12, border: "1px solid #e4e6eb" }}>
        <h1 style={{ color: "#e41e3f" }}>❌ Certificat non valide</h1>
        <p>Numéro : <b>{numero}</b></p>
        <p>Ce certificat est introuvable ou n&apos;a pas encore été validé.</p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 560, margin: "60px auto", padding: 24, textAlign: "center", fontFamily: "sans-serif", background: "#fff", borderRadius: 12, border: "1px solid #e4e6eb" }}>
      <div style={{ background: "#1877f2", color: "#fff", fontWeight: 800, padding: "8px 16px", borderRadius: 999, display: "inline-block" }}>LEARNING PRO</div>
      <h1 style={{ color: "#1877f2", marginTop: 20 }}>✅ Certificat vérifié</h1>
      <p style={{ color: "#65676b" }}>Ce certificat est authentique et a été validé.</p>
      <h2 style={{ fontSize: 26 }}>{data.apprenant?.nomComplet}</h2>
      <p>Formation : <b>{data.formation?.titre}</b></p>
      <p>Formateur : <b>{data.formateur?.nomComplet}</b></p>
      <p>Date : <b>{data.dateObtention ? new Date(data.dateObtention).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "-"}</b></p>
      <p style={{ color: "#65676b", fontSize: 13 }}>N° {data.numeroCertificat}</p>
    </main>
  );
}