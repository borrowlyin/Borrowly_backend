const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const GoldLoan = sequelize.define(
  "GoldLoan",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: () => uuidv4(),
      primaryKey: true,
    },
    full_name: { type: DataTypes.STRING(80), allowNull: false, defaultValue: "" },
    mobile: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "" },
    email: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    current_address: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    permanent_address: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    pan_card_url: { type: DataTypes.TEXT, allowNull: false, defaultValue: "" },
    aadhar_card_url: { type: DataTypes.JSON, allowNull: true, defaultValue: null },
    bankstatement_url: { type: DataTypes.TEXT, allowNull: true, defaultValue: null },
    loan_amount: { type: DataTypes.DECIMAL(15, 2), allowNull: false, defaultValue: 0 },
    gold_weight: { type: DataTypes.DECIMAL(10, 2), allowNull: false, defaultValue: 0 },
    terms_and_conditions: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    generated_user_id: { type: DataTypes.STRING(50), allowNull: false, defaultValue: "" },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "pending" },
    reason: { type: DataTypes.STRING(255), allowNull: false, defaultValue: "" },
    ord_id: { type: DataTypes.STRING(100), allowNull: true },
    payment_status: { type: DataTypes.STRING(50), allowNull: true, defaultValue: "pending" },
    referralcode: { type: DataTypes.STRING(50), allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  },
  {
    tableName: "gold_loans",
    timestamps: false,
  }
);

module.exports = GoldLoan;
