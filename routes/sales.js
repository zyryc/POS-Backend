const express = require('express');
const router = express.Router();
const { body, query, param } = require('express-validator');
const saleController = require('../controllers/saleController');
const authMiddleware = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const validate = require('../middleware/validation');
const { PERMISSIONS } = require('../config/constants');

router.use(authMiddleware);

// Get all sales
router.get('/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  validate,
  checkPermission(PERMISSIONS.SALE_READ),
  saleController.getSales
);

// Get sale by ID
router.get('/:id',
  [param('id').isUUID()],
  validate,
  checkPermission(PERMISSIONS.SALE_READ),
  saleController.getSaleById
);

// Create sale
router.post('/',
  [
    body('items').isArray({ min: 1 }).withMessage('At least one item required'),
    body('items.*.product_id').isUUID().withMessage('Valid product ID required'),
    body('items.*.quantity').isFloat({ min: 0.01 }).withMessage('Valid quantity required'),
    body('cash_register_session_id').isUUID().withMessage('Valid session ID required')
  ],
  validate,
  checkPermission(PERMISSIONS.SALE_CREATE),
  saleController.createSale
);

// Refund sale
router.post('/:id/refund',
  [
    param('id').isUUID(),
    body('reason').trim().notEmpty().withMessage('Refund reason required')
  ],
  validate,
  checkPermission(PERMISSIONS.SALE_REFUND),
  saleController.refundSale
);

// Get sales statistics
router.get('/stats/summary',
  checkPermission(PERMISSIONS.SALE_READ),
  saleController.getSalesStats
);

module.exports = router;