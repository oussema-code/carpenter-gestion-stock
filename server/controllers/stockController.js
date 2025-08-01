const Stock = require('../models/Stock');
const Transaction = require('../models/Transaction'); // Add this import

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
    const limit = parseInt(req.query.limit) || 100; // Increased for better performance
    const startIndex = (page - 1) * limit;

    const query = { isActive: true };
    
    if (req.query.type) {
      query.type = req.query.type;
    }
    
    if (req.query.category) {
      query.category = req.query.category;
    }
    
    if (req.query.search) {
      query.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { category: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } }
      ];
    }

    const total = await Stock.countDocuments(query);
    const stockItems = await Stock.find(query)
      .populate('createdBy', 'name email')
      .skip(startIndex)
      .limit(limit)
      .sort({ lastUpdated: -1 });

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
    const { type, category, quantity, unit, price, description } = req.body;
    
    // Generate name from type and category
    const name = `${type} - ${category}`;
    
    // Check if product already exists with same name, type, and category
    const existingItem = await Stock.findOne({ 
      name, 
      type, 
      category, 
      isActive: true 
    });

    if (existingItem) {
      // Product exists - update quantity and create expense transaction for additional stock
      const addedQuantity = parseFloat(quantity);
      const totalCost = addedQuantity * parseFloat(price);
      
      // 1. Create expense transaction first
      const transactionData = {
        transactionId: generateTransactionId(),
        type: 'expense',
        category: 'Materials',
        description: `Stock purchase: ${name} (+${addedQuantity} ${unit})`,
        amount: totalCost,
        currency: 'TND',
        date: new Date(),
        paymentMethod: 'bank-transfer',
        status: 'completed',
        createdBy: req.user._id,
        notes: `Added ${addedQuantity} ${unit} to existing stock. Price: ${parseFloat(price)} TND per ${unit}`
      };

      const transaction = await Transaction.create(transactionData);

      // 2. Update existing stock item
      existingItem.quantity += addedQuantity;
      existingItem.lastUpdated = Date.now();
      
      // Update price if provided (latest price)
      if (price) {
        existingItem.price = parseFloat(price);
        existingItem.purchasePrice = parseFloat(price);
        existingItem.sellingPrice = parseFloat(price);
      }
      
      // Add description if provided
      if (description && description.trim()) {
        existingItem.description = description;
      }

      await existingItem.save();

      const populatedItem = await Stock.findById(existingItem._id)
        .populate('createdBy', 'name email');

      res.status(201).json({
        ...populatedItem.toObject(),
        transaction: transaction,
        message: `Stock quantity added to existing product. Expense of ${totalCost.toFixed(2)} TND recorded.`
      });
    } else {
      // New product - create new item and expense transaction
      const totalCost = parseFloat(quantity) * parseFloat(price);

      // 1. Create expense transaction first
      const transactionData = {
        transactionId: generateTransactionId(),
        type: 'expense',
        category: 'Materials',
        description: `New stock purchase: ${name} (${quantity} ${unit})`,
        amount: totalCost,
        currency: 'TND',
        date: new Date(),
        paymentMethod: 'bank-transfer',
        status: 'completed',
        createdBy: req.user._id,
        notes: `Initial stock purchase. Price: ${parseFloat(price)} TND per ${unit}`
      };

      const transaction = await Transaction.create(transactionData);

      // 2. Create new stock item
      const stockData = {
        name,
        type,
        category,
        description: description || '',
        unit,
        quantity: parseFloat(quantity),
        price: parseFloat(price),
        minQuantity: 0,
        purchasePrice: parseFloat(price),
        sellingPrice: parseFloat(price),
        supplier: {
          name: 'N/A',
          contact: 'N/A'
        },
        location: 'Main Warehouse',
        createdBy: req.user._id,
        isActive: true
      };

      const stockItem = await Stock.create(stockData);

      const populatedItem = await Stock.findById(stockItem._id)
        .populate('createdBy', 'name email');

      res.status(201).json({
        ...populatedItem.toObject(),
        transaction: transaction,
        message: `New product created successfully. Expense of ${totalCost.toFixed(2)} TND recorded.`
      });
    }
  } catch (error) {
    console.error('Error creating stock item:', error);
    
    // Handle different types of duplicate key errors
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0];
      return res.status(400).json({ 
        message: `A stock item with this ${field || 'combination'} already exists. Please check your data or update the existing item.` 
      });
    }
    
    res.status(400).json({ message: error.message });
  }
};

// @desc    Get single stock item
// @route   GET /api/stock/:id
// @access  Private
const getStockItem = async (req, res) => {
  try {
    const stockItem = await Stock.findById(req.params.id)
      .populate('createdBy', 'name email');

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

    // Handle minQuantity field (it might come as minQuantity or minStock)
    if (req.body.minQuantity !== undefined) {
      req.body.minQuantity = parseFloat(req.body.minQuantity) || 0;
    }

    // Update fields
    const updatedStockItem = await Stock.findByIdAndUpdate(
      req.params.id,
      { ...req.body, lastUpdated: Date.now() },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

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

    // Soft delete - mark as inactive
    stockItem.isActive = false;
    await stockItem.save();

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
    const lowStockItems = await Stock.find({
      $expr: { $lte: ['$quantity', '$minQuantity'] },
      isActive: true
    }).populate('createdBy', 'name email')
      .sort({ quantity: 1 });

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

    // Create expense transaction for stock usage (optional - for detailed tracking)
    if (usedStockValue > 0) {
      const transactionData = {
        transactionId: generateTransactionId(),
        type: 'expense',
        category: 'Labor', // Stock usage for production goes under Labor
        description: `Stock usage: ${stockItem.name} (-${reduceAmount} ${stockItem.unit})`,
        amount: usedStockValue,
        currency: 'TND',
        date: new Date(),
        paymentMethod: 'cash', // Changed from 'internal' to 'cash' (valid enum value)
        status: 'completed',
        createdBy: req.user._id,
        notes: reason || 'Stock used in production/project'
      };

      await Transaction.create(transactionData);
    }

    // Reduce quantity
    stockItem.quantity -= reduceAmount;
    stockItem.lastUpdated = Date.now();
    
    await stockItem.save();

    const populatedItem = await Stock.findById(stockItem._id)
      .populate('createdBy', 'name email');

    res.json({
      ...populatedItem.toObject(),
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
    const stockItems = await Stock.find({ 
      category: req.params.category,
      isActive: true 
    }).populate('createdBy', 'name email')
      .sort({ name: 1 });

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
    const stockItems = await Stock.find({ 
      type: req.params.type,
      isActive: true 
    }).populate('createdBy', 'name email')
      .sort({ category: 1, name: 1 });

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
