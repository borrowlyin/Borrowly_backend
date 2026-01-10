const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const TrainingPackage = sequelize.define("TrainingPackage", {
  id: {
    type: DataTypes.BIGINT,
    autoIncrement: true,
    primaryKey: true,
  },
  package_type: {
    type: DataTypes.ENUM('basic', 'standard', 'premium'),
    allowNull: false,
    unique: true,
  },
  name: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  duration: {
    type: DataTypes.STRING(100),
    allowNull: true,
  },
  total_lessons: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  banner_url: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: "training_packages",
  timestamps: false,
});

module.exports = TrainingPackage;
