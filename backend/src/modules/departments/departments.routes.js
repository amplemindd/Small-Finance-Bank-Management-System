const express = require('express');
const router = express.Router();
const authenticate = require('../../middleware/authenticate');
const { authorizePermissions } = require('../../middleware/authorize');
const validate = require('../../middleware/validate');
const controller = require('./departments.controller');
const { createDepartmentSchema } = require('./departments.validation');

router.use(authenticate);

router.get('/', controller.listDepartments);
router.post(
  '/',
  authorizePermissions('DEPARTMENT_MANAGE'),
  validate(createDepartmentSchema),
  controller.createDepartment
);

module.exports = router;