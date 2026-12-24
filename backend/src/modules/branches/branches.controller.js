const branchService = require('./branches.service');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

// 1. POST /api/v1/branches
const createBranch = asyncHandler(async (req, res) => {
  const branch = await branchService.createBranch(
    req.body,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, branch, 'Branch created successfully', 201);
});

// 2. GET /api/v1/branches
const getAllBranches = asyncHandler(async (req, res) => {
  const branches = await branchService.getAllBranches(req.query);
  return ApiResponse.success(res, branches, 'Branches fetched successfully', 200);
});

// 3. GET /api/v1/branches/:id
const getBranchById = asyncHandler(async (req, res) => {
  const branch = await branchService.getBranchById(req.params.id);
  return ApiResponse.success(res, branch, 'Branch fetched successfully', 200);
});

// 4. PATCH /api/v1/branches/:id
const updateBranch = asyncHandler(async (req, res) => {
  const branch = await branchService.updateBranch(
    req.params.id,
    req.body,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, branch, 'Branch updated successfully', 200);
});

// 5. PATCH /api/v1/branches/:id/status
const updateBranchStatus = asyncHandler(async (req, res) => {
  const branch = await branchService.updateBranchStatus(
    req.params.id,
    req.body.status,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, branch, 'Branch status updated successfully', 200);
});

module.exports = {
  createBranch,
  getAllBranches,
  getBranchById,
  updateBranch,
  updateBranchStatus,
};