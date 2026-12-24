const ApiResponse = require("../../utils/apiResponse");
const rolesService = require("./roles.service");

const listRoles = async (req, res, next) => {
  try {
    const roles = await rolesService.getAllRoles();
    return ApiResponse.success(res, roles, "Roles fetched successfully");
  } catch (error) {
    next(error);
  }
};

const createRole = async (req, res, next) => {
  try {
    const { role_code, role_name } = req.body;
    if (!role_code || !role_name) {
      return ApiResponse.error(res, "role_code and role_name are required", 400);
    }
    const role = await rolesService.createRole(req.body, req.user.id, req.ip);
    return ApiResponse.success(res, role, "Role created successfully", 201);
  } catch (error) {
    next(error);
  }
};

const updateRole = async (req, res, next) => {
  try {
    const role = await rolesService.updateRole(req.params.id, req.body, req.user.id, req.ip);
    return ApiResponse.success(res, role, "Role updated successfully");
  } catch (error) {
    next(error);
  }
};

const assignPermissions = async (req, res, next) => {
  try {
    const { permission_ids } = req.body;
    if (!Array.isArray(permission_ids)) {
      return ApiResponse.error(res, "permission_ids must be an array", 400);
    }
    const role = await rolesService.assignPermissionsToRole(
      req.params.id,
      permission_ids,
      req.user.id,
      req.ip
    );
    return ApiResponse.success(res, role, "Permissions assigned to role successfully");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listRoles,
  createRole,
  updateRole,
  assignPermissions,
};