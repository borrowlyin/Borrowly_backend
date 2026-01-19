const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const TrainingVideo = sequelize.define("TrainingVideo", {
  id: {
    type: DataTypes.BIGINT,
    autoIncrement: true,
    primaryKey: true,
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  video_url: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  banner_url: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  package_type: {
    type: DataTypes.ENUM('basic', 'standard', 'premium'),
    allowNull: false,
  },
  video_order: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    allowNull: false,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: "training_videos",
  timestamps: false,
});

module.exports = TrainingVideo;
