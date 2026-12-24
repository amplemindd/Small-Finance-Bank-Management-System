const ApiResponse = require("../../utils/apiResponse");
const usersService = require("./users.service");

const listUsers = async (req, res, next) => {
  try {
    const users = await usersService.getAllUsers();
    return ApiResponse.success(res, users, "Users fetched successfully");
  } catch (error) {
    next(error);
  }
};

const getUser = async (req, res, next) => {
  try {
    const user = await usersService.getUserById(req.params.id);
    return ApiResponse.success(res, user, "User fetched successfully");
  } catch (error) {
    next(error);
  }
};

const createUser = async (req, res, next) => {
  try {
    const user = await usersService.createUser(req.body, req.user.id, req.ip);
    return ApiResponse.success(res, user, "User created successfully", 201);
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await usersService.updateUser(
      req.params.id,
      req.body,
      req.user.id,
      req.ip
    );
    return ApiResponse.success(res, user, "User updated successfully");
  } catch (error) {
    next(error);
  }
};

const updateUserStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["ACTIVE", "INACTIVE", "SUSPENDED", "LOCKED"];
    if (!status || !allowedStatuses.includes(status)) {
      return ApiResponse.error(
        res,
        `Invalid status. Allowed: ${allowedStatuses.join(", ")}`,
        400
      );
    }
    const user = await usersService.updateUserStatus(
      req.params.id,
      status,
      req.user.id,
      req.ip
    );
    return ApiResponse.success(res, user, "User status updated successfully");
  } catch (error) {
    next(error);
  }
};

const assignRoles = async (req, res, next) => {
  try {
    const { role_ids } = req.body;
    if (!Array.isArray(role_ids) || role_ids.length === 0) {
      return ApiResponse.error(
        res,
        "role_ids must be a non-empty array",
        400
      );
    }
    const user = await usersService.assignRolesToUser(
      req.params.id,
      role_ids,
      req.user.id,
      req.ip
    );
    return ApiResponse.success(
      res,
      user,
      "Roles assigned to user successfully"
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listUsers,
  getUser,
  createUser,
  updateUser,
  updateUserStatus,
  assignRoles,
};