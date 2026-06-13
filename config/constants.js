module.exports = {
  // User Roles
  ROLES: {
    SUPER_ADMIN: 'super_admin',
    ADMIN: 'admin',
    MANAGER: 'manager',
    CASHIER: 'cashier',
    INVENTORY_MANAGER: 'inventory_manager',
    ACCOUNTANT: 'accountant'
  },

  // Permissions
  PERMISSIONS: {
    // Users
    USER_CREATE: 'user:create',
    USER_READ: 'user:read',
    USER_UPDATE: 'user:update',
    USER_DELETE: 'user:delete',
    
    // Products
    PRODUCT_CREATE: 'product:create',
    PRODUCT_READ: 'product:read',
    PRODUCT_UPDATE: 'product:update',
    PRODUCT_DELETE: 'product:delete',
    
    // Sales
    SALE_CREATE: 'sale:create',
    SALE_READ: 'sale:read',
    SALE_UPDATE: 'sale:update',
    SALE_DELETE: 'sale:delete',
    SALE_REFUND: 'sale:refund',
    
    // Inventory
    INVENTORY_READ: 'inventory:read',
    INVENTORY_ADJUST: 'inventory:adjust',
    INVENTORY_TRANSFER: 'inventory:transfer',
    
    // Reports
    REPORT_SALES: 'report:sales',
    REPORT_INVENTORY: 'report:inventory',
    REPORT_FINANCIAL: 'report:financial',
    
    // Cash Register
    REGISTER_OPEN: 'register:open',
    REGISTER_CLOSE: 'register:close',
    
    // Settings
    SETTINGS_UPDATE: 'settings:update',
    
    // Audit
    AUDIT_READ: 'audit:read'
  },

  // Sale Status
  SALE_STATUS: {
    PENDING: 'pending',
    COMPLETED: 'completed',
    CANCELLED: 'cancelled',
    REFUNDED: 'refunded',
    PARTIAL_REFUND: 'partial_refund'
  },

  // Payment Methods
  PAYMENT_METHODS: {
    CASH: 'cash',
    CARD: 'card',
    MPESA: 'mpesa',
    BANK_TRANSFER: 'bank_transfer',
    CHEQUE: 'cheque',
    STORE_CREDIT: 'store_credit'
  },

  // Payment Status
  PAYMENT_STATUS: {
    PENDING: 'pending',
    COMPLETED: 'completed',
    FAILED: 'failed',
    REFUNDED: 'refunded'
  },

  // Stock Movement Types
  STOCK_MOVEMENT: {
    PURCHASE: 'purchase',
    SALE: 'sale',
    ADJUSTMENT: 'adjustment',
    TRANSFER: 'transfer',
    RETURN: 'return',
    DAMAGE: 'damage',
    THEFT: 'theft'
  },

  // Discount Types
  DISCOUNT_TYPES: {
    PERCENTAGE: 'percentage',
    FIXED: 'fixed',
    BUY_X_GET_Y: 'buy_x_get_y'
  },

  // Audit Actions
  AUDIT_ACTIONS: {
    CREATE: 'create',
    READ: 'read',
    UPDATE: 'update',
    DELETE: 'delete',
    LOGIN: 'login',
    LOGOUT: 'logout',
    LOGIN_FAILED: 'login_failed'
  },

  // Tax Rates
  TAX_RATE: parseFloat(process.env.TAX_RATE) || 0.16,
  
  // Pagination
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,

  // File Upload
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE) || 5242880, // 5MB
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/png', 'image/webp'],

  // Business Settings
  CURRENCY: process.env.CURRENCY || 'KES',
  LOW_STOCK_THRESHOLD: parseInt(process.env.LOW_STOCK_THRESHOLD) || 10,

  // Session
  SESSION_TIMEOUT: 3600000, // 1 hour in milliseconds
  
  // Rate Limiting
  RATE_LIMIT_WINDOW: parseInt(process.env.RATE_LIMIT_WINDOW) || 15, // minutes
  RATE_LIMIT_MAX: parseInt(process.env.RATE_LIMIT_MAX) || 100 // requests
};