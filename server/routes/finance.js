const express = require('express');
const {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactionsByType,
  getTransactionsByCategory,
  getTransactionsByDateRange,
  getMonthlyReport,
  getFinancialSummary
} = require('../controllers/financeController');
const { protect, managerOrAdmin } = require('../middleware/auth');

const router = express.Router();

// Main transaction routes
router.route('/')
  .get(protect, getTransactions)
  .post(protect, createTransaction);

router.route('/:id')
  .get(protect, getTransaction)
  .put(protect, updateTransaction)
  .delete(protect, managerOrAdmin, deleteTransaction);

// Filter routes
router.route('/type/:type')
  .get(protect, getTransactionsByType);

router.route('/category/:category')
  .get(protect, getTransactionsByCategory);

router.route('/date-range')
  .get(protect, getTransactionsByDateRange);

// Report routes
router.route('/reports/monthly')
  .get(protect, getMonthlyReport);

router.route('/summary')
  .get(protect, managerOrAdmin, getFinancialSummary);

module.exports = router;
