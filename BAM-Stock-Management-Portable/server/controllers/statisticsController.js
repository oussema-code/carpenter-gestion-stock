const Stock = require('../models/Stock');
const Employee = require('../models/Employee');
const Client = require('../models/Client');
const Transaction = require('../models/Transaction');
const { getDB } = require('../config/database');

// @desc    Get dashboard statistics
// @route   GET /api/statistics/dashboard
// @access  Private
const getDashboardStats = async (req, res) => {
  try {
    const db = getDB();
    
    // Get current date info
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const lastMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const lastMonthYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    
    // Stock statistics
    const totalStockStmt = db.prepare('SELECT COUNT(*) as count FROM stocks WHERE isActive = 1');
    const totalStock = totalStockStmt.get().count;
    
    const lowStockStmt = db.prepare('SELECT COUNT(*) as count FROM stocks WHERE quantity <= minQuantity AND isActive = 1');
    const lowStockItems = lowStockStmt.get().count;
    
    // Employee statistics - using "active" status
    const totalEmployeesStmt = db.prepare('SELECT COUNT(*) as count FROM employees WHERE status = ?');
    const totalEmployees = totalEmployeesStmt.get('active').count;
    
    // Client statistics - using "active" status  
    const totalClientsStmt = db.prepare('SELECT COUNT(*) as count FROM clients WHERE status = ?');
    const totalClients = totalClientsStmt.get('active').count;
    
    // Financial statistics for current month
    const currentIncomeStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'income' 
      AND status = 'completed'
      AND strftime('%m', date) = ? 
      AND strftime('%Y', date) = ?
    `);
    const currentIncome = currentIncomeStmt.get(
      currentMonth.toString().padStart(2, '0'),
      currentYear.toString()
    ).total;
    
    const currentExpensesStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'expense' 
      AND status = 'completed'
      AND strftime('%m', date) = ? 
      AND strftime('%Y', date) = ?
    `);
    const currentExpenses = currentExpensesStmt.get(
      currentMonth.toString().padStart(2, '0'),
      currentYear.toString()
    ).total;
    
    // Last month for comparison
    const lastIncomeStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'income' 
      AND status = 'completed'
      AND strftime('%m', date) = ? 
      AND strftime('%Y', date) = ?
    `);
    const lastIncome = lastIncomeStmt.get(
      lastMonth.toString().padStart(2, '0'),
      lastMonthYear.toString()
    ).total;
    
    const lastExpensesStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'expense' 
      AND status = 'completed'
      AND strftime('%m', date) = ? 
      AND strftime('%Y', date) = ?
    `);
    const lastExpenses = lastExpensesStmt.get(
      lastMonth.toString().padStart(2, '0'),
      lastMonthYear.toString()
    ).total;
    
    // Recent transactions
    const recentTransactionsStmt = db.prepare(`
      SELECT * FROM transactions 
      WHERE status = 'completed' 
      ORDER BY createdAt DESC 
      LIMIT 5
    `);
    const recentTransactions = recentTransactionsStmt.all();
    
    // Calculate percentage changes
    const incomeChange = lastIncome > 0 ? ((currentIncome - lastIncome) / lastIncome * 100).toFixed(1) : 0;
    const expenseChange = lastExpenses > 0 ? ((currentExpenses - lastExpenses) / lastExpenses * 100).toFixed(1) : 0;
    
    // Structure response to match frontend expectations
    res.json({
      overview: {
        totalStock,
        lowStockCount: lowStockItems,
        totalEmployees,
        activeClients: totalClients
      },
      financial: {
        monthlyIncome: currentIncome,
        monthlyExpenses: currentExpenses,
        monthlyProfit: currentIncome - currentExpenses,
        totalIncome: currentIncome,
        totalExpenses: currentExpenses,
        profit: currentIncome - currentExpenses
      },
      changes: {
        incomeChange: parseFloat(incomeChange),
        expenseChange: parseFloat(expenseChange),
        stockChange: 0, // You can calculate this if needed
        lowStockChange: 0, // You can calculate this if needed
        employeeChange: 0, // You can calculate this if needed
        clientChange: 0 // You can calculate this if needed
      },
      recentTransactions,
      // Legacy structure for backward compatibility
      stockItems: totalStock,
      lowStockItems,
      employees: totalEmployees,
      clients: totalClients,
      currentMonth: {
        income: currentIncome,
        expenses: currentExpenses,
        profit: currentIncome - currentExpenses
      }
    });
  } catch (error) {
    console.error('Dashboard stats error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get stock analytics
// @route   GET /api/statistics/stock
// @access  Private (Manager/Admin)
const getStockAnalytics = async (req, res) => {
  try {
    const db = getDB();
    
    // Category distribution
    const categoryStmt = db.prepare(`
      SELECT category, COUNT(*) as count 
      FROM stocks 
      WHERE isActive = 1 
      GROUP BY category 
      ORDER BY count DESC
    `);
    const categoryDistribution = categoryStmt.all();
    
    // Value by category
    const valueStmt = db.prepare(`
      SELECT category, SUM(quantity * price) as totalValue 
      FROM stocks 
      WHERE isActive = 1 
      GROUP BY category 
      ORDER BY totalValue DESC
    `);
    const valueByCategory = valueStmt.all();
    
    // Low stock items
    const lowStockItems = await Stock.getLowStockItems();
    
    res.json({
      categoryDistribution,
      valueByCategory,
      lowStockItems
    });
  } catch (error) {
    console.error('Stock analytics error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get financial analytics
// @route   GET /api/statistics/financial
// @access  Private (Manager/Admin)
const getFinancialAnalytics = async (req, res) => {
  try {
    const db = getDB();
    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    
    // Monthly trends for the current year
    const monthlyTrendsStmt = db.prepare(`
      SELECT 
        strftime('%m', date) as month,
        type,
        SUM(amount) as total
      FROM transactions 
      WHERE strftime('%Y', date) = ? 
      AND status = 'completed'
      GROUP BY strftime('%m', date), type
      ORDER BY month
    `);
    
    const monthlyData = monthlyTrendsStmt.all(currentYear.toString());
    
    // Process monthly trends
    const monthlyTrends = {};
    monthlyData.forEach(item => {
      const monthNum = parseInt(item.month);
      if (!monthlyTrends[monthNum]) {
        monthlyTrends[monthNum] = { month: monthNum, income: 0, expenses: 0 };
      }
      monthlyTrends[monthNum][item.type === 'income' ? 'income' : 'expenses'] = item.total;
    });
    
    // Category breakdown
    const categoryStmt = db.prepare(`
      SELECT category, SUM(amount) as total, COUNT(*) as count
      FROM transactions 
      WHERE status = 'completed' 
      GROUP BY category 
      ORDER BY total DESC
    `);
    const categoryBreakdown = categoryStmt.all();
    
    // Payment method stats
    const paymentStmt = db.prepare(`
      SELECT paymentMethod, SUM(amount) as total, COUNT(*) as count
      FROM transactions 
      WHERE status = 'completed' 
      GROUP BY paymentMethod 
      ORDER BY total DESC
    `);
    const paymentMethodStats = paymentStmt.all();
    
    res.json({
      monthlyTrends: Object.values(monthlyTrends),
      categoryBreakdown,
      paymentMethodStats
    });
  } catch (error) {
    console.error('Financial analytics error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employee analytics
// @route   GET /api/statistics/employees
// @access  Private (Manager/Admin)
const getEmployeeAnalytics = async (req, res) => {
  try {
    const db = getDB();
    
    // Employee count by status
    const statusStmt = db.prepare(`
      SELECT status, COUNT(*) as count 
      FROM employees 
      GROUP BY status
    `);
    const statusDistribution = statusStmt.all();
    
    // Average salary
    const avgSalaryStmt = db.prepare(`
      SELECT AVG(monthlySalary) as avgSalary 
      FROM employees 
      WHERE status = 'active'
    `);
    const avgSalary = avgSalaryStmt.get().avgSalary || 0;
    
    // Employee expenses for current year
    const currentYear = new Date().getFullYear();
    const expensesStmt = db.prepare(`
      SELECT SUM(amount) as totalExpenses 
      FROM transactions 
      WHERE type = 'expense' 
      AND category IN ('Salaries & Benefits', 'Employee Bonuses')
      AND status = 'completed'
      AND strftime('%Y', date) = ?
    `);
    const totalExpenses = expensesStmt.get(currentYear.toString()).totalExpenses || 0;
    
    // Recent hires (last 30 days)
    const recentHiresStmt = db.prepare(`
      SELECT COUNT(*) as count 
      FROM employees 
      WHERE date(createdAt) >= date('now', '-30 days')
    `);
    const recentHires = recentHiresStmt.get().count;
    
    res.json({
      statusDistribution,
      averageSalary: avgSalary,
      totalExpenses,
      recentHires
    });
  } catch (error) {
    console.error('Employee analytics error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get client analytics
// @route   GET /api/statistics/clients
// @access  Private (Manager/Admin)
const getClientAnalytics = async (req, res) => {
  try {
    const db = getDB();
    
    // Client count by type
    const typeStmt = db.prepare(`
      SELECT type, COUNT(*) as count 
      FROM clients 
      WHERE status = 'active'
      GROUP BY type
    `);
    const typeDistribution = typeStmt.all();
    
    // Client count by status
    const statusStmt = db.prepare(`
      SELECT status, COUNT(*) as count 
      FROM clients 
      GROUP BY status
    `);
    const statusDistribution = statusStmt.all();
    
    // Top clients by payment amount (if you have client_payments table)
    let topClients = [];
    try {
      const topClientsStmt = db.prepare(`
        SELECT 
          c.firstName || ' ' || c.lastName as clientName,
          c.clientId,
          COALESCE(SUM(cp.amount), 0) as totalPaid
        FROM clients c
        LEFT JOIN client_payments cp ON c.id = cp.clientId
        WHERE c.status = 'active'
        GROUP BY c.id
        ORDER BY totalPaid DESC
        LIMIT 10
      `);
      topClients = topClientsStmt.all();
    } catch (error) {
      // If client_payments table doesn't exist, just return empty array
      console.log('client_payments table not found, skipping top clients');
    }
    
    // Recent clients (last 30 days)
    const recentClientsStmt = db.prepare(`
      SELECT COUNT(*) as count 
      FROM clients 
      WHERE date(createdAt) >= date('now', '-30 days')
    `);
    const recentClients = recentClientsStmt.get().count;
    
    res.json({
      typeDistribution,
      statusDistribution,
      topClients,
      recentClients
    });
  } catch (error) {
    console.error('Client analytics error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get performance metrics
// @route   GET /api/statistics/performance
// @access  Private (Manager/Admin)
const getPerformanceMetrics = async (req, res) => {
  try {
    const db = getDB();
    const currentDate = new Date();
    const currentMonth = currentDate.getMonth() + 1;
    const currentYear = currentDate.getFullYear();
    const lastMonth = currentMonth === 1 ? 12 : currentMonth - 1;
    const lastMonthYear = currentMonth === 1 ? currentYear - 1 : currentYear;
    
    // Revenue growth
    const currentRevenueStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'income' 
      AND status = 'completed'
      AND strftime('%m', date) = ? 
      AND strftime('%Y', date) = ?
    `);
    const currentRevenue = currentRevenueStmt.get(
      currentMonth.toString().padStart(2, '0'),
      currentYear.toString()
    ).total;
    
    const lastRevenueStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'income' 
      AND status = 'completed'
      AND strftime('%m', date) = ? 
      AND strftime('%Y', date) = ?
    `);
    const lastRevenue = lastRevenueStmt.get(
      lastMonth.toString().padStart(2, '0'),
      lastMonthYear.toString()
    ).total;
    
    const revenueGrowth = lastRevenue > 0 ? ((currentRevenue - lastRevenue) / lastRevenue * 100) : 0;
    
    // Stock turnover rate (simplified)
    const totalStockValueStmt = db.prepare(`
      SELECT SUM(quantity * price) as totalValue 
      FROM stocks 
      WHERE isActive = 1
    `);
    const totalStockValue = totalStockValueStmt.get().totalValue || 0;
    
    // Customer satisfaction (mock data - you could implement actual surveys)
    const customerSatisfaction = 85; // Mock percentage
    
    // Profit margin
    const totalExpensesStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'expense' 
      AND status = 'completed'
      AND strftime('%m', date) = ? 
      AND strftime('%Y', date) = ?
    `);
    const totalExpenses = totalExpensesStmt.get(
      currentMonth.toString().padStart(2, '0'),
      currentYear.toString()
    ).total;
    
    const profitMargin = currentRevenue > 0 ? ((currentRevenue - totalExpenses) / currentRevenue * 100) : 0;
    
    res.json({
      revenueGrowth: revenueGrowth.toFixed(1),
      totalStockValue,
      customerSatisfaction,
      profitMargin: profitMargin.toFixed(1),
      currentRevenue,
      totalExpenses
    });
  } catch (error) {
    console.error('Performance metrics error:', error);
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
