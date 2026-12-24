const ApiResponse = require("../../utils/apiResponse");
const permissionsService = require("./permissions.service");

const listPermissions = async (req, res, next) => {
  try {
    const permissions = await permissionsService.getAllPermissions();
    return ApiResponse.success(res, permissions, "Permissions fetched successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = { listPermissions };