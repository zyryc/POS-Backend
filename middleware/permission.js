const ApiResponse = require('../utils/response');
const { PERMISSIONS } = require('../config/constants');

const checkPermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.unauthorized(res);
    }

    // Super admin has all permissions
    const isSuperAdmin = req.user.roles.some(role => role.code === 'super_admin');
    if (isSuperAdmin) {
      return next();
    }

    // Check if user has any of the required permissions
    const hasPermission = requiredPermissions.some(permission => 
      req.permissions.includes(permission)
    );

    if (!hasPermission) {
      return ApiResponse.forbidden(res, 'Insufficient permissions');
    }

    next();
  };
};

const checkRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return ApiResponse.unauthorized(res);
    }

    const hasRole = req.user.roles.some(role => roles.includes(role.code));

    if (!hasRole) {
      return ApiResponse.forbidden(res, 'Insufficient role privileges');
    }

    next();
  };
};

module.exports = { checkPermission, checkRole };