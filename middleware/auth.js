const jwt = require('jsonwebtoken');
const ApiResponse = require('../utils/response');
const redis = require('../config/redis');
const jwtConfig = require('../config/jwt');
const { User, Role, Permission } = require('../models');

const authMiddleware = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ApiResponse.unauthorized(res, 'No token provided');
    }

    const token = authHeader.substring(7);

    // Check if token is blacklisted
    const isBlacklisted = await redis.get(`blacklist:${token}`);
    if (isBlacklisted) {
      return ApiResponse.unauthorized(res, 'Token has been revoked');
    }

    // Verify token
    const decoded = jwt.verify(token, jwtConfig.secret);

    // Get user with roles and permissions
    const user = await User.findByPk(decoded.userId, {
      include: [
        {
          model: Role,
          as: 'roles',
          include: [{
            model: Permission,
            as: 'permissions'
          }]
        }
      ],
      attributes: { exclude: ['password'] }
    });

    if (!user || !user.is_active) {
      return ApiResponse.unauthorized(res, 'User not found or inactive');
    }

    // Attach user to request
    req.user = user;
    req.userId = user.id;
    req.organizationId = user.organization_id;
    req.branchId = user.branch_id;

    // Extract all permissions
    const permissions = new Set();
    user.roles.forEach(role => {
      role.permissions.forEach(permission => {
        permissions.add(permission.code);
      });
    });
    req.permissions = Array.from(permissions);

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return ApiResponse.unauthorized(res, 'Token expired');
    }
    if (error.name === 'JsonWebTokenError') {
      return ApiResponse.unauthorized(res, 'Invalid token');
    }
    return ApiResponse.error(res, 'Authentication failed', 500);
  }
};

module.exports = authMiddleware;
