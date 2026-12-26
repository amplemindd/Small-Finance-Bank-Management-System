const asyncHandler = require('../../utils/asyncHandler');
const ApiResponse = require('../../utils/apiResponse');
const employeeService = require('./employees.service');

const createEmployee = asyncHandler(async (req, res) => {
  const employee = await employeeService.createEmployee(req.body, req.user?.id);
  return ApiResponse.success(res, employee, 'Employee registered successfully', 201);
});

const listEmployees = asyncHandler(async (req, res) => {
  const result = await employeeService.listEmployees(req.query);
  return ApiResponse.success(res, result, 'Employees fetched successfully', 200);
});

const getEmployeeById = asyncHandler(async (req, res) => {
  const employee = await employeeService.getEmployeeById(req.params.id);
  return ApiResponse.success(res, employee, 'Employee fetched successfully', 200);
});

const updateEmployee = asyncHandler(async (req, res) => {
  const employee = await employeeService.updateEmployee(req.params.id, req.body);
  return ApiResponse.success(res, employee, 'Employee updated successfully', 200);
});

const updateEmployeeStatus = asyncHandler(async (req, res) => {
  const employee = await employeeService.updateEmployeeStatus(req.params.id, req.body.status);
  return ApiResponse.success(res, employee, 'Employee status updated successfully', 200);
});

const assignBranchAccess = asyncHandler(async (req, res) => {
  const access = await employeeService.assignBranchAccess(
    req.params.id,
    req.body.branch_id,
    req.user?.id
  );
  return ApiResponse.success(res, access, 'Branch access assigned successfully', 200);
});

module.exports = {
  createEmployee,
  listEmployees,
  getEmployeeById,
  updateEmployee,
  updateEmployeeStatus,
  assignBranchAccess,
};