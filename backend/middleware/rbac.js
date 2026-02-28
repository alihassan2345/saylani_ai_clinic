import { USER_ROLES, ROLE_PERMISSIONS, MESSAGES } from '../utils/constants.js';

/**
 * Role-Based Access Control Middleware
 * Restricts access based on user role
 *
 * @param  {...string} roles - Allowed roles for the route
 * @returns {Function} Express middleware
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    // Check if user exists (should be set by protect middleware)
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not authenticated',
      });
    }

    // Check if user's role is in the allowed roles
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: MESSAGES.FORBIDDEN,
        error: `User role '${req.user.role}' is not authorized to access this route`,
      });
    }

    next();
  };
};

/**
 * Advanced RBAC - Check specific permissions
 * @param  {...string} permissions - Required permissions
 * @returns {Function} Express middleware
 */
export const authorizePermission = (...permissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not authenticated',
      });
    }

    const userRole = req.user.role;
    const userPermissions = ROLE_PERMISSIONS[userRole] || [];

    // Admin has all permissions
    if (userPermissions.includes('all')) {
      return next();
    }

    // Check if user has at least one of the required permissions
    const hasPermission = permissions.some((permission) =>
      userPermissions.includes(permission)
    );

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        message: MESSAGES.FORBIDDEN,
        error: `User does not have permission to perform this action`,
      });
    }

    next();
  };
};

/**
 * Check if user owns the resource
 * @param {string} modelParamName - Name of the parameter containing the model
 * @param {string} userIdField - Field name for user ID in the model
 * @returns {Function} Express middleware
 */
export const authorizeOwner = (modelParamName = 'id', userIdField = 'createdBy') => {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not authenticated',
      });
    }

    // Admin can access everything
    if (req.user.role === USER_ROLES.ADMIN) {
      return next();
    }

    const resourceId = req.params[modelParamName] || req.body[modelParamName];

    if (!resourceId) {
      return res.status(400).json({
        success: false,
        message: MESSAGES.BAD_REQUEST,
        error: 'Resource ID not provided',
      });
    }

    // Get the model dynamically
    const modelName = req.modelName;
    if (!modelName) {
      return res.status(500).json({
        success: false,
        message: MESSAGES.SERVER_ERROR,
        error: 'Model name not specified for ownership check',
      });
    }

    try {
      const resource = await modelName.findById(resourceId);

      if (!resource) {
        return res.status(404).json({
          success: false,
          message: MESSAGES.NOT_FOUND,
          error: 'Resource not found',
        });
      }

      // Check ownership
      const ownerId = resource[userIdField]?.toString();
      if (ownerId !== req.user._id.toString()) {
        return res.status(403).json({
          success: false,
          message: MESSAGES.FORBIDDEN,
          error: 'Not authorized to access this resource',
        });
      }

      // Attach resource to request for later use
      req.resource = resource;
      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: MESSAGES.SERVER_ERROR,
        error: error.message,
      });
    }
  };
};

/**
 * Check if user is accessing their own data
 * @param {string} paramField - Field in params to check against user ID
 * @returns {Function} Express middleware
 */
export const authorizeSelf = (paramField = 'id') => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not authenticated',
      });
    }

    // Admin can access everything
    if (req.user.role === USER_ROLES.ADMIN) {
      return next();
    }

    const resourceId = req.params[paramField];

    if (resourceId && resourceId !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: MESSAGES.FORBIDDEN,
        error: 'Not authorized to access this resource',
      });
    }

    next();
  };
};

/**
 * Role hierarchy checker
 * Ensures user can only manage users with lower roles
 * @returns {Function} Express middleware
 */
export const authorizeRoleHierarchy = () => {
  const roleHierarchy = {
    [USER_ROLES.ADMIN]: 4,
    [USER_ROLES.DOCTOR]: 3,
    [USER_ROLES.RECEPTIONIST]: 2,
    [USER_ROLES.PATIENT]: 1,
  };

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not authenticated',
      });
    }

    const targetRole = req.body.role || req.params.role;

    if (targetRole) {
      const userLevel = roleHierarchy[req.user.role] || 0;
      const targetLevel = roleHierarchy[targetRole] || 0;

      if (userLevel <= targetLevel) {
        return res.status(403).json({
          success: false,
          message: MESSAGES.FORBIDDEN,
          error: 'Cannot manage users with equal or higher role',
        });
      }
    }

    next();
  };
};

export default {
  authorize,
  authorizePermission,
  authorizeOwner,
  authorizeSelf,
  authorizeRoleHierarchy,
};
