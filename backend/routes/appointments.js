import express from 'express';
import {
  createAppointment,
  getAppointments,
  getAppointment,
  updateAppointment,
  cancelAppointment,
  completeAppointment,
  getDoctorSchedule,
  getAppointmentStats,
} from '../controllers/appointmentController.js';
import { protect } from '../middleware/auth.js';
import { authorize } from '../middleware/rbac.js';
import {
  createAppointmentValidator,
  updateAppointmentValidator,
  paginationValidator,
  idValidator,
} from '../utils/validators.js';

const router = express.Router();

// All routes are protected
router.use(protect);

// Routes accessible by all authenticated users (with role-based filtering in controller)
router
  .route('/')
  .get(authorize('admin', 'doctor', 'receptionist', 'patient'), paginationValidator, getAppointments)
  .post(authorize('admin', 'doctor', 'receptionist'), createAppointmentValidator, createAppointment);

router.get('/stats', authorize('admin', 'doctor'), getAppointmentStats);

// Doctor schedule
router.get('/schedule/:doctorId', authorize('admin', 'doctor', 'receptionist'), getDoctorSchedule);

// Individual appointment routes
router
  .route('/:id')
  .get(authorize('admin', 'doctor', 'receptionist', 'patient'), idValidator, getAppointment)
  .put(authorize('admin', 'doctor', 'receptionist'), updateAppointmentValidator, updateAppointment)
  .delete(authorize('admin', 'doctor', 'receptionist', 'patient'), idValidator, cancelAppointment);

// Complete appointment (Doctor only)
router.post('/:id/complete', authorize('doctor'), idValidator, completeAppointment);

export default router;
