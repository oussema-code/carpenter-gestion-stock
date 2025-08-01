const express = require('express');
const router = express.Router();
const {
  getAllDevis,
  getDevis,
  createDevis,
  updateDevis,
  deleteDevis,
  updateDevisStatus,
  exportDevisToExcel
} = require('../controllers/devisController');
const { protect } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(protect);

// Routes
router.route('/')
  .get(getAllDevis)
  .post(createDevis);

router.route('/:id')
  .get(getDevis)
  .put(updateDevis)
  .delete(deleteDevis);

router.route('/:id/status')
  .patch(updateDevisStatus);

// Export route
router.route('/:id/export')
  .get(exportDevisToExcel);

module.exports = router;