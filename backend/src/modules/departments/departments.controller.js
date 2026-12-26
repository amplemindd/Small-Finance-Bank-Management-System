const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const departmentService = require('./departments.service');

const listDepartments = asyncHandler(async (req, res) => {
  const departments = await departmentService.listDepartments();
  return ApiResponse.success(res, departments, 'Departments fetched successfully', 200);
});

const createDepartment = asyncHandler(async (req, res) => {
  const department = await departmentService.createDepartment(req.body);
  return ApiResponse.success(res, department, 'Department created successfully', 201);
});

module.exports = {
  listDepartments,
  createDepartment,
};