const { sendError } = require("../utils/apiResponse");
const { ROLES } = require("../constants/roles");

function requireRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, {
        statusCode: 401,
        code: "unauthorized",
        message: "Authentication required.",
      });
    }

    if (req.user.role === ROLES.SUPER_ADMIN) {
      return next();
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(res, {
        statusCode: 403,
        code: "forbidden",
        message: "You do not have permission to perform this action.",
      });
    }
    return next();
  };
}

function requireInstitutionAccess(req, res, next) {
  if (!req.user) {
    return sendError(res, { statusCode: 401, code: "unauthorized", message: "Authentication required." });
  }
  if (req.user.role === ROLES.SUPER_ADMIN) {
    return next();
  }
  const targetId = req.params.id || req.params.institutionId;
  if (!req.user.institutionId || (targetId && String(req.user.institutionId) !== String(targetId))) {
    return sendError(res, {
      statusCode: 403,
      code: "tenant_isolation_violation",
      message: "Access denied for this institutional tenant.",
    });
  }
  return next();
}

module.exports = { requireRoles, requireInstitutionAccess };

