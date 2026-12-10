
const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const JournalActivite = sequelize.define(
  "JournalActivite",
  {
    idLog: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    idUtilisateur: {
      type: DataTypes.INTEGER,
      allowNull: true
    },
    action: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    typeAction: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    adresseIP: {
      type: DataTypes.STRING(45),
      allowNull: true
    },
    dateAction: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: "JournalActivite",
    timestamps: false,
    freezeTableName: true
  }
);

module.exports = JournalActivite;
