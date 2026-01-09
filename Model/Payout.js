const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Payout = sequelize.define('Payout', {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },
  agent_id: {
    type: DataTypes.BIGINT,
    allowNull: false,
    references: {
      model: 'agent_registration',
      key: 'id'
    }
  },
  bank_detail_id: {
    type: DataTypes.BIGINT,
    references: {
      model: 'agent_bank_details',
      key: 'id'
    }
  },
  amount: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  payout_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  status: {
    type: DataTypes.STRING(50),
    defaultValue: 'pending'
  },
  razorpay_payout_id: {
    type: DataTypes.STRING(100)
  },
  utr_number: {
    type: DataTypes.STRING(100)
  },
  failure_reason: {
    type: DataTypes.TEXT
  },
  notes: {
    type: DataTypes.TEXT
  },
  created_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  },
  updated_at: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW
  }
}, {
  tableName: 'payouts',
  timestamps: false
});

module.exports = Payout;
