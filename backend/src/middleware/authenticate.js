const { verifyAccessToken } = require('../config/jwt');
const ApiResponse = require('../utils/apiResponse');

function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ApiResponse.error(res, 'Access token missing or invalid format', 401);
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyAccessToken(token);

    req.user = decoded; // { userId, username, roles, permissions, branchIds }
    next();
  } catch (error) {
    return ApiResponse.error(res, 'Invalid or expired access token', 401);
  }
}

module.exports = authenticate;