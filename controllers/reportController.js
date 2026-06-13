class ReportController {
  // Sales summary report
  async salesSummary(req, res, next) {
    try {
      const { date_from, date_to, branch_id, cashier_id } = req.query;
      const where = {
        organization_id: req.organizationId,
        status: 'completed'
      };

      if (branch_id) {
        where.branch_id = branch_id;
      } else {
        where.branch_id = req.branchId;
      }

      if (cashier_id) where.cashier_id = cashier_id;

      if (date_from || date_to) {
        where.sale_date = {};
        if (date_from) where.sale_date[Op.gte] = new Date(date_from);
        if (date_to) where.sale_date[Op.lte] = new Date(date_to);
      }

      // Overall statistics
      const stats = await Sale.findOne({
        where,
        attributes: [
          [sequelize.fn('COUNT', sequelize.col('Sale.id')), 'total_transactions'],
          [sequelize.fn('SUM', sequelize.col('total')), 'total_revenue'],
          [sequelize.fn('AVG', sequelize.col('total')), 'average_transaction'],
          [sequelize.fn('SUM', sequelize.col('discount_amount')), 'total_discounts'],
          [sequelize.fn('SUM', sequelize.col('tax_amount')), 'total_tax']
        ],
        raw: true
      });

      // Sales by payment method
      const paymentMethodStats = await Payment.findAll({
        include: [{
          model: Sale,
          as: 'sale',
          where,
          attributes: []
        }],
        attributes: [
          'payment_method',
          [sequelize.fn('COUNT', sequelize.col('Payment.id')), 'count'],
          [sequelize.fn('SUM', sequelize.col('amount')), 'total']
        ],
        group: ['payment_method'],
        raw: true
      });

      // Sales by hour
      const hourlyStats = await Sale.findAll({
        where,
        attributes: [
          [sequelize.fn('HOUR', sequelize.col('sale_date')), 'hour'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'transactions'],
          [sequelize.fn('SUM', sequelize.col('total')), 'revenue']
        ],
        group: [sequelize.fn('HOUR', sequelize.col('sale_date'))],
        order: [[sequelize.fn('HOUR', sequelize.col('sale_date')), 'ASC']],
        raw: true
      });

      // Top cashiers
      const topCashiers = await Sale.findAll({
        where,
        include: [{
          model: User,
          as: 'cashier',
          attributes: ['id', 'username', 'first_name', 'last_name']
        }],
        attributes: [
          'cashier_id',
          [sequelize.fn('COUNT', sequelize.col('Sale.id')), 'transactions'],
          [sequelize.fn('SUM', sequelize.col('total')), 'revenue']
        ],
        group: ['cashier_id'],
        order: [[sequelize.fn('SUM', sequelize.col('total')), 'DESC']],
        limit: 10
      });

      return ApiResponse.success(res, {
        summary: stats,
        payment_methods: paymentMethodStats,
        hourly_breakdown: hourlyStats,
        top_cashiers: topCashiers
      });
    } catch (error) {
      next(error);
    }
  }

  // Product performance report
  async productPerformance(req, res, next) {
    try {
      const { date_from, date_to, category_id, limit = 50 } = req.query;
      const saleWhere = {
        organization_id: req.organizationId,
        branch_id: req.branchId,
        status: 'completed'
      };

      if (date_from || date_to) {
        saleWhere.sale_date = {};
        if (date_from) saleWhere.sale_date[Op.gte] = new Date(date_from);
        if (date_to) saleWhere.sale_date[Op.lte] = new Date(date_to);
      }

      const productWhere = {};
      if (category_id) productWhere.category_id = category_id;

      const topProducts = await SaleItem.findAll({
        include: [
          {
            model: Sale,
            as: 'sale',
            where: saleWhere,
            attributes: []
          },
          {
            model: Product,
            as: 'product',
            where: productWhere,
            attributes: ['id', 'name', 'sku'],
            include: [{
              model: Category,
              as: 'category',
              attributes: ['id', 'name']
            }]
          }
        ],
        attributes: [
          'product_id',
          [sequelize.fn('SUM', sequelize.col('quantity')), 'total_quantity'],
          [sequelize.fn('COUNT', sequelize.fn('DISTINCT', sequelize.col('sale.id'))), 'transaction_count'],
          [sequelize.fn('SUM', sequelize.col('line_total')), 'total_revenue'],
          [sequelize.fn('SUM', 
            sequelize.literal('line_total - (cost_price * quantity)')
          ), 'total_profit']
        ],
        group: ['product_id'],
        order: [[sequelize.fn('SUM', sequelize.col('line_total')), 'DESC']],
        limit: parseInt(limit)
      });

      return ApiResponse.success(res, topProducts);
    } catch (error) {
      next(error);
    }
  }

  // Inventory value report
  async inventoryValue(req, res, next) {
    try {
      const { branch_id, category_id } = req.query;
      const inventoryWhere = {};
      const productWhere = { organization_id: req.organizationId };

      if (branch_id) {
        inventoryWhere.branch_id = branch_id;
      } else {
        inventoryWhere.branch_id = req.branchId;
      }

      if (category_id) productWhere.category_id = category_id;

      const inventory = await Inventory.findAll({
        where: inventoryWhere,
        include: [{
          model: Product,
          as: 'product',
          where: productWhere,
          include: [{
            model: Category,
            as: 'category',
            attributes: ['id', 'name']
          }]
        }]
      });

      let totalCostValue = 0;
      let totalRetailValue = 0;
      let lowStockItems = 0;
      let outOfStockItems = 0;

      const items = inventory.map(inv => {
        const costValue = inv.quantity_on_hand * inv.product.cost_price;
        const retailValue = inv.quantity_on_hand * inv.product.selling_price;
        
        totalCostValue += parseFloat(costValue);
        totalRetailValue += parseFloat(retailValue);

        if (inv.quantity_on_hand <= 0) outOfStockItems++;
        else if (inv.quantity_on_hand <= inv.product.low_stock_threshold) lowStockItems++;

        return {
          product: inv.product,
          quantity: inv.quantity_on_hand,
          cost_value: Helpers.round(costValue),
          retail_value: Helpers.round(retailValue),
          potential_profit: Helpers.round(retailValue - costValue)
        };
      });

      return ApiResponse.success(res, {
        summary: {
          total_items: inventory.length,
          total_cost_value: Helpers.round(totalCostValue),
          total_retail_value: Helpers.round(totalRetailValue),
          potential_profit: Helpers.round(totalRetailValue - totalCostValue),
          low_stock_items: lowStockItems,
          out_of_stock_items: outOfStockItems
        },
        items
      });
    } catch (error) {
      next(error);
    }
  }

  // Daily sales report
  async dailySales(req, res, next) {
    try {
      const { date } = req.query;
      const targetDate = date ? new Date(date) : new Date();
      
      const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
      const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

      const where = {
        organization_id: req.organizationId,
        branch_id: req.branchId,
        sale_date: {
          [Op.gte]: startOfDay,
          [Op.lte]: endOfDay
        }
      };

      const sales = await Sale.findAll({
        where,
        include: [
          { model: SaleItem, as: 'items' },
          { model: Payment, as: 'payments' },
          { model: User, as: 'cashier', attributes: ['id', 'username', 'first_name'] }
        ],
        order: [['sale_date', 'DESC']]
      });

      const stats = await Sale.findOne({
        where,
        attributes: [
          [sequelize.fn('COUNT', sequelize.col('id')), 'total_transactions'],
          [sequelize.fn('SUM', sequelize.col('total')), 'total_revenue'],
          [sequelize.fn('SUM', sequelize.col('discount_amount')), 'total_discounts']
        ],
        raw: true
      });

      return ApiResponse.success(res, {
        date: targetDate,
        statistics: stats,
        sales
      });
    } catch (error) {
      next(error);
    }
  }

  // Customer insights
  async customerInsights(req, res, next) {
    try {
      const { limit = 50 } = req.query;

      const topCustomers = await Customer.findAll({
        where: { organization_id: req.organizationId },
        order: [['total_spent', 'DESC']],
        limit: parseInt(limit)
      });

      const newCustomers = await Customer.count({
        where: {
          organization_id: req.organizationId,
          created_at: {
            [Op.gte]: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
          }
        }
      });

      return ApiResponse.success(res, {
        top_customers: topCustomers,
        new_customers_last_30_days: newCustomers
      });
    } catch (error) {
      next(error);
    }
  }
}
module.exports = {
//   cashRegisterController: new CashRegisterController(),
  reportController: new ReportController()
};