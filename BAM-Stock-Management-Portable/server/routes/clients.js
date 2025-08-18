const express = require('express');
const {
  getClients,
  getClient,
  createClient,
  updateClient,
  recordClientPayment,
  getClientPaymentHistory,
  deleteClient,
  getClientsByType,
  updateClientStatus
} = require('../controllers/clientController');
const { protect, managerOrAdmin } = require('../middleware/auth');

const router = express.Router();

router.route('/')
  .get(protect, getClients)
  .post(protect, createClient);

router.route('/type/:type')
  .get(protect, getClientsByType);

router.route('/:id')
  .get(protect, getClient)
  .put(protect, updateClient)
  .delete(protect, managerOrAdmin, deleteClient);

router.route('/:id/payment')
  .patch(protect, recordClientPayment);

router.route('/:id/payments')
  .get(protect, getClientPaymentHistory);

router.route('/:id/status')
  .patch(protect, managerOrAdmin, updateClientStatus);

module.exports = router;
