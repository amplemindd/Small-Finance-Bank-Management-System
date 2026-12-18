const ApiResponse = require('../utils/apiResponse');

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user?.roles?.some((r) => allowedRoles.includes(r))) {
      return ApiResponse.error(res, `Forbidden: Requires role [${allowedRoles.join(', ')}]`, 403);
    }
    next();
  };
}

function authorizePermissions(...requiredPermissions) {
  return (req, res, next) => {
    const userPerms = req.user?.permissions || [];
    const hasAll = requiredPermissions.every((p) => userPerms.includes(p));
    if (!hasAll) {
      return ApiResponse.error(res, `Forbidden: Missing permission [${requiredPermissions.join(', ')}]`, 403);
    }
    next();
  };
}

module.exports = { authorizeRoles, authorizePermissions };