-- ============================================
-- POS System Database Schema
-- MySQL 8.0+
-- ============================================

-- Create database
# CREATE DATABASE IF NOT EXISTS pos_system CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
# USE pos_system;

-- Organizations table
CREATE TABLE organizations (
    id CHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    business_type VARCHAR(50),
    tax_number VARCHAR(50),
    email VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(50),
    country VARCHAR(50),
    logo VARCHAR(255),
    currency VARCHAR(3) DEFAULT 'KES',
    tax_rate DECIMAL(5,4) DEFAULT 0.1600,
    is_active BOOLEAN DEFAULT TRUE,
    settings JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_name (name),
    INDEX idx_is_active (is_active)
) ENGINE=InnoDB;

-- Branches table
CREATE TABLE branches (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE,
    phone VARCHAR(20),
    email VARCHAR(100),
    address TEXT,
    city VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    manager_id CHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    INDEX idx_organization (organization_id),
    INDEX idx_code (code)
) ENGINE=InnoDB;

-- Roles table
CREATE TABLE roles (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36),
    name VARCHAR(50) NOT NULL,
    code VARCHAR(50) UNIQUE NOT NULL,
    description TEXT,
    is_system BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_code (code)
) ENGINE=InnoDB;

-- Permissions table
CREATE TABLE permissions (
    id CHAR(36) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(100) UNIQUE NOT NULL,
    resource VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_code (code),
    INDEX idx_resource (resource)
) ENGINE=InnoDB;

-- Role-Permission mapping
CREATE TABLE role_permissions (
    role_id CHAR(36) NOT NULL,
    permission_id CHAR(36) NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Users table
CREATE TABLE users (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36) NOT NULL,
    branch_id CHAR(36),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    phone VARCHAR(20) UNIQUE,
    avatar VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    two_factor_secret VARCHAR(255),
    last_login_at TIMESTAMP NULL,
    last_login_ip VARCHAR(45),
    password_changed_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE SET NULL,
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_organization (organization_id),
    INDEX idx_branch (branch_id)
) ENGINE=InnoDB;

-- User-Role mapping
CREATE TABLE user_roles (
    user_id CHAR(36) NOT NULL,
    role_id CHAR(36) NOT NULL,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Categories table
CREATE TABLE categories (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36) NOT NULL,
    parent_id CHAR(36),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100),
    description TEXT,
    image_url VARCHAR(255),
    sort_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL,
    INDEX idx_organization (organization_id),
    INDEX idx_parent (parent_id)
) ENGINE=InnoDB;

-- Brands table
CREATE TABLE brands (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100),
    logo_url VARCHAR(255),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    INDEX idx_organization (organization_id)
) ENGINE=InnoDB;

-- Suppliers table
CREATE TABLE suppliers (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36) NOT NULL,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) UNIQUE,
    email VARCHAR(100),
    phone VARCHAR(20),
    address TEXT,
    city VARCHAR(50),
    country VARCHAR(50),
    tax_number VARCHAR(50),
    payment_terms INT DEFAULT 30,
    credit_limit DECIMAL(15,2),
    balance DECIMAL(15,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    INDEX idx_organization (organization_id),
    INDEX idx_code (code)
) ENGINE=InnoDB;

-- Products table
CREATE TABLE products (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36) NOT NULL,
    category_id CHAR(36),
    brand_id CHAR(36),
    supplier_id CHAR(36),
    name VARCHAR(200) NOT NULL,
    sku VARCHAR(50) UNIQUE NOT NULL,
    barcode VARCHAR(50) UNIQUE,
    description TEXT,
    unit VARCHAR(20) DEFAULT 'pcs',
    cost_price DECIMAL(15,2) NOT NULL DEFAULT 0,
    selling_price DECIMAL(15,2) NOT NULL,
    markup_percentage DECIMAL(5,2),
    tax_rate DECIMAL(5,4) DEFAULT 0.1600,
    is_taxable BOOLEAN DEFAULT TRUE,
    has_variants BOOLEAN DEFAULT FALSE,
    track_inventory BOOLEAN DEFAULT TRUE,
    low_stock_threshold INT DEFAULT 10,
    image_url VARCHAR(255),
    images JSON,
    is_active BOOLEAN DEFAULT TRUE,
    is_featured BOOLEAN DEFAULT FALSE,
    meta_data JSON,
    created_by CHAR(36),
    updated_by CHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    deleted_at TIMESTAMP NULL,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL,
    FOREIGN KEY (brand_id) REFERENCES brands(id) ON DELETE SET NULL,
    FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
    INDEX idx_organization (organization_id),
    INDEX idx_sku (sku),
    INDEX idx_barcode (barcode),
    INDEX idx_name (name),
    INDEX idx_category (category_id)
) ENGINE=InnoDB;

-- Inventory table
CREATE TABLE inventory (
    id CHAR(36) PRIMARY KEY,
    product_id CHAR(36) NOT NULL,
    branch_id CHAR(36) NOT NULL,
    quantity_on_hand DECIMAL(10,2) NOT NULL DEFAULT 0,
    reserved_quantity DECIMAL(10,2) DEFAULT 0,
    reorder_point INT DEFAULT 10,
    reorder_quantity INT DEFAULT 50,
    last_counted_at TIMESTAMP NULL,
    last_counted_by CHAR(36),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
    UNIQUE KEY unique_product_branch (product_id, branch_id),
    INDEX idx_branch (branch_id),
    INDEX idx_quantity (quantity_on_hand)
) ENGINE=InnoDB;

-- Customers table
CREATE TABLE customers (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36) NOT NULL,
    customer_code VARCHAR(20) UNIQUE,
    first_name VARCHAR(50) NOT NULL,
    last_name VARCHAR(50) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20) NOT NULL,
    address TEXT,
    city VARCHAR(50),
    date_of_birth DATE,
    customer_group_id CHAR(36),
    loyalty_points INT DEFAULT 0,
    store_credit DECIMAL(15,2) DEFAULT 0,
    total_spent DECIMAL(15,2) DEFAULT 0,
    total_purchases INT DEFAULT 0,
    last_purchase_date TIMESTAMP NULL,
    is_active BOOLEAN DEFAULT TRUE,
    notes TEXT,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    INDEX idx_organization (organization_id),
    INDEX idx_phone (phone),
    INDEX idx_email (email),
    INDEX idx_code (customer_code)
) ENGINE=InnoDB;

-- Cash Registers table
CREATE TABLE cash_registers (
    id CHAR(36) PRIMARY KEY,
    branch_id CHAR(36) NOT NULL,
    name VARCHAR(50) NOT NULL,
    register_number VARCHAR(20) UNIQUE NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    current_status ENUM('open', 'closed') DEFAULT 'closed',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
    INDEX idx_branch (branch_id)
) ENGINE=InnoDB;

-- Cash Register Sessions table
CREATE TABLE cash_register_sessions (
    id CHAR(36) PRIMARY KEY,
    cash_register_id CHAR(36) NOT NULL,
    user_id CHAR(36) NOT NULL,
    opening_amount DECIMAL(15,2) NOT NULL,
    closing_amount DECIMAL(15,2),
    expected_amount DECIMAL(15,2),
    difference DECIMAL(15,2),
    total_sales DECIMAL(15,2) DEFAULT 0,
    total_refunds DECIMAL(15,2) DEFAULT 0,
    cash_sales DECIMAL(15,2) DEFAULT 0,
    card_sales DECIMAL(15,2) DEFAULT 0,
    mpesa_sales DECIMAL(15,2) DEFAULT 0,
    opened_at TIMESTAMP NOT NULL,
    closed_at TIMESTAMP NULL,
    status ENUM('open', 'closed') DEFAULT 'open',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (cash_register_id) REFERENCES cash_registers(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_register (cash_register_id),
    INDEX idx_user (user_id),
    INDEX idx_status (status)
) ENGINE=InnoDB;

-- Sales table
CREATE TABLE sales (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36) NOT NULL,
    branch_id CHAR(36) NOT NULL,
    transaction_id VARCHAR(50) UNIQUE NOT NULL,
    receipt_number VARCHAR(50) UNIQUE NOT NULL,
    customer_id CHAR(36),
    cashier_id CHAR(36) NOT NULL,
    cash_register_session_id CHAR(36),
    sale_date TIMESTAMP NOT NULL,
    status ENUM('pending', 'completed', 'cancelled', 'refunded', 'partial_refund') DEFAULT 'completed',
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(15,2) DEFAULT 0,
    discount_percentage DECIMAL(5,2) DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    total DECIMAL(15,2) NOT NULL,
    amount_paid DECIMAL(15,2) DEFAULT 0,
    change_amount DECIMAL(15,2) DEFAULT 0,
    payment_status ENUM('paid', 'partial', 'unpaid') DEFAULT 'paid',
    notes TEXT,
    refund_reason TEXT,
    refunded_by CHAR(36),
    refunded_at TIMESTAMP NULL,
    cancelled_by CHAR(36),
    cancelled_at TIMESTAMP NULL,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    FOREIGN KEY (cashier_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (cash_register_session_id) REFERENCES cash_register_sessions(id) ON DELETE SET NULL,
    INDEX idx_transaction (transaction_id),
    INDEX idx_receipt (receipt_number),
    INDEX idx_date (sale_date),
    INDEX idx_status (status),
    INDEX idx_customer (customer_id),
    INDEX idx_cashier (cashier_id),
    INDEX idx_org_branch (organization_id, branch_id)
) ENGINE=InnoDB;

-- Sale Items table
CREATE TABLE sale_items (
    id CHAR(36) PRIMARY KEY,
    sale_id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL,
    product_name VARCHAR(200) NOT NULL,
    sku VARCHAR(50),
    quantity DECIMAL(10,2) NOT NULL,
    unit_price DECIMAL(15,2) NOT NULL,
    cost_price DECIMAL(15,2) DEFAULT 0,
    discount_amount DECIMAL(15,2) DEFAULT 0,
    discount_percentage DECIMAL(5,2) DEFAULT 0,
    tax_rate DECIMAL(5,4) DEFAULT 0,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    line_total DECIMAL(15,2) NOT NULL,
    refunded_quantity DECIMAL(10,2) DEFAULT 0,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    INDEX idx_sale (sale_id),
    INDEX idx_product (product_id)
) ENGINE=InnoDB;

-- Payments table
CREATE TABLE payments (
    id CHAR(36) PRIMARY KEY,
    sale_id CHAR(36) NOT NULL,
    payment_method ENUM('cash', 'card', 'mpesa', 'bank_transfer', 'cheque', 'store_credit') NOT NULL,
    amount DECIMAL(15,2) NOT NULL,
    reference_number VARCHAR(100),
    card_last_four VARCHAR(4),
    card_type VARCHAR(20),
    mpesa_receipt VARCHAR(50),
    status ENUM('pending', 'completed', 'failed', 'refunded') DEFAULT 'completed',
    payment_date TIMESTAMP NOT NULL,
    processed_by CHAR(36),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
    FOREIGN KEY (processed_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_sale (sale_id),
    INDEX idx_method (payment_method),
    INDEX idx_reference (reference_number)
) ENGINE=InnoDB;

-- Stock Movements table
CREATE TABLE stock_movements (
    id CHAR(36) PRIMARY KEY,
    organization_id CHAR(36) NOT NULL,
    branch_id CHAR(36) NOT NULL,
    product_id CHAR(36) NOT NULL,
    movement_type ENUM('purchase', 'sale', 'adjustment', 'transfer', 'return', 'damage', 'theft') NOT NULL,
    reference_type VARCHAR(50),
    reference_id CHAR(36),
    quantity DECIMAL(10,2) NOT NULL,
    quantity_before DECIMAL(10,2) NOT NULL,
    quantity_after DECIMAL(10,2) NOT NULL,
    unit_cost DECIMAL(15,2),
    total_cost DECIMAL(15,2),
    movement_date TIMESTAMP NOT NULL,
    created_by CHAR(36) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
    FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_product (product_id),
    INDEX idx_branch (branch_id),
    INDEX idx_type (movement_type),
    INDEX idx_date (movement_date),
    INDEX idx_reference (reference_type, reference_id)
) ENGINE=InnoDB;

-- Audit Logs table
CREATE TABLE audit_logs (
    id CHAR(36) PRIMARY KEY,
    user_id CHAR(36),
    organization_id CHAR(36),
    branch_id CHAR(36),
    action VARCHAR(50) NOT NULL,
    resource VARCHAR(50) NOT NULL,
    resource_id CHAR(36),
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    method VARCHAR(10),
    url VARCHAR(255),
    status_code INT,
    request_body JSON,
    response_body JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_user (user_id),
    INDEX idx_action (action),
    INDEX idx_resource (resource),
    INDEX idx_date (created_at)
) ENGINE=InnoDB;

-- ============================================
-- SEED DATA - Initial Setup
-- ============================================

-- Insert default permissions
INSERT INTO permissions (id, name, code, resource, action, description) VALUES
(UUID(), 'Create User', 'user:create', 'user', 'create', 'Create new users'),
(UUID(), 'Read User', 'user:read', 'user', 'read', 'View user information'),
(UUID(), 'Update User', 'user:update', 'user', 'update', 'Update user information'),
(UUID(), 'Delete User', 'user:delete', 'user', 'delete', 'Delete users'),
(UUID(), 'Create Product', 'product:create', 'product', 'create', 'Create new products'),
(UUID(), 'Read Product', 'product:read', 'product', 'read', 'View products'),
(UUID(), 'Update Product', 'product:update', 'product', 'update', 'Update products'),
(UUID(), 'Delete Product', 'product:delete', 'product', 'delete', 'Delete products'),
(UUID(), 'Create Sale', 'sale:create', 'sale', 'create', 'Process sales'),
(UUID(), 'Read Sale', 'sale:read', 'sale', 'read', 'View sales'),
(UUID(), 'Refund Sale', 'sale:refund', 'sale', 'refund', 'Process refunds'),
(UUID(), 'Read Inventory', 'inventory:read', 'inventory', 'read', 'View inventory'),
(UUID(), 'Adjust Inventory', 'inventory:adjust', 'inventory', 'adjust', 'Adjust inventory levels'),
(UUID(), 'Transfer Inventory', 'inventory:transfer', 'inventory', 'transfer', 'Transfer inventory between branches'),
(UUID(), 'Open Register', 'register:open', 'register', 'open', 'Open cash register'),
(UUID(), 'Close Register', 'register:close', 'register', 'close', 'Close cash register'),
(UUID(), 'Sales Reports', 'report:sales', 'report', 'sales', 'View sales reports'),
(UUID(), 'Inventory Reports', 'report:inventory', 'report', 'inventory', 'View inventory reports'),
(UUID(), 'Financial Reports', 'report:financial', 'report', 'financial', 'View financial reports'),
(UUID(), 'Read Audit Logs', 'audit:read', 'audit', 'read', 'View audit logs');

-- Insert default roles
INSERT INTO roles (id, name, code, description, is_system) VALUES
('role-super-admin', 'Super Admin', 'super_admin', 'Full system access', TRUE),
('role-admin', 'Administrator', 'admin', 'Organization administrator', TRUE),
('role-manager', 'Manager', 'manager', 'Branch manager', TRUE),
('role-cashier', 'Cashier', 'cashier', 'Sales cashier', TRUE),
('role-inventory', 'Inventory Manager', 'inventory_manager', 'Inventory management', TRUE);

-- Assign permissions to cashier role (basic permissions)
INSERT INTO role_permissions (role_id, permission_id)
SELECT 'role-cashier', id FROM permissions WHERE code IN (
    'product:read', 
    'sale:create', 
    'sale:read', 
    'register:open', 
    'register:close', 
    'inventory:read'
);

-- Demo organization (can be removed in production)
INSERT INTO organizations (id, name, business_type, email, phone, currency, tax_rate, is_active) VALUES
('org-demo-001', 'Demo Store', 'Retail', 'info@demostore.com', '+254712345678', 'KES', 0.1600, TRUE);

-- Demo branch
INSERT INTO branches (id, organization_id, name, code, is_active) VALUES
('branch-demo-001', 'org-demo-001', 'Main Branch', 'MAIN', TRUE);

-- Demo categories
INSERT INTO categories (id, organization_id, name, slug, is_active) VALUES
('cat-electronics', 'org-demo-001', 'Electronics', 'electronics', TRUE),
('cat-clothing', 'org-demo-001', 'Clothing', 'clothing', TRUE),
('cat-food', 'org-demo-001', 'Food & Beverages', 'food-beverages', TRUE);