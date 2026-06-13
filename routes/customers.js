const express = require('express');
const router = express.Router();
const { body, query, param } = require('express-validator');
const authMiddleware = require('../middleware/auth');
const { checkPermission } = require('../middleware/permission');
const validate = require('../middleware/validation');
const { PERMISSIONS } = require('../config/constants');
// const customerController = require('../controllers/customerController');

router.use(authMiddleware);

// Add customer routes as needed
// router.get('/', checkPermission(PERMISSIONS.USER_READ), customerController.getCustomers);
// router.post('/', checkPermission(PERMISSIONS.USER_CREATE), customerController.createCustomer);

module.exports = router;