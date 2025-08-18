const Employee = require('../models/Employee');
const Transaction = require('../models/Transaction');

// Helper function to generate IDs
const generateEmployeeId = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 6);
  return `EMP-${timestamp}-${randomStr}`.toUpperCase();
};

const generateTransactionId = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `TXN-${timestamp}-${randomStr}`.toUpperCase();
};

// @desc    Get all employees
// @route   GET /api/employees
// @access  Private
const getEmployees = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const status = req.query.status; // Remove default, let it be undefined

    const employees = await Employee.findAll({ page, limit, status });
    const total = await Employee.count({ status });

    res.json({
      employees,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single employee
// @route   GET /api/employees/:id
// @access  Private
const getEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    res.json(employee);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create employee
// @route   POST /api/employees
// @access  Private (Manager/Admin)
const createEmployee = async (req, res) => {
  try {
    console.log('Received employee data:', req.body);

    // Handle both nested and flat data structures
    const employeeData = {
      employeeId: generateEmployeeId(),
      // Extract from nested structure or flat structure
      firstName: req.body.personalInfo?.firstName || req.body.firstName,
      lastName: req.body.personalInfo?.lastName || req.body.lastName,
      phone: req.body.contactInfo?.phone || req.body.phone,
      monthlySalary: req.body.jobInfo?.monthlySalary || req.body.monthlySalary,
      hireDate: req.body.jobInfo?.hireDate || req.body.hireDate || new Date().toISOString().split('T')[0],
      notes: req.body.notes || '',
      createdBy: req.user.id
    };

    console.log('Processed employee data:', employeeData);

    // Validate required fields
    if (!employeeData.firstName || !employeeData.lastName || !employeeData.phone || !employeeData.monthlySalary) {
      return res.status(400).json({ 
        message: 'Missing required fields: firstName, lastName, phone, and monthlySalary are required' 
      });
    }

    const employee = await Employee.create(employeeData);
    res.status(201).json(employee);
  } catch (error) {
    console.error('Error creating employee:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Private (Manager/Admin)
const updateEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    console.log('Updating employee with data:', req.body);

    // Handle both nested and flat data structures
    const updateData = {
      firstName: req.body.personalInfo?.firstName || req.body.firstName,
      lastName: req.body.personalInfo?.lastName || req.body.lastName,
      phone: req.body.contactInfo?.phone || req.body.phone,
      monthlySalary: req.body.jobInfo?.monthlySalary || req.body.monthlySalary,
      hireDate: req.body.jobInfo?.hireDate || req.body.hireDate,
      notes: req.body.notes
    };

    // Remove undefined values
    Object.keys(updateData).forEach(key => {
      if (updateData[key] === undefined) {
        delete updateData[key];
      }
    });

    console.log('Processed update data:', updateData);

    const updatedEmployee = await Employee.update(req.params.id, updateData);
    res.json(updatedEmployee);
  } catch (error) {
    console.error('Error updating employee:', error);
    res.status(400).json({ message: error.message });
  }
};

// @desc    Give bonus to employee
// @route   PATCH /api/employees/:id/bonus
// @access  Private (Manager/Admin)
const giveBonusToEmployee = async (req, res) => {
  try {
    const { amount, year, reason = 'Annual bonus' } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid bonus amount' });
    }

    if (!year) {
      return res.status(400).json({ message: 'Please provide the year for this bonus' });
    }

    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Create financial transaction record first
    const transactionData = {
      transactionId: generateTransactionId(),
      type: 'expense',
      category: 'Employee Bonuses',
      description: `Bonus payment to ${employee.firstName} ${employee.lastName} for ${year}`,
      amount: parseFloat(amount),
      currency: 'TND',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'virement-bancaire',
      employeeId: employee.id,
      status: 'completed',
      createdBy: req.user.id,
      notes: reason || `${year} bonus payment`
    };

    const transaction = await Transaction.create(transactionData);

    // Add/update bonus to employee record (model handles duplicate checking)
    const bonusResult = await Employee.giveBonus(req.params.id, {
      year: parseInt(year),
      amount: parseFloat(amount),
      reason: reason || 'Annual bonus',
      givenBy: req.user.id
    });

    // Get updated employee data with bonuses
    const updatedEmployee = await Employee.findById(req.params.id);

    res.json({
      message: 'Bonus given successfully',
      employee: updatedEmployee,
      transaction: transaction,
      bonusDetails: {
        amount: parseFloat(amount),
        year: parseInt(year),
        reason: reason || 'Annual bonus',
        bonusId: bonusResult
      }
    });

  } catch (error) {
    console.error('Error giving bonus:', error);
    
    // Handle specific bonus duplicate error
    if (error.message && error.message.includes('already exists for this employee')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employee bonus history
// @route   GET /api/employees/:id/bonuses
// @access  Private
const getEmployeeBonusHistory = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const bonusHistory = await Employee.getBonusHistory(req.params.id);

    res.json({
      employee: {
        id: employee.id,
        name: `${employee.firstName} ${employee.lastName}`,
        employeeId: employee.employeeId
      },
      bonusHistory
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Give advance to employee
// @route   PATCH /api/employees/:id/advance
// @access  Private (Manager/Admin)
const giveAdvanceToEmployee = async (req, res) => {
  try {
    const { amount, month, year, reason = 'Monthly advance' } = req.body;
    
    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'Invalid advance amount' });
    }

    if (!month || !year) {
      return res.status(400).json({ message: 'Please provide month and year for this advance' });
    }

    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const monthlySalary = employee.monthlySalary || 0;
    
    // Get existing advance for this month to calculate total
    const existingAdvance = await Employee.getMonthlyAdvance(req.params.id, parseInt(month), parseInt(year));
    const currentAdvanceAmount = existingAdvance ? existingAdvance.amount : 0;
    const newTotalAdvance = currentAdvanceAmount + parseFloat(amount);

    // Check if total advances would exceed monthly salary
    if (newTotalAdvance > monthlySalary) {
      return res.status(400).json({ 
        message: `Total advance amount (${newTotalAdvance.toFixed(2)} TND) cannot exceed monthly salary (${monthlySalary} TND). Current advance: ${currentAdvanceAmount.toFixed(2)} TND, Requested: ${amount} TND` 
      });
    }

    // Create the financial transaction record
    const transactionData = {
      transactionId: generateTransactionId(),
      type: 'expense',
      category: 'Employee Advances',
      description: `Advance payment to ${employee.firstName} ${employee.lastName} for ${month}/${year}${currentAdvanceAmount > 0 ? ` (Additional: ${amount} TND, Total: ${newTotalAdvance.toFixed(2)} TND)` : ''}`,
      amount: parseFloat(amount), // Only the new advance amount, not the total
      currency: 'TND',
      date: new Date().toISOString().split('T')[0],
      paymentMethod: 'virement-bancaire',
      employeeId: employee.id,
      status: 'completed',
      createdBy: req.user.id,
      notes: currentAdvanceAmount > 0 ? 
        `${reason || `${month}/${year} advance payment`}. Previous advance: ${currentAdvanceAmount} TND, New total: ${newTotalAdvance.toFixed(2)} TND` :
        `${reason || `${month}/${year} advance payment`}`
    };

    const transaction = await Transaction.create(transactionData);

    // Add/update the advance in the employee record
    const advanceResult = await Employee.giveAdvance(req.params.id, {
      month: parseInt(month),
      year: parseInt(year),
      amount: parseFloat(amount), // This will be added to existing
      reason: reason || 'Monthly advance',
      givenBy: req.user.id
    });

    // Get updated employee data with advances
    const updatedEmployee = await Employee.findById(req.params.id);

    res.json({
      message: currentAdvanceAmount > 0 ? 
        `Additional advance of ${amount} TND given successfully. Total advance for ${month}/${year}: ${newTotalAdvance.toFixed(2)} TND` :
        'Advance given successfully',
      employee: updatedEmployee,
      transaction: transaction,
      advanceDetails: {
        newAdvanceAmount: parseFloat(amount),
        previousAdvanceAmount: currentAdvanceAmount,
        totalAdvanceAmount: newTotalAdvance,
        month: parseInt(month),
        year: parseInt(year),
        reason: reason || 'Monthly advance',
        advanceId: advanceResult
      }
    });

  } catch (error) {
    console.error('Error giving advance:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employee advance history
// @route   GET /api/employees/:id/advances
// @access  Private (Manager/Admin)
const getEmployeeAdvanceHistory = async (req, res) => {
  try {
    const advances = await Employee.getAdvanceHistory(req.params.id);
    res.json(advances);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Delete employee (soft delete)
// @route   DELETE /api/employees/:id
// @access  Private (Manager/Admin)
const deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id);

    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Check if employee has any financial records
    const { getDB } = require('../config/database');
    const db = getDB();
    
    try {
      const hasAdvances = db.prepare('SELECT COUNT(*) as count FROM employee_advances WHERE employeeId = ?').get(req.params.id);
      const hasBonuses = db.prepare('SELECT COUNT(*) as count FROM employee_bonuses WHERE employeeId = ?').get(req.params.id);
      const hasTransactions = db.prepare('SELECT COUNT(*) as count FROM transactions WHERE employeeId = ?').get(req.params.id);
      
      const totalRecords = (hasAdvances?.count || 0) + (hasBonuses?.count || 0) + (hasTransactions?.count || 0);
      
      if (totalRecords > 0) {
        // Soft delete - change status to terminated
        const updatedEmployee = await Employee.updateStatus(req.params.id, 'terminated');
        
        res.json({ 
          message: `Employee terminated successfully. ${totalRecords} related financial records preserved for audit purposes.`,
          action: 'terminated',
          employee: updatedEmployee,
          preservedRecords: {
            advances: hasAdvances?.count || 0,
            bonuses: hasBonuses?.count || 0,
            transactions: hasTransactions?.count || 0
          }
        });
      } else {
        // Soft delete even if no financial records (safer approach)
        const updatedEmployee = await Employee.updateStatus(req.params.id, 'terminated');
        
        res.json({ 
          message: 'Employee terminated successfully (no financial records found)',
          action: 'terminated',
          employee: updatedEmployee
        });
      }
    } catch (dbError) {
      console.error('Database error during employee deletion:', dbError);
      // Fallback to simple soft delete
      const updatedEmployee = await Employee.updateStatus(req.params.id, 'terminated');
      
      res.json({ 
        message: 'Employee terminated successfully',
        action: 'terminated',
        employee: updatedEmployee,
        note: 'Unable to check financial records, but employee has been safely terminated'
      });
    }
    
  } catch (error) {
    console.error('Error deleting employee:', error);
    res.status(500).json({ 
      message: 'Error deleting employee: ' + error.message,
      details: 'Employee may have related records that prevent deletion. Contact administrator.'
    });
  }
};

// @desc    Update employee status
// @route   PATCH /api/employees/:id/status
// @access  Private (Manager/Admin)
const updateEmployeeStatus = async (req, res) => {
  try {
    const { status } = req.body;
    
    const employee = await Employee.findById(req.params.id);
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    const updatedEmployee = await Employee.updateStatus(req.params.id, status);
    
    // Log status change for audit trail
    console.log(`Employee ${employee.firstName} ${employee.lastName} status changed from ${employee.status} to ${status} by user ${req.user.id}`);
    
    let message = `Employee status updated to ${status}`;
    
    if (status === 'inactive') {
      message += '. Note: Employee will be excluded from future salary processing.';
    } else if (status === 'active' && employee.status !== 'active') {
      message += '. Note: Employee will be included in future salary processing.';
    }
    
    res.json({ 
      message: message, 
      employee: updatedEmployee,
      statusChange: {
        from: employee.status,
        to: status,
        effectiveDate: new Date().toISOString(),
        changedBy: req.user.id
      }
    });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// Remove or comment out the processMonthlyalaries function
// It's no longer needed since salaries are automated

// Add this new function for manual trigger (optional, for testing)
const triggerSalaryProcessing = async (req, res) => {
  try {
    const { processAutomatedSalaries } = require('../schedulers/salaryScheduler');
    const result = await processAutomatedSalaries();
    
    if (result.success) {
      res.json(result);
    } else {
      res.status(500).json({ message: result.error });
    }
  } catch (error) {
    console.error('Error triggering salary processing:', error);
    res.status(500).json({ message: error.message });
  }
};

// Update the module exports
module.exports = {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  giveBonusToEmployee,
  getEmployeeBonusHistory,
  giveAdvanceToEmployee,        // Nouveau
  getEmployeeAdvanceHistory,    // Nouveau
  deleteEmployee,
  updateEmployeeStatus,
  triggerSalaryProcessing  // Replace processMonthlyalaries with this
};
