const Transaction = require('../models/Transaction');
const { getDB } = require('../config/database');
const ExcelJS = require('exceljs');

// Helper function to generate transaction ID
const generateTransactionId = () => {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 8);
  return `TXN-${timestamp}-${randomStr}`.toUpperCase();
};

// @desc    Get all transactions
// @route   GET /api/finance
// @access  Private
const getTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 1000;
    const { type, category, dateFrom, dateTo, year } = req.query;

    console.log('Finance query params:', { page, limit, type, category, dateFrom, dateTo, year });

    const options = { page, limit };
    
    if (type) options.type = type;
    if (category) options.category = category;
    
    // Handle year filter
    if (year) {
      const startDate = `${year}-01-01`;
      const endDate = `${year}-12-31`;
      options.dateFrom = startDate;
      options.dateTo = endDate;
      console.log(`Filtering transactions by year ${year}: ${startDate} to ${endDate}`);
    } else if (dateFrom && dateTo) {
      options.dateFrom = dateFrom;
      options.dateTo = dateTo;
    }

    const transactions = await Transaction.findAll(options);
    const total = await Transaction.count(options);

    console.log(`Found ${transactions.length} transactions for query, total: ${total}`);

    res.json({
      transactions,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalItems: total
    });
  } catch (error) {
    console.error('Error in getTransactions:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get single transaction
// @route   GET /api/finance/:id
// @access  Private
const getTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    res.json(transaction);
  } catch (error) {
    console.error('Error in getTransaction:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Create transaction
// @route   POST /api/finance
// @access  Private
const createTransaction = async (req, res) => {
  try {
    const {
      type,
      category,
      description,
      amount,
      currency = 'TND',
      date,
      paymentMethod = 'cash',
      reference = '',
      clientId,
      employeeId,
      supplier_name = '',
      supplier_contact = '',
      status = 'completed',
      notes = ''
    } = req.body;

    // Validate payment method
    const validPaymentMethods = ['cash', 'virement-bancaire', 'kembyela', 'check', 'credit-card'];
    if (!validPaymentMethods.includes(paymentMethod)) {
      return res.status(400).json({ message: 'Invalid payment method' });
    }

    const transactionData = {
      type,
      category,
      description,
      amount,
      currency,
      date,
      paymentMethod,
      reference,
      clientId,
      employeeId,
      supplier_name,
      supplier_contact,
      status,
      notes,
      transactionId: generateTransactionId(),
      createdBy: req.user.id
    };

    const transaction = await Transaction.create(transactionData);
    res.status(201).json(transaction);
  } catch (error) {
    console.error('Error in createTransaction:', error);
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
    if (transaction.createdBy.toString() !== req.user.id.toString() && 
        req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Not authorized to update this transaction' });
    }

    const updatedTransaction = await Transaction.update(req.params.id, req.body);
    res.json(updatedTransaction);
  } catch (error) {
    console.error('Error in updateTransaction:', error);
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
    await Transaction.delete(req.params.id);
    res.json({ message: 'Transaction cancelled successfully' });
  } catch (error) {
    console.error('Error in deleteTransaction:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get transactions by type
// @route   GET /api/finance/type/:type
// @access  Private
const getTransactionsByType = async (req, res) => {
  try {
    const transactions = await Transaction.findByType(req.params.type);
    res.json(transactions);
  } catch (error) {
    console.error('Error in getTransactionsByType:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get transactions by category
// @route   GET /api/finance/category/:category
// @access  Private
const getTransactionsByCategory = async (req, res) => {
  try {
    const transactions = await Transaction.findByCategory(req.params.category);
    res.json(transactions);
  } catch (error) {
    console.error('Error in getTransactionsByCategory:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get financial summary
// @route   GET /api/finance/summary
// @access  Private (Manager/Admin)
const getFinancialSummary = async (req, res) => {
  try {
    const db = getDB();
    
    // Total income and expenses
    const totalIncomeStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'income' AND status = 'completed'
    `);
    const totalIncome = totalIncomeStmt.get().total;
    
    const totalExpensesStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'expense' AND status = 'completed'
    `);
    const totalExpenses = totalExpensesStmt.get().total;

    // Current month data
    const currentMonth = new Date();
    const monthlyIncomeStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'income' 
      AND status = 'completed'
      AND strftime('%m', date) = ? 
      AND strftime('%Y', date) = ?
    `);
    const monthlyIncome = monthlyIncomeStmt.get(
      (currentMonth.getMonth() + 1).toString().padStart(2, '0'),
      currentMonth.getFullYear().toString()
    ).total;
    
    const monthlyExpensesStmt = db.prepare(`
      SELECT COALESCE(SUM(amount), 0) as total 
      FROM transactions 
      WHERE type = 'expense' 
      AND status = 'completed'
      AND strftime('%m', date) = ? 
      AND strftime('%Y', date) = ?
    `);
    const monthlyExpenses = monthlyExpensesStmt.get(
      (currentMonth.getMonth() + 1).toString().padStart(2, '0'),
      currentMonth.getFullYear().toString()
    ).total;

    res.json({
      totalIncome,
      totalExpenses,
      monthlyIncome,
      monthlyExpenses,
      profit: totalIncome - totalExpenses,
      monthlyProfit: monthlyIncome - monthlyExpenses
    });
  } catch (error) {
    console.error('Error in getFinancialSummary:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get monthly financial report
// @route   GET /api/finance/reports/monthly
// @access  Private (Manager/Admin)
const getMonthlyReport = async (req, res) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const db = getDB();

    const monthlyDataStmt = db.prepare(`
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
    
    const monthlyData = monthlyDataStmt.all(year.toString());
    
    // Process data for frontend
    const processedData = {};
    monthlyData.forEach(item => {
      const monthNum = parseInt(item.month);
      if (!processedData[monthNum]) {
        processedData[monthNum] = { month: monthNum, income: 0, expenses: 0 };
      }
      processedData[monthNum][item.type === 'income' ? 'income' : 'expenses'] = item.total;
    });

    // Fill missing months with zeros
    const fullYearData = Array.from({ length: 12 }, (_, i) => {
      const monthData = processedData[i + 1];
      return {
        month: i + 1,
        income: monthData?.income || 0,
        expenses: monthData?.expenses || 0,
        profit: (monthData?.income || 0) - (monthData?.expenses || 0)
      };
    });

    res.json(fullYearData);
  } catch (error) {
    console.error('Error in getMonthlyReport:', error);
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

    const options = {
      dateFrom: startDate,
      dateTo: endDate
    };
    
    if (type) options.type = type;
    if (category) options.category = category;

    const transactions = await Transaction.findAll(options);
    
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
    console.error('Error in getTransactionsByDateRange:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get employee expenses
// @route   GET /api/finance/employee-expenses
// @access  Private (Manager/Admin)
const getEmployeeExpenses = async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;
    const db = getDB();

    const employeeExpensesStmt = db.prepare(`
      SELECT 
        t.*,
        e.firstName,
        e.lastName,
        e.employeeId,
        e.status as employeeStatus
      FROM transactions t
      LEFT JOIN employees e ON t.employeeId = e.id
      WHERE t.type = 'expense' 
      AND t.category IN ('Salaries & Benefits', 'Employee Bonuses')
      AND t.status = 'completed'
      AND strftime('%Y', t.date) = ?
      ORDER BY t.date DESC
    `);
    
    const transactions = employeeExpensesStmt.all(year.toString());
    const totalExpenses = transactions.reduce((sum, t) => sum + t.amount, 0);

    res.json({
      year: parseInt(year),
      totalExpenses,
      transactionCount: transactions.length,
      transactions
    });
  } catch (error) {
    console.error('Error in getEmployeeExpenses:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get filtered financial data
// @route   GET /api/finance/filtered
// @access  Private
const getFilteredFinancialData = async (req, res) => {
  try {
    const { startDate, endDate, type, category } = req.query;
    
    const options = {};
    if (startDate && endDate) {
      options.dateFrom = startDate;
      options.dateTo = endDate;
    }
    if (type) options.type = type;
    if (category) options.category = category;

    const transactions = await Transaction.findAll(options);
    res.json(transactions);
  } catch (error) {
    console.error('Error in getFilteredFinancialData:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get monthly report with filters
// @route   GET /api/finance/reports/monthly-filtered
// @access  Private
const getMonthlyReportFiltered = async (req, res) => {
  try {
    const { year = new Date().getFullYear(), type, category } = req.query;
    const db = getDB();

    let query = `
      SELECT 
        strftime('%m', date) as month,
        type,
        SUM(amount) as total
      FROM transactions 
      WHERE strftime('%Y', date) = ? 
      AND status = 'completed'
    `;
    
    const params = [year.toString()];
    
    if (type) {
      query += ' AND type = ?';
      params.push(type);
    }
    
    if (category) {
      query += ' AND category = ?';
      params.push(category);
    }
    
    query += ' GROUP BY strftime("%m", date), type ORDER BY month';

    const monthlyDataStmt = db.prepare(query);
    const monthlyData = monthlyDataStmt.all(...params);
    
    // Process data
    const processedData = {};
    monthlyData.forEach(item => {
      const monthNum = parseInt(item.month);
      if (!processedData[monthNum]) {
        processedData[monthNum] = { month: monthNum, income: 0, expenses: 0 };
      }
      processedData[monthNum][item.type === 'income' ? 'income' : 'expenses'] = item.total;
    });

    // Fill missing months
    const fullYearData = Array.from({ length: 12 }, (_, i) => {
      const monthData = processedData[i + 1];
      return {
        month: i + 1,
        income: monthData?.income || 0,
        expenses: monthData?.expenses || 0,
        profit: (monthData?.income || 0) - (monthData?.expenses || 0)
      };
    });

    res.json(fullYearData);
  } catch (error) {
    console.error('Error in getMonthlyReportFiltered:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get yearly financial report
// @route   GET /api/finance/reports/yearly
// @access  Private (Manager/Admin)
const getYearlyFinancialReport = async (req, res) => {
  try {
    const { startYear, endYear } = req.query;
    const currentYear = new Date().getFullYear();
    const fromYear = parseInt(startYear) || currentYear - 4;
    const toYear = parseInt(endYear) || currentYear;
    
    const db = getDB();

    const yearlyDataStmt = db.prepare(`
      SELECT 
        strftime('%Y', date) as year,
        type,
        SUM(amount) as total
      FROM transactions 
      WHERE strftime('%Y', date) BETWEEN ? AND ?
      AND status = 'completed'
      GROUP BY strftime('%Y', date), type
      ORDER BY year
    `);
    
    const yearlyData = yearlyDataStmt.all(fromYear.toString(), toYear.toString());
    
    // Process data
    const processedData = {};
    yearlyData.forEach(item => {
      const year = parseInt(item.year);
      if (!processedData[year]) {
        processedData[year] = { year, income: 0, expenses: 0 };
      }
      processedData[year][item.type === 'income' ? 'income' : 'expenses'] = item.total;
    });

    // Fill missing years
    const yearsRange = [];
    for (let year = fromYear; year <= toYear; year++) {
      const yearData = processedData[year];
      yearsRange.push({
        year,
        income: yearData?.income || 0,
        expenses: yearData?.expenses || 0,
        profit: (yearData?.income || 0) - (yearData?.expenses || 0)
      });
    }

    res.json(yearsRange);
  } catch (error) {
    console.error('Error in getYearlyFinancialReport:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Get yearly financial bilan/report
// @route   GET /api/finance/reports/bilan
// @access  Private (Manager/Admin)
const getYearlyBilan = async (req, res) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const db = getDB();

    console.log('Fetching bilan data for year:', year);

    // Get ALL individual transactions for the year
    const allTransactionsStmt = db.prepare(`
      SELECT 
        type,
        amount,
        category,
        strftime('%m', date) as month
      FROM transactions 
      WHERE strftime('%Y', date) = ? 
      AND status = 'completed'
      ORDER BY date
    `);
    const allTransactions = allTransactionsStmt.all(year.toString());

    console.log(`Found ${allTransactions.length} transactions for bilan year ${year}`);

    // Process monthly data correctly
    const monthlyData = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      income: 0,
      expenses: 0,
      profit: 0
    }));

    // Calculate totals by processing each transaction
    let totalIncome = 0;
    let totalExpenses = 0;

    allTransactions.forEach(transaction => {
      const monthIndex = parseInt(transaction.month) - 1;
      const amount = parseFloat(transaction.amount) || 0;
      
      if (transaction.type === 'income') {
        monthlyData[monthIndex].income += amount;
        totalIncome += amount;
      } else if (transaction.type === 'expense') {
        monthlyData[monthIndex].expenses += amount;
        totalExpenses += amount;
      }
    });

    // Calculate profit for each month
    monthlyData.forEach(month => {
      month.profit = month.income - month.expenses;
    });

    const netProfit = totalIncome - totalExpenses;
    const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    // Get expense categories
    const expenseCategoriesStmt = db.prepare(`
      SELECT 
        category,
        SUM(amount) as total,
        COUNT(*) as count
      FROM transactions 
      WHERE type = 'expense' 
      AND status = 'completed'
      AND strftime('%Y', date) = ?
      GROUP BY category
      ORDER BY total DESC
    `);
    const expenseCategories = expenseCategoriesStmt.all(year.toString()).map(category => ({
      name: category.category,
      amount: category.total,
      count: category.count
    }));

    // Get income categories
    const incomeCategoriesStmt = db.prepare(`
      SELECT 
        category,
        SUM(amount) as total,
        COUNT(*) as count
      FROM transactions 
      WHERE type = 'income' 
      AND status = 'completed'
      AND strftime('%Y', date) = ?
      GROUP BY category
      ORDER BY total DESC
    `);
    const incomeCategories = incomeCategoriesStmt.all(year.toString()).map(category => ({
      name: category.category,
      amount: category.total,
      count: category.count
    }));

    const response = {
      year: year,
      summary: {
        totalIncome: totalIncome,
        totalExpenses: totalExpenses,
        netProfit: netProfit,
        profitMargin: profitMargin
      },
      monthlyData: monthlyData,
      expenseCategories: expenseCategories,
      incomeCategories: incomeCategories,
      statistics: {
        totalTransactions: allTransactions.length,
        avgMonthlyIncome: totalIncome / 12,
        avgMonthlyExpenses: totalExpenses / 12
      }
    };

    console.log('Bilan response summary:', {
      year: response.year,
      totalIncome: response.summary.totalIncome,
      totalExpenses: response.summary.totalExpenses,
      netProfit: response.summary.netProfit,
      profitMargin: response.summary.profitMargin,
      transactionCount: allTransactions.length
    });

    res.json(response);
  } catch (error) {
    console.error('Error in getYearlyBilan:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Export yearly bilan to Excel
// @route   GET /api/finance/reports/bilan/export
// @access  Private (Manager/Admin)
const getYearlyBilanExport = async (req, res) => {
  try {
    const year = parseInt(req.query.year) || new Date().getFullYear();
    const db = getDB();

    console.log('Exporting bilan data for year:', year);

    // USE THE SAME LOGIC AS getYearlyBilan - Get ALL individual transactions
    const allTransactionsStmt = db.prepare(`
      SELECT 
        type,
        amount,
        category,
        strftime('%m', date) as month
      FROM transactions 
      WHERE strftime('%Y', date) = ? 
      AND status = 'completed'
      ORDER BY date
    `);
    const allTransactions = allTransactionsStmt.all(year.toString());

    console.log(`Found ${allTransactions.length} transactions for export year ${year}`);

    // Process monthly data correctly (SAME AS getYearlyBilan)
    const monthlyData = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      income: 0,
      expenses: 0,
      profit: 0
    }));

    // Calculate totals by processing each transaction
    let totalIncome = 0;
    let totalExpenses = 0;

    allTransactions.forEach(transaction => {
      const monthIndex = parseInt(transaction.month) - 1;
      const amount = parseFloat(transaction.amount) || 0;
      
      if (transaction.type === 'income') {
        monthlyData[monthIndex].income += amount;
        totalIncome += amount;
      } else if (transaction.type === 'expense') {
        monthlyData[monthIndex].expenses += amount;
        totalExpenses += amount;
      }
    });

    // Calculate profit for each month
    monthlyData.forEach(month => {
      month.profit = month.income - month.expenses;
    });

    const netProfit = totalIncome - totalExpenses;
    const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    console.log('Export totals calculated:', {
      totalIncome,
      totalExpenses,
      netProfit,
      profitMargin,
      transactionCount: allTransactions.length
    });

    // Get expense categories (same query as main function)
    const expenseCategoriesStmt = db.prepare(`
      SELECT 
        category,
        SUM(amount) as total,
        COUNT(*) as count
      FROM transactions 
      WHERE type = 'expense' 
      AND status = 'completed'
      AND strftime('%Y', date) = ?
      GROUP BY category
      ORDER BY total DESC
    `);
    const expenseCategories = expenseCategoriesStmt.all(year.toString());

    // Create Excel workbook
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet(`Financial Report ${year}`);

    // Set column widths
    worksheet.columns = [
      { width: 15 }, // A - Month/Category
      { width: 15 }, // B - Income
      { width: 15 }, // C - Expenses
      { width: 15 }, // D - Profit
      { width: 12 }, // E - Margin %
    ];

    // Title
    worksheet.mergeCells('A1:E1');
    worksheet.getCell('A1').value = `Financial Report - ${year}`;
    worksheet.getCell('A1').font = { size: 16, bold: true };
    worksheet.getCell('A1').alignment = { horizontal: 'center' };

    // Summary section
    worksheet.getCell('A3').value = 'ANNUAL SUMMARY';
    worksheet.getCell('A3').font = { bold: true, size: 12 };
    
    worksheet.getCell('A4').value = 'Total Income:';
    worksheet.getCell('B4').value = totalIncome;
    worksheet.getCell('B4').numFmt = '#,##0.000 "TND"';
    
    worksheet.getCell('A5').value = 'Total Expenses:';
    worksheet.getCell('B5').value = totalExpenses;
    worksheet.getCell('B5').numFmt = '#,##0.000 "TND"';
    
    worksheet.getCell('A6').value = 'Net Profit:';
    worksheet.getCell('B6').value = netProfit;
    worksheet.getCell('B6').numFmt = '#,##0.000 "TND"';
    worksheet.getCell('B6').font = { bold: true };
    
    worksheet.getCell('A7').value = 'Profit Margin:';
    worksheet.getCell('B7').value = profitMargin / 100;
    worksheet.getCell('B7').numFmt = '0.0%';

    // Monthly breakdown header
    worksheet.getCell('A9').value = 'MONTHLY BREAKDOWN';
    worksheet.getCell('A9').font = { bold: true, size: 12 };

    // Table headers
    const headerRow = 10;
    worksheet.getCell(`A${headerRow}`).value = 'Month';
    worksheet.getCell(`B${headerRow}`).value = 'Income (TND)';
    worksheet.getCell(`C${headerRow}`).value = 'Expenses (TND)';
    worksheet.getCell(`D${headerRow}`).value = 'Profit (TND)';
    worksheet.getCell(`E${headerRow}`).value = 'Margin %';
    
    // Style headers
    worksheet.getRow(headerRow).font = { bold: true };
    worksheet.getRow(headerRow).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6E6FA' }
    };

    // Month names
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    // Add monthly data (use corrected monthlyData)
    monthlyData.forEach((month, index) => {
      const row = headerRow + 1 + index;
      const monthProfitMargin = month.income > 0 ? (month.profit / month.income) * 100 : 0;
      
      worksheet.getCell(`A${row}`).value = monthNames[month.month - 1];
      worksheet.getCell(`B${row}`).value = month.income;
      worksheet.getCell(`B${row}`).numFmt = '#,##0.000';
      worksheet.getCell(`C${row}`).value = month.expenses;
      worksheet.getCell(`C${row}`).numFmt = '#,##0.000';
      worksheet.getCell(`D${row}`).value = month.profit;
      worksheet.getCell(`D${row}`).numFmt = '#,##0.000';
      worksheet.getCell(`E${row}`).value = monthProfitMargin / 100;
      worksheet.getCell(`E${row}`).numFmt = '0.0%';
      
      // Color coding for profit
      if (month.profit >= 0) {
        worksheet.getCell(`D${row}`).font = { color: { argb: 'FF008000' } };
      } else {
        worksheet.getCell(`D${row}`).font = { color: { argb: 'FFFF0000' } };
      }
    });

    // Expense categories section
    if (expenseCategories.length > 0) {
      const categoryStartRow = headerRow + 15;
      worksheet.getCell(`A${categoryStartRow}`).value = 'EXPENSE CATEGORIES';
      worksheet.getCell(`A${categoryStartRow}`).font = { bold: true, size: 12 };
      
      worksheet.getCell(`A${categoryStartRow + 1}`).value = 'Category';
      worksheet.getCell(`B${categoryStartRow + 1}`).value = 'Amount (TND)';
      worksheet.getCell(`C${categoryStartRow + 1}`).value = 'Percentage';
      
      worksheet.getRow(categoryStartRow + 1).font = { bold: true };
      worksheet.getRow(categoryStartRow + 1).fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFFFEAA7' }
      };

      expenseCategories.forEach((category, index) => {
        const row = categoryStartRow + 2 + index;
        const percentage = totalExpenses > 0 ? (category.total / totalExpenses) * 100 : 0;
        
        worksheet.getCell(`A${row}`).value = category.category;
        worksheet.getCell(`B${row}`).value = category.total;
        worksheet.getCell(`B${row}`).numFmt = '#,##0.000';
        worksheet.getCell(`C${row}`).value = percentage / 100;
        worksheet.getCell(`C${row}`).numFmt = '0.0%';
      });
    }

    // Add borders to all used cells
    const lastRow = headerRow + 15 + expenseCategories.length;
    for (let row = 1; row <= lastRow; row++) {
      for (let col = 1; col <= 5; col++) {
        const cell = worksheet.getCell(row, col);
        if (cell.value) {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        }
      }
    }

    // Set response headers
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=Financial_Report_${year}.xlsx`);

    // Write to response
    await workbook.xlsx.write(res);
    res.end();

  } catch (error) {
    console.error('Error exporting yearly bilan:', error);
    res.status(500).json({ message: error.message });
  }
};

// Add this debug function:
const debugAllTransactions = async (req, res) => {
  try {
    const db = getDB();
    
    // Get ALL transactions without filters
    const allStmt = db.prepare(`
      SELECT id, transactionId, type, category, description, amount, date, status, createdAt 
      FROM transactions 
      ORDER BY createdAt DESC 
      LIMIT 50
    `);
    const allTransactions = allStmt.all();
    
    // Get salary transactions specifically
    const salaryStmt = db.prepare(`
      SELECT id, transactionId, type, category, description, amount, date, status, createdAt 
      FROM transactions 
      WHERE category = 'Salaries & Benefits' 
      OR description LIKE '%salary%'
      OR description LIKE '%Monthly salary%'
      ORDER BY createdAt DESC
    `);
    const salaryTransactions = salaryStmt.all();
    
    // Get all categories
    const categoriesStmt = db.prepare(`
      SELECT DISTINCT category 
      FROM transactions 
      ORDER BY category
    `);
    const categories = categoriesStmt.all();
    
    res.json({
      totalTransactions: allTransactions.length,
      salaryTransactions: salaryTransactions,
      salaryCount: salaryTransactions.length,
      allCategories: categories.map(c => c.category),
      sampleTransactions: allTransactions.slice(0, 10)
    });
  } catch (error) {
    console.error('Debug error:', error);
    res.status(500).json({ message: error.message });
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
  getYearlyFinancialReport,
  getYearlyBilan,
  getYearlyBilanExport,
  debugAllTransactions // Add this
};
