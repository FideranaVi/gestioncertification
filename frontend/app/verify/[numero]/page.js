"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

export default function VerifyPage() {
  const params = useParams();
  // useParams peut retourner string | string[] selon Next.js
  const rawNumero = params?.numero;
  const numero = Array.isArray(rawNumero)
    ? rawNumero[0]
    : rawNumero;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    if (!numero) return;

    const numeroDecode = decodeURIComponent(numero);

    async function verifier() {
      try {
        const res = await fetch(
          `https://gestioncertification-backend.onrender.com/api/certificats/verify/${encodeURIComponent(numeroDecode)}`
        );
        const d = await res.json().catch(() => ({}));
        if (!res.ok) {
          setData({ valide: false });
          setErreur(d?.message || "Certificat introuvable.");
          return;
        }
        setData(d);
      } catch (e) {
        setData({ valide: false });
        setErreur("Impossible de joindre le serveur de vérification.");
      } finally {
        setLoading(false);
      }
    }

    verifier();
  }, [numero]);

  const cardStyle = {
    maxWidth: 560,
    margin: "60px auto",
    padding: 28,
    textAlign: "center",
    fontFamily: "sans-serif",
    background: "#fff",
    borderRadius: 12,
    border: "1px solid #e4e6eb",
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
  };

  if (loading) {
    return (
      <main style={{ padding: 60, textAlign: "center", fontFamily: "sans-serif", color: "#65676b" }}>
        Vérification du certificat...
      </main>
    );
  }

  if (!numero) {
    return (
      <main style={cardStyle}>
        <h1 style={{ color: "#e41e3f" }}>❌ Numéro manquant</h1>
        <p>Aucun numéro de certificat dans l&apos;URL.</p>
      </main>
    );
  }

  if (!data?.valide) {
    return (
      <main style={cardStyle}>
        <h1 style={{ color: "#e41e3f" }}>❌ Certificat non valide</h1>
        <p>Numéro : <b>{decodeURIComponent(numero)}</b></p>
        <p style={{ color: "#65676b" }}>
          {erreur || "Ce certificat est introuvable ou n'a pas encore été validé."}
        </p>
      </main>
    );
  }

  return (
    <main style={cardStyle}>
      <div style={{ background: "#1877f2", color: "#fff", fontWeight: 800, padding: "8px 16px", borderRadius: 999, display: "inline-block" }}>
        LEARNING PRO
      </div>
      <h1 style={{ color: "#1877f2", marginTop: 20 }}>✅ Certificat vérifié</h1>
      <p style={{ color: "#65676b" }}>Ce certificat est authentique et a été validé.</p>
      <h2 style={{ fontSize: 26, margin: "16px 0 8px" }}>{data.apprenant?.nomComplet}</h2>
      <p>Formation : <b>{data.formation?.titre}</b></p>
      <p>Formateur : <b>{data.formateur?.nomComplet}</b></p>
      <p>Date : <b>{data.dateObtention ? new Date(data.dateObtention).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : "-"}</b></p>
      <p style={{ color: "#65676b", fontSize: 13 }}>N° {data.numeroCertificat}</p>
      <p style={{ color: "#65676b", fontSize: 13 }}>Statut : {data.statutCertificat}</p>
    </main>
  );
}