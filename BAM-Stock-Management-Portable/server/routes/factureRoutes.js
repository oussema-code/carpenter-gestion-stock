const express = require('express');
const router = express.Router();
const {
  getAllFactures,
  getFacture,
  createFacture,
  updateFacture,
  deleteFacture,
  updateFactureStatus,
  exportFactureToExcel
} = require('../controllers/factureController');
const { protect } = require('../middleware/auth');

// Apply auth middleware to all routes
router.use(protect);

// Routes
router.route('/')
  .get(getAllFactures)
  .post(createFacture);

router.route('/:id')
  .get(getFacture)
  .put(updateFacture)
  .delete(deleteFacture);

router.route('/:id/status')
  .patch(updateFactureStatus);

// Export route
router.route('/:id/export')
  .get(exportFactureToExcel);

module.exports = router;