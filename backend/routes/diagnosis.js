import express from 'express';
import {
  symptomChecker,
  getDiagnosisHistory,
  getDiagnosis,
  updateDiagnosisReview,
  getDiagnosisStats,
  getHighRiskDiagnoses,
} from '../controllers/diagnosisController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import { checkFeatureAccess, requireProPlan } from '../middleware/subscription.js';
import { symptomCheckerValidator, paginationValidator, idValidator } from '../utils/validators.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// AI Symptom Checker (Doctor only, requires Pro plan)
router.post(
  '/symptom-checker',
  authorize('admin', 'doctor'),
  requireProPlan(),
  checkFeatureAccess('aiEnabled'),
  symptomCheckerValidator,
  symptomChecker
);

// Get high-risk diagnoses (requires immediate attention)
router.get('/high-risk', authorize('admin', 'doctor'), getHighRiskDiagnoses);

// Diagnosis history
router.get('/history', authorize('admin', 'doctor'), paginationValidator, getDiagnosisHistory);

// Diagnosis statistics
router.get('/stats', authorize('admin', 'doctor'), getDiagnosisStats);

// Individual diagnosis routes
router
  .route('/:id')
  .get(authorize('admin', 'doctor'), idValidator, getDiagnosis)
  .put(authorize('doctor'), idValidator, updateDiagnosisReview);

export default router;
