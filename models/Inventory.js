const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Inventory = sequelize.define('Inventory', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  product_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'products', key: 'id' }
  },
  branch_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'branches', key: 'id' }
  },
  quantity_on_hand: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false,
    defaultValue: 0
  },
  reserved_quantity: {
    type: DataTypes.DECIMAL(10, 2),
    defaultValue: 0
  },
  available_quantity: {
    type: DataTypes.VIRTUAL,
    get() {
      return this.quantity_on_hand - this.reserved_quantity;
    }
  },
  reorder_point: {
    type: DataTypes.INTEGER,
    defaultValue: 10
  },
  reorder_quantity: {
    type: DataTypes.INTEGER,
    defaultValue: 50
  },
  last_counted_at: {
    type: DataTypes.DATE
  },
  last_counted_by: {
    type: DataTypes.UUID,
    references: { model: 'users', key: 'id' }
  }
}, {
  tableName: 'inventory',
  indexes: [
    { fields: ['product_id', 'branch_id'], unique: true },
    { fields: ['branch_id'] }
  ]
});

module.exports = Inventory;
