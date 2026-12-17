module.exports = (sequelize, DataTypes) => {
  return sequelize.define("ConversationIA", {
    idConversation: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    idUtilisateur: { type: DataTypes.INTEGER, allowNull: false },
    titre: { type: DataTypes.STRING(150), defaultValue: "Nouvelle conversation" },
    derniereActivite: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, { tableName: "conversationia", timestamps: false });
};