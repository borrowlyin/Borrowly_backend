// models/LoanBankAssignment.js
const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const LoanBankAssignment = sequelize.define(
  "LoanBankAssignment",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: () => uuidv4(),
      primaryKey: true,
    },
    loan_id: {
      type: DataTypes.UUID,
      allowNull: false,
    },
    loan_type: {
      type: DataTypes.STRING(100), // e.g., "personal_loans"
      allowNull: false,
    },
    bank_id: {
      type: DataTypes.UUID,
      allowNull: true, // Allow null for manual entries
    },
    assigned_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
     bank_status: {
      type: DataTypes.ENUM("pending", "approved", "rejected"),
      allowNull: false,
      defaultValue: "pending",
      comment: "Loan application status for this bank",
    },
    rejection_reason: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Reason for rejection if status is rejected",
    },
    is_manual_entry: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: "TRUE if bank details were entered manually, FALSE if selected from dropdown",
    },
    manual_bank_name: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Bank name when manually entered by admin",
    },
    manual_ifsc_code: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: "IFSC code when manually entered by admin",
    },
    manual_branch: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: "Branch name when manually entered by admin",
    },
    manual_account_number: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: "Account number when manually entered by admin",
    },
  },
  {
    tableName: "loan_bank_assignments",
    timestamps: false,
  }
);

module.exports = LoanBankAssignment;
