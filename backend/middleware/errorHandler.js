import { MESSAGES } from '../utils/constants.js';

/**
 * Custom Error Class for API errors
 */
export class ApiError extends Error {
  constructor(statusCode, message, isOperational = true, stack = '') {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Create an ApiError with a status code
 * @param {number} statusCode - HTTP status code
 * @param {string} message - Error message
 * @returns {ApiError}
 */
export const createError = (statusCode, message) => {
  return new ApiError(statusCode, message);
};

/**
 * Global Error Handler Middleware
 * Handles all types of errors in the application
 */
export const errorHandler = (err, req, res, next) => {
  let error = { ...err };
  error.message = err.message;

  // Log error for debugging (in development)
  if (process.env.NODE_ENV === 'development') {
    console.error('Error:', err);
  }

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    const message = 'Resource not found';
    error = new ApiError(404, message);
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `Duplicate value for field: ${field}`;
    error = new ApiError(400, message);
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const message = Object.values(err.errors)
      .map((val) => val.message)
      .join(', ');
    error = new ApiError(400, message);
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    const message = 'Invalid token';
    error = new ApiError(401, message);
  }

  if (err.name === 'TokenExpiredError') {
    const message = 'Token has expired';
    error = new ApiError(401, message);
  }

  // Multer errors (file upload)
  if (err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const message = 'File size exceeds the maximum limit (5MB)';
      error = new ApiError(400, message);
    } else {
      error = new ApiError(400, err.message);
    }
  }

  // Handle custom ApiError
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      error: err.isOperational ? err.message : MESSAGES.SERVER_ERROR,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  }

  // Default error response
  res.status(error.statusCode || 500).json({
    success: false,
    message: error.message || MESSAGES.SERVER_ERROR,
    error: process.env.NODE_ENV === 'development' ? error.message : MESSAGES.SERVER_ERROR,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
  });
};

/**
 * Not Found Middleware
 * Handles 404 for undefined routes
 */
export const notFound = (req, res, next) => {
  const error = new ApiError(
    404,
    `Route ${req.originalUrl} not found on ${req.method}`
  );
  next(error);
};

/**
 * Async handler wrapper
 * Wraps async route handlers to catch errors and pass them to error handler
 * @param {Function} fn - Async function to wrap
 * @returns {Function} Express middleware
 */
export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Validation error formatter
 * Formats express-validator errors
 * @param {Array} errors - Validation errors array
 * @returns {string} Formatted error message
 */
export const formatValidationErrors = (errors) => {
  if (!errors || errors.length === 0) {
    return MESSAGES.VALIDATION_ERROR;
  }

  return errors
    .map((err) => `${err.path ? err.path + ': ' : ''}${err.msg}`)
    .join(', ');
};

export default {
  ApiError,
  createError,
  errorHandler,
  notFound,
  asyncHandler,
  formatValidationErrors,
};
