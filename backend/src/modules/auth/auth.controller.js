const authService = require('./auth.service');
const ApiResponse = require('../../utils/apiResponse');
const asyncHandler = require('../../utils/asyncHandler');

const register = asyncHandler(async (req, res) => {
  const { username, email, phone, password } = req.body;
  const data = await authService.register({
    username,
    email,
    phone,
    password,
    actorUserId: req.user?.userId,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, data, 'User registered successfully', 201);
});

const login = asyncHandler(async (req, res) => {
  const { identifier, password } = req.body;
  const data = await authService.login({
    identifier,
    password,
    ip_address: req.ip,
    device_info: req.headers['user-agent'],
  });
  return ApiResponse.success(res, data, 'Login successful');
});

const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const data = await authService.refreshAccessToken({ refreshToken });
  return ApiResponse.success(res, data, 'Access token refreshed successfully');
});

const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  const data = await authService.logout({
    userId: req.user.userId,
    refreshToken,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, data, data.message);
});

const logoutAll = asyncHandler(async (req, res) => {
  const data = await authService.logoutAll({
    userId: req.user.userId,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, data, data.message);
});

const me = asyncHandler(async (req, res) => {
  const data = await authService.getMe(req.user.userId);
  return ApiResponse.success(res, data, 'User profile fetched successfully');
});

const changePassword = asyncHandler(async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  const data = await authService.changePassword({
    userId: req.user.userId,
    oldPassword,
    newPassword,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, data, data.message);
});

const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const data = await authService.forgotPassword({
    email,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, data, data.message);
});

const resetPassword = asyncHandler(async (req, res) => {
  const { resetToken, newPassword } = req.body;
  const data = await authService.resetPassword({
    resetToken,
    newPassword,
    ip_address: req.ip,
  });
  return ApiResponse.success(res, data, data.message);
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  me,
  changePassword,
  forgotPassword,
  resetPassword,
};