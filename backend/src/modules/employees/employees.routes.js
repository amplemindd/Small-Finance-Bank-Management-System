const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const { authorizePermissions } = require('../../middleware/authorize');
const validate = require('../../middleware/validate');
const controller = require('./employees.controller');
const {
  createEmployeeSchema,
  updateEmployeeSchema,
  updateEmployeeStatusSchema,
  assignBranchAccessSchema,
} = require('./employees.validation');

router.use(authenticate);

router.post(
  '/',
  authorizePermissions('EMPLOYEE_MANAGE'),
  validate(createEmployeeSchema),
  controller.createEmployee
);

router.get(
  '/',
  authorizePermissions('EMPLOYEE_VIEW'),
  controller.listEmployees
);

router.get(
  '/:id',
  authorizePermissions('EMPLOYEE_VIEW'),
  controller.getEmployeeById
);

router.patch(
  '/:id',
  authorizePermissions('EMPLOYEE_MANAGE'),
  validate(updateEmployeeSchema),
  controller.updateEmployee
);

router.patch(
  '/:id/status',
  authorizePermissions('EMPLOYEE_MANAGE'),
  validate(updateEmployeeStatusSchema),
  controller.updateEmployeeStatus
);

router.post(
  '/:id/branch-access',
  authorizePermissions('EMPLOYEE_MANAGE'),
  validate(assignBranchAccessSchema),
  controller.assignBranchAccess
);

module.exports = router;