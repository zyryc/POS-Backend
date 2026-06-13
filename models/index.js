const sequelize = require('../config/database');

// Import all models
const User = require('./User');
const Role = require('./Role');
const Permission = require('./Permission');
const Organization = require('./Organization');
const Branch = require('./Branch');
const Product = require('./Product');
const Category = require('./Category');
const Brand = require('./Brand');
const Sale = require('./Sale');
const SaleItem = require('./SaleItem');
const Payment = require('./Payment');
const Inventory = require('./Inventory');
const StockMovement = require('./StockMovement');
const Customer = require('./Customer');
const Supplier = require('./Supplier');
const CashRegister = require('./CashRegister');
const CashRegisterSession = require('./CashRegisterSession');
const Discount = require('./Discount');
const PurchaseOrder = require('./PurchaseOrder');
const Expense = require('./Expense');
const AuditLog = require('./AuditLog');

// User-Role-Permission Associations
const UserRole = sequelize.define('UserRole', {}, { tableName: 'user_roles', timestamps: false });
const RolePermission = sequelize.define('RolePermission', {}, { tableName: 'role_permissions', timestamps: false });

User.belongsToMany(Role, { through: UserRole, as: 'roles', foreignKey: 'user_id' });
Role.belongsToMany(User, { through: UserRole, as: 'users', foreignKey: 'role_id' });

Role.belongsToMany(Permission, { through: RolePermission, as: 'permissions', foreignKey: 'role_id' });
Permission.belongsToMany(Role, { through: RolePermission, as: 'roles', foreignKey: 'permission_id' });

// Organization & Branch Associations
Organization.hasMany(Branch, { foreignKey: 'organization_id', as: 'branches' });
Branch.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });

Organization.hasMany(User, { foreignKey: 'organization_id', as: 'users' });
User.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });

Branch.hasMany(User, { foreignKey: 'branch_id', as: 'users' });
User.belongsTo(Branch, { foreignKey: 'branch_id', as: 'branch' });

// Product Associations
Organization.hasMany(Product, { foreignKey: 'organization_id', as: 'products' });
Product.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });

Category.hasMany(Product, { foreignKey: 'category_id', as: 'products' });
Product.belongsTo(Category, { foreignKey: 'category_id', as: 'category' });

Brand.hasMany(Product, { foreignKey: 'brand_id', as: 'products' });
Product.belongsTo(Brand, { foreignKey: 'brand_id', as: 'brand' });

Supplier.hasMany(Product, { foreignKey: 'supplier_id', as: 'products' });
Product.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

// Sale Associations
Organization.hasMany(Sale, { foreignKey: 'organization_id', as: 'sales' });
Sale.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });

Branch.hasMany(Sale, { foreignKey: 'branch_id', as: 'sales' });
Sale.belongsTo(Branch, { foreignKey: 'branch_id', as: 'branch' });

Customer.hasMany(Sale, { foreignKey: 'customer_id', as: 'sales' });
Sale.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });

User.hasMany(Sale, { foreignKey: 'cashier_id', as: 'sales' });
Sale.belongsTo(User, { foreignKey: 'cashier_id', as: 'cashier' });

Sale.hasMany(SaleItem, { foreignKey: 'sale_id', as: 'items' });
SaleItem.belongsTo(Sale, { foreignKey: 'sale_id', as: 'sale' });

Sale.hasMany(Payment, { foreignKey: 'sale_id', as: 'payments' });
Payment.belongsTo(Sale, { foreignKey: 'sale_id', as: 'sale' });

Product.hasMany(SaleItem, { foreignKey: 'product_id', as: 'saleItems' });
SaleItem.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

// Inventory Associations
Product.hasMany(Inventory, { foreignKey: 'product_id', as: 'inventory' });
Inventory.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

Branch.hasMany(Inventory, { foreignKey: 'branch_id', as: 'inventory' });
Inventory.belongsTo(Branch, { foreignKey: 'branch_id', as: 'branch' });

Product.hasMany(StockMovement, { foreignKey: 'product_id', as: 'stockMovements' });
StockMovement.belongsTo(Product, { foreignKey: 'product_id', as: 'product' });

// Cash Register Associations
Branch.hasMany(CashRegister, { foreignKey: 'branch_id', as: 'cashRegisters' });
CashRegister.belongsTo(Branch, { foreignKey: 'branch_id', as: 'branch' });

CashRegister.hasMany(CashRegisterSession, { foreignKey: 'cash_register_id', as: 'sessions' });
CashRegisterSession.belongsTo(CashRegister, { foreignKey: 'cash_register_id', as: 'cashRegister' });

User.hasMany(CashRegisterSession, { foreignKey: 'user_id', as: 'sessions' });
CashRegisterSession.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

CashRegisterSession.hasMany(Sale, { foreignKey: 'cash_register_session_id', as: 'sales' });
Sale.belongsTo(CashRegisterSession, { foreignKey: 'cash_register_session_id', as: 'session' });

// Customer Associations
Organization.hasMany(Customer, { foreignKey: 'organization_id', as: 'customers' });
Customer.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });

// Supplier & Purchase Order Associations
Organization.hasMany(Supplier, { foreignKey: 'organization_id', as: 'suppliers' });
Supplier.belongsTo(Organization, { foreignKey: 'organization_id', as: 'organization' });

Supplier.hasMany(PurchaseOrder, { foreignKey: 'supplier_id', as: 'purchaseOrders' });
PurchaseOrder.belongsTo(Supplier, { foreignKey: 'supplier_id', as: 'supplier' });

// Category self-referencing for subcategories
Category.hasMany(Category, { as: 'children', foreignKey: 'parent_id' });
Category.belongsTo(Category, { as: 'parent', foreignKey: 'parent_id' });

module.exports = {
  sequelize,
  User,
  Role,
  Permission,
  UserRole,
  RolePermission,
  Organization,
  Branch,
  Product,
  Category,
  Brand,
  Sale,
  SaleItem,
  Payment,
  Inventory,
  StockMovement,
  Customer,
  Supplier,
  CashRegister,
  CashRegisterSession,
  Discount,
  PurchaseOrder,
  Expense,
  AuditLog
};