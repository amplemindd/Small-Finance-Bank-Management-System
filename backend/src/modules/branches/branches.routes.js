const express = require('express');
const router = express.Router();

const branchController = require('./branches.controller');
const validate = require('../../middleware/validate');
const authenticate = require('../../middleware/authenticate');
const { authorizePermissions } = require('../../middleware/authorize');
const {
  createBranchSchema,
  updateBranchSchema,
  updateBranchStatusSchema,
} = require('./branches.validation');

router.use(authenticate);

// 1. POST /api/v1/branches
router.post(
  '/',
  authorizePermissions('BRANCH_MANAGE'),
  validate(createBranchSchema),
  branchController.createBranch
);

// 2. GET /api/v1/branches
router.get(
  '/',
  authorizePermissions('BRANCH_VIEW'),
  branchController.getAllBranches
);

// 3. GET /api/v1/branches/:id
router.get(
  '/:id',
  authorizePermissions('BRANCH_VIEW'),
  branchController.getBranchById
);

// 4. PATCH /api/v1/branches/:id
router.patch(
  '/:id',
  authorizePermissions('BRANCH_MANAGE'),
  validate(updateBranchSchema),
  branchController.updateBranch
);

// 5. PATCH /api/v1/branches/:id/status
router.patch(
  '/:id/status',
  authorizePermissions('BRANCH_MANAGE'),
  validate(updateBranchStatusSchema),
  branchController.updateBranchStatus
);

module.exports = router;