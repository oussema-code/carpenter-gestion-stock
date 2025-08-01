const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    required: [true, 'Please provide transaction ID'],
    unique: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['income', 'expense'],
    required: [true, 'Please specify transaction type']
  },
  category: {
    type: String,
    required: [true, 'Please provide category'],
    enum: [
      // Income categories
      'Sales',
      'Services',
      'Other Income',
      
      // Expense categories
      'Materials',
      'Labor',
      'Equipment',
      'Utilities',
      'Rent',
      'Insurance',
      'Marketing',
      'Office Supplies',
      'Transportation',
      'Professional Services',
      'Maintenance',
      'Salaries & Benefits',  // Added for employee salaries and bonuses
      'Employee Bonuses',     // Added specifically for bonuses
      'Other Expenses'
    ]
  },
  description: {
    type: String,
    required: [true, 'Please provide description'],
    trim: true,
    maxlength: [200, 'Description cannot be more than 200 characters']
  },
  amount: {
    type: Number,
    required: [true, 'Please provide amount'],
    min: [0.01, 'Amount must be greater than 0']
  },
  currency: {
    type: String,
    default: 'TND', // Changed from 'MAD' to 'TND'
    enum: ['TND', 'USD', 'EUR'] // Changed MAD to TND
  },
  date: {
    type: Date,
    required: [true, 'Please provide transaction date'],
    default: Date.now
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'check', 'bank-transfer', 'credit-card', 'mobile-payment'],
    required: [true, 'Please specify payment method']
  },
  reference: {
    type: String,
    trim: true
  },
  client: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Client',
    required: function() { return this.type === 'income'; }
  },
  employee: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Employee',
    required: function() { return this.category === 'Salaries & Benefits' || this.category === 'Employee Bonuses'; }
  },
  supplier: {
    name: String,
    contact: String
  },
  attachments: [{
    filename: String,
    originalName: String,
    mimetype: String,
    size: Number,
    uploadDate: {
      type: Date,
      default: Date.now
    }
  }],
  status: {
    type: String,
    enum: ['pending', 'completed', 'cancelled'],
    default: 'completed'
  },
  tags: [String],
  notes: {
    type: String,
    maxlength: [500, 'Notes cannot be more than 500 characters']
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  approvedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  approvedAt: Date
}, {
  timestamps: true
});

// Index for better search and filtering performance
transactionSchema.index({ type: 1, date: -1 });
transactionSchema.index({ category: 1 });
transactionSchema.index({ status: 1 });
transactionSchema.index({ client: 1 });
transactionSchema.index({ employee: 1 });
transactionSchema.index({ createdBy: 1 });

// Virtual for formatted amount
transactionSchema.virtual('formattedAmount').get(function() {
  return `${this.amount.toFixed(2)} ${this.currency}`;
});

module.exports = mongoose.model('Transaction', transactionSchema);
