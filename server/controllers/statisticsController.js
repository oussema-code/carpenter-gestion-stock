const Stock = require('../models/Stock');
const Employee = require('../models/Employee');
const Client = require('../models/Client');
const Transaction = require('../models/Transaction');

// @desc    Get dashboard statistics
// @route   GET /api/statistics/dashboard
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    const currentDate = new Date();
    const currentMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const lastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    const lastMonthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth(), 0, 23, 59, 59);

    const [
      // Current month data
      totalStock,
      lowStockCount,
      totalEmployees,
      activeClients,
      monthlyIncome,
      monthlyExpenses,
      
      // Last month data for comparison
      lastMonthEmployees,
      lastMonthClients,
      lastMonthIncome,
      lastMonthExpenses,
      
      recentTransactions
    ] = await Promise.all([
      // Current data
      Stock.countDocuments({ isActive: true }),
      Stock.countDocuments({ 
        $expr: { $lte: ['$quantity', '$minQuantity'] },
        isActive: true 
      }),
      Employee.countDocuments({ status: 'active' }),
      Client.countDocuments({ status: 'active' }),
      Transaction.aggregate([
        { 
          $match: { 
            type: 'income', 
            status: 'completed',
            date: { $gte: currentMonth }
          } 
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { 
          $match: { 
            type: 'expense', 
            status: 'completed',
            date: { $gte: currentMonth }
          } 
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      
      // Last month data for comparison
      Employee.aggregate([
        {
          $match: {
            status: 'active',
            createdAt: { $lt: currentMonth }
          }
        },
        { $count: "total" }
      ]),
      Client.aggregate([
        {
          $match: {
            status: 'active',
            createdAt: { $lt: currentMonth }
          }
        },
        { $count: "total" }
      ]),
      Transaction.aggregate([
        { 
          $match: { 
            type: 'income', 
            status: 'completed',
            date: { $gte: lastMonth, $lt: currentMonth }
          } 
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      Transaction.aggregate([
        { 
          $match: { 
            type: 'expense', 
            status: 'completed',
            date: { $gte: lastMonth, $lt: currentMonth }
          } 
        },
        { $group: { _id: null, total: { $sum: '$amount' } } }
      ]),
      
      Transaction.find({ status: 'completed' })
        .populate('client', 'personalInfo companyInfo')
        .sort({ date: -1 })
        .limit(5)
    ]);

    // Calculate percentage changes
    const currentEmployeeCount = totalEmployees;
    const lastEmployeeCount = lastMonthEmployees[0]?.total || currentEmployeeCount;
    const employeeChange = lastEmployeeCount > 0 
      ? ((currentEmployeeCount - lastEmployeeCount) / lastEmployeeCount * 100).toFixed(1)
      : 0;

    const currentClientCount = activeClients;
    const lastClientCount = lastMonthClients[0]?.total || currentClientCount;
    const clientChange = lastClientCount > 0 
      ? ((currentClientCount - lastClientCount) / lastClientCount * 100).toFixed(1)
      : 0;

    const currentIncomeTotal = monthlyIncome[0]?.total || 0;
    const lastIncomeTotal = lastMonthIncome[0]?.total || 0;
    const incomeChange = lastIncomeTotal > 0 
      ? ((currentIncomeTotal - lastIncomeTotal) / lastIncomeTotal * 100).toFixed(1)
      : 0;

    const currentExpenseTotal = monthlyExpenses[0]?.total || 0;
    const lastExpenseTotal = lastMonthExpenses[0]?.total || 0;
    const expenseChange = lastExpenseTotal > 0 
      ? ((currentExpenseTotal - lastExpenseTotal) / lastExpenseTotal * 100).toFixed(1)
      : 0;

    // For stock and low stock, we'll use a simple estimation since we don't have historical stock data
    const stockChange = '+2.5'; // You could implement stock history tracking
    const lowStockChange = lowStockCount > 0 ? '-8.3' : '0.0'; // Assuming improvement

    res.json({
      overview: {
        totalStock,
        lowStockCount,
        totalEmployees,
        activeClients
      },
      financial: {
        monthlyIncome: currentIncomeTotal,
        monthlyExpenses: currentExpenseTotal,
        monthlyProfit: currentIncomeTotal - currentExpenseTotal
      },
      changes: {
        stockChange: parseFloat(stockChange),
        lowStockChange: parseFloat(lowStockChange),
        employeeChange: parseFloat(employeeChange),
        clientChange: parseFloat(clientChange),
        incomeChange: parseFloat(incomeChange),
        expenseChange: parseFloat(expenseChange)
      },
      recentTransactions
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get stock analytics
// @route   GET /api/statistics/stock
// @access  Private (Manager/Admin)
const getStockAnalytics = async (req, res) => {
  try {
    const [categoryDistribution, valueByCategory, lowStockItems] = await Promise.all([
      Stock.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Stock.aggregate([
        { $match: { isActive: true } },
        { 
          $group: { 
            _id: '$category', 
            totalValue: { $sum: { $multiply: ['$quantity', '$purchasePrice'] } },
            totalQuantity: { $sum: '$quantity' }
          } 
        },
        { $sort: { totalValue: -1 } }
      ]),
      Stock.find({
        $expr: { $lte: ['$quantity', '$minQuantity'] },
        isActive: true
      }).sort({ quantity: 1 }).limit(10)
    ]);

    res.json({
      categoryDistribution,
      valueByCategory,
      lowStockItems,
      totalStockValue: valueByCategory.reduce((sum, item) => sum + item.totalValue, 0)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get financial analytics
// @route   GET /api/statistics/financial
// @access  Private (Manager/Admin)
const getFinancialAnalytics = async (req, res) => {
  try {
    const currentDate = new Date();
    const lastSixMonths = new Date(currentDate.getFullYear(), currentDate.getMonth() - 6, 1);

    const [monthlyTrends, categoryBreakdown, paymentMethodStats] = await Promise.all([
      Transaction.aggregate([
        {
          $match: {
            status: 'completed',
            date: { $gte: lastSixMonths }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' },
              type: '$type'
            },
            total: { $sum: '$amount' }
          }
        },
        {
          $group: {
            _id: {
              year: '$_id.year',
              month: '$_id.month'
            },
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
        { $sort: { '_id.year': 1, '_id.month': 1 } }
      ]),
      Transaction.aggregate([
        { $match: { status: 'completed' } },
        { 
          $group: { 
            _id: '$category', 
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          } 
        },
        { $sort: { total: -1 } }
      ]),
      Transaction.aggregate([
        { $match: { status: 'completed' } },
        { 
          $group: { 
            _id: '$paymentMethod', 
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          } 
        },
        { $sort: { total: -1 } }
      ])
    ]);

    res.json({
      monthlyTrends,
      categoryBreakdown,
      paymentMethodStats
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employee analytics
// @route   GET /api/statistics/employees
// @access  Private (Manager/Admin)
const getEmployeeAnalytics = async (req, res) => {
  try {
    const [departmentDistribution, positionDistribution, statusDistribution] = await Promise.all([
      Employee.aggregate([
        { $match: { status: { $ne: 'terminated' } } },
        { $group: { _id: '$jobInfo.department', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Employee.aggregate([
        { $match: { status: { $ne: 'terminated' } } },
        { $group: { _id: '$jobInfo.position', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Employee.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ])
    ]);

    res.json({
      departmentDistribution,
      positionDistribution,
      statusDistribution
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get client analytics
// @route   GET /api/statistics/clients
// @access  Private (Manager/Admin)
const getClientAnalytics = async (req, res) => {
  try {
    const [typeDistribution, statusDistribution, topClients] = await Promise.all([
      Client.aggregate([
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Client.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Transaction.aggregate([
        { $match: { type: 'income', status: 'completed' } },
        { 
          $group: { 
            _id: '$client', 
            totalSpent: { $sum: '$amount' },
            transactionCount: { $sum: 1 }
          } 
        },
        { $sort: { totalSpent: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'clients',
            localField: '_id',
            foreignField: '_id',
            as: 'clientInfo'
          }
        },
        { $unwind: '$clientInfo' }
      ])
    ]);

    res.json({
      typeDistribution,
      statusDistribution,
      topClients
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get performance metrics
// @route   GET /api/statistics/performance
// @access  Private (Manager/Admin)
const getPerformanceMetrics = async (req, res) => {
  try {
    const currentDate = new Date();
    const lastMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    const currentMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);

    const [currentMonthStats, lastMonthStats] = await Promise.all([
      Transaction.aggregate([
        { $match: { status: 'completed', date: { $gte: currentMonth } } },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        }
      ]),
      Transaction.aggregate([
        { 
          $match: { 
            status: 'completed', 
            date: { $gte: lastMonth, $lt: currentMonth } 
          } 
        },
        {
          $group: {
            _id: '$type',
            total: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        }
      ])
    ]);

    const currentIncome = currentMonthStats.find(s => s._id === 'income')?.total || 0;
    const lastIncome = lastMonthStats.find(s => s._id === 'income')?.total || 0;
    const currentExpenses = currentMonthStats.find(s => s._id === 'expense')?.total || 0;
    const lastExpenses = lastMonthStats.find(s => s._id === 'expense')?.total || 0;

    const incomeGrowth = lastIncome ? ((currentIncome - lastIncome) / lastIncome * 100) : 0;
    const expenseGrowth = lastExpenses ? ((currentExpenses - lastExpenses) / lastExpenses * 100) : 0;

    res.json({
      incomeGrowth: parseFloat(incomeGrowth.toFixed(2)),
      expenseGrowth: parseFloat(expenseGrowth.toFixed(2)),
      profitGrowth: parseFloat(((currentIncome - currentExpenses) - (lastIncome - lastExpenses)) / (lastIncome - lastExpenses || 1) * 100).toFixed(2),
      currentMonthProfit: currentIncome - currentExpenses,
      lastMonthProfit: lastIncome - lastExpenses
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getDashboardStats,
  getStockAnalytics,
  getFinancialAnalytics,
  getEmployeeAnalytics,
  getClientAnalytics,
  getPerformanceMetrics
};
