const express = require('express');
const router = express.Router();
const { body, query, param } = require('express-validator');
const { cashRegisterController } = require('../controllers/cashRegisterController');
const authMiddleware = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const validate = require('../middleware/validation');
const { PERMISSIONS } = require('../config/constants');

router.use(authMiddleware);

// Get all cash registers
router.get('/',
  checkPermission(PERMISSIONS.REGISTER_OPEN),
  cashRegisterController.getCashRegisters
);

// Open session
router.post('/open',
  [
    body('cash_register_id').isUUID().withMessage('Valid cash register ID required'),
    body('opening_amount').isFloat({ min: 0 }).withMessage('Valid opening amount required')
  ],
  validate,
  checkPermission(PERMISSIONS.REGISTER_OPEN),
  cashRegisterController.openSession
);

// Close session
router.post('/close',
  [
    body('session_id').isUUID().withMessage('Valid session ID required'),
    body('closing_amount').isFloat({ min: 0 }).withMessage('Valid closing amount required')
  ],
  validate,
  checkPermission(PERMISSIONS.REGISTER_CLOSE),
  cashRegisterController.closeSession
);

// Get current session
router.get('/current',
  checkPermission(PERMISSIONS.REGISTER_OPEN),
  cashRegisterController.getCurrentSession
);

// Get session history
router.get('/sessions',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  validate,
  checkPermission(PERMISSIONS.REGISTER_CLOSE),
  cashRegisterController.getSessionHistory
);

// Get session details
router.get('/sessions/:id',
  [param('id').isUUID()],
  validate,
  checkPermission(PERMISSIONS.REGISTER_CLOSE),
  cashRegisterController.getSessionDetails
);

module.exports = router;