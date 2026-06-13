const express = require('express');
const router = express.Router();
const { query } = require('express-validator');
const { reportController } = require('../controllers/reportController');
const authMiddleware = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const validate = require('../middleware/validation');
const { PERMISSIONS } = require('../config/constants');

router.use(authMiddleware);

// Sales summary
router.get('/sales-summary',
  [
    query('date_from').optional().isISO8601(),
    query('date_to').optional().isISO8601()
  ],
  validate,
  checkPermission(PERMISSIONS.REPORT_SALES),
  reportController.salesSummary
);

// Product performance
router.get('/product-performance',
  [
    query('date_from').optional().isISO8601(),
    query('date_to').optional().isISO8601()
  ],
  validate,
  checkPermission(PERMISSIONS.REPORT_SALES),
  reportController.productPerformance
);

// Inventory value
router.get('/inventory-value',
  checkPermission(PERMISSIONS.REPORT_INVENTORY),
  reportController.inventoryValue
);

// Daily sales
router.get('/daily-sales',
  [query('date').optional().isISO8601()],
  validate,
  checkPermission(PERMISSIONS.REPORT_SALES),
  reportController.dailySales
);

// Customer insights
router.get('/customer-insights',
  checkPermission(PERMISSIONS.REPORT_SALES),
  reportController.customerInsights
);

module.exports = router;
