const express = require('express');
const router = express.Router();
const {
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
  getYearlyFinancialReport // Make sure this is imported
} = require('../controllers/financeController');

const { protect } = require('../middleware/auth');

// Apply auth middleware
router.use(protect);

// Main transaction routes
router.route('/')
  .get(getTransactions)
  .post(createTransaction);

router.route('/:id')
  .get(getTransaction)
  .put(updateTransaction)
  .delete(deleteTransaction);

// Filter routes
router.route('/type/:type')
  .get(getTransactionsByType);

router.route('/category/:category')
  .get(getTransactionsByCategory);

router.route('/date-range')
  .get(getTransactionsByDateRange);

// Report routes
router.route('/reports/monthly')
  .get(getMonthlyReport);

router.route('/reports/yearly')  // ADD THIS ROUTE
  .get(getYearlyFinancialReport);

router.route('/summary')
  .get(getFinancialSummary);

// Employee expenses route
router.route('/employees/expenses')
  .get(getEmployeeExpenses);

// Filtered data route
router.route('/filtered')
  .get(getFilteredFinancialData);

// Monthly filtered route
router.route('/reports/monthly-filtered')
  .get(getMonthlyReportFiltered);

module.exports = router;