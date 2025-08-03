const Stock = require('../models/Stock');
const Transaction = require('../models/Transaction');

// Helper function to generate transaction ID
const generateTransactionId = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `TXN-${timestamp}-${randomStr}`.toUpperCase();
};

// @desc    Get all stock items
// @route   GET /api/stock
// @access  Private
const getStockItems = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 100;
    const { type, category, search } = req.query;

    const options = { page, limit };
    if (type) options.type = type;
    if (category) options.category = category;
    if (search) options.search = search;

    const stockItems = await Stock.findAll(options);
    const total = await Stock.count(options);

    res.json({
      stockItems,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    console.error('Error fetching stock items:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create stock item
// @route   POST /api/stock
// @access  Private (Manager/Admin)
const createStockItem = async (req, res) => {
  try {
    const { type, category, quantity, unit, totalPrice, description } = req.body;
    
    // Generate name from type and category
    const name = `${type} - ${category}`;
    
    // Calculate price per unit from total price
    const totalValue = parseFloat(totalPrice);
    const pricePerUnit = totalValue / parseFloat(quantity);
    
    // Check if product already exists
    const existingItem = await Stock.findOne({ 
      name, 
      type, 
      category 
    });

    if (existingItem) {
      // Product exists - update quantity using weighted average
      const addedQuantity = parseFloat(quantity);
      
      // Create expense transaction
      const transactionData = {
        transactionId: generateTransactionId(),
        type: 'expense',
        category: 'Materials',
        description: `Stock purchase: ${name} (+${addedQuantity} ${unit})`,
        amount: totalValue,
        currency: 'TND',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'virement-bancaire',
        status: 'completed',
        createdBy: req.user.id,
        notes: `Added ${addedQuantity} ${unit} to existing stock. Total cost: ${totalValue.toFixed(2)} TND`
      };

      const transaction = await Transaction.create(transactionData);

      // Update existing stock with weighted average pricing
      const newTotalQuantity = existingItem.quantity + addedQuantity;
      const existingTotalValue = existingItem.totalValue || (existingItem.quantity * existingItem.pricePerUnit);
      const newTotalValue = existingTotalValue + totalValue;
      const newPricePerUnit = newTotalValue / newTotalQuantity;

      const updatedData = {
        quantity: newTotalQuantity,
        totalValue: newTotalValue,
        pricePerUnit: newPricePerUnit
      };
      
      if (description && description.trim()) {
        updatedData.description = description;
      }

      const updatedItem = await Stock.update(existingItem.id, updatedData);

      res.status(201).json({
        ...updatedItem,
        transaction: transaction,
        message: `Stock added to existing product. Total expense: ${totalValue.toFixed(2)} TND recorded. Updated price per unit: ${newPricePerUnit.toFixed(3)} TND`
      });
    } else {
      // New product - create new item
      
      // Create expense transaction first
      const transactionData = {
        transactionId: generateTransactionId(),
        type: 'expense',
        category: 'Materials',
        description: `New stock purchase: ${name} (${quantity} ${unit})`,
        amount: totalValue,
        currency: 'TND',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'virement-bancaire',
        status: 'completed',
        createdBy: req.user.id,
        notes: `Initial stock purchase. Total cost: ${totalValue.toFixed(2)} TND`
      };

      const transaction = await Transaction.create(transactionData);

      // Create new stock item
      const stockData = {
        name,
        type,
        category,
        description: description || '',
        quantity: parseFloat(quantity),
        unit,
        totalValue: totalValue,
        pricePerUnit: pricePerUnit,
        minQuantity: 0,
        supplier_name: 'N/A',
        supplier_contact: 'N/A',
        location: 'Main Warehouse',
        createdBy: req.user.id
      };

      const stockItem = await Stock.create(stockData);

      res.status(201).json({
        ...stockItem,
        transaction: transaction,
        message: `New product created. Total expense: ${totalValue.toFixed(2)} TND recorded. Price per unit: ${pricePerUnit.toFixed(3)} TND`
      });
    }
  } catch (error) {
    console.error('Error creating stock item:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get single stock item
// @route   GET /api/stock/:id
// @access  Private
const getStockItem = async (req, res) => {
  try {
    const stockItem = await Stock.findById(req.params.id);

    if (!stockItem) {
      return res.status(404).json({ message: 'Stock item not found' });
    }

    res.json(stockItem);
  } catch (error) {
    console.error('Error fetching stock item:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update stock item
// @route   PUT /api/stock/:id
// @access  Private (Manager/Admin)
const updateStockItem = async (req, res) => {
  try {
    const stockItem = await Stock.findById(req.params.id);

    if (!stockItem) {
      return res.status(404).json({ message: 'Stock item not found' });
    }

    // Handle minQuantity field
    if (req.body.minQuantity !== undefined) {
      req.body.minQuantity = parseFloat(req.body.minQuantity) || 0;
    }

    const updatedStockItem = await Stock.update(req.params.id, req.body);
    res.json(updatedStockItem);
  } catch (error) {
    console.error('Error updating stock item:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Delete stock item
// @route   DELETE /api/stock/:id
// @access  Private (Manager/Admin)
const deleteStockItem = async (req, res) => {
  try {
    const stockItem = await Stock.findById(req.params.id);

    if (!stockItem) {
      return res.status(404).json({ message: 'Stock item not found' });
    }

    await Stock.delete(req.params.id);
    res.json({ message: 'Stock item deleted successfully' });
  } catch (error) {
    console.error('Error deleting stock item:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get low stock items
// @route   GET /api/stock/low-stock
// @access  Private
const getLowStockItems = async (req, res) => {
  try {
    const lowStockItems = await Stock.getLowStockItems();
    res.json(lowStockItems);
  } catch (error) {
    console.error('Error fetching low stock items:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Reduce stock quantity
// @route   PATCH /api/stock/:id/reduce
// @access  Private
const reduceStockQuantity = async (req, res) => {
  try {
    const { quantity, reason = 'Stock usage' } = req.body;
    const reduceAmount = parseFloat(quantity);

    const stockItem = await Stock.findById(req.params.id);
    if (!stockItem) {
      return res.status(404).json({ message: 'Stock item not found' });
    }

    if (stockItem.quantity < reduceAmount) {
      return res.status(400).json({ 
        message: `Insufficient stock. Available: ${stockItem.quantity}, Requested: ${reduceAmount}` 
      });
    }

    // Calculate the cost of used stock
    const usedStockValue = reduceAmount * (stockItem.purchasePrice || stockItem.price || 0);

    // Create expense transaction for stock usage
    if (usedStockValue > 0) {
      const transactionData = {
        transactionId: generateTransactionId(),
        type: 'expense',
        category: 'Labor',
        description: `Stock usage: ${stockItem.name} (-${reduceAmount} ${stockItem.unit})`,
        amount: usedStockValue,
        currency: 'TND',
        date: new Date().toISOString().split('T')[0],
        paymentMethod: 'virement-bancaire',
        status: 'completed',
        createdBy: req.user.id,
        notes: reason || 'Stock used in production/project'
      };

      await Transaction.create(transactionData);
    }

    // Reduce quantity
    const updatedData = {
      quantity: stockItem.quantity - reduceAmount
    };
    
    const updatedItem = await Stock.update(req.params.id, updatedData);

    res.json({
      ...updatedItem,
      message: `Reduced ${reduceAmount} ${stockItem.unit} from stock. Usage cost: ${usedStockValue.toFixed(2)} TND recorded.`
    });
  } catch (error) {
    console.error('Error reducing stock quantity:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get stock items by category
// @route   GET /api/stock/category/:category
// @access  Private
const getStockByCategory = async (req, res) => {
  try {
    const stockItems = await Stock.findByCategory(req.params.category);
    res.json(stockItems);
  } catch (error) {
    console.error('Error fetching stock by category:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get stock items by type
// @route   GET /api/stock/type/:type
// @access  Private
const getStockByType = async (req, res) => {
  try {
    const stockItems = await Stock.findByType(req.params.type);
    res.json(stockItems);
  } catch (error) {
    console.error('Error fetching stock by type:', error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getStockItems,
  getStockItem,
  createStockItem,
  updateStockItem,
  deleteStockItem,
  getLowStockItems,
  reduceStockQuantity,
  getStockByCategory,
  getStockByType
};
