module.exports = (sequelize, DataTypes) => {
  return sequelize.define("MessageIA", {
    idMessage: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
    idConversation: { type: DataTypes.INTEGER, allowNull: false },
    role: { type: DataTypes.ENUM("user", "assistant"), allowNull: false },
    contenu: { type: DataTypes.TEXT, allowNull: false },
    dateEnvoi: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  }, { tableName: "messageia", timestamps: false });
};