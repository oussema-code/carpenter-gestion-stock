const express = require('express');
const {
  getEmployees,
  getEmployee,
  createEmployee,
  updateEmployee,
  giveBonusToEmployee,
  getEmployeeBonusHistory,
  deleteEmployee,
  updateEmployeeStatus,
  triggerSalaryProcessing,
  giveAdvanceToEmployee,
  getEmployeeAdvanceHistory
} = require('../controllers/employeeController');
const { protect, managerOrAdmin, adminOnly } = require('../middleware/auth');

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

router.post('/trigger-salary-processing', protect, adminOnly, triggerSalaryProcessing);

// Add these routes if they're missing:
router.patch('/:id/bonus', protect, managerOrAdmin, giveBonusToEmployee);
router.patch('/:id/advance', protect, managerOrAdmin, giveAdvanceToEmployee);
router.get('/:id/bonuses', protect, getEmployeeBonusHistory);
router.get('/:id/advances', protect, getEmployeeAdvanceHistory);

module.exports = router;
