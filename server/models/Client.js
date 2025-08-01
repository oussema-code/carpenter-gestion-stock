const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
  clientId: {
    type: String,
    required: [true, 'Please provide client ID'],
    unique: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['individual', 'company'],
    required: [true, 'Please specify client type'],
    default: 'individual'
  },
  personalInfo: {
    firstName: {
      type: String,
      required: [true, 'Please provide first name'],
      trim: true,
      maxlength: [50, 'First name cannot be more than 50 characters']
    },
    lastName: {
      type: String,
      required: [true, 'Please provide last name'],
      trim: true,
      maxlength: [50, 'Last name cannot be more than 50 characters']
    }
  },
  contactInfo: {
    phone: {
      type: String,
      required: [true, 'Please provide phone number'],
      trim: true
    }
  },
  address: {
    city: {
      type: String,
      required: [true, 'Please provide city'],
      trim: true
    }
  },
  financialInfo: {
    currentBalance: {
      type: Number,
      default: 0
    },
    // Payment history for tracking all payments
    paymentHistory: [{
      date: {
        type: Date,
        default: Date.now
      },
      amount: {
        type: Number,
        required: true,
        min: [0.01, 'Payment amount must be greater than 0']
      },
      method: {
        type: String,
        enum: ['cash', 'check', 'bank-transfer', 'credit-card', 'mobile-payment'],
        default: 'cash'
      },
      transactionId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Transaction',
        required: true
      },
      notes: String,
      recordedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      }
    }]
  },
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot be more than 1000 characters']
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'blacklisted'],
    default: 'active'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Virtual for display name
clientSchema.virtual('displayName').get(function() {
  return `${this.personalInfo.firstName} ${this.personalInfo.lastName}`;
});

// Virtual for total payments made
clientSchema.virtual('totalPayments').get(function() {
  return this.financialInfo.paymentHistory.reduce((sum, payment) => sum + payment.amount, 0);
});

// Index for better search performance
clientSchema.index({ clientId: 1 });
clientSchema.index({ 'personalInfo.firstName': 'text', 'personalInfo.lastName': 'text' });

module.exports = mongoose.model('Client', clientSchema);
