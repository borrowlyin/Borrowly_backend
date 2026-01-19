const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const BusinessLoan = sequelize.define(
  "BusinessLoan",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: () => uuidv4(),
      primaryKey: true,
    },
    generateduserid: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: "",
    },
    fullname: { type: DataTypes.STRING(150), allowNull: false, defaultValue: "" },
    mobile: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "" },
    currentcompany: { type: DataTypes.STRING(150), allowNull: false, defaultValue: "" },
    employmenttype: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    residencecity: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    grossannualincome: { type: DataTypes.STRING(50), allowNull: false, defaultValue: "" },
    additionalloan: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "no" },
    companytype: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    desiredloanamount: { type: DataTypes.STRING(50), allowNull: false, defaultValue: "" },
    grossannualturnover: { type: DataTypes.STRING(50), allowNull: false, defaultValue: "" },
    industrytype: { type: DataTypes.STRING(150), allowNull: false, defaultValue: "" },
    subindustrytype: { type: DataTypes.STRING(150), allowNull: false, defaultValue: "" },
    natureofbusiness: { type: DataTypes.STRING(150), allowNull: false, defaultValue: "" },
    yearsinbusiness: { type: DataTypes.STRING(50), allowNull: false, defaultValue: "" },
    loanreason: { type: DataTypes.STRING(255), allowNull: false, defaultValue: "" },
    pledgeassets: { type: DataTypes.STRING(500), allowNull: false, defaultValue: "" },
    adharurl: { type: DataTypes.JSON, allowNull: true, defaultValue: null },
    pan_url: { type: DataTypes.STRING(500), allowNull: true },
    bankstatement_url: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
    },
    income_documents: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "pending",
    },
    reason: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: "",
    },
    ord_id: { type: DataTypes.STRING(100), allowNull: true },
    payment_status: { type: DataTypes.STRING(50), allowNull: true, defaultValue: "pending" },
    referralcode: { type: DataTypes.STRING(50), allowNull: true },

    // Timestamps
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
    tableName: "business_loans",
    timestamps: false,
  }
);

module.exports = BusinessLoan;
