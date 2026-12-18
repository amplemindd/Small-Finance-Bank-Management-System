const ApiResponse = require('../utils/apiResponse');

function checkBranchAccess(req, res, next) {
  if (req.user?.roles?.includes('SUPER_ADMIN')) return next();

  const branchId = req.params.branchId || req.body.branch_id || req.query.branch_id;
  if (branchId && !req.user?.branchIds?.includes(branchId)) {
    return ApiResponse.error(res, 'Forbidden: No access to this branch', 403);
  }
  next();
}

module.exports = checkBranchAccess;