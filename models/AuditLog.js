const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const AuditLog = sequelize.define('AuditLog', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true
  },
  user_id: {
    type: DataTypes.UUID,
    references: { model: 'users', key: 'id' }
  },
  organization_id: {
    type: DataTypes.UUID,
    references: { model: 'organizations', key: 'id' }
  },
  branch_id: {
    type: DataTypes.UUID,
    references: { model: 'branches', key: 'id' }
  },
  action: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  resource: {
    type: DataTypes.STRING(50),
    allowNull: false
  },
  resource_id: {
    type: DataTypes.UUID
  },
  old_values: {
    type: DataTypes.JSON
  },
  new_values: {
    type: DataTypes.JSON
  },
  ip_address: {
    type: DataTypes.STRING(45)
  },
  user_agent: {
    type: DataTypes.TEXT
  },
  method: {
    type: DataTypes.STRING(10)
  },
  url: {
    type: DataTypes.STRING(255)
  },
  status_code: {
    type: DataTypes.INTEGER
  },
  request_body: {
    type: DataTypes.JSON
  },
  response_body: {
    type: DataTypes.JSON
  }
}, {
  tableName: 'audit_logs',
  updatedAt: false,
  indexes: [
    { fields: ['user_id'] },
    { fields: ['action'] },
    { fields: ['resource'] },
    { fields: ['created_at'] }
  ]
});

module.exports = AuditLog;