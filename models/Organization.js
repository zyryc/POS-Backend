const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Organization = sequelize.define('Organization', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  name: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  business_type: {
    type: DataTypes.STRING(50)
  },
  tax_number: {
    type: DataTypes.STRING(50)
  },
  email: {
    type: DataTypes.STRING(100),
    validate: { isEmail: true }
  },
  phone: {
    type: DataTypes.STRING(20)
  },
  address: {
    type: DataTypes.TEXT
  },
  city: {
    type: DataTypes.STRING(50)
  },
  country: {
    type: DataTypes.STRING(50)
  },
  logo: {
    type: DataTypes.STRING(255)
  },
  currency: {
    type: DataTypes.STRING(3),
    defaultValue: 'KES'
  },
  tax_rate: {
    type: DataTypes.DECIMAL(5, 4),
    defaultValue: 0.16
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  settings: {
    type: DataTypes.JSON,
    defaultValue: {}
  }
}, {
  tableName: 'organizations'
});

module.exports = Organization;