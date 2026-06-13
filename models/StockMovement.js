const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const StockMovement = sequelize.define('StockMovement', {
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
  product_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'products', key: 'id' }
  },
  movement_type: {
    type: DataTypes.ENUM('purchase', 'sale', 'adjustment', 'transfer', 'return', 'damage', 'theft'),
    allowNull: false
  },
  reference_type: {
    type: DataTypes.STRING(50)
  },
  reference_id: {
    type: DataTypes.UUID
  },
  quantity: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  quantity_before: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  quantity_after: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: false
  },
  unit_cost: {
    type: DataTypes.DECIMAL(15, 2)
  },
  total_cost: {
    type: DataTypes.DECIMAL(15, 2)
  },
  movement_date: {
    type: DataTypes.DATE,
    allowNull: false,
    defaultValue: DataTypes.NOW
  },
  created_by: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'users', key: 'id' }
  },
  notes: {
    type: DataTypes.TEXT
  }
}, {
  tableName: 'stock_movements',
  indexes: [
    { fields: ['product_id'] },
    { fields: ['branch_id'] },
    { fields: ['movement_type'] },
    { fields: ['movement_date'] },
    { fields: ['reference_type', 'reference_id'] }
  ]
});

module.exports = StockMovement;