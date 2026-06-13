const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Product = sequelize.define('Product', {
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
  category_id: {
    type: DataTypes.UUID,
    references: { model: 'categories', key: 'id' }
  },
  brand_id: {
    type: DataTypes.UUID,
    references: { model: 'brands', key: 'id' }
  },
  supplier_id: {
    type: DataTypes.UUID,
    references: { model: 'suppliers', key: 'id' }
  },
  name: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  sku: {
    type: DataTypes.STRING(50),
    unique: true,
    allowNull: false
  },
  barcode: {
    type: DataTypes.STRING(50),
    unique: true
  },
  description: {
    type: DataTypes.TEXT
  },
  unit: {
    type: DataTypes.STRING(20),
    defaultValue: 'pcs'
  },
  cost_price: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false,
    defaultValue: 0
  },
  selling_price: {
    type: DataTypes.DECIMAL(15, 2),
    allowNull: false
  },
  markup_percentage: {
    type: DataTypes.DECIMAL(5, 2)
  },
  tax_rate: {
    type: DataTypes.DECIMAL(5, 4),
    defaultValue: 0.16
  },
  is_taxable: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  has_variants: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  track_inventory: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  low_stock_threshold: {
    type: DataTypes.INTEGER,
    defaultValue: 10
  },
  image_url: {
    type: DataTypes.STRING(255)
  },
  images: {
    type: DataTypes.JSON,
    defaultValue: []
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  is_featured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  meta_data: {
    type: DataTypes.JSON,
    defaultValue: {}
  },
  created_by: {
    type: DataTypes.UUID,
    references: { model: 'users', key: 'id' }
  },
  updated_by: {
    type: DataTypes.UUID,
    references: { model: 'users', key: 'id' }
  },
  deleted_at: {
    type: DataTypes.DATE
  }
}, {
  tableName: 'products',
  paranoid: true,
  indexes: [
    { fields: ['sku'] },
    { fields: ['barcode'] },
    { fields: ['name'] },
    { fields: ['category_id'] },
    { fields: ['organization_id'] }
  ]
});

module.exports = Product;