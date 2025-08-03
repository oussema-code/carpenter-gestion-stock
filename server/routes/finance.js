const express = require('express');
const router = express.Router();
// FIX: Change from authMiddleware to auth
const { protect, managerOrAdmin } = require('../middleware/auth');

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
  getYearlyFinancialReport,
  getYearlyBilan, // Make sure this is imported
  debugAllTransactions // Import the debug function
} = require('../controllers/financeController');

// Basic transaction routes
router.route('/')
  .get(protect, getTransactions)
  .post(protect, managerOrAdmin, createTransaction);

router.route('/:id')
  .get(protect, getTransaction)
  .put(protect, managerOrAdmin, updateTransaction)
  .delete(protect, managerOrAdmin, deleteTransaction);

// Filter routes
router.route('/type/:type')
  .get(protect, getTransactionsByType);

router.route('/category/:category')
  .get(protect, getTransactionsByCategory);

router.route('/date-range')
  .get(protect, getTransactionsByDateRange);

// Reporting routes
router.route('/reports/monthly')
  .get(protect, managerOrAdmin, getMonthlyReport);

router.route('/reports/yearly')
  .get(protect, managerOrAdmin, getYearlyFinancialReport);

// ADD THIS ROUTE - This is the missing BilanYear route
router.route('/reports/bilan')
  .get(protect, managerOrAdmin, getYearlyBilan);

router.route('/reports/monthly-filtered')
  .get(protect, managerOrAdmin, getMonthlyReportFiltered);

// Other routes
router.route('/summary')
  .get(protect, managerOrAdmin, getFinancialSummary);

router.route('/employee-expenses')
  .get(protect, managerOrAdmin, getEmployeeExpenses);

router.route('/filtered')
  .get(protect, getFilteredFinancialData);

// Add this route
router.get('/debug-all', protect, debugAllTransactions);

module.exports = router;
