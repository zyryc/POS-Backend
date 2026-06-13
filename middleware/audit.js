const { AuditLog } = require('../models');
const logger = require('../utils/logger');

const auditMiddleware = (action) => {
  return async (req, res, next) => {
    const originalSend = res.send;
    
    res.send = async function(data) {
      try {
        // Only log if audit is enabled
        if (process.env.ENABLE_AUDIT_LOG === 'true') {
          const auditData = {
            user_id: req.userId || null,
            organization_id: req.organizationId || null,
            branch_id: req.branchId || null,
            action: action || req.method,
            resource: req.route ? req.route.path : req.path,
            resource_id: req.params.id || null,
            ip_address: req.ip || req.connection.remoteAddress,
            user_agent: req.get('user-agent'),
            method: req.method,
            url: req.originalUrl,
            status_code: res.statusCode,
            request_body: ['POST', 'PUT', 'PATCH'].includes(req.method) 
              ? JSON.stringify(req.body) 
              : null,
            response_body: res.statusCode < 400 ? data : null
          };

          // Don't log sensitive endpoints
          const skipPaths = ['/api/auth/login', '/api/auth/register'];
          if (!skipPaths.includes(req.path)) {
            await AuditLog.create(auditData).catch(err => {
              logger.error('Audit log creation failed:', err);
            });
          }
        }
      } catch (error) {
        logger.error('Audit middleware error:', error);
      }
      
      originalSend.call(this, data);
    };
    
    next();
  };
};

module.exports = auditMiddleware;
