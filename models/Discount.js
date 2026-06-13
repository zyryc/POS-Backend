const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Discount = sequelize.define('Discount', {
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
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  code: {
    type: DataTypes.STRING(50),
    unique: true
  },
  type: {
    type: DataTypes.ENUM('percentage', 'fixed', 'buy_x_get_y'),
    allowNull: false
  },
  value: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  applies_to: {
    type: DataTypes.ENUM('all', 'categories', 'products', 'total'),
    defaultValue: 'all'
  },
  min_purchase_amount: {
    type: DataTypes.DECIMAL(15, 2),
    defaultValue: 0
  },
  max_discount_amount: {
    type: DataTypes.DECIMAL(15, 2)
  },
  start_date: {
    type: DataTypes.DATE,
    allowNull: false
  },
  end_date: {
    type: DataTypes.DATE
  },
  usage_limit: {
    type: DataTypes.INTEGER
  },
  usage_count: {
    type: DataTypes.INTEGER,
    defaultValue: 0
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  conditions: {
    type: DataTypes.JSON,
    defaultValue: {}
  }
}, {
  tableName: 'discounts'
});

module.exports = Discount;