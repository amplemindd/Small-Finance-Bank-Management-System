const outletService = require('./outlets.service');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

// 1. POST /api/v1/outlets
const createOutlet = asyncHandler(async (req, res) => {
  const outlet = await outletService.createOutlet(
    req.body,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, outlet, 'Outlet created successfully', 201);
});

// 2. GET /api/v1/outlets
const getAllOutlets = asyncHandler(async (req, res) => {
  const outlets = await outletService.getAllOutlets(req.query);
  return ApiResponse.success(res, outlets, 'Outlets fetched successfully', 200);
});

// 3. GET /api/v1/outlets/:id
const getOutletById = asyncHandler(async (req, res) => {
  const outlet = await outletService.getOutletById(req.params.id);
  return ApiResponse.success(res, outlet, 'Outlet fetched successfully', 200);
});

// 4. PATCH /api/v1/outlets/:id
const updateOutlet = asyncHandler(async (req, res) => {
  const outlet = await outletService.updateOutlet(
    req.params.id,
    req.body,
    req.user.id,
    req.ip
  );
  return ApiResponse.success(res, outlet, 'Outlet updated successfully', 200);
});

module.exports = {
  createOutlet,
  getAllOutlets,
  getOutletById,
  updateOutlet,
};