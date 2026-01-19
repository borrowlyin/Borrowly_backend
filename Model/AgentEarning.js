const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const AgentEarning = sequelize.define(
  "AgentEarning",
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
    source: {
      type: DataTypes.ENUM('REFERRAL_COMMISSION', 'LOAN', 'BONUS'),
      allowNull: false,
    },
    referral_id: {
      type: DataTypes.BIGINT,
      allowNull: true,
      references: {
        model: "referrals",
        key: "id",
      },
    },
    subscription_id: {
      type: DataTypes.BIGINT,
      allowNull: true,
      references: {
        model: "agent_subscriptions",
        key: "id",
      },
    },
    referred_agent_id: {
      type: DataTypes.BIGINT,
      allowNull: true,
      references: {
        model: "agent_registration",
        key: "id",
      },
    },
    loan_type: {
      type: DataTypes.ENUM("PERSONAL", "HOME", "EDUCATION", "BUSINESS", "VEHICLE", "GOLD", "INSURANCE"),
      allowNull: true,
    },
    loan_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: true,
    },
    commission_rate: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      comment: "Commission percentage applied",
    },
    commission_amount: {
      type: DataTypes.DECIMAL(15, 2),
      allowNull: false,
    },
    payout_status: {
      type: DataTypes.ENUM("PENDING", "APPROVED", "PAID", "REJECTED"),
      defaultValue: "PENDING",
      allowNull: false,
    },
    approved_by: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    approved_at: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    payout_date: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    payout_reference: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Transaction ID or reference number",
    },
    notes: {
      type: DataTypes.TEXT,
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
    tableName: "agent_earnings",
    timestamps: false,
    indexes: [
      { fields: ["agent_id"] },
      { fields: ["payout_status"] },
      { fields: ["source"] },
    ],
  }
);

// Initialize associations immediately
const AgentRegistration = require('./Agent');

AgentEarning.belongsTo(AgentRegistration, {
  foreignKey: 'agent_id',
  as: 'agent'
});

AgentEarning.belongsTo(AgentRegistration, {
  foreignKey: 'referred_agent_id',
  as: 'referredAgent'
});

module.exports = AgentEarning;
