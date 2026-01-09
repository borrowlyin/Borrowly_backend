const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const TrainingVideo = sequelize.define("TrainingVideo", {
  id: {
    type: DataTypes.BIGINT,
    autoIncrement: true,
    primaryKey: true,
  },
  season_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    references: {
      model: "training_seasons",
      key: "id",
    },
  },
  title: {
    type: DataTypes.STRING(255),
    allowNull: false,
  },
  url: {
    type: DataTypes.TEXT,
    allowNull: false,
  },
  order: {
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
