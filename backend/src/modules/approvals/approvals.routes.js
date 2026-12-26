const express = require('express');
const router = express.Router();

const authenticate = require('../../middleware/authenticate');
const validate = require('../../middleware/validate');
const approvalsController = require('./approvals.controller');
const {
  createApprovalSchema,
  listApprovalsSchema,
  approvalIdSchema,
  decisionSchema,
  rejectSchema,
} = require('./approvals.validation');

router.use(authenticate);

router.post('/', validate(createApprovalSchema), approvalsController.createApproval);
router.get('/', validate(listApprovalsSchema), approvalsController.listApprovals);
router.get('/:id', validate(approvalIdSchema), approvalsController.getApprovalById);
router.post('/:id/approve', validate(decisionSchema), approvalsController.approveRequest);
router.post('/:id/reject', validate(rejectSchema), approvalsController.rejectRequest);

module.exports = router;