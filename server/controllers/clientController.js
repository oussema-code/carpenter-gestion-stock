const Client = require('../models/Client');
const Transaction = require('../models/Transaction');

// Helper function to generate transaction ID
const generateTransactionId = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `TXN-${timestamp}-${randomStr}`.toUpperCase();
};

// @desc    Get all clients
// @route   GET /api/clients
// @access  Private
const getClients = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const { type, search, status = 'active' } = req.query;

    const options = { page, limit, status };
    if (type) options.type = type;
    if (search) options.search = search;

    const clients = await Client.findAll(options);
    const total = await Client.count(options);

    res.json({
      clients,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    console.error('Error in getClients:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single client
// @route   GET /api/clients/:id
// @access  Private
const getClient = async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);

    if (!client) {
      return res.status(404).json({ message: 'Client not found' });
    }

    res.json(client);
  } catch (error) {
    console.error('Error in getClient:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create client
// @route   POST /api/clients
// @access  Private
const createClient = async (req, res) => {
  try {
    console.log('Received client data:', req.body);

    // Extract data from nested structure or flat structure
    const clientData = {
      clientId: req.body.clientId,
      type: req.body.type || 'individual',
      // Handle both nested (personalInfo) and flat structure
      firstName: req.body.personalInfo?.firstName || req.body.firstName,
      lastName: req.body.personalInfo?.lastName || req.body.lastName,
      phone: req.body.contactInfo?.phone || req.body.phone,
      city: req.body.address?.city || req.body.city,
      // FIX: Use the currentBalance from request body, don't override it
      currentBalance: req.body.currentBalance || 0, // This should preserve the negative value
      notes: req.body.notes || '',
      createdBy: req.user.id
    };

    console.log('Processed client data:', clientData);

    // Validate required fields
    if (!clientData.firstName || !clientData.lastName || !clientData.phone || !clientData.city) {
      return res.status(400).json({ 
        message: 'Missing required fields: firstName, lastName, phone, and city are required' 
      });
    }

    const client = await Client.create(clientData);
    res.status(201).json(client);
  } catch (error) {
    console.error('Error creating client:', error);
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

    console.log('Updating client with data:', req.body); // Debug log

    // Extract data from nested structure or flat structure
    const updateData = {
      type: req.body.type,
      // Handle both nested (personalInfo) and flat structure
      firstName: req.body.personalInfo?.firstName || req.body.firstName,
      lastName: req.body.personalInfo?.lastName || req.body.lastName,
      phone: req.body.contactInfo?.phone || req.body.phone,
      city: req.body.address?.city || req.body.city,
      currentBalance: req.body.currentBalance, // FIXED: Include currentBalance in updates
      notes: req.body.notes
    };

    console.log('Processed update data:', updateData); // Debug log

    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    console.log('Final update data after cleanup:', updateData); // Debug log

    const updatedClient = await Client.update(req.params.id, updateData);
    console.log('Updated client result:', updatedClient); // Debug log
    
    res.json(updatedClient);
  } catch (error) {
    console.error('Error updating client:', error);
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

    // Create financial transaction record
    const transactionData = {
      transactionId: generateTransactionId(),
      type: 'income',
      category: 'Services',
      description: `Payment received from ${client.firstName} ${client.lastName} (Client ID: ${client.clientId})`,
      amount: parseFloat(amount),
      currency: 'TND',
      date: new Date().toISOString().split('T')[0],
      paymentMethod,
      clientId: client.id,
      status: 'completed',
      createdBy: req.user.id,
      notes: notes || 'Client payment'
    };

    const transaction = await Transaction.create(transactionData);

    // Record payment in client record
    const paymentId = await Client.recordPayment(req.params.id, {
      amount: parseFloat(amount),
      method: paymentMethod,
      transactionId: transaction.id,
      notes,
      recordedBy: req.user.id
    });

    // Check if debt is fully paid
    const updatedClient = await Client.findById(req.params.id);
    const remainingBalance = Math.abs(updatedClient.currentBalance || 0);
    const fullyPaid = remainingBalance <= 0.01; // Consider fully paid if less than 1 cent

    res.json({
      message: 'Payment recorded successfully',
      paymentId,
      transactionId: transaction.id,
      paymentDetails: {
        amount: parseFloat(amount),
        method: paymentMethod,
        remainingBalance,
        fullyPaid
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

    const paymentHistory = await Client.getPaymentHistory(req.params.id);

    res.json({
      client: {
        id: client.id,
        name: `${client.firstName} ${client.lastName}`,
        clientId: client.clientId
      },
      currentBalance: client.currentBalance || 0,
      paymentHistory
    });
  } catch (error) {
    console.error('Error fetching payment history:', error);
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

    await Client.delete(req.params.id);
    res.json({ message: 'Client deactivated successfully' });
  } catch (error) {
    console.error('Error deleting client:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get clients by type
// @route   GET /api/clients/type/:type
// @access  Private
const getClientsByType = async (req, res) => {
  try {
    const clients = await Client.findAll({ 
      type: req.params.type,
      status: 'active'
    });
    res.json(clients);
  } catch (error) {
    console.error('Error getting clients by type:', error);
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

    const updatedClient = await Client.updateStatus(req.params.id, status);
    res.json({ message: `Client status updated to ${status}`, client: updatedClient });
  } catch (error) {
    console.error('Error updating client status:', error);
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
