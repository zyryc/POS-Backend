const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Payment = sequelize.define('Payment', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  sale_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'sales', key: 'id' }
  },
  payment_method: {
    type: DataTypes.ENUM('cash', 'card', 'mpesa', 'bank_transfer', 'cheque', 'store_credit'),
    allowNull: false
  },
  amount: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false
  },
  reference_number: {
    type: DataTypes.STRING(100)
  },
  card_last_four: {
    type: DataTypes.STRING(4)
  },
  card_type: {
    type: DataTypes.STRING(20)
  },
  mpesa_receipt: {
    type: DataTypes.STRING(50)
  },
  status: {
    type: DataTypes.ENUM('pending', 'completed', 'failed', 'refunded'),
    defaultValue: 'completed'
  },
  payment_date: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  processed_by: {
    type: DataTypes.UUID,
    references: { model: 'users', key: 'id' }
  },
  notes: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'payments',
  indexes: [
    { fields: ['sale_id'] },
    { fields: ['payment_method'] },
    { fields: ['reference_number'] }
  ]
});

module.exports = Payment;
