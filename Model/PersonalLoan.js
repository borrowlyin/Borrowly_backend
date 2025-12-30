const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const { v4: uuidv4 } = require("uuid");

const PersonalLoan = sequelize.define(
  "PersonalLoan",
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
    fullname: {
      type: DataTypes.STRING(150),
      allowNull: false,
      defaultValue: "",
    },
    mobile: {
      type: DataTypes.STRING(20),
      allowNull: false,
      defaultValue: "",
    },
    currentcompany: {
      type: DataTypes.STRING(150),
      allowNull: false,
      defaultValue: "",
    },
    employmenttype: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: "",
    },
    residencecity: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: "",
    },
    grossannualincome: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "",
    },

    desiredloanamount: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "",
    },

    referralcode: {
      type: DataTypes.STRING(50),
      allowNull: true,
      defaultValue: null,
    },

    adharurl: {
      type: DataTypes.JSON,
      allowNull: true,
      defaultValue: null,
    },

    panurl: {
      type: DataTypes.STRING(500),
      allowNull: false,
      defaultValue: "",
    },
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
    // Business-specific fields
    businessdesiredloanamount: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "",
    },

    // Payment fields
    ord_id: {
      type: DataTypes.STRING(100),
      allowNull: true,
      defaultValue: null,
    },
    payment_status: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "Pending", // Possible values: Pending, Paid, Failed
    },

    businessgrossannualincome: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "",
    },
    businessresidencecity: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: "",
    },
    currentbusinessvintage: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "",
    },
    pledgeassets: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },

    // Professional-specific field
    professionaltype: {
      type: DataTypes.STRING(100),
      allowNull: false,
      defaultValue: "",
    },

    // Status fields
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
    tableName: "personal_loans",
    timestamps: false,
  }
);

module.exports = PersonalLoan;
