// ============================================
// controllers/cashRegisterController.js
// ============================================
const { CashRegister, CashRegisterSession, Sale, Payment, AuditLog, sequelize } = require('../models');
const ApiResponse = require('../utils/response');
const Helpers = require('../utils/helpers');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

class CashRegisterController {
  // Get all cash registers for branch
  async getCashRegisters(req, res, next) {
    try {
      const cashRegisters = await CashRegister.findAll({
        where: { branch_id: req.branchId },
        include: [{
          model: CashRegisterSession,
          as: 'sessions',
          where: { status: 'open' },
          required: false,
          limit: 1,
          order: [['opened_at', 'DESC']]
        }]
      });

      return ApiResponse.success(res, cashRegisters);
    } catch (error) {
      next(error);
    }
  }

  // Open cash register session
  async openSession(req, res, next) {
    const transaction = await sequelize.transaction();
    
    try {
      const { cash_register_id, opening_amount, notes } = req.body;

      // Check if cash register exists and is active
      const cashRegister = await CashRegister.findOne({
        where: {
          id: cash_register_id,
          branch_id: req.branchId,
          is_active: true
        },
        transaction
      });

      if (!cashRegister) {
        await transaction.rollback();
        return ApiResponse.notFound(res, 'Cash register not found');
      }

      // Check if there's already an open session for this register
      const existingSession = await CashRegisterSession.findOne({
        where: {
          cash_register_id,
          status: 'open'
        },
        transaction
      });

      if (existingSession) {
        await transaction.rollback();
        return ApiResponse.error(res, 'Cash register already has an open session', 400);
      }

      // Check if user already has an open session
      const userSession = await CashRegisterSession.findOne({
        where: {
          user_id: req.userId,
          status: 'open'
        },
        transaction
      });

      if (userSession) {
        await transaction.rollback();
        return ApiResponse.error(res, 'You already have an open session', 400);
      }

      // Create new session
      const session = await CashRegisterSession.create({
        cash_register_id,
        user_id: req.userId,
        opening_amount,
        opened_at: new Date(),
        status: 'open',
        notes,
        total_sales: 0,
        total_refunds: 0,
        cash_sales: 0,
        card_sales: 0,
        mpesa_sales: 0
      }, { transaction });

      // Update cash register status
      await cashRegister.update({
        current_status: 'open'
      }, { transaction });

      await transaction.commit();

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        branch_id: req.branchId,
        action: 'open',
        resource: 'cash_register_session',
        resource_id: session.id,
        new_values: session.toJSON(),
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`Cash register session opened: ${session.id} by user ${req.userId}`);

      return ApiResponse.created(res, session, 'Session opened successfully');
    } catch (error) {
      await transaction.rollback();
      next(error);
    }
  }

  // Close cash register session
  async closeSession(req, res, next) {
    const transaction = await sequelize.transaction();
    
    try {
      const { session_id, closing_amount, notes } = req.body;

      const session = await CashRegisterSession.findOne({
        where: {
          id: session_id,
          user_id: req.userId,
          status: 'open'
        },
        include: [{
          model: CashRegister,
          as: 'cashRegister'
        }],
        transaction
      });

      if (!session) {
        await transaction.rollback();
        return ApiResponse.notFound(res, 'Session not found or already closed');
      }

      // Calculate expected amount
      const expectedAmount = parseFloat(session.opening_amount) + 
                            parseFloat(session.cash_sales) - 
                            parseFloat(session.total_refunds);

      const difference = parseFloat(closing_amount) - expectedAmount;

      // Update session
      await session.update({
        closing_amount,
        expected_amount: expectedAmount,
        difference: Helpers.round(difference),
        closed_at: new Date(),
        status: 'closed',
        notes: notes || session.notes
      }, { transaction });

      // Update cash register status
      await session.cashRegister.update({
        current_status: 'closed'
      }, { transaction });

      await transaction.commit();

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        branch_id: req.branchId,
        action: 'close',
        resource: 'cash_register_session',
        resource_id: session.id,
        old_values: { status: 'open' },
        new_values: session.toJSON(),
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`Cash register session closed: ${session.id} by user ${req.userId}`);

      return ApiResponse.success(res, session, 'Session closed successfully');
    } catch (error) {
      await transaction.rollback();
      next(error);
    }
  }

  // Get current open session
  async getCurrentSession(req, res, next) {
    try {
      const session = await CashRegisterSession.findOne({
        where: {
          user_id: req.userId,
          status: 'open'
        },
        include: [{
          model: CashRegister,
          as: 'cashRegister'
        }]
      });

      if (!session) {
        return ApiResponse.notFound(res, 'No open session found');
      }

      return ApiResponse.success(res, session);
    } catch (error) {
      next(error);
    }
  }

  // Get session history
  async getSessionHistory(req, res, next) {
    try {
      const { page = 1, limit = 20, user_id, date_from, date_to } = req.query;
      const offset = Helpers.getOffset(page, limit);
      const where = {};

      if (user_id) where.user_id = user_id;
      
      if (date_from || date_to) {
        where.opened_at = {};
        if (date_from) where.opened_at[Op.gte] = new Date(date_from);
        if (date_to) where.opened_at[Op.lte] = new Date(date_to);
      }

      // Add branch filter through cash register
      const include = [{
        model: CashRegister,
        as: 'cashRegister',
        where: { branch_id: req.branchId },
        attributes: ['id', 'name', 'register_number']
      }, {
        model: User,
        as: 'user',
        attributes: ['id', 'username', 'first_name', 'last_name']
      }];

      const { count, rows } = await CashRegisterSession.findAndCountAll({
        where,
        include,
        limit: parseInt(limit),
        offset,
        order: [['opened_at', 'DESC']]
      });

      return ApiResponse.paginated(res, rows, {
        page: parseInt(page),
        limit: parseInt(limit),
        total: count
      });
    } catch (error) {
      next(error);
    }
  }

  // Get session details with sales
  async getSessionDetails(req, res, next) {
    try {
      const { id } = req.params;

      const session = await CashRegisterSession.findByPk(id, {
        include: [
          {
            model: CashRegister,
            as: 'cashRegister'
          },
          {
            model: User,
            as: 'user',
            attributes: ['id', 'username', 'first_name', 'last_name']
          },
          {
            model: Sale,
            as: 'sales',
            include: [
              { model: Payment, as: 'payments' }
            ]
          }
        ]
      });

      if (!session) {
        return ApiResponse.notFound(res, 'Session not found');
      }

      // Calculate detailed statistics
      const stats = {
        total_transactions: session.sales.length,
        cash_transactions: session.sales.filter(s => 
          s.payments.some(p => p.payment_method === 'cash')
        ).length,
        card_transactions: session.sales.filter(s => 
          s.payments.some(p => p.payment_method === 'card')
        ).length,
        mpesa_transactions: session.sales.filter(s => 
          s.payments.some(p => p.payment_method === 'mpesa')
        ).length
      };

      return ApiResponse.success(res, {
        ...session.toJSON(),
        statistics: stats
      });
    } catch (error) {
      next(error);
    }
  }
}

// ============================================
// controllers/reportController.js
// ============================================


module.exports = {
  cashRegisterController: new CashRegisterController(),
  // reportController: new ReportController()
};