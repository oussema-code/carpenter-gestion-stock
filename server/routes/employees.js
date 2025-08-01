const express = require('express');
const {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  giveBonusToEmployee,
  getEmployeeBonusHistory,
  deleteEmployee,
  updateEmployeeStatus
} = require('../controllers/employeeController');
const { protect, managerOrAdmin } = require('../middleware/auth');

const router = express.Router();

router.route('/')
  .get(protect, getEmployees)
  .post(protect, managerOrAdmin, createEmployee);

router.route('/:id')
  .get(protect, getEmployee)
  .put(protect, managerOrAdmin, updateEmployee)
  .delete(protect, managerOrAdmin, deleteEmployee);

router.route('/:id/bonus')
  .patch(protect, managerOrAdmin, giveBonusToEmployee);

router.route('/:id/bonuses')
  .get(protect, getEmployeeBonusHistory);

router.route('/:id/status')
  .patch(protect, managerOrAdmin, updateEmployeeStatus);

module.exports = router;
