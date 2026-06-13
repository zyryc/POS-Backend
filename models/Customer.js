const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Customer = sequelize.define('Customer', {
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
  customer_code: {
    type: DataTypes.STRING(20),
    unique: true
  },
  first_name: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  last_name: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  email: {
    type: DataTypes.STRING(100),
    validate: { isEmail: true }
  },
  phone: {
    type: DataTypes.STRING(20),
    allowNull: false
  },
  address: {
    type: DataTypes.TEXT
  },
  city: {
    type: DataTypes.STRING(50)
  },
  date_of_birth: {
    type: DataTypes.DATEONLY
  },
  customer_group_id: {
    type: DataTypes.UUID,
    references: { model: 'customer_groups', key: 'id' }
  },
  loyalty_points: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  store_credit: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  total_spent: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  total_purchases: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  last_purchase_date: {
    type: DataTypes.DATE
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  notes: {
    type: DataTypes.TEXT
  },
  metadata: {
    type: DataTypes.JSON,
    defaultValue: {}
  }
}, {
  tableName: 'customers',
  indexes: [
    { fields: ['customer_code'] },
    { fields: ['phone'] },
    { fields: ['email'] }
  ]
});

module.exports = Customer;
