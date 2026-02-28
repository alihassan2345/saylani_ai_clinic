import express from 'express';
import {
  createPrescription,
  getPrescriptions,
  getPrescription,
  updatePrescription,
  deletePrescription,
  downloadPrescriptionPDF,
  getPrescriptionStats,
  getPatientPrescriptions,
} from '../controllers/prescriptionController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import {
  createPrescriptionValidator,
  updatePrescriptionValidator,
  paginationValidator,
  idValidator,
} from '../utils/validators.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Routes accessible by Admin, Doctor
router
  .route('/')
  .get(authorize('admin', 'doctor', 'patient'), paginationValidator, getPrescriptions)
  .post(authorize('doctor'), createPrescriptionValidator, createPrescription);

router.get('/stats', authorize('admin', 'doctor'), getPrescriptionStats);

// Patient-specific prescriptions
router.get('/patient/:patientId', authorize('admin', 'doctor'), getPatientPrescriptions);

// Individual prescription routes
router
  .route('/:id')
  .get(authorize('admin', 'doctor', 'patient'), idValidator, getPrescription)
  .put(authorize('doctor'), updatePrescriptionValidator, updatePrescription)
  .delete(authorize('doctor'), idValidator, deletePrescription);

// Download PDF
router.get('/:id/pdf', authorize('admin', 'doctor', 'patient'), idValidator, downloadPrescriptionPDF);

export default router;
