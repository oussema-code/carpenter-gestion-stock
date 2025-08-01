const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  employeeId: {
    type: String,
    required: [true, 'Please provide employee ID'],
    unique: true,
    trim: true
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
  jobInfo: {
    monthlySalary: {
      type: Number,
      required: [true, 'Please provide monthly salary'],
      min: [0, 'Salary cannot be negative']
    },
    hireDate: {
      type: Date,
      required: [true, 'Please provide hire date'],
      default: Date.now
    }
  },
  // Bonus system for tracking yearly bonuses
  bonuses: [{
    year: {
      type: Number,
      required: true
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Bonus amount cannot be negative']
    },
    reason: {
      type: String,
      default: 'Annual bonus'
    },
    dateGiven: {
      type: Date,
      default: Date.now
    },
    givenBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    }
  }],
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot be more than 1000 characters']
  },
  status: {
    type: String,
    enum: ['active', 'inactive', 'terminated'],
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
employeeSchema.virtual('displayName').get(function() {
  return `${this.personalInfo.firstName} ${this.personalInfo.lastName}`;
});

// Virtual for total bonuses received
employeeSchema.virtual('totalBonuses').get(function() {
  return this.bonuses.reduce((sum, bonus) => sum + bonus.amount, 0);
});

// Index for better search performance
employeeSchema.index({ employeeId: 1 });
employeeSchema.index({ 'personalInfo.firstName': 'text', 'personalInfo.lastName': 'text' });

module.exports = mongoose.model('Employee', employeeSchema);
