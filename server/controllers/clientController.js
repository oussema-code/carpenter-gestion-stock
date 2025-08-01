const Client = require('../models/Client');
const Transaction = require('../models/Transaction');
const { generateTransactionId } = require('../utils/helpers');

// @desc    Get all clients
// @route   GET /api/clients
// @access  Private
const getClients = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;

    const query = { status: { $ne: 'inactive' } };
    
    if (req.query.type) {
      query.type = req.query.type;
    }

    if (req.query.search) {
      query.$text = { $search: req.query.search };
    }

    const total = await Client.countDocuments(query);
    const clients = await Client.find(query)
      .populate('createdBy', 'name email')
      .skip(startIndex)
      .limit(limit)
      .sort({ createdAt: -1 });

    res.json({
      clients,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single client
// @route   GET /api/clients/:id
// @access  Private
const getClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id)
      .populate('createdBy', 'name email');

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    res.json(client);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create client
// @route   POST /api/clients
// @access  Private
const createClient = async (req, res) => {
  try {
    const clientData = {
      ...req.body,
      createdBy: req.user._id
    };

    const client = await Client.create(clientData);
    const populatedClient = await Client.findById(client._id)
      .populate('createdBy', 'name email');

    res.status(201).json(populatedClient);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update client
// @route   PUT /api/clients/:id
// @access  Private
const updateClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    const updatedClient = await Client.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    res.json(updatedClient);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Record client payment
// @route   PATCH /api/clients/:id/payment
// @access  Private
const recordClientPayment = async (req, res) => {
  try {
    const { amount, paymentMethod = 'cash', notes = '' } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid payment amount' });
    }

    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Check if client has enough debt to pay
    const currentBalance = client.financialInfo?.currentBalance || 0;
    const amountOwed = currentBalance < 0 ? Math.abs(currentBalance) : 0;
    
    if (amount > amountOwed) {
      return res.status(400).json({ 
        message: `Payment amount (${amount} MAD) exceeds debt (${amountOwed} MAD)` 
      });
    }

    // Get client display name
    const clientDisplayName = client.type === 'individual' 
      ? `${client.personalInfo?.firstName || ''} ${client.personalInfo?.lastName || ''}`.trim()
      : client.companyInfo?.name || 'Company';

    // 1. Create financial transaction record first
    const transactionData = {
      transactionId: generateTransactionId(),
      type: 'income',
      category: 'Services',
      description: `Payment received from ${clientDisplayName} (Client ID: ${client.clientId})`,
      amount: parseFloat(amount),
      currency: 'TND', // Changed from 'MAD' to 'TND'
      date: new Date(),
      paymentMethod,
      client: client._id,
      status: 'completed',
      createdBy: req.user._id,
      notes: notes || `Client payment - Reduced debt from ${amountOwed.toFixed(2)} TND to ${(amountOwed - amount).toFixed(2)} TND` // Changed MAD to TND
    };

    const transaction = await Transaction.create(transactionData);

    // 2. Update client balance and payment history
    const newBalance = currentBalance + parseFloat(amount); // Add payment (reduce debt)
    
    const updatedClient = await Client.findByIdAndUpdate(
      req.params.id,
      {
        'financialInfo.currentBalance': newBalance,
        $push: {
          'financialInfo.paymentHistory': {
            date: new Date(),
            amount: parseFloat(amount),
            method: paymentMethod,
            transactionId: transaction._id,
            notes: notes || 'Payment recorded',
            recordedBy: req.user._id
          }
        }
      },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    const remainingDebt = Math.abs(updatedClient.financialInfo.currentBalance);
    
    res.json({
      message: 'Payment recorded successfully',
      client: updatedClient,
      transaction: transaction,
      paymentDetails: {
        amountPaid: parseFloat(amount),
        remainingDebt: remainingDebt > 0 ? remainingDebt : 0,
        fullyPaid: remainingDebt <= 0
      }
    });

  } catch (error) {
    console.error('Error recording payment:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get client payment history
// @route   GET /api/clients/:id/payments
// @access  Private
const getClientPaymentHistory = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Get transactions related to this client
    const transactions = await Transaction.find({
      client: req.params.id,
      type: 'income',
      status: 'completed'
    })
    .populate('createdBy', 'name email')
    .sort({ date: -1 });

    // Get payment history from client record
    const paymentHistory = client.financialInfo?.paymentHistory || [];

    res.json({
      client: {
        id: client._id,
        name: client.type === 'individual' 
          ? `${client.personalInfo?.firstName || ''} ${client.personalInfo?.lastName || ''}`.trim()
          : client.companyInfo?.name || 'Company',
        clientId: client.clientId
      },
      currentBalance: client.financialInfo?.currentBalance || 0,
      totalPaid: transactions.reduce((sum, t) => sum + t.amount, 0),
      paymentHistory: paymentHistory.sort((a, b) => new Date(b.date) - new Date(a.date)),
      transactions
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete client
// @route   DELETE /api/clients/:id
// @access  Private (Manager/Admin)
const deleteClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    // Soft delete - change status to inactive
    client.status = 'inactive';
    await client.save();

    res.json({ message: 'Client deactivated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get clients by type
// @route   GET /api/clients/type/:type
// @access  Private
const getClientsByType = async (req, res) => {
  try {
    const clients = await Client.find({ 
      type: req.params.type,
      status: 'active'
    }).populate('createdBy', 'name email')
      .sort({ createdAt: -1 });

    res.json(clients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Update client status
// @route   PATCH /api/clients/:id/status
// @access  Private (Manager/Admin)
const updateClientStatus = async (req, res) => {
  try {
    const { status } = req.body;
    
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    client.status = status;
    await client.save();

    const updatedClient = await Client.findById(client._id)
      .populate('createdBy', 'name email');

    res.json({ message: `Client status updated to ${status}`, client: updatedClient });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  getClients,
  getClient,
  createClient,
  updateClient,
  recordClientPayment,
  getClientPaymentHistory,
  deleteClient,
  getClientsByType,
  updateClientStatus
};
