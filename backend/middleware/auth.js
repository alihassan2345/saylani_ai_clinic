import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { MESSAGES } from '../utils/constants.js';

/**
 * Protect routes - Verify JWT token
 * Middleware to authenticate requests
 */
export const protect = async (req, res, next) => {
  let token;

  // Check for token in Authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  // Check for token in cookies
  if (!token && req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: MESSAGES.UNAUTHORIZED,
      error: 'No token provided, authorization denied',
    });
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from token
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User not found, token may be invalid',
      });
    }

    // Check if user is active
    if (!req.user.isActive) {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'User account is deactivated',
      });
    }

    // Update last login
    req.user.lastLogin = new Date();
    await req.user.save();

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'Invalid token',
      });
    }

    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: MESSAGES.UNAUTHORIZED,
        error: 'Token has expired',
      });
    }

    return res.status(500).json({
      success: false,
      message: MESSAGES.SERVER_ERROR,
      error: error.message,
    });
  }
};

/**
 * Optional authentication - Don't fail if no token
 * Useful for public routes that have extra features for logged-in users
 */
export const optionalAuth = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token && req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }

  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password');
    } catch (error) {
      // Token is invalid, but that's okay for optional auth
      req.user = null;
    }
  }

  next();
};

export default { protect, optionalAuth };
