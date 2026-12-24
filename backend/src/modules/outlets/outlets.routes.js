const express = require('express');
const router = express.Router();

const outletController = require('./outlets.controller');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { authorizePermissions } = require('../../middleware/authorize');
const {
  createOutletSchema,
  updateOutletSchema,
} = require('./outlets.validation');

router.use(authenticate);

// 1. POST /api/v1/outlets
router.post(
  '/',
  authorizePermissions('OUTLET_MANAGE'),
  validate(createOutletSchema),
  outletController.createOutlet
);

// 2. GET /api/v1/outlets
router.get(
  '/',
  authorizePermissions('OUTLET_MANAGE'),
  outletController.getAllOutlets
);

// 3. GET /api/v1/outlets/:id
router.get(
  '/:id',
  authorizePermissions('OUTLET_MANAGE'),
  outletController.getOutletById
);

// 4. PATCH /api/v1/outlets/:id
router.patch(
  '/:id',
  authorizePermissions('OUTLET_MANAGE'),
  validate(updateOutletSchema),
  outletController.updateOutlet
);

module.exports = router;