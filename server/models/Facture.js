const mongoose = require('mongoose');

const factureSchema = new mongoose.Schema({
  factureId: {
    type: String,
    required: [true, 'Please provide facture number'],
    unique: true,
    trim: true
  },
  // Company info (BAM) - Same as devis
  companyInfo: {
    name: {
      type: String,
      default: 'BAM',
      required: true
    },
    address: {
      type: String,
      default: 'Tunis, Tunisia'
    },
    phone: {
      type: String,
      default: '+216 98920969/56100055'
    },
    email: {
      type: String,
      default: 'ste.menuiserie.bam@gmail.com'
    }
  },
  // Client information - CHANGE FROM 'client' to 'clientInfo'
  clientInfo: {
    name: {
      type: String,
      required: [true, 'Please provide client name'],
      trim: true
    },
    address: {
      type: String,
      required: [true, 'Please provide client address'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Please provide client phone'],
      trim: true
    },
    email: {
      type: String,
      trim: true,
      lowercase: true
    }
  },
  // Invoice dates
  dateCreated: {
    type: Date,
    default: Date.now
  },
  dueDate: {
    type: Date,
    required: [true, 'Please provide due date']
  },
  // Items array
  items: [{
    designation: {
      type: String,
      required: [true, 'Please provide item designation'],
      trim: true
    },
    quantity: {
      type: Number,
      required: [true, 'Please provide quantity'],
      min: [0.01, 'Quantity must be greater than 0']
    },
    unitPriceHT: {
      type: Number,
      required: [true, 'Please provide unit price'],
      min: [0, 'Unit price cannot be negative']
    },
    tvaRate: {
      type: Number,
      required: [true, 'Please provide TVA rate'],
      min: [0, 'TVA rate cannot be negative'],
      max: [100, 'TVA rate cannot exceed 100%'],
      default: 19
    },
    // Calculated fields
    totalHT: {
      type: Number,
      default: 0
    },
    totalTVA: {
      type: Number,
      default: 0
    },
    totalTTC: {
      type: Number,
      default: 0
    }
  }],
  // Calculated totals with FODEC and Droit de Timbre
  totals: {
    subtotalHT: {
      type: Number,
      default: 0
    },
    fodec: {
      type: Number,
      default: 0 // 1% of subtotalHT
    },
    totalHT: {
      type: Number,
      default: 0 // subtotalHT + fodec
    },
    droitTimbre: {
      type: Number,
      default: 1.0 // Fixed 1 TND
    },
    totalTVA: {
      type: Number,
      default: 0
    },
    totalTTC: {
      type: Number,
      default: 0
    }
  },
  // Payment information
  paymentTerms: {
    type: String,
    default: 'Net 30 days'
  },
  paymentMethod: {
    type: String,
    enum: ['cash', 'check', 'bank-transfer', 'credit-card'],
    default: 'bank-transfer'
  },
  // Additional information
  notes: {
    type: String,
    maxlength: [1000, 'Notes cannot be more than 1000 characters']
  },
  conditions: {
    type: String,
    default: 'Facture payable selon les termes convenus. Prix en TND. TVA incluse selon la réglementation tunisienne.'
  },
  status: {
    type: String,
    enum: ['pending', 'paid', 'overdue', 'cancelled'],
    default: 'pending'
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

// Calculate totals before saving (same logic as Devis)
factureSchema.pre('save', async function(next) {
  // Calculate item totals
  this.items.forEach(item => {
    const quantity = parseFloat(item.quantity) || 0;
    const unitPrice = parseFloat(item.unitPriceHT) || 0;
    const tvaRate = parseFloat(item.tvaRate) || 0;
    
    item.totalHT = quantity * unitPrice;
    item.totalTVA = item.totalHT * (tvaRate / 100);
    item.totalTTC = item.totalHT + item.totalTVA;
  });
  
  // Calculate overall totals with FODEC and Droit de Timbre
  this.totals.subtotalHT = this.items.reduce((sum, item) => sum + (item.totalHT || 0), 0);
  this.totals.fodec = this.totals.subtotalHT * 0.01; // 1% FODEC
  this.totals.totalHT = this.totals.subtotalHT + this.totals.fodec;
  this.totals.droitTimbre = 1.0; // Fixed 1 TND
  this.totals.totalTVA = this.items.reduce((sum, item) => sum + (item.totalTVA || 0), 0);
  this.totals.totalTTC = this.totals.totalHT + this.totals.droitTimbre + this.totals.totalTVA;
  
  next();
});

// Also run calculations on update
factureSchema.pre('findOneAndUpdate', function(next) {
  const update = this.getUpdate();
  
  if (update.items) {
    // Calculate item totals
    update.items.forEach(item => {
      const quantity = parseFloat(item.quantity) || 0;
      const unitPrice = parseFloat(item.unitPriceHT) || 0;
      const tvaRate = parseFloat(item.tvaRate) || 0;
      
      item.totalHT = quantity * unitPrice;
      item.totalTVA = item.totalHT * (tvaRate / 100);
      item.totalTTC = item.totalHT + item.totalTVA;
    });
    
    // Calculate overall totals
    const subtotalHT = update.items.reduce((sum, item) => sum + (item.totalHT || 0), 0);
    const fodec = subtotalHT * 0.01;
    const totalHT = subtotalHT + fodec;
    const droitTimbre = 1.0;
    const totalTVA = update.items.reduce((sum, item) => sum + (item.totalTVA || 0), 0);
    const totalTTC = totalHT + droitTimbre + totalTVA;
    
    update.totals = {
      subtotalHT,
      fodec,
      totalHT,
      droitTimbre,
      totalTVA,
      totalTTC
    };
  }
  
  next();
});

// Index for better performance
factureSchema.index({ factureId: 1 });
factureSchema.index({ status: 1 });
factureSchema.index({ createdBy: 1 });
factureSchema.index({ 'clientInfo.name': 1 });

module.exports = mongoose.model('Facture', factureSchema);