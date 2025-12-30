const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const OtpChangeRequest = sequelize.define("OtpChangeRequest", {
  id: {
    type: DataTypes.BIGINT,
    autoIncrement: true,
    primaryKey: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  otp_hash: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  expires_at: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    allowNull: false,
  }
}, {
  tableName: "otp_change_requests",
  timestamps: false, 
});

module.exports = OtpChangeRequest;
