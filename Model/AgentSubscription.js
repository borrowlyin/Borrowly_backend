const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const AgentSubscription = sequelize.define("AgentSubscription", {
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
  plan: {
    type: DataTypes.ENUM("BASIC", "STANDARD", "PREMIUM"),
    allowNull: false,
  },
  amount: {
    type: DataTypes.INTEGER,
    allowNull: false,
  },
  payment_status: {
    type: DataTypes.ENUM("PENDING", "SUCCESS", "FAILED"),
    defaultValue: "PENDING",
    allowNull: false,
  },
  razorpay_payment_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  razorpay_order_id: {
    type: DataTypes.STRING(255),
    allowNull: true,
  },
  purchased_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: "agent_subscriptions",
  timestamps: false,
});

module.exports = AgentSubscription;
