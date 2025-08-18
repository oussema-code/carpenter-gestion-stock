const express = require('express');
const {
  getDashboardStats,
  getStockAnalytics,
  getFinancialAnalytics,
  getEmployeeAnalytics,
  getClientAnalytics,
  getPerformanceMetrics
} = require('../controllers/statisticsController');
const { protect, managerOrAdmin } = require('../middleware/auth');

const router = express.Router();

router.route('/dashboard')
  .get(protect, getDashboardStats);

router.route('/stock')
  .get(protect, managerOrAdmin, getStockAnalytics);

router.route('/financial')
  .get(protect, managerOrAdmin, getFinancialAnalytics);

router.route('/employees')
  .get(protect, managerOrAdmin, getEmployeeAnalytics);

router.route('/clients')
  .get(protect, managerOrAdmin, getClientAnalytics);

router.route('/performance')
  .get(protect, managerOrAdmin, getPerformanceMetrics);

module.exports = router;
