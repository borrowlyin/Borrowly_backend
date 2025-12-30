const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const Payment = sequelize.define(
  "payments",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: () => uuidv4(),
      primaryKey: true,
    },
    razorpay_payment_id: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    razorpay_order_id: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    currency: {
      type: DataTypes.STRING(5),
      defaultValue: "INR",
    },
    status: {
      type: DataTypes.STRING(50),
      allowNull: false,
      index: true,
    },
    method: {
      type: DataTypes.STRING(50),
    },
    description: {
      type: DataTypes.STRING,
    },
    email: {
      type: DataTypes.STRING,
    },
    contact: {
      type: DataTypes.STRING,
    },
    vpa: {
      type: DataTypes.STRING,
    },
    fee: {
      type: DataTypes.INTEGER,
    },
    tax: {
      type: DataTypes.INTEGER,
    },
    refund_status: {
      type: DataTypes.STRING,
    },
    amount_refunded: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    international: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
    },
    captured: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      index: true,
    },
    notes: {
      type: DataTypes.JSONB, 
    },
    acquirer_data: {
      type: DataTypes.JSONB,
    },
    error_code: {
      type: DataTypes.STRING,
    },
    error_description: {
      type: DataTypes.STRING,
    },
    created_at_unix: {
      type: DataTypes.BIGINT, 
    },
    loan_type: {
      type: DataTypes.STRING(100),
      index: true,
    },
  },
  {
    tableName: "payments",
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
     indexes: [
      { fields: ["status"] }, 
      { fields: ["captured"] },
      { fields: ["loan_type"] }, 
      { fields: ["created_at"] }, 
      { fields: ["captured", "loan_type"] }, 
    ],
  }
);

module.exports = Payment;
