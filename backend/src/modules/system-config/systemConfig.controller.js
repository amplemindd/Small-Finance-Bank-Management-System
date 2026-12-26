const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const systemConfigService = require('./systemConfig.service');

const listParameters = asyncHandler(async (req, res) => {
  const items = await systemConfigService.listParameters(req.query);
  return ApiResponse.success(res, items, 'System parameters fetched successfully', 200);
});

const createParameter = asyncHandler(async (req, res) => {
  const parameter = await systemConfigService.createParameter({
    data: req.body,
    user_id: req.user.id,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, parameter, 'System parameter created successfully', 201);
});

const updateParameter = asyncHandler(async (req, res) => {
  const parameter = await systemConfigService.updateParameter({
    id: req.params.id,
    data: req.body,
    user_id: req.user.id,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, parameter, 'System parameter updated successfully', 200);
});

module.exports = {
  listParameters,
  createParameter,
  updateParameter,
};