// ============================================
// controllers/productController.js
// ============================================
const { Product, Category, Brand, Supplier, Inventory, StockMovement, AuditLog, sequelize } = require('../models');
const ApiResponse = require('../utils/response');
const Helpers = require('../utils/helpers');
const logger = require('../utils/logger');
const { Op } = require('sequelize');

class ProductController {
  // Create product
  async createProduct(req, res, next) {
    const transaction = await sequelize.transaction();
    
    try {
      const {
        name, sku, barcode, description, category_id, brand_id, supplier_id,
        unit, cost_price, selling_price, tax_rate, is_taxable, track_inventory,
        low_stock_threshold, image_url, initial_stock, branch_id
      } = req.body;

      // Check if SKU or barcode exists
      const existing = await Product.findOne({
        where: {
          organization_id: req.organizationId,
          [Op.or]: [
            { sku },
            barcode ? { barcode } : {}
          ]
        },
        transaction
      });

      if (existing) {
        await transaction.rollback();
        return ApiResponse.conflict(res, 'Product with this SKU or barcode already exists');
      }

      // Calculate markup percentage
      const markupPercentage = ((selling_price - cost_price) / cost_price) * 100;

      // Create product
      const product = await Product.create({
        organization_id: req.organizationId,
        name,
        sku,
        barcode: barcode || Helpers.generateBarcode(),
        description,
        category_id,
        brand_id,
        supplier_id,
        unit: unit || 'pcs',
        cost_price,
        selling_price,
        markup_percentage: Helpers.round(markupPercentage),
        tax_rate: tax_rate || 0.16,
        is_taxable: is_taxable !== undefined ? is_taxable : true,
        track_inventory: track_inventory !== undefined ? track_inventory : true,
        low_stock_threshold: low_stock_threshold || 10,
        image_url,
        is_active: true,
        created_by: req.userId,
        updated_by: req.userId
      }, { transaction });

      // Create initial inventory if specified
      if (initial_stock && initial_stock > 0) {
        const targetBranchId = branch_id || req.branchId;
        
        await Inventory.create({
          product_id: product.id,
          branch_id: targetBranchId,
          quantity_on_hand: initial_stock,
          reserved_quantity: 0
        }, { transaction });

        // Record stock movement
        await StockMovement.create({
          organization_id: req.organizationId,
          branch_id: targetBranchId,
          product_id: product.id,
          movement_type: 'adjustment',
          reference_type: 'initial_stock',
          reference_id: product.id,
          quantity: initial_stock,
          quantity_before: 0,
          quantity_after: initial_stock,
          unit_cost: cost_price,
          total_cost: cost_price * initial_stock,
          movement_date: new Date(),
          created_by: req.userId,
          notes: 'Initial stock'
        }, { transaction });
      }

      await transaction.commit();

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        action: 'create',
        resource: 'product',
        resource_id: product.id,
        new_values: product.toJSON(),
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`Product created: ${product.sku} by user ${req.userId}`);

      return ApiResponse.created(res, product, 'Product created successfully');
    } catch (error) {
      await transaction.rollback();
      next(error);
    }
  }

  // Get all products
  async getProducts(req, res, next) {
    try {
      const {
        page = 1,
        limit = 20,
        search,
        category_id,
        brand_id,
        supplier_id,
        is_active,
        low_stock
      } = req.query;

      const offset = Helpers.getOffset(page, limit);
      const where = { organization_id: req.organizationId };

      // Apply filters
      if (is_active !== undefined) where.is_active = is_active === 'true';
      if (category_id) where.category_id = category_id;
      if (brand_id) where.brand_id = brand_id;
      if (supplier_id) where.supplier_id = supplier_id;

      if (search) {
        where[Op.or] = [
          { name: { [Op.like]: `%${search}%` } },
          { sku: { [Op.like]: `%${search}%` } },
          { barcode: { [Op.like]: `%${search}%` } }
        ];
      }

      const include = [
        { model: Category, as: 'category', attributes: ['id', 'name'] },
        { model: Brand, as: 'brand', attributes: ['id', 'name'] },
        { model: Supplier, as: 'supplier', attributes: ['id', 'name'] },
        {
          model: Inventory,
          as: 'inventory',
          where: { branch_id: req.branchId },
          required: false
        }
      ];

      // Low stock filter
      if (low_stock === 'true') {
        include[3].required = true;
        include[3].where = {
          ...include[3].where,
          quantity_on_hand: { [Op.lte]: sequelize.col('Product.low_stock_threshold') }
        };
      }

      const { count, rows } = await Product.findAndCountAll({
        where,
        include,
        limit: parseInt(limit),
        offset,
        order: [['name', 'ASC']],
        distinct: true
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

  // Get product by ID
  async getProductById(req, res, next) {
    try {
      const { id } = req.params;

      const product = await Product.findOne({
        where: {
          id,
          organization_id: req.organizationId
        },
        include: [
          { model: Category, as: 'category' },
          { model: Brand, as: 'brand' },
          { model: Supplier, as: 'supplier' },
          {
            model: Inventory,
            as: 'inventory',
            include: [{ model: Branch, as: 'branch', attributes: ['id', 'name'] }]
          }
        ]
      });

      if (!product) {
        return ApiResponse.notFound(res, 'Product not found');
      }

      return ApiResponse.success(res, product);
    } catch (error) {
      next(error);
    }
  }

  // Get product by barcode
  async getProductByBarcode(req, res, next) {
    try {
      const { barcode } = req.params;

      const product = await Product.findOne({
        where: {
          barcode,
          organization_id: req.organizationId,
          is_active: true
        },
        include: [
          { model: Category, as: 'category' },
          {
            model: Inventory,
            as: 'inventory',
            where: { branch_id: req.branchId },
            required: false
          }
        ]
      });

      if (!product) {
        return ApiResponse.notFound(res, 'Product not found');
      }

      return ApiResponse.success(res, product);
    } catch (error) {
      next(error);
    }
  }

  // Update product
  async updateProduct(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = { ...req.body, updated_by: req.userId };

      const product = await Product.findOne({
        where: { id, organization_id: req.organizationId }
      });

      if (!product) {
        return ApiResponse.notFound(res, 'Product not found');
      }

      // Recalculate markup if prices changed
      if (updateData.cost_price || updateData.selling_price) {
        const costPrice = updateData.cost_price || product.cost_price;
        const sellingPrice = updateData.selling_price || product.selling_price;
        updateData.markup_percentage = Helpers.round(((sellingPrice - costPrice) / costPrice) * 100);
      }

      const oldValues = product.toJSON();
      await product.update(updateData);

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        action: 'update',
        resource: 'product',
        resource_id: product.id,
        old_values: oldValues,
        new_values: product.toJSON(),
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`Product updated: ${product.sku} by user ${req.userId}`);

      return ApiResponse.success(res, product, 'Product updated successfully');
    } catch (error) {
      next(error);
    }
  }

  // Delete product (soft delete)
  async deleteProduct(req, res, next) {
    try {
      const { id } = req.params;

      const product = await Product.findOne({
        where: { id, organization_id: req.organizationId }
      });

      if (!product) {
        return ApiResponse.notFound(res, 'Product not found');
      }

      await product.destroy();

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        action: 'delete',
        resource: 'product',
        resource_id: product.id,
        old_values: product.toJSON(),
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`Product deleted: ${product.sku} by user ${req.userId}`);

      return ApiResponse.success(res, null, 'Product deleted successfully');
    } catch (error) {
      next(error);
    }
  }

  // Bulk import products
  async bulkImportProducts(req, res, next) {
    const transaction = await sequelize.transaction();
    
    try {
      const { products } = req.body;
      const created = [];
      const errors = [];

      for (const productData of products) {
        try {
          // Check if SKU exists
          const existing = await Product.findOne({
            where: {
              organization_id: req.organizationId,
              sku: productData.sku
            },
            transaction
          });

          if (existing) {
            errors.push({ sku: productData.sku, error: 'SKU already exists' });
            continue;
          }

          const product = await Product.create({
            ...productData,
            organization_id: req.organizationId,
            barcode: productData.barcode || Helpers.generateBarcode(),
            created_by: req.userId,
            updated_by: req.userId
          }, { transaction });

          created.push(product);
        } catch (error) {
          errors.push({ sku: productData.sku, error: error.message });
        }
      }

      await transaction.commit();

      logger.info(`Bulk import: ${created.length} products created by user ${req.userId}`);

      return ApiResponse.success(res, {
        created: created.length,
        errors: errors.length,
        details: { created, errors }
      }, 'Bulk import completed');
    } catch (error) {
      await transaction.rollback();
      next(error);
    }
  }
}

// ============================================
// controllers/inventoryController.js
// ============================================
class InventoryController {
  // Get inventory by branch
  async getInventory(req, res, next) {
    try {
      const {
        page = 1,
        limit = 20,
        search,
        low_stock,
        category_id
      } = req.query;

      const offset = Helpers.getOffset(page, limit);
      const where = { branch_id: req.branchId };
      const productWhere = { organization_id: req.organizationId };

      if (category_id) productWhere.category_id = category_id;

      const include = [{
        model: Product,
        as: 'product',
        where: productWhere,
        include: [
          { model: Category, as: 'category', attributes: ['id', 'name'] }
        ]
      }];

      if (search) {
        include[0].where = {
          ...include[0].where,
          [Op.or]: [
            { name: { [Op.like]: `%${search}%` } },
            { sku: { [Op.like]: `%${search}%` } }
          ]
        };
      }

      if (low_stock === 'true') {
        where.quantity_on_hand = {
          [Op.lte]: sequelize.col('product.low_stock_threshold')
        };
      }

      const { count, rows } = await Inventory.findAndCountAll({
        where,
        include,
        limit: parseInt(limit),
        offset,
        order: [[{ model: Product, as: 'product' }, 'name', 'ASC']]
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

  // Adjust inventory
  async adjustInventory(req, res, next) {
    const transaction = await sequelize.transaction();
    
    try {
      const { product_id, adjustment_type, quantity, reason } = req.body;

      const inventory = await Inventory.findOne({
        where: {
          product_id,
          branch_id: req.branchId
        },
        transaction
      });

      if (!inventory) {
        // Create inventory record if doesn't exist
        await Inventory.create({
          product_id,
          branch_id: req.branchId,
          quantity_on_hand: 0,
          reserved_quantity: 0
        }, { transaction });
      }

      const currentQty = inventory ? inventory.quantity_on_hand : 0;
      let newQty;

      if (adjustment_type === 'set') {
        newQty = quantity;
      } else if (adjustment_type === 'add') {
        newQty = parseFloat(currentQty) + parseFloat(quantity);
      } else if (adjustment_type === 'subtract') {
        newQty = parseFloat(currentQty) - parseFloat(quantity);
      }

      // Update inventory
      if (inventory) {
        await inventory.update({ quantity_on_hand: newQty }, { transaction });
      }

      // Record stock movement
      await StockMovement.create({
        organization_id: req.organizationId,
        branch_id: req.branchId,
        product_id,
        movement_type: 'adjustment',
        reference_type: 'manual_adjustment',
        quantity: newQty - currentQty,
        quantity_before: currentQty,
        quantity_after: newQty,
        movement_date: new Date(),
        created_by: req.userId,
        notes: reason
      }, { transaction });

      await transaction.commit();

      // Log audit
      await AuditLog.create({
        user_id: req.userId,
        organization_id: req.organizationId,
        branch_id: req.branchId,
        action: 'adjust',
        resource: 'inventory',
        resource_id: product_id,
        old_values: { quantity: currentQty },
        new_values: { quantity: newQty, reason },
        ip_address: req.ip,
        user_agent: req.get('user-agent')
      });

      logger.info(`Inventory adjusted for product ${product_id} by user ${req.userId}`);

      return ApiResponse.success(res, {
        product_id,
        previous_quantity: currentQty,
        new_quantity: newQty,
        adjustment: newQty - currentQty
      }, 'Inventory adjusted successfully');
    } catch (error) {
      await transaction.rollback();
      next(error);
    }
  }

  // Transfer inventory between branches
  async transferInventory(req, res, next) {
    const transaction = await sequelize.transaction();
    
    try {
      const { product_id, from_branch_id, to_branch_id, quantity, notes } = req.body;

      // Get source inventory
      const sourceInventory = await Inventory.findOne({
        where: { product_id, branch_id: from_branch_id },
        transaction
      });

      if (!sourceInventory || sourceInventory.available_quantity < quantity) {
        await transaction.rollback();
        return ApiResponse.error(res, 'Insufficient inventory at source branch', 400);
      }

      // Update source
      await sourceInventory.update({
        quantity_on_hand: parseFloat(sourceInventory.quantity_on_hand) - parseFloat(quantity)
      }, { transaction });

      // Update or create destination inventory
      let destInventory = await Inventory.findOne({
        where: { product_id, branch_id: to_branch_id },
        transaction
      });

      if (destInventory) {
        await destInventory.update({
          quantity_on_hand: parseFloat(destInventory.quantity_on_hand) + parseFloat(quantity)
        }, { transaction });
      } else {
        destInventory = await Inventory.create({
          product_id,
          branch_id: to_branch_id,
          quantity_on_hand: quantity,
          reserved_quantity: 0
        }, { transaction });
      }

      // Record movements
      await StockMovement.create({
        organization_id: req.organizationId,
        branch_id: from_branch_id,
        product_id,
        movement_type: 'transfer',
        reference_type: 'transfer_out',
        quantity: -quantity,
        quantity_before: parseFloat(sourceInventory.quantity_on_hand) + parseFloat(quantity),
        quantity_after: sourceInventory.quantity_on_hand,
        movement_date: new Date(),
        created_by: req.userId,
        notes
      }, { transaction });

      await StockMovement.create({
        organization_id: req.organizationId,
        branch_id: to_branch_id,
        product_id,
        movement_type: 'transfer',
        reference_type: 'transfer_in',
        quantity: quantity,
        quantity_before: parseFloat(destInventory.quantity_on_hand) - parseFloat(quantity),
        quantity_after: destInventory.quantity_on_hand,
        movement_date: new Date(),
        created_by: req.userId,
        notes
      }, { transaction });

      await transaction.commit();

      logger.info(`Inventory transferred: Product ${product_id} from ${from_branch_id} to ${to_branch_id}`);

      return ApiResponse.success(res, null, 'Inventory transferred successfully');
    } catch (error) {
      await transaction.rollback();
      next(error);
    }
  }

  // Get stock movements history
  async getStockMovements(req, res, next) {
    try {
      const { page = 1, limit = 20, product_id, movement_type, date_from, date_to } = req.query;
      const offset = Helpers.getOffset(page, limit);
      const where = {
        organization_id: req.organizationId,
        branch_id: req.branchId
      };

      if (product_id) where.product_id = product_id;
      if (movement_type) where.movement_type = movement_type;

      if (date_from || date_to) {
        where.movement_date = {};
        if (date_from) where.movement_date[Op.gte] = new Date(date_from);
        if (date_to) where.movement_date[Op.lte] = new Date(date_to);
      }

      const { count, rows } = await StockMovement.findAndCountAll({
        where,
        include: [
          { model: Product, as: 'product', attributes: ['id', 'name', 'sku'] },
          { model: User, as: 'creator', attributes: ['id', 'username', 'first_name', 'last_name'] }
        ],
        limit: parseInt(limit),
        offset,
        order: [['movement_date', 'DESC']]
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
}

module.exports = {
  productController: new ProductController(),
  inventoryController: new InventoryController()
};