const Transaction = require('../models/Transaction');

// @desc    Get all transactions
// @route   GET /api/finance
// @access  Private
const getTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const startIndex = (page - 1) * limit;

    const query = { status: { $ne: 'cancelled' } };
    
    if (req.query.type) {
      query.type = req.query.type;
    }
    
    if (req.query.category) {
      query.category = req.query.category;
    }

    if (req.query.dateFrom && req.query.dateTo) {
      query.date = {
        $gte: new Date(req.query.dateFrom),
        $lte: new Date(req.query.dateTo)
      };
    }

    const total = await Transaction.countDocuments(query);
    const transactions = await Transaction.find(query)
      .populate('client', 'personalInfo companyInfo contactInfo')
      .populate('createdBy', 'name email')
      .skip(startIndex)
      .limit(limit)
      .sort({ date: -1 });

    res.json({
      transactions,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single transaction
// @route   GET /api/finance/:id
// @access  Private
const getTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id)
      .populate('client', 'personalInfo companyInfo contactInfo')
      .populate('createdBy', 'name email')
      .populate('approvedBy', 'name email');

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    res.json(transaction);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create transaction
// @route   POST /api/finance
// @access  Private
const createTransaction = async (req, res) => {
  try {
    const transactionData = {
      ...req.body,
      createdBy: req.user._id
    };

    const transaction = await Transaction.create(transactionData);
    const populatedTransaction = await Transaction.findById(transaction._id)
      .populate('client', 'personalInfo companyInfo contactInfo')
      .populate('createdBy', 'name email');

    res.status(201).json(populatedTransaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Update transaction
// @route   PUT /api/finance/:id
// @access  Private
const updateTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Only allow creator or manager/admin to update
    if (transaction.createdBy.toString() !== req.user._id.toString() && 
        req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Not authorized to update this transaction' });
    }

    const updatedTransaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('client', 'personalInfo companyInfo contactInfo')
     .populate('createdBy', 'name email');

    res.json(updatedTransaction);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

// @desc    Delete transaction
// @route   DELETE /api/finance/:id
// @access  Private (Manager/Admin)
const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    // Soft delete - change status to cancelled
    transaction.status = 'cancelled';
    await transaction.save();

    res.json({ message: 'Transaction cancelled successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get transactions by type
// @route   GET /api/finance/type/:type
// @access  Private
const getTransactionsByType = async (req, res) => {
  try {
    const transactions = await Transaction.find({ 
      type: req.params.type,
      status: 'completed'
    }).populate('client', 'personalInfo companyInfo contactInfo')
      .populate('createdBy', 'name email')
      .sort({ date: -1 });

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get transactions by category
// @route   GET /api/finance/category/:category
// @access  Private
const getTransactionsByCategory = async (req, res) => {
  try {
    const transactions = await Transaction.find({ 
      category: req.params.category,
      status: 'completed'
    }).populate('client', 'personalInfo companyInfo contactInfo')
      .populate('createdBy', 'name email')
      .sort({ date: -1 });

    res.json(transactions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get financial summary
// @route   GET /api/finance/summary
// @access  Private (Manager/Admin)
const getFinancialSummary = async (req, res) => {
  try {
    const currentDate = new Date();
    const currentMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const currentYear = new Date(currentDate.getFullYear(), 0, 1);

    // Total income and expenses
    const [totalIncome, totalExpenses, monthlyIncome, monthlyExpenses] = await Promise.all([
      Transaction.aggregate([
        { $match: { type: 'income', status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { type: 'expense', status: 'completed' } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { type: 'income', status: 'completed', date: { $gte: currentMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { $match: { type: 'expense', status: 'completed', date: { $gte: currentMonth } } },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ])
    ]);

    res.json({
      totalIncome: totalIncome[0]?.total || 0,
      totalExpenses: totalExpenses[0]?.total || 0,
      monthlyIncome: monthlyIncome[0]?.total || 0,
      monthlyExpenses: monthlyExpenses[0]?.total || 0,
      profit: (totalIncome[0]?.total || 0) - (totalExpenses[0]?.total || 0),
      monthlyProfit: (monthlyIncome[0]?.total || 0) - (monthlyExpenses[0]?.total || 0)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get monthly financial report
// @route   GET /api/finance/report/monthly
// @access  Private (Manager/Admin)
const getMonthlyReport = async (req, res) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();

    const monthlyData = await Transaction.aggregate([
      {
        $match: {
          status: 'completed',
          date: {
            $gte: new Date(year, 0, 1),
            $lt: new Date(year + 1, 0, 1)
          }
        }
      },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' }
        }
      },
      {
        $group: {
          _id: '$_id.month',
          income: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'income'] }, '$total', 0]
            }
          },
          expenses: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'expense'] }, '$total', 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Fill missing months with zeros
    const fullYearData = Array.from({ length: 12 }, (_, i) => {
      const monthData = monthlyData.find(item => item._id === i + 1);
      return {
        month: i + 1,
        income: monthData?.income || 0,
        expenses: monthData?.expenses || 0,
        profit: (monthData?.income || 0) - (monthData?.expenses || 0)
      };
    });

    res.json(fullYearData);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add this new function to get employee-related expenses filtered by status
const getEmployeeExpenses = async (req, res) => {
  try {
    const { year, includeInactive = false } = req.query;
    
    let matchConditions = {
      type: 'expense',
      category: { $in: ['Salaries & Benefits', 'Employee Bonuses'] },
      status: 'completed'
    };

    if (year) {
      const startOfYear = new Date(year, 0, 1);
      const endOfYear = new Date(year, 11, 31, 23, 59, 59);
      matchConditions.date = { $gte: startOfYear, $lte: endOfYear };
    }

    // Get all employee-related transactions
    let transactions = await Transaction.find(matchConditions)
      .populate('employee', 'personalInfo status employeeId')
      .populate('createdBy', 'name email')
      .sort({ date: -1 });

    // Filter out transactions for inactive employees unless explicitly requested
    if (!includeInactive) {
      transactions = transactions.filter(transaction => 
        transaction.employee && transaction.employee.status === 'active'
      );
    }

    const totalExpenses = transactions.reduce((sum, transaction) => sum + transaction.amount, 0);
    
    // Group by employee
    const employeeExpenses = transactions.reduce((acc, transaction) => {
      if (!transaction.employee) return acc;
      
      const employeeId = transaction.employee._id.toString();
      if (!acc[employeeId]) {
        acc[employeeId] = {
          employee: transaction.employee,
          totalAmount: 0,
          transactions: []
        };
      }
      acc[employeeId].totalAmount += transaction.amount;
      acc[employeeId].transactions.push(transaction);
      return acc;
    }, {});

    res.json({
      totalExpenses,
      transactionCount: transactions.length,
      employeeExpenses: Object.values(employeeExpenses),
      transactions
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add this new function to get filtered financial data
const getFilteredFinancialData = async (req, res) => {
  try {
    const { year = new Date().getFullYear(), includeInactive = false } = req.query;
    
    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year, 11, 31, 23, 59, 59);

    // Base match conditions
    let matchConditions = {
      status: 'completed',
      date: { $gte: startOfYear, $lte: endOfYear }
    };

    // Get all transactions with employee data
    let transactions = await Transaction.aggregate([
      { $match: matchConditions },
      {
        $lookup: {
          from: 'employees',
          localField: 'employee',
          foreignField: '_id',
          as: 'employeeData'
        }
      },
      {
        $addFields: {
          // Include transaction if:
          // 1. It's not employee-related (no employee field), OR
          // 2. includeInactive is true, OR  
          // 3. Employee is active
          shouldInclude: {
            $cond: {
              if: { $eq: [{ $size: '$employeeData' }, 0] }, // No employee data
              then: true, // Include non-employee transactions
              else: {
                $cond: {
                  if: includeInactive,
                  then: true, // Include all if requested
                  else: { $eq: [{ $arrayElemAt: ['$employeeData.status', 0] }, 'active'] } // Only active employees
                }
              }
            }
          }
        }
      },
      { $match: { shouldInclude: true } },
      {
        $project: {
          employeeData: 0,
          shouldInclude: 0
        }
      }
    ]);

    // Calculate totals
    const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expenses = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const profit = income - expenses;

    // Calculate employee-specific expenses
    const employeeExpenses = transactions.filter(t => 
      t.category === 'Employee Bonuses' || t.category === 'Salaries & Benefits'
    ).reduce((sum, t) => sum + t.amount, 0);

    res.json({
      year: parseInt(year),
      includeInactive: includeInactive,
      summary: {
        totalIncome: income,
        totalExpenses: expenses,
        profit: profit,
        employeeExpenses: employeeExpenses
      },
      transactionCount: transactions.length,
      transactions: transactions
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update the monthly report function to filter inactive employees
const getMonthlyReportFiltered = async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;
    
    const startOfYear = new Date(year, 0, 1);
    const endOfYear = new Date(year, 11, 31, 23, 59, 59);

    const monthlyData = await Transaction.aggregate([
      {
        $match: {
          status: 'completed',
          date: { $gte: startOfYear, $lte: endOfYear }
        }
      },
      {
        $lookup: {
          from: 'employees',
          localField: 'employee', 
          foreignField: '_id',
          as: 'employeeData'
        }
      },
      {
        $addFields: {
          // Exclude employee expenses if employee is inactive
          shouldInclude: {
            $cond: {
              if: { $eq: [{ $size: '$employeeData' }, 0] }, // No employee data (non-employee transaction)
              then: true,
              else: { 
                $cond: {
                  if: { 
                    $in: ['$category', ['Employee Bonuses', 'Salaries & Benefits']] 
                  },
                  then: { $eq: [{ $arrayElemAt: ['$employeeData.status', 0] }, 'active'] }, // Only active employees for salary/bonus
                  else: true // Include all other transactions
                }
              }
            }
          }
        }
      },
      { $match: { shouldInclude: true } },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' }
        }
      },
      {
        $group: {
          _id: '$_id.month',
          income: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'income'] }, '$total', 0]
            }
          },
          expenses: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'expense'] }, '$total', 0]
            }
          }
        }
      },
      { $sort: { '_id': 1 } }
    ]);

    // Fill in missing months with zero values
    const fullYearData = Array.from({ length: 12 }, (_, i) => {
      const monthData = monthlyData.find(item => item._id === i + 1);
      return {
        month: i + 1,
        income: monthData?.income || 0,
        expenses: monthData?.expenses || 0,
        profit: (monthData?.income || 0) - (monthData?.expenses || 0)
      };
    });

    res.json({
      year: parseInt(year),
      monthlyData: fullYearData,
      summary: {
        totalIncome: fullYearData.reduce((sum, m) => sum + m.income, 0),
        totalExpenses: fullYearData.reduce((sum, m) => sum + m.expenses, 0),
        totalProfit: fullYearData.reduce((sum, m) => sum + m.profit, 0)
      }
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get transactions by date range
// @route   GET /api/finance/date-range
// @access  Private
const getTransactionsByDateRange = async (req, res) => {
  try {
    const { startDate, endDate, type, category } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ message: 'Start date and end date are required' });
    }

    const query = {
      status: 'completed',
      date: {
        $gte: new Date(startDate),
        $lte: new Date(endDate)
      }
    };

    if (type) {
      query.type = type;
    }

    if (category) {
      query.category = category;
    }

    const transactions = await Transaction.find(query)
      .populate('client', 'personalInfo companyInfo contactInfo')
      .populate('employee', 'personalInfo')
      .populate('createdBy', 'name email')
      .sort({ date: -1 });

    // Calculate totals
    const totalIncome = transactions
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);

    const totalExpenses = transactions
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);

    res.json({
      transactions,
      summary: {
        totalTransactions: transactions.length,
        totalIncome,
        totalExpenses,
        netProfit: totalIncome - totalExpenses,
        dateRange: {
          start: startDate,
          end: endDate
        }
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Add this method if missing:
const getYearlyFinancialReport = async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;
    const yearInt = parseInt(year);

    // Get monthly data (existing logic from your controller)
    const monthlyData = await Transaction.aggregate([
      {
        $match: {
          date: {
            $gte: new Date(yearInt, 0, 1),
            $lt: new Date(yearInt + 1, 0, 1)
          }
        }
      },
      {
        $group: {
          _id: {
            month: { $month: '$date' },
            type: '$type'
          },
          total: { $sum: '$amount' }
        }
      },
      {
        $group: {
          _id: '$_id.month',
          income: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'income'] }, '$total', 0]
            }
          },
          expenses: {
            $sum: {
              $cond: [{ $eq: ['$_id.type', 'expense'] }, '$total', 0]
            }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Fill missing months with zeros
    const fullYearData = Array.from({ length: 12 }, (_, i) => {
      const monthData = monthlyData.find(item => item._id === i + 1);
      return {
        month: i + 1,
        income: monthData?.income || 0,
        expenses: monthData?.expenses || 0,
        profit: (monthData?.income || 0) - (monthData?.expenses || 0)
      };
    });

    // Get expense categories
    const expenseCategories = await Transaction.aggregate([
      {
        $match: {
          type: 'expense',
          date: {
            $gte: new Date(yearInt, 0, 1),
            $lt: new Date(yearInt + 1, 0, 1)
          }
        }
      },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' }
        }
      },
      { $sort: { total: -1 } }
    ]);

    // Calculate summary
    const totalIncome = fullYearData.reduce((sum, month) => sum + month.income, 0);
    const totalExpenses = fullYearData.reduce((sum, month) => sum + month.expenses, 0);
    const netProfit = totalIncome - totalExpenses;
    const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    res.json({
      year: yearInt,
      monthlyData: fullYearData,
      expenseCategories: expenseCategories.map(cat => ({
        name: cat._id,
        amount: cat.total
      })),
      summary: {
        totalIncome,
        totalExpenses,
        netProfit,
        profitMargin
      }
    });
  } catch (error) {
    console.error('Error generating yearly financial report:', error);
    res.status(500).json({ message: 'Server error generating financial report' });
  }
};

module.exports = {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactionsByType,
  getTransactionsByCategory,
  getTransactionsByDateRange,
  getFinancialSummary,
  getMonthlyReport,
  getEmployeeExpenses,
  getFilteredFinancialData,
  getMonthlyReportFiltered,
  getYearlyFinancialReport
};
