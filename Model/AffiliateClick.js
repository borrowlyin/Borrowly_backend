const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const AffiliateClick = sequelize.define(
  "AffiliateClick",
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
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
    referral_code: {
      type: DataTypes.STRING(50),
      allowNull: false,
      index: true,
    },
    loan_type: {
      type: DataTypes.ENUM(
        "PERSONAL",
        "HOME",
        "BUSINESS",
        "EDUCATION",
        "VEHICLE",
        "GOLD",
        "INSURANCE"
      ),
      allowNull: true,
    },
    ip_address: {
      type: DataTypes.STRING(45),
      allowNull: true,
    },
    user_agent: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    referrer: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    is_valid: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
    },
    clicked_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    tableName: "affiliate_clicks",
    timestamps: true,
    underscored: true,
    indexes: [
      {
        fields: ["agent_id"],
      },
      {
        fields: ["referral_code"],
      },
      {
        fields: ["clicked_at"],
      },
      {
        fields: ["ip_address", "user_agent", "clicked_at"],
      },
    ],
  }
);

module.exports = AffiliateClick;
