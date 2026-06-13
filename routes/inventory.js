const express = require('express');
const router = express.Router();
const { body, query } = require('express-validator');
const { inventoryController } = require('../controllers/productController');
const authMiddleware = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const validate = require('../middleware/validation');
const { PERMISSIONS } = require('../config/constants');

router.use(authMiddleware);

// Get inventory
router.get('/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  validate,
  checkPermission(PERMISSIONS.INVENTORY_READ),
  inventoryController.getInventory
);

// Adjust inventory
router.post('/adjust',
  [
    body('product_id').isUUID().withMessage('Valid product ID required'),
    body('adjustment_type').isIn(['set', 'add', 'subtract']).withMessage('Valid adjustment type required'),
    body('quantity').isFloat({ min: 0 }).withMessage('Valid quantity required'),
    body('reason').trim().notEmpty().withMessage('Reason is required')
  ],
  validate,
  checkPermission(PERMISSIONS.INVENTORY_ADJUST),
  inventoryController.adjustInventory
);

// Transfer inventory
router.post('/transfer',
  [
    body('product_id').isUUID(),
    body('from_branch_id').isUUID(),
    body('to_branch_id').isUUID(),
    body('quantity').isFloat({ min: 0.01 })
  ],
  validate,
  checkPermission(PERMISSIONS.INVENTORY_TRANSFER),
  inventoryController.transferInventory
);

// Get stock movements
router.get('/movements',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  validate,
  checkPermission(PERMISSIONS.INVENTORY_READ),
  inventoryController.getStockMovements
);

module.exports = router;