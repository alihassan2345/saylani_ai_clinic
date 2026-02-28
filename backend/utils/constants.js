/**
 * Application Constants
 * Centralized configuration and constants
 */

// User Roles
export const USER_ROLES = {
  ADMIN: 'admin',
  DOCTOR: 'doctor',
  RECEPTIONIST: 'receptionist',
  PATIENT: 'patient',
};

export const ROLE_PERMISSIONS = {
  [USER_ROLES.ADMIN]: ['all'],
  [USER_ROLES.DOCTOR]: ['patients', 'appointments', 'prescriptions', 'diagnosis', 'analytics'],
  [USER_ROLES.RECEPTIONIST]: ['patients', 'appointments'],
  [USER_ROLES.PATIENT]: ['own_appointments', 'own_prescriptions', 'own_records'],
};

// Appointment Status
export const APPOINTMENT_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  NO_SHOW: 'no_show',
};

// Prescription Status
export const PRESCRIPTION_STATUS = {
  ACTIVE: 'active',
  COMPLETED: 'completed',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
};

// Risk Levels for AI Diagnosis
export const RISK_LEVELS = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  CRITICAL: 'critical',
};

// Subscription Plans
export const SUBSCRIPTION_PLANS = {
  FREE: 'free',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
};

export const PLAN_FEATURES = {
  [SUBSCRIPTION_PLANS.FREE]: {
    maxPatients: 50,
    aiEnabled: false,
    advancedAnalytics: false,
    storageLimit: 100, // MB
    supportLevel: 'community',
  },
  [SUBSCRIPTION_PLANS.PRO]: {
    maxPatients: 999999,
    aiEnabled: true,
    advancedAnalytics: true,
    storageLimit: 10000, // MB
    supportLevel: 'priority',
  },
  [SUBSCRIPTION_PLANS.ENTERPRISE]: {
    maxPatients: 999999,
    aiEnabled: true,
    advancedAnalytics: true,
    storageLimit: 999999,
    supportLevel: 'dedicated',
  },
};

// Gender Options
export const GENDER_OPTIONS = {
  MALE: 'male',
  FEMALE: 'female',
  OTHER: 'other',
  PREFER_NOT_TO_SAY: 'prefer_not_to_say',
};

// Blood Groups
export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

// Days of Week (for doctor schedules)
export const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

// API Response Messages
export const MESSAGES = {
  SUCCESS: 'Operation completed successfully',
  CREATED: 'Resource created successfully',
  UPDATED: 'Resource updated successfully',
  DELETED: 'Resource deleted successfully',
  NOT_FOUND: 'Resource not found',
  UNAUTHORIZED: 'Unauthorized access',
  FORBIDDEN: 'Access denied',
  BAD_REQUEST: 'Invalid request',
  SERVER_ERROR: 'Internal server error',
  VALIDATION_ERROR: 'Validation failed',
  ALREADY_EXISTS: 'Resource already exists',
};

// Pagination Defaults
export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
  MAX_LIMIT: 100,
};

// File Upload Limits
export const UPLOAD_LIMITS = {
  MAX_FILE_SIZE: 5 * 1024 * 1024, // 5MB
  ALLOWED_FORMATS: ['jpg', 'jpeg', 'png', 'pdf', 'gif'],
};

// Rate Limiting
export const RATE_LIMIT = {
  WINDOW_MS: 15 * 60 * 1000, // 15 minutes
  MAX_REQUESTS: 100,
  AUTH_LIMIT: 5, // Login attempts
};

export default {
  USER_ROLES,
  ROLE_PERMISSIONS,
  APPOINTMENT_STATUS,
  PRESCRIPTION_STATUS,
  RISK_LEVELS,
  SUBSCRIPTION_PLANS,
  PLAN_FEATURES,
  GENDER_OPTIONS,
  BLOOD_GROUPS,
  DAYS_OF_WEEK,
  MESSAGES,
  PAGINATION,
  UPLOAD_LIMITS,
  RATE_LIMIT,
};
