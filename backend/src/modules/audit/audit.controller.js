const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const auditService = require('./audit.service');

const listAuditLogs = asyncHandler(async (req, res) => {
  const result = await auditService.listAuditLogs(req.query);
  return ApiResponse.success(res, result, 'Audit logs fetched successfully', 200);
});

const getAuditLogById = asyncHandler(async (req, res) => {
  const log = await auditService.getAuditLogById(req.params.id);
  return ApiResponse.success(res, log, 'Audit log fetched successfully', 200);
});

module.exports = {
  listAuditLogs,
  getAuditLogById,
};