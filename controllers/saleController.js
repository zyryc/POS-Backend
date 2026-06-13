// ============================================
// controllers/saleController.js
// ============================================
const { Sale, SaleItem, Payment, Product, Customer, Inventory, StockMovement, 
        CashRegisterSession, AuditLog, sequelize } = require('../models');
const ApiResponse = require('../utils/response');
const Helpers = require('../utils/helpers');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

class SaleController {
  // Create new sale with complete tracking
  async createSale(req, res, next) {
    const transaction = await sequelize.transaction();
    
    try {
      const { customer_id, items, payments, discount_amount, discount_percentage, notes, cash_register_session_id } = req.body;

      // Validate cash register session
      const session = await CashRegisterSession.findOne({
        where: {
          id: cash_register_session_id,
          user_id: req.userId,
          status: 'open'
        }
      });

      if (!session) {
        await transaction.rollback();
        return ApiResponse.error(res, 'No open cash register session found', 400);
      }

      // Calculate totals
      let subtotal = 0;
      let taxTotal = 0;
      const saleItems = [];

      // Validate and prepare items
      for (const item of items) {
        const product = await Product.findByPk(item.product_id, { transaction });
        
        if (!product || !product.is_active) {
          await transaction.rollback();
          return ApiResponse.error(res, `Product ${item.product_id} not found or inactive`, 400);
        }

        // Check inventory if tracked
        if (product.track_inventory) {
          const inventory = await Inventory.findOne({
            where: {
              product_id: product.id,
              branch_id: req.branchId
            },
            transaction
          });

          if (!inventory || inventory.available_quantity < item.quantity) {
            await transaction.rollback();
            return ApiResponse.error(res, `Insufficient stock for ${product.name}`, 400);
          }
        }

        const unitPrice = item.unit_price || product.selling_price;
        const itemDiscount = Helpers.calculateDiscount(
          unitPrice * item.quantity,
          item.discount_percentage || 0,
          'percentage'
        );
        const lineTotal = (unitPrice * item.quantity) - itemDiscount;
        const taxRate = product.is_taxable ? product.tax_rate : 0;
        const taxAmount = Helpers.calculateTax(lineTotal, taxRate);

        subtotal += lineTotal;
        taxTotal += taxAmount;

        saleItems.push({
          product_id: product.id,
          product_name: product.name,
          sku: product.sku,
          quantity: item.quantity,
          unit_price: unitPrice,
          cost_price: product.cost_price,
          discount_amount: itemDiscount,
          discount_percentage: item.discount_percentage || 0,
          tax_rate: taxRate,
          tax_amount: taxAmount,
          line_total: lineTotal + taxAmount,
          notes: item.notes
        });
      }

      // Apply sale-level discount
      let finalDiscountAmount = discount_amount || 0;
      if (discount_percentage) {
        finalDiscountAmount = Helpers.calculateDiscount(subtotal, discount_percentage, 'percentage');
      }

      const total = subtotal + taxTotal - finalDiscountAmount;

      // Validate payments
      let totalPaid = 0;
      if (payments && payments.length > 0) {
        totalPaid = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
      }

      if (totalPaid < total) {
        await transaction.rollback();
        return ApiResponse.error(res, 'Payment amount is less than total', 400);
      }

      // Create sale
      const sale = await Sale.create({
        organization_id: req.organizationId,
        branch_id: req.branchId,
        transaction_id: Helpers.generateTransactionId('TXN'),
        receipt_number: Helpers.generateReceiptNumber(),
        customer_id: customer_id || null,
        cashier_id: req.userId,
        cash_register_session_id: session.id,
        sale_date: new Date(),
        status: 'completed',
        subtotal: Helpers.round(subtotal),
        discount_amount: Helpers.round(finalDiscountAmount),
        discount_percentage: discount_percentage || 0,
        tax_amount: Helpers.round(taxTotal),
        total: Helpers.round(total),
        amount_paid: Helpers.round(totalPaid),
        change_amount: Helpers.round(totalPaid - total),
        payment_status: 'paid',
        notes
      }, { transaction });

      // Create sale items
      for (const item of saleItems) {
        await SaleItem.create({
          ...item,
          sale_id: sale.id
        }, { transaction });

        // Update inventory
        const inventory = await Inventory.findOne({
          where: {
            product_id: item.product_id,
            branch_id: req.branchId
          },
          transaction
        });

        const quantityBefore = inventory ? inventory.quantity_on_hand : 0;
        const quantityAfter = quantityBefore - item.quantity;

        if (inventory) {
          await inventory.update({
            quantity_on_hand: quantityAfter
          }, { transaction });
        }

        // Record stock movement
        await StockMovement.create({
          organization_id: req.organizationId,
          branch_id: req.branchId,
          product_id: item.product_id,
          movement_type: 'sale',
          reference_type: 'sale',
          reference_id: sale.id,
          quantity: -item.quantity,
          quantity_before: quantityBefore,
          quantity_after: quantityAfter,
          unit_cost: item.cost_price,
          total_cost: item.cost_price * item.quantity,
          movement_date: new Date(),
          created_by: req.userId
        }, { transaction });
      }

      // Create payments
      if (payments && payments.length > 0) {
        for (const payment of payments) {
          await Payment.create({
            sale_id: sale.id,
            payment_method: payment.payment_method,
            amount: payment.amount,
            reference_number: payment.reference_number,
            card_last_four: payment.card_last_four,
            card_type: payment.card_type,
            mpesa_receipt: payment.mpesa_receipt,
            status: 'completed',
            payment_date: new Date(),
            processed_by: req.userId,
            notes: payment.notes
          }, { transaction });
        }
      }

      // Update cash register session
      await session.update({
        total_sales: parseFloat(session.total_sales) + total,
        cash_sales: payments?.find(p => p.payment_method === 'cash')
          ? parseFloat(session.cash_sales) + payments.find(p => p.payment_method === 'cash').amount
          : session.cash_sales,
        card_sales: payments?.find(p => p.payment_method === 'card')
          ? parseFloat(session.card_sales) + payments.find(p => p.payment_method === 'card').amount
          : session.card_sales,
        mpesa_sales: payments?.find(p => p.payment_method === 'mpesa')
          ? parseFloat(session.mpesa_sales) + payments.find(p => p.payment_method === 'mpesa').amount
          : session.mpesa_sales
      }, { transaction });

      // Update customer stats if customer exists
      if (customer_id) {
        const customer = await Customer.findByPk(customer_id, { transaction });
        if (customer) {
          await customer.update({
            total_spent: parseFloat(customer.total_spent) + total,
            total_purchases: customer.total_purchases + 1,
            last_purchase_date: new Date()
          }, { transaction });
        }
      }

      // Commit transaction
      await transaction.commit();

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        branch_id: req.branchId,
        action: 'create',
        resource: 'sale',
        resource_id: sale.id,
        new_values: sale.toJSON(),
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`Sale created: ${sale.transaction_id} by user ${req.userId}`);

      // Fetch complete sale data
      const completeSale = await Sale.findByPk(sale.id, {
        include: [
          { model: SaleItem, as: 'items' },
          { model: Payment, as: 'payments' },
          { model: Customer, as: 'customer' }
        ]
      });

      return ApiResponse.created(res, completeSale, 'Sale created successfully');
    } catch (error) {
      await transaction.rollback();
      logger.error('Sale creation error:', error);
      next(error);
    }
  }

  // Get all sales with filtering
  async getSales(req, res, next) {
    try {
      const {
        page = 1,
        limit = 20,
        status,
        customer_id,
        cashier_id,
        date_from,
        date_to,
        search,
        payment_status
      } = req.query;

      const offset = Helpers.getOffset(page, limit);
      const where = {
        organization_id: req.organizationId,
        branch_id: req.branchId
      };

      // Apply filters
      if (status) where.status = status;
      if (customer_id) where.customer_id = customer_id;
      if (cashier_id) where.cashier_id = cashier_id;
      if (payment_status) where.payment_status = payment_status;
      
      if (date_from || date_to) {
        where.sale_date = {};
        if (date_from) where.sale_date[Op.gte] = new Date(date_from);
        if (date_to) where.sale_date[Op.lte] = new Date(date_to);
      }

      if (search) {
        where[Op.or] = [
          { transaction_id: { [Op.like]: `%${search}%` } },
          { receipt_number: { [Op.like]: `%${search}%` } }
        ];
      }

      const { count, rows } = await Sale.findAndCountAll({
        where,
        include: [
          { model: Customer, as: 'customer', attributes: ['id', 'first_name', 'last_name', 'phone'] },
          { model: User, as: 'cashier', attributes: ['id', 'username', 'first_name', 'last_name'] },
          { model: SaleItem, as: 'items' },
          { model: Payment, as: 'payments' }
        ],
        limit: parseInt(limit),
        offset,
        order: [['sale_date', 'DESC']]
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

  // Get sale by ID
  async getSaleById(req, res, next) {
    try {
      const { id } = req.params;

      const sale = await Sale.findOne({
        where: {
          id,
          organization_id: req.organizationId
        },
        include: [
          { model: Customer, as: 'customer' },
          { model: User, as: 'cashier', attributes: ['id', 'username', 'first_name', 'last_name'] },
          { 
            model: SaleItem, 
            as: 'items',
            include: [{ model: Product, as: 'product' }]
          },
          { model: Payment, as: 'payments' }
        ]
      });

      if (!sale) {
        return ApiResponse.notFound(res, 'Sale not found');
      }

      return ApiResponse.success(res, sale);
    } catch (error) {
      next(error);
    }
  }

  // Process refund
  async refundSale(req, res, next) {
    const transaction = await sequelize.transaction();
    
    try {
      const { id } = req.params;
      const { items, reason, refund_type = 'full' } = req.body;

      const sale = await Sale.findOne({
        where: {
          id,
          organization_id: req.organizationId,
          status: 'completed'
        },
        include: [{ model: SaleItem, as: 'items' }],
        transaction
      });

      if (!sale) {
        await transaction.rollback();
        return ApiResponse.notFound(res, 'Sale not found or cannot be refunded');
      }

      let refundAmount = 0;

      if (refund_type === 'full') {
        // Full refund
        refundAmount = parseFloat(sale.total);

        // Restore inventory for all items
        for (const item of sale.items) {
          const inventory = await Inventory.findOne({
            where: {
              product_id: item.product_id,
              branch_id: req.branchId
            },
            transaction
          });

          if (inventory) {
            const quantityBefore = inventory.quantity_on_hand;
            const quantityAfter = quantityBefore + parseFloat(item.quantity);

            await inventory.update({
              quantity_on_hand: quantityAfter
            }, { transaction });

            // Record stock movement
            await StockMovement.create({
              organization_id: req.organizationId,
              branch_id: req.branchId,
              product_id: item.product_id,
              movement_type: 'return',
              reference_type: 'refund',
              reference_id: sale.id,
              quantity: item.quantity,
              quantity_before: quantityBefore,
              quantity_after: quantityAfter,
              unit_cost: item.cost_price,
              total_cost: item.cost_price * item.quantity,
              movement_date: new Date(),
              created_by: req.userId,
              notes: reason
            }, { transaction });
          }
        }

        await sale.update({
          status: 'refunded',
          refund_reason: reason,
          refunded_by: req.userId,
          refunded_at: new Date()
        }, { transaction });
      } else {
        // Partial refund
        for (const refundItem of items) {
          const saleItem = await SaleItem.findOne({
            where: {
              id: refundItem.sale_item_id,
              sale_id: sale.id
            },
            transaction
          });

          if (!saleItem) continue;

          const refundQty = parseFloat(refundItem.quantity);
          refundAmount += (parseFloat(saleItem.line_total) / parseFloat(saleItem.quantity)) * refundQty;

          // Update sale item
          await saleItem.update({
            refunded_quantity: parseFloat(saleItem.refunded_quantity) + refundQty
          }, { transaction });

          // Restore inventory
          const inventory = await Inventory.findOne({
            where: {
              product_id: saleItem.product_id,
              branch_id: req.branchId
            },
            transaction
          });

          if (inventory) {
            const quantityBefore = inventory.quantity_on_hand;
            const quantityAfter = quantityBefore + refundQty;

            await inventory.update({
              quantity_on_hand: quantityAfter
            }, { transaction });

            await StockMovement.create({
              organization_id: req.organizationId,
              branch_id: req.branchId,
              product_id: saleItem.product_id,
              movement_type: 'return',
              reference_type: 'refund',
              reference_id: sale.id,
              quantity: refundQty,
              quantity_before: quantityBefore,
              quantity_after: quantityAfter,
              unit_cost: saleItem.cost_price,
              total_cost: saleItem.cost_price * refundQty,
              movement_date: new Date(),
              created_by: req.userId,
              notes: reason
            }, { transaction });
          }
        }

        await sale.update({
          status: 'partial_refund',
          refund_reason: reason,
          refunded_by: req.userId,
          refunded_at: new Date()
        }, { transaction });
      }

      await transaction.commit();

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        branch_id: req.branchId,
        action: 'refund',
        resource: 'sale',
        resource_id: sale.id,
        old_values: { status: sale.status },
        new_values: { status: refund_type === 'full' ? 'refunded' : 'partial_refund', refund_amount: refundAmount },
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`Sale refunded: ${sale.transaction_id} by user ${req.userId}`);

      return ApiResponse.success(res, { refund_amount: refundAmount }, 'Refund processed successfully');
    } catch (error) {
      await transaction.rollback();
      logger.error('Refund error:', error);
      next(error);
    }
  }

  // Get sale statistics
  async getSalesStats(req, res, next) {
    try {
      const { date_from, date_to } = req.query;
      const where = {
        organization_id: req.organizationId,
        branch_id: req.branchId,
        status: 'completed'
      };

      if (date_from || date_to) {
        where.sale_date = {};
        if (date_from) where.sale_date[Op.gte] = new Date(date_from);
        if (date_to) where.sale_date[Op.lte] = new Date(date_to);
      }

      const stats = await Sale.findOne({
        where,
        attributes: [
          [sequelize.fn('COUNT', sequelize.col('id')), 'total_sales'],
          [sequelize.fn('SUM', sequelize.col('total')), 'total_revenue'],
          [sequelize.fn('AVG', sequelize.col('total')), 'average_sale'],
          [sequelize.fn('SUM', sequelize.col('discount_amount')), 'total_discounts']
        ],
        raw: true
      });

      return ApiResponse.success(res, stats);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new SaleController();