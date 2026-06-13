const express = require('express');
const router = express.Router();
const { body, query, param } = require('express-validator');
const { productController } = require('../controllers/productController');
const authMiddleware = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const validate = require('../middleware/validation');
const { PERMISSIONS } = require('../config/constants');

// All routes require authentication
router.use(authMiddleware);

// Get all products
router.get('/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  validate,
  checkPermission(PERMISSIONS.PRODUCT_READ),
  productController.getProducts
);

// Get product by ID
router.get('/:id',
  [param('id').isUUID()],
  validate,
  checkPermission(PERMISSIONS.PRODUCT_READ),
  productController.getProductById
);

// Get product by barcode
router.get('/barcode/:barcode',
  [param('barcode').trim().notEmpty()],
  validate,
  checkPermission(PERMISSIONS.PRODUCT_READ),
  productController.getProductByBarcode
);

// Create product
router.post('/',
  [
    body('name').trim().notEmpty().withMessage('Product name is required'),
    body('sku').trim().notEmpty().withMessage('SKU is required'),
    body('cost_price').isFloat({ min: 0 }).withMessage('Valid cost price required'),
    body('selling_price').isFloat({ min: 0 }).withMessage('Valid selling price required')
  ],
  validate,
  checkPermission(PERMISSIONS.PRODUCT_CREATE),
  productController.createProduct
);

// Update product
router.put('/:id',
  [param('id').isUUID()],
  validate,
  checkPermission(PERMISSIONS.PRODUCT_UPDATE),
  productController.updateProduct
);

// Delete product
router.delete('/:id',
  [param('id').isUUID()],
  validate,
  checkPermission(PERMISSIONS.PRODUCT_DELETE),
  productController.deleteProduct
);

// Bulk import
router.post('/bulk-import',
  checkPermission(PERMISSIONS.PRODUCT_CREATE),
  productController.bulkImportProducts
);

module.exports = router;
