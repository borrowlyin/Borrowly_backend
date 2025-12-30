const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const AgentRegistration = sequelize.define("AgentRegistration", {
  id: {
    type: DataTypes.BIGINT,
    autoIncrement: true,
    primaryKey: true,
  },
  full_name: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING(15),
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  password: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  professional_type: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  id_type: {
    type: DataTypes.ENUM("PAN", "AADHAAR", "UNKNOWN"), 
    allowNull: true,
  },
  id_number: {
    type: DataTypes.STRING(64),
    allowNull: true,
  },
  door_no: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  state: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  city: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  pin_code: {
    type: DataTypes.STRING(12),
    allowNull: true,
  },
  documents: {
    type: DataTypes.JSONB,
    allowNull: true,
  },
  guide_code: {
    type: DataTypes.STRING(64),
    allowNull: false,
    unique: true,
  },
  referred_by: {
    type: DataTypes.STRING(64),
    allowNull: true,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    allowNull: false,
  },
  modified_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
    allowNull: false,
  },
  approval: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false,
  },
  AadharURL:{
   type: DataTypes.TEXT,
    allowNull: true,
  },
      PanURL:{
    type: DataTypes.TEXT,
    allowNull: true,
  },
    ProfileURL:{
    type: DataTypes.TEXT,
    allowNull: true,
  },
  training_progress: {
    type: DataTypes.JSONB,
    defaultValue: { completed: 0, videos: [false, false, false] },
    allowNull: true,
  },
  dashboard_unlocked: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false,
  },
}, {
  tableName: "agent_registration", 
  timestamps: false, 
});

module.exports = AgentRegistration;
