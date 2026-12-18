const { db, obtenirIdUtilisateur } = require("../controllers/utilsController");

const getJournalModel = () => {
  try {
    return db?.JournalActivite || null;
  } catch {
    return null;
  }
};

const getIp = (req) => {
  if (!req) return "—";
  const forwarded = req.headers?.["x-forwarded-for"];
  if (forwarded) return String(forwarded).split(",")[0].trim();
  return req.ip || req.connection?.remoteAddress || "—";
};

async function enregistrerActivite(req, { action, description = "", typeAction = "systeme", idUtilisateur = null } = {}) {
  try {
    const JournalActivite = getJournalModel();
    if (!JournalActivite) return null;

    const id = idUtilisateur ?? obtenirIdUtilisateur(req) ?? null;

    return await JournalActivite.create({
      idUtilisateur: id,
      action: String(action || "Action").slice(0, 100),
      description: String(description || "").slice(0, 5000),
      typeAction: String(typeAction || "systeme").slice(0, 50),
      adresseIP: String(getIp(req) || "—").slice(0, 45),
      dateAction: new Date(),
    });
  } catch (e) {
    console.error("JournalActivite (non bloquant):", e.message);
    return null;
  }
}

module.exports = { enregistrerActivite, getIp };