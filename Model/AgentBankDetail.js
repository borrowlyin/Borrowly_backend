const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const AgentBankDetail = sequelize.define(
  "AgentBankDetail",
  {
    id: {
      type: DataTypes.BIGINT,
      autoIncrement: true,
      primaryKey: true,
    },
    agent_id: {
      type: DataTypes.BIGINT,
      allowNull: false,
      unique: true,
      references: {
        model: "agent_registration",
        key: "id",
      },
    },
    account_holder_name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    account_number: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    ifsc_code: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    bank_name: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    account_type: {
      type: DataTypes.STRING(50),
      defaultValue: 'savings',
    },
    passbook_url: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    active: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    batch_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    razorpay_contact_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    razorpay_fund_account_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    verified: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    verified_at: {
      type: DataTypes.DATE,
      allowNull: true,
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
    tableName: "agent_bank_details",
    timestamps: false,
  }
);

// Initialize association
const AgentRegistration = require('./Agent');

AgentBankDetail.belongsTo(AgentRegistration, {
  foreignKey: 'agent_id',
  as: 'agent'
});

module.exports = AgentBankDetail;
