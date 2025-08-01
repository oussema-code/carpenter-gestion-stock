const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide a product name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  type: {
    type: String,
    required: [true, 'Please provide product type'],
    enum: ['wood', 'mdf']
  },
  category: {
    type: String,
    required: [true, 'Please provide a category']
  },
  description: {
    type: String,
    trim: true,
    maxlength: [500, 'Description cannot be more than 500 characters']
  },
  quantity: {
    type: Number,
    required: [true, 'Please provide quantity'],
    min: [0, 'Quantity cannot be negative'],
    default: 0
  },
  unit: {
    type: String,
    required: [true, 'Please provide unit of measurement'],
    enum: ['pieces', 'sheets', 'boards', 'planks', 'meters', 'm²', 'm³', 'kg']
  },
  price: {
    type: Number,
    required: [true, 'Please provide price per unit'],
    min: [0, 'Price cannot be negative']
  },
  minQuantity: {
    type: Number,
    default: 0,
    min: [0, 'Minimum quantity cannot be negative']
  },
  purchasePrice: {
    type: Number,
    default: function() { return this.price; },
    min: [0, 'Purchase price cannot be negative']
  },
  sellingPrice: {
    type: Number,
    default: function() { return this.price; },
    min: [0, 'Selling price cannot be negative']
  },
  supplier: {
    name: {
      type: String,
      default: 'N/A'
    },
    contact: {
      type: String,
      default: 'N/A'
    }
  },
  location: {
    type: String,
    default: 'Main Warehouse'
  },
  image: {
    type: String,
    default: null
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for better search performance
stockSchema.index({ name: 'text', description: 'text' });
stockSchema.index({ type: 1, category: 1 });
stockSchema.index({ quantity: 1 });
stockSchema.index({ isActive: 1 });
// Create a compound index for uniqueness based on name, type, and category
stockSchema.index({ name: 1, type: 1, category: 1 }, { unique: true });

// Virtual for stock status
stockSchema.virtual('stockStatus').get(function() {
  if (this.quantity <= 0) return 'out-of-stock';
  if (this.quantity <= this.minQuantity) return 'low-stock';
  return 'in-stock';
});

// Pre-save middleware to set defaults
stockSchema.pre('save', function(next) {
  // Set selling price and purchase price to price if not provided
  if (!this.sellingPrice || this.sellingPrice === 0) {
    this.sellingPrice = this.price;
  }
  
  if (!this.purchasePrice || this.purchasePrice === 0) {
    this.purchasePrice = this.price;
  }
  
  // Update lastUpdated
  this.lastUpdated = Date.now();
  
  next();
});

module.exports = mongoose.model('Stock', stockSchema);
