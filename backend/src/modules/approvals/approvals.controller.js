const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const approvalsService = require('./approvals.service');

const getUserId = (req) => req.user?.userId || req.user?.id || req.user?.sub;

const createApproval = asyncHandler(async (req, res) => {
  const approval = await approvalsService.createApprovalRequest({
    ...req.body,
    requested_by: getUserId(req),
    ip_address: req.ip,
  });
  return ApiResponse.success(res, approval, 'Approval request created successfully', 201);
});

const listApprovals = asyncHandler(async (req, res) => {
  const result = await approvalsService.listApprovals(req.query);
  return ApiResponse.success(res, result, 'Approval requests fetched successfully', 200);
});

const getApprovalById = asyncHandler(async (req, res) => {
  const approval = await approvalsService.getApprovalById(req.params.id);
  return ApiResponse.success(res, approval, 'Approval request fetched successfully', 200);
});

const approveRequest = asyncHandler(async (req, res) => {
  const approval = await approvalsService.decideApproval({
    id: req.params.id,
    reviewer_id: getUserId(req),
    status: 'APPROVED',
    decision_reason: req.body?.decision_reason,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, approval, 'Approval request approved successfully', 200);
});

const rejectRequest = asyncHandler(async (req, res) => {
  const approval = await approvalsService.decideApproval({
    id: req.params.id,
    reviewer_id: getUserId(req),
    status: 'REJECTED',
    decision_reason: req.body.decision_reason,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, approval, 'Approval request rejected successfully', 200);
});

module.exports = {
  createApproval,
  listApprovals,
  getApprovalById,
  approveRequest,
  rejectRequest,
};