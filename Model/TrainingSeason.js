const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");
const TrainingVideo = require("./TrainingVideo");

const TrainingSeason = sequelize.define("TrainingSeason", {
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
  tableName: "training_seasons",
  timestamps: false,
});

TrainingSeason.hasMany(TrainingVideo, { foreignKey: 'season_id', as: 'videos' });

module.exports = TrainingSeason;
