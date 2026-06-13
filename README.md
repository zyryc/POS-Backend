# 🚀 Advanced POS System API

A feature-rich, enterprise-grade Point of Sale (POS) system backend built with Node.js, Express, and MySQL. This system provides comprehensive sales tracking, inventory management, user authentication, and detailed reporting capabilities.

## ✨ Key Features

### 🔐 **Authentication & Authorization**
- JWT-based authentication with refresh tokens
- Role-based access control (RBAC)
- Permission-based authorization
- 2FA support
- Session management with Redis
- Complete audit logging

### 💰 **Sales Management**
- Real-time sales processing
- Multiple payment methods (Cash, Card, M-Pesa, Bank Transfer)
- Split payments support
- Discount management (percentage/fixed)
- Tax calculations
- Receipt generation
- Full/partial refunds
- Sales tracking per cashier/register

### 📦 **Inventory Management**
- Real-time inventory tracking
- Low stock alerts
- Stock adjustments
- Inter-branch transfers
- Stock movement history
- Batch/serial number tracking
- Product variants support
- Barcode scanning

### 💵 **Cash Register**
- Session-based cash management
- Opening/closing balance tracking
- Cash in/out recording
- Variance detection
- Multi-register support per branch
- Session history and reports

### 📊 **Comprehensive Reporting**
- Sales summary reports
- Product performance analytics
- Inventory valuation
- Daily/weekly/monthly reports
- Top products/customers
- Cashier performance
- Profit margin analysis
- Export capabilities

### 👥 **Multi-tenancy**
- Organization-based isolation
- Multi-branch support
- User management
- Role customization per organization

### 🔍 **Advanced Tracking**
- Complete audit trail
- Activity logging
- IP address tracking
- User agent logging
- Before/after state capture

## 📋 Prerequisites

- **Node.js** >= 16.x
- **MySQL** >= 8.0
- **Redis** >= 6.0
- **npm** or **yarn**

## 🛠️ Installation

### 1. Clone and Install Dependencies

```bash
cd posb
npm install
```

### 2. Setup Environment Variables

Create a `.env` file in the root directory:

```env
# Server
NODE_ENV=development
PORT=3000
API_VERSION=v1

# Database
DB_HOST=localhost
DB_PORT=3306
DB_NAME=pos_system
DB_USER=root
DB_PASSWORD=your_password
DB_POOL_MIN=5
DB_POOL_MAX=30
DB_SYNC=false

# JWT
JWT_SECRET=your-super-secret-jwt-key-min-32-chars
JWT_EXPIRE=15m
JWT_REFRESH_SECRET=your-refresh-token-secret-min-32-chars
JWT_REFRESH_EXPIRE=7d

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Security
BCRYPT_ROUNDS=12
RATE_LIMIT_WINDOW=15
RATE_LIMIT_MAX=100

# CORS
CORS_ORIGINS=http://localhost:8080,http://localhost:3000

# Features
ENABLE_2FA=true
ENABLE_AUDIT_LOG=true
ENABLE_EMAIL_NOTIFICATIONS=false
LOW_STOCK_THRESHOLD=10

# Business
CURRENCY=KES
TIMEZONE=Africa/Nairobi
TAX_RATE=0.16
```

### 3. Setup Database

```bash
# Create database and run schema
mysql -u root -p < db/schema.sql

# Or using Sequelize (if DB_SYNC=true in .env)
npm run migrate
```

### 4. Start the Server

```bash
# Development
npm run dev

# Production
npm start

# Run tests
npm test
```

## 📚 API Documentation

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication Endpoints

#### Register User
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "username": "john_doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+254712345678",
  "organization_id": "org-demo-001",
  "branch_id": "branch-demo-001"
}
```

#### Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "username": "john_doe",
  "password": "SecurePass123!"
}

Response:
{
  "success": true,
  "data": {
    "user": {
      "id": "uuid",
      "username": "john_doe",
      "email": "john@example.com",
      "roles": [...],
      "permissions": [...]
    },
    "tokens": {
      "access_token": "eyJhbGc...",
      "refresh_token": "eyJhbGc...",
      "token_type": "Bearer",
      "expires_in": "15m"
    }
  }
}
```

#### Refresh Token
```http
POST /api/v1/auth/refresh
Content-Type: application/json

{
  "refresh_token": "eyJhbGc..."
}
```

### Product Endpoints

#### Create Product
```http
POST /api/v1/products
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "name": "Samsung Galaxy S21",
  "sku": "SAM-S21-BLK",
  "barcode": "8801643740337",
  "category_id": "cat-electronics",
  "cost_price": 45000,
  "selling_price": 55000,
  "tax_rate": 0.16,
  "track_inventory": true,
  "low_stock_threshold": 5,
  "initial_stock": 50
}
```

#### Get Products (with filters)
```http
GET /api/v1/products?page=1&limit=20&search=samsung&category_id=cat-electronics&low_stock=true
Authorization: Bearer {access_token}
```

#### Get Product by Barcode
```http
GET /api/v1/products/barcode/8801643740337
Authorization: Bearer {access_token}
```

### Sales Endpoints

#### Create Sale (Complete Transaction)
```http
POST /api/v1/sales
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "customer_id": "customer-uuid",
  "cash_register_session_id": "session-uuid",
  "items": [
    {
      "product_id": "product-uuid-1",
      "quantity": 2,
      "unit_price": 55000,
      "discount_percentage": 5
    },
    {
      "product_id": "product-uuid-2",
      "quantity": 1,
      "unit_price": 12000
    }
  ],
  "discount_percentage": 0,
  "discount_amount": 0,
  "payments": [
    {
      "payment_method": "cash",
      "amount": 70000
    },
    {
      "payment_method": "mpesa",
      "amount": 52000,
      "mpesa_receipt": "QAR12345"
    }
  ],
  "notes": "Customer requested gift wrapping"
}

Response:
{
  "success": true,
  "message": "Sale created successfully",
  "data": {
    "id": "sale-uuid",
    "transaction_id": "TXN-20231031-A4B2",
    "receipt_number": "RCP-231031-0042",
    "total": 122000,
    "amount_paid": 122000,
    "change_amount": 0,
    "items": [...],
    "payments": [...]
  }
}
```

#### Get Sales (with filters)
```http
GET /api/v1/sales?page=1&limit=20&date_from=2023-10-01&date_to=2023-10-31&status=completed&cashier_id=user-uuid
Authorization: Bearer {access_token}
```

#### Process Refund
```http
POST /api/v1/sales/{sale_id}/refund
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "refund_type": "partial",
  "items": [
    {
      "sale_item_id": "item-uuid",
      "quantity": 1
    }
  ],
  "reason": "Product defective"
}
```

### Inventory Endpoints

#### Get Inventory
```http
GET /api/v1/inventory?page=1&limit=20&low_stock=true&category_id=cat-electronics
Authorization: Bearer {access_token}
```

#### Adjust Inventory
```http
POST /api/v1/inventory/adjust
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "product_id": "product-uuid",
  "adjustment_type": "add",
  "quantity": 50,
  "reason": "New stock arrival"
}
```

#### Transfer Inventory
```http
POST /api/v1/inventory/transfer
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "product_id": "product-uuid",
  "from_branch_id": "branch-1",
  "to_branch_id": "branch-2",
  "quantity": 20,
  "notes": "Branch 2 running low"
}
```

### Cash Register Endpoints

#### Open Cash Register Session
```http
POST /api/v1/cash-registers/open
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "cash_register_id": "register-uuid",
  "opening_amount": 5000,
  "notes": "Morning shift"
}
```

#### Close Cash Register Session
```http
POST /api/v1/cash-registers/close
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "session_id": "session-uuid",
  "closing_amount": 45320,
  "notes": "Evening shift closed"
}
```

#### Get Current Session
```http
GET /api/v1/cash-registers/current
Authorization: Bearer {access_token}
```

### Report Endpoints

#### Sales Summary
```http
GET /api/v1/reports/sales-summary?date_from=2023-10-01&date_to=2023-10-31&branch_id=branch-uuid
Authorization: Bearer {access_token}

Response:
{
  "success": true,
  "data": {
    "summary": {
      "total_transactions": 1250,
      "total_revenue": 5600000,
      "average_transaction": 4480,
      "total_discounts": 125000,
      "total_tax": 896000
    },
    "payment_methods": [
      { "payment_method": "cash", "count": 500, "total": 1200000 },
      { "payment_method": "mpesa", "count": 650, "total": 3800000 }
    ],
    "hourly_breakdown": [...],
    "top_cashiers": [...]
  }
}
```

#### Product Performance
```http
GET /api/v1/reports/product-performance?date_from=2023-10-01&date_to=2023-10-31&limit=50
Authorization: Bearer {access_token}
```

#### Inventory Value Report
```http
GET /api/v1/reports/inventory-value?branch_id=branch-uuid
Authorization: Bearer {access_token}
```

#### Daily Sales
```http
GET /api/v1/reports/daily-sales?date=2023-10-31
Authorization: Bearer {access_token}
```

## 🔑 Authentication Flow

1. **Login** → Receive `access_token` (15 min) and `refresh_token` (7 days)
2. **Use** `access_token` in `Authorization: Bearer {token}` header
3. **When expired** → Use `refresh_token` to get new `access_token`
4. **Logout** → Blacklist tokens

## 🛡️ Security Features

- ✅ Password hashing with bcrypt (12 rounds)
- ✅ JWT token authentication
- ✅ Rate limiting (100 requests/15 min)
- ✅ Request validation
- ✅ SQL injection prevention
- ✅ XSS protection
- ✅ CORS configuration
- ✅ Helmet.js security headers
- ✅ Input sanitization
- ✅ Audit logging

## 📊 Database Schema Highlights

- **34 Tables** covering all aspects of POS operations
- **Proper indexes** for optimal query performance
- **Foreign keys** with cascading rules
- **Soft deletes** for data recovery
- **JSON fields** for flexible metadata
- **Timestamp tracking** on all tables

## 🎯 Performance Optimizations

- ✅ Database connection pooling
- ✅ Redis caching for sessions
- ✅ Efficient indexing strategy
- ✅ Pagination on all list endpoints
- ✅ Transaction-based operations
- ✅ Query optimization
- ✅ Response compression

## 📁 Project Structure

```
posb/
├── config/          # Configuration files
├── controllers/     # Business logic
├── middleware/      # Express middleware
├── models/          # Sequelize models
├── routes/          # API routes
├── services/        # Service layer
├── utils/           # Helper functions
├── db/              # Database migrations & seeds
├── tests/           # Test suites
├── logs/            # Application logs
├── uploads/         # File uploads
├── app.js           # Express app setup
├── server.js        # Server entry point
└── package.json     # Dependencies
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage

# Watch mode
npm run test:watch
```

## 🚀 Deployment

### Using PM2 (Recommended)

```bash
# Install PM2 globally
npm install -g pm2

# Start application
pm2 start server.js --name pos-api

# Setup auto-restart on system boot
pm2 startup
pm2 save
```

### Docker (Optional)

```dockerfile
FROM node:16-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
EXPOSE 3000
CMD ["node", "server.js"]
```

## 📝 Environment Setup Checklist

- [ ] Node.js 16+ installed
- [ ] MySQL 8.0+ running
- [ ] Redis 6.0+ running
- [ ] Environment variables configured
- [ ] Database schema imported
- [ ] Dependencies installed
- [ ] Logs directory created
- [ ] Uploads directory created

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues, questions, or contributions:
- Create an issue on GitHub
- Email: support@example.com

## 🎓 Next Steps

After setup:
1. Create your organization in the database
2. Register admin users
3. Configure roles and permissions
4. Set up branches and cash registers
5. Import products
6. Start selling!

---

**Built with ❤️ for modern retail businesses**#   P O S - B a c k e n d  
 #   P O S - B a c k e n d  
 