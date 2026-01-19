const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const HomeLoan = sequelize.define(
  "HomeLoan",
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
    employmenttype: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    netannualincome: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    overallworkexperience: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    currentbusinessvintage: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    primarybankaccount: { type: DataTypes.STRING(150), allowNull: false, defaultValue: "" },
    propertytype: { type: DataTypes.STRING(150), allowNull: false, defaultValue: "" },
    desiredloanamount: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    adharurl: { type: DataTypes.JSON, allowNull: true, defaultValue: null },
    panurl: { type: DataTypes.STRING(500), allowNull: false, defaultValue: "" },
    bankstatement_url: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
    },
    payslip_url: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
    },
    residencecity: { type: DataTypes.STRING(100), allowNull: false, defaultValue: "" },
    pincode: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "" },
    status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: "pending" },
    reason: { type: DataTypes.STRING(255), allowNull: false, defaultValue: "" },
    ord_id: { type: DataTypes.STRING(100), allowNull: true },
    payment_status: { type: DataTypes.STRING(50), allowNull: true, defaultValue: "pending" },
    referralcode: { type: DataTypes.STRING(50), allowNull: true },
    created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    updated_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    
  },
  {
    tableName: "home_loans",
    timestamps: false,
  }
);


module.exports = HomeLoan;
