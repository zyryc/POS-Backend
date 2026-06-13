const sequelize = require('../config/database');
const logger = require('../utils/logger');

const withTransaction = (handler) => {
  return async (req, res, next) => {
    const transaction = await sequelize.transaction();
    req.transaction = transaction;

    try {
      await handler(req, res, next);
      
      if (!res.headersSent) {
        await transaction.commit();
      }
    } catch (error) {
      await transaction.rollback();
      logger.error('Transaction rolled back:', error);
      next(error);
    }
  };
};

module.exports = withTransaction;