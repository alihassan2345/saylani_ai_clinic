import express from 'express';
import {
  createPatient,
  getPatients,
  getPatient,
  updatePatient,
  deletePatient,
  getMedicalHistory,
  addMedicalHistory,
  getPatientStats,
  getMedicalHistoryTimeline,
} from '../controllers/patientController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import {
  createPatientValidator,
  updatePatientValidator,
  paginationValidator,
  idValidator,
} from '../utils/validators.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Routes accessible by Admin, Doctor, Receptionist
router
  .route('/')
  .get(authorize('admin', 'doctor', 'receptionist'), paginationValidator, getPatients)
  .post(authorize('admin', 'doctor', 'receptionist'), createPatientValidator, createPatient);

router.get('/stats', authorize('admin', 'doctor'), getPatientStats);

router
  .route('/:id')
  .get(authorize('admin', 'doctor', 'receptionist', 'patient'), idValidator, getPatient)
  .put(authorize('admin', 'doctor', 'receptionist'), updatePatientValidator, updatePatient)
  .delete(authorize('admin', 'doctor'), idValidator, deletePatient);

// Medical history routes
router
  .route('/:id/medical-history')
  .get(authorize('admin', 'doctor', 'receptionist'), idValidator, getMedicalHistory)
  .post(authorize('admin', 'doctor'), idValidator, addMedicalHistory);

// Medical history timeline
router.get('/:id/timeline', authorize('admin', 'doctor', 'receptionist', 'patient'), idValidator, getMedicalHistoryTimeline);

export default router;
