const Employee = require('../models/Employee');
const Transaction = require('../models/Transaction');
const { generateEmployeeId, generateTransactionId } = require('../utils/helpers');

// @desc    Get all employees
// @route   GET /api/employees
// @access  Private
const getEmployees = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;

    const query = { status: { $ne: 'terminated' } };
    
    if (req.query.search) {
      query.$text = { $search: req.query.search };
    }

    const total = await Employee.countDocuments(query);
    const employees = await Employee.find(query)
      .populate('createdBy', 'name email')
      .skip(startIndex)
      .limit(limit)
      .sort({ createdAt: -1 });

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
    const employee = await Employee.findById(req.params.id)
      .populate('createdBy', 'name email')
      .populate('bonuses.givenBy', 'name email');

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
    const employeeData = {
      ...req.body,
      createdBy: req.user._id
    };

    const employee = await Employee.create(employeeData);
    const populatedEmployee = await Employee.findById(employee._id)
      .populate('createdBy', 'name email');

    res.status(201).json(populatedEmployee);
  } catch (error) {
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

    const updatedEmployee = await Employee.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    res.json(updatedEmployee);
  } catch (error) {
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

    // Check if employee already received bonus for this year
    const existingBonus = employee.bonuses.find(bonus => bonus.year === parseInt(year));
    if (existingBonus) {
      return res.status(400).json({ 
        message: `Employee already received a bonus for ${year}. Amount: ${existingBonus.amount} MAD` 
      });
    }

    const employeeDisplayName = `${employee.personalInfo?.firstName || ''} ${employee.personalInfo?.lastName || ''}`.trim();

    // 1. Create financial transaction record
    const transactionData = {
      transactionId: generateTransactionId(),
      type: 'expense',
      category: 'Employee Bonuses',
      description: `Bonus payment to ${employeeDisplayName} for ${year} (Employee ID: ${employee.employeeId})`,
      amount: parseFloat(amount),
      currency: 'TND', // Changed from 'MAD' to 'TND'
      date: new Date(),
      paymentMethod: 'bank-transfer',
      employee: employee._id,
      status: 'completed',
      createdBy: req.user._id,
      notes: reason || `${year} bonus payment`
    };

    const transaction = await Transaction.create(transactionData);

    // 2. Add bonus to employee record
    const updatedEmployee = await Employee.findByIdAndUpdate(
      req.params.id,
      {
        $push: {
          bonuses: {
            year: parseInt(year),
            amount: parseFloat(amount),
            reason: reason || 'Annual bonus',
            dateGiven: new Date(),
            givenBy: req.user._id,
            transactionId: transaction._id
          }
        }
      },
      { new: true, runValidators: true }
    ).populate('createdBy', 'name email');

    res.json({
      message: 'Bonus given successfully',
      employee: updatedEmployee,
      transaction: transaction,
      bonusDetails: {
        amount: parseFloat(amount),
        year: parseInt(year),
        reason: reason || 'Annual bonus'
      }
    });

  } catch (error) {
    console.error('Error giving bonus:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employee bonus history
// @route   GET /api/employees/:id/bonuses
// @access  Private
const getEmployeeBonusHistory = async (req, res) => {
  try {
    const employee = await Employee.findById(req.params.id)
      .populate('bonuses.givenBy', 'name email');
    
    if (!employee) {
      return res.status(404).json({ message: 'Employee not found' });
    }

    // Get transactions related to this employee's bonuses
    const transactions = await Transaction.find({
      employee: req.params.id,
      type: 'expense',
      category: 'Salaries & Benefits',
      status: 'completed'
    })
    .populate('createdBy', 'name email')
    .sort({ date: -1 });

    res.json({
      employee: {
        id: employee._id,
        name: employee.displayName,
        employeeId: employee.employeeId
      },
      totalBonuses: employee.totalBonuses,
      bonusHistory: employee.bonuses.sort((a, b) => b.year - a.year),
      transactions
    });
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

    // Soft delete - change status to terminated
    employee.status = 'terminated';
    await employee.save();

    res.json({ message: 'Employee terminated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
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

    employee.status = status;
    await employee.save();

    const updatedEmployee = await Employee.findById(employee._id)
      .populate('createdBy', 'name email');

    res.json({ message: `Employee status updated to ${status}`, employee: updatedEmployee });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  giveBonusToEmployee,
  getEmployeeBonusHistory,
  deleteEmployee,
  updateEmployeeStatus
};
