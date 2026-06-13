const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Sale = sequelize.define('Sale', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  organization_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'organizations', key: 'id' }
  },
  branch_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'branches', key: 'id' }
  },
  transaction_id: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false
  },
  receipt_number: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false
  },
  customer_id: {
    type: DataTypes.UUID,
    references: { model: 'customers', key: 'id' }
  },
  cashier_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' }
  },
  cash_register_session_id: {
    type: DataTypes.UUID,
    references: { model: 'cash_register_sessions', key: 'id' }
  },
  sale_date: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  status: {
    type: DataTypes.ENUM('pending', 'completed', 'cancelled', 'refunded', 'partial_refund'),
    defaultValue: 'completed'
  },
  subtotal: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  discount_amount: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  discount_percentage: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0
  },
  tax_amount: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  total: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false
  },
  amount_paid: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  change_amount: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  payment_status: {
    type: DataTypes.ENUM('paid', 'partial', 'unpaid'),
    defaultValue: 'paid'
  },
  notes: {
    type: DataTypes.TEXT
  },
  refund_reason: {
    type: DataTypes.TEXT
  },
  refunded_by: {
    type: DataTypes.UUID,
    references: { model: 'users', key: 'id' }
  },
  refunded_at: {
    type: DataTypes.DATE
  },
  cancelled_by: {
    type: DataTypes.UUID,
    references: { model: 'users', key: 'id' }
  },
  cancelled_at: {
    type: DataTypes.DATE
  },
  metadata: {
    type: DataTypes.JSON,
    defaultValue: {}
  }
}, {
  tableName: 'sales',
  indexes: [
    { fields: ['transaction_id'] },
    { fields: ['receipt_number'] },
    { fields: ['sale_date'] },
    { fields: ['status'] },
    { fields: ['customer_id'] },
    { fields: ['cashier_id'] },
    { fields: ['organization_id', 'branch_id'] }
  ]
});

module.exports = Sale;
