const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const InsuranceLoan = sequelize.define(
  "insurance_loan",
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
      field: "generateduserid",
    },
    fullname: {
      type: DataTypes.STRING(150),
      allowNull: false,
      defaultValue: "",
      field: "fullname",
    },
    mobile: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "",
      field: "mobile",
    },
    dob: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "",
      field: "dob",
    },
    gender: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "",
      field: "gender",
    },
    employment_type: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "",
      field: "employmenttype", 
    },
    annual_income: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "",
      field: "annualincome",
    },
    desiredloanamount: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "",
      field: "desiredloanamount",
    },
    city: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: "",
      field: "city",
    },
    pincode: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "",
      field: "pincode",
    },
    tobacco_usage: {
      type: DataTypes.STRING(10),
      allowNull: false,
      defaultValue: "no",
      field: "tobaccousage",
    },
    aadhaar_url: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
      field: "aadhaar_url",
    },
    pan_url: {
      type: DataTypes.STRING(500),
      allowNull: true,
      field: "pan_url",
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "pending",
      field: "status",
    },
    reason: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: "",
      field: "reason",
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
    updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "updated_at",
    },
  },
  {
    tableName: "insurance_loans",
    timestamps: false,
  }
);

module.exports = InsuranceLoan;
