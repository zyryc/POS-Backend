const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CashRegisterSession = sequelize.define('CashRegisterSession', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  cash_register_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'cash_registers', key: 'id' }
  },
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' }
  },
  opening_amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false
  },
  closing_amount: {
    type: DataTypes.DECIMAL(15, 2)
  },
  expected_amount: {
    type: DataTypes.DECIMAL(15, 2)
  },
  difference: {
    type: DataTypes.DECIMAL(15, 2)
  },
  total_sales: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  total_refunds: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  cash_sales: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  card_sales: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  mpesa_sales: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  opened_at: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  closed_at: {
    type: DataTypes.DATE
  },
  status: {
    type: DataTypes.ENUM('open', 'closed'),
    defaultValue: 'open'
  },
  notes: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'cash_register_sessions',
  indexes: [
    { fields: ['cash_register_id'] },
    { fields: ['user_id'] },
    { fields: ['status'] }
  ]
});

module.exports = CashRegisterSession;