// models/BorrowerCustomerDetails.js
const { DataTypes } = require("sequelize");
const sequelize = require("../config/db");

const BorrowerCustomerDetails = sequelize.define(
  "BorrowerCustomerDetails",
  {
    Customer_ID: {
      // keep attribute name for backward-compat in your JS code
      type: DataTypes.BIGINT,
      primaryKey: true,
      allowNull: false,
      defaultValue: sequelize.literal(
        "(1000000000 + floor(random() * 9000000000)::bigint)"
      ),
      field: "customer_id" // <-- actual DB column name (lowercase/snake_case)
    },
    Fullname: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "fullname"
    },
    Dateofbirth: {
      type: DataTypes.DATEONLY,
      allowNull: true,
      field: "dateofbirth"
    },
    EmailID: {
      type: DataTypes.STRING(255),
      allowNull: false,
      unique: true,
      field: "emailid"
    },
    Pancard: {
      type: DataTypes.STRING(20),
      allowNull: true,
      unique: true,
      field: "pancard"
    },
    Address: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "address"
    },
    Pincode: {
      type: DataTypes.STRING(10),
      allowNull: true,
      field: "pincode"
    },
    Employment_type: {
      type: DataTypes.STRING(100),
      allowNull: true,
      field: "employment_type"
    },
    Employment_details: {
      type: DataTypes.TEXT,
      allowNull: true,
      field: "employment_details"
    },
    Password: {
      type: DataTypes.STRING(255),
      allowNull: false,
      field: "password"
    },
    Created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "created_at"
    },
    Updated_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      field: "updated_at"
    },
    Phonenumber: {
  type: DataTypes.STRING(15),
  allowNull: false,
unique: true,
  field: "phonenumber"
}
  },
  {
    tableName: "Borrower_Customer_details",
    timestamps: false
  }
);

module.exports = BorrowerCustomerDetails;

