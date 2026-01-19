const { DataTypes } = require("sequelize");
const { v4: uuidv4 } = require("uuid");
const sequelize = require("../config/db"); // adjust path as needed

const CareerApplication = sequelize.define(
  "CareerApplication",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: () => uuidv4(),
      primaryKey: true,
    },
    generatedUserId: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "",
      field: "generateduserid",
    },
    firstName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "first_name",
    },
    lastName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "last_name",
    },
    email: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    phone: {
      type: DataTypes.STRING(20),
      allowNull: false,
    },
    cvUrl: {
      type: DataTypes.STRING(500), // store CV public URL
      allowNull: true,
      field: "cv_url",
    },
    assistance: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    jobRole: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "job_role",
    },
    team: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "team",
    },
    location: {
      type: DataTypes.STRING(255),
      allowNull: true,
      field: "location",
    },
    privacy: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    status: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: "Pending",
    },
    reason: {
      type: DataTypes.STRING,
      allowNull: true,
      defaultValue: "",
    },
    createdAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at",
    },
    updatedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "updated_at",
    },
  },
  {
    tableName: "career_applications",
    timestamps: false,
  }
);

module.exports = CareerApplication;
