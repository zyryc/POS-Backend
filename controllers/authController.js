const jwt = require('jsonwebtoken');
const { User, Role, Permission, AuditLog } = require('../models');
const Encryption = require('../utils/encryption');
const ApiResponse = require('../utils/response');
const redis = require('../config/redis');
const jwtConfig = require('../config/jwt');
const logger = require('../utils/logger');

class AuthController {
  // Register new user
  async register(req, res, next) {
    try {
      const { username, email, password, first_name, last_name, phone, organization_id, branch_id } = req.body;

      // Check if user exists
      const existingUser = await User.findOne({
        where: { $or: [{ email }, { username }] }
      });

      if (existingUser) {
        return ApiResponse.conflict(res, 'User with this email or username already exists');
      }

      // Hash password
      const hashedPassword = await Encryption.hash(password);

      // Create user
      const user = await User.create({
        username,
        email,
        password: hashedPassword,
        first_name,
        last_name,
        phone,
        organization_id,
        branch_id
      });

      // Assign default cashier role
      const cashierRole = await Role.findOne({ where: { code: 'cashier' } });
      if (cashierRole) {
        await user.addRole(cashierRole);
      }

      // Log audit
      await AuditLog.create({
        user_id: user.id,
        organization_id: user.organization_id,
        action: 'register',
        resource: 'user',
        resource_id: user.id,
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`New user registered: ${user.username}`);

      return ApiResponse.created(res, {
        id: user.id,
        username: user.username,
        email: user.email
      }, 'User registered successfully');
    } catch (error) {
      next(error);
    }
  }

  // Login
  async login(req, res, next) {
    try {
      const { username, password } = req.body;

      // Find user with roles and permissions
      const user = await User.findOne({
        where: { $or: [{ username }, { email: username }] },
        include: [
          {
            model: Role,
            as: 'roles',
            include: [{
              model: Permission,
              as: 'permissions'
            }]
          }
        ]
      });

      if (!user || !user.is_active) {
        await AuditLog.create({
          action: 'login_failed',
          resource: 'auth',
          ip_address: req.ip,
          user_agent: req.get('user-agent'),
          request_body: { username }
        });
        return ApiResponse.unauthorized(res, 'Invalid credentials');
      }

      // Verify password
      const isValidPassword = await Encryption.compare(password, user.password);
      if (!isValidPassword) {
        await AuditLog.create({
          user_id: user.id,
          action: 'login_failed',
          resource: 'auth',
          ip_address: req.ip,
          user_agent: req.get('user-agent')
        });
        return ApiResponse.unauthorized(res, 'Invalid credentials');
      }

      // Generate tokens
      const accessToken = jwt.sign(
        { userId: user.id, organizationId: user.organization_id },
        jwtConfig.secret,
        { expiresIn: jwtConfig.expire, issuer: jwtConfig.issuer }
      );

      const refreshToken = jwt.sign(
        { userId: user.id },
        jwtConfig.refreshSecret,
        { expiresIn: jwtConfig.refreshExpire }
      );

      // Store refresh token in Redis
      await redis.set(`refresh_token:${user.id}`, refreshToken, 'EX', 7 * 24 * 60 * 60);

      // Update last login
      await user.update({
        last_login_at: new Date(),
        last_login_ip: req.ip
      });

      // Log audit
      await AuditLog.create({
        user_id: user.id,
        organization_id: user.organization_id,
        action: 'login',
        resource: 'auth',
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      // Extract permissions
      const permissions = new Set();
      user.roles.forEach(role => {
        role.permissions.forEach(permission => {
          permissions.add(permission.code);
        });
      });

      logger.info(`User logged in: ${user.username}`);

      return ApiResponse.success(res, {
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          organization_id: user.organization_id,
          branch_id: user.branch_id,
          roles: user.roles.map(r => ({ id: r.id, name: r.name, code: r.code })),
          permissions: Array.from(permissions)
        },
        tokens: {
          access_token: accessToken,
          refresh_token: refreshToken,
          token_type: 'Bearer',
          expires_in: jwtConfig.expire
        }
      }, 'Login successful');
    } catch (error) {
      next(error);
    }
  }

  // Refresh token
  async refreshToken(req, res, next) {
    try {
      const { refresh_token } = req.body;

      if (!refresh_token) {
        return ApiResponse.unauthorized(res, 'Refresh token required');
      }

      // Verify refresh token
      const decoded = jwt.verify(refresh_token, jwtConfig.refreshSecret);

      // Check if token exists in Redis
      const storedToken = await redis.get(`refresh_token:${decoded.userId}`);
      if (storedToken !== refresh_token) {
        return ApiResponse.unauthorized(res, 'Invalid refresh token');
      }

      // Generate new access token
      const user = await User.findByPk(decoded.userId);
      if (!user || !user.is_active) {
        return ApiResponse.unauthorized(res, 'User not found or inactive');
      }

      const accessToken = jwt.sign(
        { userId: user.id, organizationId: user.organization_id },
        jwtConfig.secret,
        { expiresIn: jwtConfig.expire, issuer: jwtConfig.issuer }
      );

      return ApiResponse.success(res, {
        access_token: accessToken,
        token_type: 'Bearer',
        expires_in: jwtConfig.expire
      });
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return ApiResponse.unauthorized(res, 'Refresh token expired');
      }
      next(error);
    }
  }

  // Logout
  async logout(req, res, next) {
    try {
      const token = req.headers.authorization.substring(7);
      
      // Blacklist current token
      await redis.set(`blacklist:${token}`, '1', 'EX', 15 * 60); // 15 minutes

      // Remove refresh token
      await redis.del(`refresh_token:${req.userId}`);

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        action: 'logout',
        resource: 'auth',
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`User logged out: ${req.userId}`);

      return ApiResponse.success(res, null, 'Logged out successfully');
    } catch (error) {
      next(error);
    }
  }

  // Get current user profile
  async me(req, res, next) {
    try {
      const user = await User.findByPk(req.userId, {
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

      // Extract permissions
      const permissions = new Set();
      user.roles.forEach(role => {
        role.permissions.forEach(permission => {
          permissions.add(permission.code);
        });
      });

      return ApiResponse.success(res, {
        ...user.toJSON(),
        permissions: Array.from(permissions)
      });
    } catch (error) {
      next(error);
    }
  }

  // Change password
  async changePassword(req, res, next) {
    try {
      const { current_password, new_password } = req.body;

      const user = await User.findByPk(req.userId);

      // Verify current password
      const isValid = await Encryption.compare(current_password, user.password);
      if (!isValid) {
        return ApiResponse.error(res, 'Current password is incorrect', 400);
      }

      // Hash and update new password
      const hashedPassword = await Encryption.hash(new_password);
      await user.update({
        password: hashedPassword,
        password_changed_at: new Date()
      });

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        action: 'password_change',
        resource: 'user',
        resource_id: req.userId,
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`Password changed for user: ${user.username}`);

      return ApiResponse.success(res, null, 'Password changed successfully');
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();