const express = require('express');
const router = express.Router();

// Import all route modules
const authRoutes = require('./auth');
const productRoutes = require('./products');
const saleRoutes = require('./sales');
const inventoryRoutes = require('./inventory');
const cashRegisterRoutes = require('./cashRegisters');
const reportRoutes = require('./reports');
const customerRoutes = require('./customers');

// API version
const API_VERSION = 'v1';

// Mount routes
router.use(`/api/${API_VERSION}/auth`, authRoutes);
router.use(`/api/${API_VERSION}/products`, productRoutes);
router.use(`/api/${API_VERSION}/sales`, saleRoutes);
router.use(`/api/${API_VERSION}/inventory`, inventoryRoutes);
router.use(`/api/${API_VERSION}/cash-registers`, cashRegisterRoutes);
router.use(`/api/${API_VERSION}/reports`, reportRoutes);
router.use(`/api/${API_VERSION}/customers`, customerRoutes);

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API documentation endpoint
router.get(`/api/${API_VERSION}`, (req, res) => {
  res.json({
    name: 'POS System API',
    version: API_VERSION,
    endpoints: {
      auth: `/api/${API_VERSION}/auth`,
      products: `/api/${API_VERSION}/products`,
      sales: `/api/${API_VERSION}/sales`,
      inventory: `/api/${API_VERSION}/inventory`,
      cashRegisters: `/api/${API_VERSION}/cash-registers`,
      reports: `/api/${API_VERSION}/reports`,
      customers: `/api/${API_VERSION}/customers`
    },
    documentation: '/docs'
  });
});

module.exports = router;