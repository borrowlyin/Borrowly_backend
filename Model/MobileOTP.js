const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const MobileOTP = sequelize.define("MobileOTP", {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true,
  },
  phone: {
    type: DataTypes.STRING(15),
    allowNull: true,
    validate: {
      notEmptyIfProvided(value) {
        if (value !== null && value !== undefined && String(value).trim() === "") {
          throw new Error("Phone number cannot be empty if provided");
        }
      },
      isNumericIfProvided(value) {
        if (value !== null && value !== undefined && value !== "" && !/^\+?\d+$/.test(String(value).trim())) {
          throw new Error("Phone must contain only digits and optional leading +");
        }
      },
    },
  },
  otp_hash: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  created_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW,
  },
  expires_at: {
    type: DataTypes.DATE,
    allowNull: false,
  },
  verified: {
    type: DataTypes.BOOLEAN,
    allowNull: false,
    defaultValue: false,
  },
  used_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
  email: {
    type: DataTypes.STRING(255),
    allowNull: true,
    validate: {
      isEmailIfProvided(value) {
        if (value !== null && value !== undefined && String(value).trim() !== "") {
          const emailVal = String(value).trim();
          const simpleEmailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!simpleEmailRx.test(emailVal)) {
            throw new Error("Email is not a valid email address");
          }
        }
      },
    },
  },
}, {
  tableName: "otp_verifications",
  timestamps: false,
  indexes: [
    { fields: ["phone"] },
    { fields: ["email"] },
    { fields: ["expires_at"] },
  ],
  hooks: {
    // inside your model options -> hooks
beforeValidate: function(instance, options) {
  // Defensive normalization: trim strings and convert empty to null
  if (instance.phone !== null && instance.phone !== undefined && typeof instance.phone === "string") {
    instance.phone = instance.phone.trim();
    if (instance.phone === "") instance.phone = null;
  }

  if (instance.email !== null && instance.email !== undefined && typeof instance.email === "string") {
    instance.email = instance.email.trim().toLowerCase();
    if (instance.email === "") instance.email = null;
  }
},

  },
  validate: {
    phoneOrEmailExists() {
      // use getDataValue for clarity
      const phoneVal = this.getDataValue("phone");
      const emailVal = this.getDataValue("email");

      const phoneEmpty = phoneVal === null || phoneVal === undefined || String(phoneVal).trim() === "";
      const emailEmpty = emailVal === null || emailVal === undefined || String(emailVal).trim() === "";

      if (phoneEmpty && emailEmpty) {
        throw new Error("Either phone or email must be provided.");
      }
      if (!phoneEmpty && !emailEmpty) {
        throw new Error("Provide only one identifier: phone OR email, not both.");
      }
    },
  },
});

module.exports = MobileOTP;
