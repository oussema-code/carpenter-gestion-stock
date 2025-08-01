const express = require('express');
const {
  getStockItems,
  getStockItem,
  createStockItem,
  updateStockItem,
  deleteStockItem,
  getLowStockItems,
  reduceStockQuantity,
  getStockByCategory,
  getStockByType
} = require('../controllers/stockController');
const { protect, managerOrAdmin } = require('../middleware/auth');

const router = express.Router();

router.route('/')
  .get(protect, getStockItems)
  .post(protect, managerOrAdmin, createStockItem);

router.route('/low-stock')
  .get(protect, getLowStockItems);

router.route('/category/:category')
  .get(protect, getStockByCategory);

router.route('/type/:type')
  .get(protect, getStockByType);

router.route('/:id')
  .get(protect, getStockItem)
  .put(protect, managerOrAdmin, updateStockItem)
  .delete(protect, managerOrAdmin, deleteStockItem);

router.route('/:id/reduce')
  .patch(protect, reduceStockQuantity);

module.exports = router;
