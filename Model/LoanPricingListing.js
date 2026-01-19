const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const LoanPricingListing = sequelize.define("LoanPricingListing", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  loan_id: {
    type: DataTypes.STRING(50),
    allowNull: false,
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  mrp: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
  },
  referral: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  gst: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  base_price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: "loan_pricing_listings",
  timestamps: false,
});

module.exports = LoanPricingListing;