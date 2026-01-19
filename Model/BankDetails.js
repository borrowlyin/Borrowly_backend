const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const BankDetails = sequelize.define("BankDetails", {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true,
  },
  bank_id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    allowNull: false,
    unique: true,
  },
  fullname: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  phonenumber: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  designation: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  profilephoto: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  bankname: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  branchname: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  ifsccode: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  bankaddress: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  city: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  state: {
    type: DataTypes.STRING(150),
    allowNull: false,
  },
  pincode: {
    type: DataTypes.STRING(20),
    allowNull: false,
  },
  idprooftype: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  loantype: {
    type: DataTypes.STRING(250),
    allowNull: true,
  },
  password: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  newpassword: {
    type: DataTypes.STRING(250),
    allowNull: false,
  },
  otp: {
    type: DataTypes.STRING(60),
    allowNull: true,
  },
  otp_expiry: {
    type: DataTypes.BIGINT,
    allowNull: true,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: "bankdetails",
  timestamps: false,
});

module.exports = BankDetails;
