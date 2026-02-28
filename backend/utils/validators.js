import { body, param, query, validationResult } from 'express-validator';
import { formatValidationErrors, createError } from './errorHandler.js';
import { USER_ROLES, APPOINTMENT_STATUS, GENDER_OPTIONS, BLOOD_GROUPS } from './constants.js';

/**
 * Validation middleware - checks for validation errors
 * Must be used after validation rules
 */
export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: MESSAGES.VALIDATION_ERROR,
      errors: errors.array(),
    });
  }
  next();
};

// Import MESSAGES
import { MESSAGES } from './constants.js';

/**
 * User/Auth Validators
 */
export const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters')
    .matches(/\d/)
    .withMessage('Password must contain at least one number'),
  body('role')
    .optional()
    .isIn(Object.values(USER_ROLES))
    .withMessage('Invalid role'),
  body('phone').optional().trim().matches(/^[\d\s\-\+\(\)]+$/).withMessage('Invalid phone number'),
  validate,
];

export const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
];

export const updateUserValidator = [
  param('id').isMongoId().withMessage('Invalid user ID'),
  body('name').optional().trim().isLength({ min: 2, max: 50 }),
  body('email').optional().trim().isEmail().normalizeEmail(),
  body('phone').optional().trim().matches(/^[\d\s\-\+\(\)]+$/),
  body('bio').optional().trim().isLength({ max: 500 }),
  validate,
];

/**
 * Patient Validators
 */
export const createPatientValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Patient name is required')
    .isLength({ min: 2, max: 100 }),
  body('age').notEmpty().withMessage('Age is required').isInt({ min: 0, max: 150 }),
  body('gender').isIn(Object.values(GENDER_OPTIONS)).withMessage('Invalid gender'),
  body('phone').notEmpty().withMessage('Phone is required').trim().matches(/^[\d\s\-\+\(\)]+$/),
  body('email').optional().trim().isEmail().normalizeEmail(),
  body('dateOfBirth').optional().isISO8601(),
  body('bloodGroup').optional().isIn(BLOOD_GROUPS),
  body('address.city').optional().trim(),
  body('address.state').optional().trim(),
  body('address.zipCode').optional().trim(),
  body('emergencyContact.name').optional().trim(),
  body('emergencyContact.phone').optional().trim(),
  body('emergencyContact.relationship').optional().trim(),
  body('assignedDoctor').optional().isMongoId(),
  validate,
];

export const updatePatientValidator = [
  param('id').isMongoId().withMessage('Invalid patient ID'),
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('age').optional().isInt({ min: 0, max: 150 }),
  body('gender').optional().isIn(Object.values(GENDER_OPTIONS)),
  body('phone').optional().trim().matches(/^[\d\s\-\+\(\)]+$/),
  body('email').optional().trim().isEmail().normalizeEmail(),
  body('bloodGroup').optional().isIn(BLOOD_GROUPS),
  body('assignedDoctor').optional().isMongoId().optional({ nullable: true }),
  validate,
];

/**
 * Appointment Validators
 */
export const createAppointmentValidator = [
  body('patient').isMongoId().withMessage('Invalid patient ID'),
  body('doctor').isMongoId().withMessage('Invalid doctor ID'),
  body('appointmentDate')
    .isISO8601()
    .withMessage('Invalid date format')
    .custom((value) => {
      if (new Date(value) < new Date(Date.now() - 24 * 60 * 60 * 1000)) {
        throw new Error('Cannot book appointment in the past');
      }
      return true;
    }),
  body('appointmentTime')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Invalid time format (use HH:MM)'),
  body('reason').trim().notEmpty().withMessage('Reason is required').isLength({ max: 500 }),
  body('appointmentType')
    .optional()
    .isIn(['consultation', 'follow-up', 'checkup', 'emergency', 'procedure', 'other']),
  body('duration').optional().isInt({ min: 15, max: 120 }),
  body('symptoms').optional().isArray(),
  validate,
];

export const updateAppointmentValidator = [
  param('id').isMongoId().withMessage('Invalid appointment ID'),
  body('appointmentDate').optional().isISO8601(),
  body('appointmentTime').optional().matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/),
  body('status').optional().isIn(Object.values(APPOINTMENT_STATUS)),
  body('reason').optional().trim().isLength({ max: 500 }),
  body('doctorNotes').optional().trim().isLength({ max: 2000 }),
  body('diagnosis').optional().trim().isLength({ max: 1000 }),
  body('followUpRequired').optional().isBoolean(),
  body('followUpDate').optional().isISO8601(),
  validate,
];

/**
 * Prescription Validators
 */
export const createPrescriptionValidator = [
  body('patient').isMongoId().withMessage('Invalid patient ID'),
  body('medicines')
    .isArray({ min: 1 })
    .withMessage('At least one medicine is required'),
  body('medicines.*.name').trim().notEmpty().withMessage('Medicine name is required'),
  body('medicines.*.dosage').trim().notEmpty().withMessage('Dosage is required'),
  body('medicines.*.frequency')
    .isIn([
      'once daily',
      'twice daily',
      'three times daily',
      'four times daily',
      'every 4 hours',
      'every 6 hours',
      'every 8 hours',
      'every 12 hours',
      'as needed',
      'at bedtime',
      'before meals',
      'after meals',
      'with meals',
      'on empty stomach',
      'other',
    ])
    .withMessage('Invalid frequency'),
  body('medicines.*.duration').trim().notEmpty().withMessage('Duration is required'),
  body('generalInstructions').optional().trim().isLength({ max: 2000 }),
  body('followUpRequired').optional().isBoolean(),
  body('followUpDate').optional().isISO8601(),
  validate,
];

export const updatePrescriptionValidator = [
  param('id').isMongoId().withMessage('Invalid prescription ID'),
  body('status').optional().isIn(['active', 'completed', 'expired', 'cancelled']),
  body('generalInstructions').optional().trim().isLength({ max: 2000 }),
  validate,
];

/**
 * Diagnosis Validators
 */
export const symptomCheckerValidator = [
  body('symptoms')
    .isArray({ min: 1 })
    .withMessage('At least one symptom is required'),
  body('symptoms.*.name').trim().notEmpty().withMessage('Symptom name is required'),
  body('patientAge').notEmpty().withMessage('Age is required').isInt({ min: 0, max: 150 }),
  body('patientGender').isIn(['male', 'female', 'other']).withMessage('Invalid gender'),
  body('symptomDescription').optional().trim().isLength({ max: 2000 }),
  body('medicalHistory').optional().isArray(),
  body('vitalSigns').optional().isObject(),
  validate,
];

/**
 * Pagination and Query Validators
 */
export const paginationValidator = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be at least 1'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),
  query('sort').optional().trim(),
  query('order').optional().isIn(['asc', 'desc']),
  validate,
];

/**
 * ID Validator
 */
export const idValidator = [
  param('id').isMongoId().withMessage('Invalid ID format'),
  validate,
];

export default {
  registerValidator,
  loginValidator,
  updateUserValidator,
  createPatientValidator,
  updatePatientValidator,
  createAppointmentValidator,
  updateAppointmentValidator,
  createPrescriptionValidator,
  updatePrescriptionValidator,
  symptomCheckerValidator,
  paginationValidator,
  idValidator,
  validate,
};
