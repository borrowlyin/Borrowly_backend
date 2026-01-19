const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const AgentVideoProgress = sequelize.define("AgentVideoProgress", {
  id: {
    type: DataTypes.BIGINT,
    autoIncrement: true,
    primaryKey: true,
  },
  agent_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    references: {
      model: "agent_registration",
      key: "id",
    },
  },
  video_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    references: {
      model: "training_videos",
      key: "id",
    },
  },
  completed: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
    allowNull: false,
  },
  completed_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  watched_seconds: {
    type: DataTypes.INTEGER,
    defaultValue: 0,
    allowNull: false,
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: "agent_video_progress",
  timestamps: false,
  indexes: [
    {
      unique: true,
      fields: ['agent_id', 'video_id']
    }
  ]
});

module.exports = AgentVideoProgress;