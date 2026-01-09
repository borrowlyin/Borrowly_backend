const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const Referral = sequelize.define(
  "Referral",
  {
    id: {
      type: DataTypes.BIGINT,
      autoIncrement: true,
      primaryKey: true,
    },
    agent_id: {
      type: DataTypes.BIGINT,
      allowNull: false,
      references: {
        model: "agent_registration",
        key: "id",
      },
    },
    guide_code: {
      type: DataTypes.STRING(64),
      allowNull: false,
    },
    borrower_email: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    borrower_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    borrower_phone: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    loan_type: {
      type: DataTypes.ENUM("PERSONAL", "HOME", "EDUCATION", "BUSINESS", "VEHICLE", "GOLD", "INSURANCE"),
      allowNull: false,
    },
    loan_id: {
      type: DataTypes.STRING(100),
      allowNull: false,
      unique: true,
    },
    loan_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    loan_status: {
      type: DataTypes.ENUM("pending", "approved", "disbursed", "rejected"),
      defaultValue: "pending",
      allowNull: false,
    },
    commission_calculated: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      allowNull: false,
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "referrals",
    timestamps: false,
    indexes: [
      { fields: ["agent_id"] },
      { fields: ["guide_code"] },
      { fields: ["loan_id"], unique: true },
      { fields: ["borrower_email"] },
    ],
  }
);

module.exports = Referral;
