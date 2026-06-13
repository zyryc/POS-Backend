const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const CashRegister = sequelize.define('CashRegister', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  branch_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: 'branches', key: 'id' }
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  register_number: {
    type: DataTypes.STRING(20),
    unique: true,
    allowNull: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  current_status: {
    type: DataTypes.ENUM('open', 'closed'),
    defaultValue: 'closed'
  }
}, {
  tableName: 'cash_registers'
});

module.exports = CashRegister;
