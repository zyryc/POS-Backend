# 🚀 POS System - Quick Reference Guide

## 🔥 Most Common Operations

### 1. Process a Sale (Complete Flow)

```javascript
// Step 1: Open Cash Register
POST /api/v1/cash-registers/open
{
  "cash_register_id": "register-uuid",
  "opening_amount": 5000
}
// Save session_id from response

// Step 2: Search Product by Barcode
GET /api/v1/products/barcode/8801643740337

// Step 3: Create Sale
POST /api/v1/sales
{
  "cash_register_session_id": "session-id-from-step1",
  "customer_id": "customer-uuid", // optional
  "items": [
    {
      "product_id": "product-uuid",
      "quantity": 2,
      "discount_percentage": 5
    }
  ],
  "discount_amount": 0, // sale-level discount
  "payments": [
    {
      "payment_method": "cash",
      "amount": 60000
    },
    {
      "payment_method": "mpesa",
      "amount": 50000,
      "mpesa_receipt": "QAR12345"
    }
  ]
}
```

### 2. Add New Product

```javascript
POST /api/v1/products
{
  "name": "Product Name",
  "sku": "PROD-001",
  "barcode": "1234567890",
  "category_id": "cat-uuid",
  "cost_price": 1000,
  "selling_price": 1500,
  "tax_rate": 0.16,
  "track_inventory": true,
  "low_stock_threshold": 10,
  "initial_stock": 100,
  "branch_id": "branch-uuid" // where to add stock
}
```

### 3. Check Low Stock Items

```javascript
GET /api/v1/inventory?low_stock=true&page=1&limit=50

// Response shows all items below threshold
```

### 4. Adjust Inventory

```javascript
// Add stock (receiving shipment)
POST /api/v1/inventory/adjust
{
  "product_id": "product-uuid",
  "adjustment_type": "add",
  "quantity": 50,
  "reason": "New shipment from supplier XYZ"
}

// Subtract stock (damage/theft)
POST /api/v1/inventory/adjust
{
  "product_id": "product-uuid",
  "adjustment_type": "subtract",
  "quantity": 5,
  "reason": "Damaged items - water leak"
}

// Set exact amount (after physical count)
POST /api/v1/inventory/adjust
{
  "product_id": "product-uuid",
  "adjustment_type": "set",
  "quantity": 125,
  "reason": "Physical stock count correction"
}
```

### 5. Process Refund

```javascript
// Full refund
POST /api/v1/sales/{sale-id}/refund
{
  "refund_type": "full",
  "reason": "Customer changed mind"
}

// Partial refund (specific items)
POST /api/v1/sales/{sale-id}/refund
{
  "refund_type": "partial",
  "items": [
    {
      "sale_item_id": "item-uuid",
      "quantity": 1
    }
  ],
  "reason": "One item defective"
}
```

### 6. Close Cash Register

```javascript
POST /api/v1/cash-registers/close
{
  "session_id": "session-uuid",
  "closing_amount": 45320,
  "notes": "Evening shift - no issues"
}

// System calculates:
// expected_amount = opening + cash_sales - refunds
// difference = closing_amount - expected_amount
```

### 7. Daily Sales Report

```javascript
GET /api/v1/reports/daily-sales?date=2023-10-31

// Returns:
// - Total transactions
// - Total revenue
// - All sales for the day
// - Payment method breakdown
```

### 8. Top Selling Products

```javascript
GET /api/v1/reports/product-performance?date_from=2023-10-01&date_to=2023-10-31&limit=20

// Shows best performers by:
// - Revenue
// - Quantity sold
// - Profit margin
```

---

## 🔐 Authentication Flow

```javascript
// 1. Login
const loginResponse = await axios.post('/api/v1/auth/login', {
  username: 'cashier1',
  password: 'Password123!'
});

const { access_token, refresh_token } = loginResponse.data.data.tokens;

// 2. Use access token
axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

// 3. When token expires (15 min), refresh it
const refreshResponse = await axios.post('/api/v1/auth/refresh', {
  refresh_token: refresh_token
});

const newAccessToken = refreshResponse.data.data.access_token;

// 4. Logout
await axios.post('/api/v1/auth/logout');
```

---

## 🎯 Common Queries

### Find Product by Name/SKU
```javascript
GET /api/v1/products?search=samsung&page=1&limit=20
```

### Get Sales by Date Range
```javascript
GET /api/v1/sales?date_from=2023-10-01&date_to=2023-10-31&status=completed
```

### Check Specific Product Inventory
```javascript
GET /api/v1/inventory?product_id=product-uuid
```

### Get Cashier Sales Performance
```javascript
GET /api/v1/sales?cashier_id=user-uuid&date_from=2023-10-01
```

### View Stock Movements for Product
```javascript
GET /api/v1/inventory/movements?product_id=product-uuid&page=1&limit=50
```

---

## 💡 Pro Tips

### 1. Bulk Product Import
```javascript
POST /api/v1/products/bulk-import
{
  "products": [
    {
      "name": "Product 1",
      "sku": "SKU-001",
      "cost_price": 1000,
      "selling_price": 1500,
      // ... other fields
    },
    // ... more products
  ]
}
```

### 2. Customer Lookup Before Sale
```javascript
// Search by phone
GET /api/v1/customers?search=0712345678

// If not found, create new
POST /api/v1/customers
{
  "first_name": "John",
  "last_name": "Doe",
  "phone": "+254712345678",
  "email": "john@example.com"
}
```

### 3. Apply Multiple Discounts
```javascript
// Item-level + Sale-level discount
POST /api/v1/sales
{
  "items": [
    {
      "product_id": "product-uuid",
      "quantity": 1,
      "discount_percentage": 10 // 10% off this item
    }
  ],
  "discount_amount": 500, // Additional KES 500 off total
  // ...
}
```

### 4. Split Payment Example
```javascript
// Customer pays part cash, part M-Pesa
POST /api/v1/sales
{
  "items": [...],
  "payments": [
    {
      "payment_method": "cash",
      "amount": 30000
    },
    {
      "payment_method": "mpesa",
      "amount": 80000,
      "mpesa_receipt": "QAR12345"
    }
  ]
}
// Total = 110000 (30k cash + 80k mpesa)
```

---

## 🐛 Troubleshooting

### Token Expired Error
```javascript
// Error: "Token expired"
// Solution: Use refresh token to get new access token
POST /api/v1/auth/refresh
{
  "refresh_token": "your-refresh-token"
}
```

### Insufficient Stock Error
```javascript
// Error: "Insufficient stock for Product X"
// Solution: Check inventory
GET /api/v1/inventory?product_id=product-uuid

// Add stock if needed
POST /api/v1/inventory/adjust
{
  "product_id": "product-uuid",
  "adjustment_type": "add",
  "quantity": 50,
  "reason": "Restocking"
}
```

### No Open Session Error
```javascript
// Error: "No open cash register session found"
// Solution: Open a session first
POST /api/v1/cash-registers/open
{
  "cash_register_id": "register-uuid",
  "opening_amount": 5000
}
```

### Permission Denied Error
```javascript
// Error: "Insufficient permissions"
// Solution: Check user roles/permissions
GET /api/v1/auth/me

// Contact admin to assign proper role
```

---

## 📊 Response Format

All API responses follow this structure:

### Success Response
```json
{
  "success": true,
  "message": "Operation successful",
  "data": {
    // Response data here
  },
  "timestamp": "2023-10-31T10:30:00.000Z"
}
```

### Paginated Response
```json
{
  "success": true,
  "message": "Success",
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNext": true,
    "hasPrev": false
  },
  "timestamp": "2023-10-31T10:30:00.000Z"
}
```

### Error Response
```json
{
  "success": false,
  "message": "Error message",
  "errors": [
    {
      "field": "email",
      "message": "Valid email required"
    }
  ],
  "timestamp": "2023-10-31T10:30:00.000Z"
}
```

---

## ⚡ Performance Tips

1. **Always use pagination** - Never fetch all records
2. **Use specific filters** - Reduce data transfer
3. **Cache frequently accessed data** - Products, categories
4. **Batch operations** - Use bulk import for multiple products
5. **Index database properly** - Already done in schema
6. **Use Redis for sessions** - Already configured

---

## 🔒 Security Best Practices

1. **Never share JWT secrets**
2. **Use HTTPS in production**
3. **Rotate passwords regularly**
4. **Monitor audit logs**
5. **Limit failed login attempts** - Already implemented (5/15min)
6. **Use strong passwords** - Min 8 chars required
7. **Enable 2FA for admins**
8. **Regular backups** - Set up automated backups

---

## 📞 Support Checklist

If something isn't working:

- [ ] Check if server is running (`npm run dev`)
- [ ] Check if MySQL is running
- [ ] Check if Redis is running
- [ ] Verify `.env` configuration
- [ ] Check database connection
- [ ] Look at server logs (`logs/` folder)
- [ ] Verify authentication token is valid
- [ ] Check user permissions
- [ ] Review API documentation

---

**This quick reference covers 95% of daily operations. Keep it handy!** 📌