import Appointment from '../models/Appointment.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { MESSAGES, APPOINTMENT_STATUS, PAGINATION } from '../utils/constants.js';

/**
 * @desc    Create a new appointment
 * @route   POST /api/appointments
 * @access  Private
 */
export const createAppointment = asyncHandler(async (req, res) => {
  const {
    patient: patientId,
    doctor: doctorId,
    appointmentDate,
    appointmentTime,
    duration,
    appointmentType,
    reason,
    symptoms,
    notes,
  } = req.body;

  // Verify patient exists
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw createError(404, 'Patient not found');
  }

  // Verify doctor exists and is a doctor
  const doctor = await User.findById(doctorId);
  if (!doctor || doctor.role !== 'doctor') {
    throw createError(404, 'Doctor not found');
  }

  // Check if doctor is active
  if (!doctor.isActive) {
    throw createError(400, 'Doctor is not active');
  }

  // Check for time conflicts
  const conflict = await Appointment.checkTimeConflict(
    doctorId,
    appointmentDate,
    appointmentTime,
    duration || 30
  );

  if (conflict) {
    throw createError(400, 'Doctor already has an appointment at this time');
  }

  // Get doctor's consultation fee
  const consultationFee = doctor.consultationFee || 0;

  const appointment = await Appointment.create({
    patient: patientId,
    doctor: doctorId,
    appointmentDate,
    appointmentTime,
    duration: duration || 30,
    appointmentType: appointmentType || 'consultation',
    reason,
    symptoms: symptoms || [],
    notes,
    consultationFee,
    status: APPOINTMENT_STATUS.PENDING,
  });

  const populatedAppointment = await Appointment.findById(appointment._id)
    .populate('patient', 'name age gender phone')
    .populate('doctor', 'name email specialization');

  res.status(201).json({
    success: true,
    message: MESSAGES.CREATED,
    data: populatedAppointment,
  });
});

/**
 * @desc    Get all appointments
 * @route   GET /api/appointments
 * @access  Private
 */
export const getAppointments = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = PAGINATION.DEFAULT_LIMIT,
    sort = 'appointmentDate',
    order = 'asc',
    status,
    patient,
    doctor,
    dateFrom,
    dateTo,
    appointmentType,
  } = req.query;

  // Build query
  const query = {};

  // Role-based filtering
  if (req.user.role === 'patient') {
    // Patients can only see their own appointments
    const patientRecord = await Patient.findOne({
      $or: [
        { phone: req.user.phone },
        { email: req.user.email },
        { userAccount: req.user._id },
      ],
    });

    if (patientRecord) {
      query.patient = patientRecord._id;
    } else {
      // No appointments if no patient record found
      return res.status(200).json({
        success: true,
        data: {
          appointments: [],
          pagination: { page: 1, limit: parseInt(limit), total: 0, pages: 0 },
        },
      });
    }
  } else if (req.user.role === 'doctor') {
    // Doctors see their own appointments
    query.doctor = req.user._id;
  } else if (req.user.role === 'receptionist') {
    // Receptionists see all appointments but can't modify doctor-specific fields
    query.$or = [{ 'doctor.role': 'doctor' }];
  }
  // Admin sees all appointments

  // Apply filters
  if (status) query.status = status;
  if (patient) query.patient = patient;
  if (doctor) query.doctor = doctor;
  if (appointmentType) query.appointmentType = appointmentType;

  // Date range filter
  if (dateFrom || dateTo) {
    query.appointmentDate = {};
    if (dateFrom) query.appointmentDate.$gte = new Date(dateFrom);
    if (dateTo) query.appointmentDate.$lte = new Date(dateTo);
  }

  // Pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);

  // Sort
  const sortOptions = { [sort]: order === 'asc' ? 1 : -1 };

  const appointments = await Appointment.find(query)
    .populate('patient', 'name age gender phone email')
    .populate('doctor', 'name email specialization')
    .sort(sortOptions)
    .limit(parseInt(limit))
    .skip(skip);

  const total = await Appointment.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      appointments,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    },
  });
});

/**
 * @desc    Get single appointment
 * @route   GET /api/appointments/:id
 * @access  Private
 */
export const getAppointment = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id)
    .populate('patient', 'name age gender phone email address')
    .populate('doctor', 'name email specialization phone')
    .populate('createdBy', 'name email');

  if (!appointment) {
    throw createError(404, 'Appointment not found');
  }

  // Check access permissions
  if (
    req.user.role === 'patient' &&
    appointment.patient._id.toString() !== req.user._id.toString()
  ) {
    throw createError(403, 'Not authorized to view this appointment');
  }

  if (
    req.user.role === 'doctor' &&
    appointment.doctor._id.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw createError(403, 'Not authorized to view this appointment');
  }

  res.status(200).json({
    success: true,
    data: appointment,
  });
});

/**
 * @desc    Update appointment
 * @route   PUT /api/appointments/:id
 * @access  Private
 */
export const updateAppointment = asyncHandler(async (req, res) => {
  const {
    appointmentDate,
    appointmentTime,
    status,
    reason,
    doctorNotes,
    diagnosis,
    treatment,
    followUpRequired,
    followUpDate,
    followUpNotes,
    paymentStatus,
    paymentMethod,
  } = req.body;

  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    throw createError(404, 'Appointment not found');
  }

  // Check permissions
  if (req.user.role === 'patient') {
    throw createError(403, 'Patients cannot update appointments');
  }

  if (
    req.user.role === 'doctor' &&
    appointment.doctor.toString() !== req.user._id.toString()
  ) {
    throw createError(403, 'Not authorized to update this appointment');
  }

  // Check for time conflicts if date/time changed
  if (appointmentDate || appointmentTime) {
    const conflict = await Appointment.checkTimeConflict(
      appointment.doctor,
      appointmentDate || appointment.appointmentDate,
      appointmentTime || appointment.appointmentTime,
      appointment.duration,
      appointment._id
    );

    if (conflict) {
      throw createError(400, 'Doctor already has an appointment at this time');
    }

    appointment.appointmentDate = appointmentDate || appointment.appointmentDate;
    appointment.appointmentTime = appointmentTime || appointment.appointmentTime;
  }

  // Update fields
  if (status) appointment.status = status;
  if (reason) appointment.reason = reason;
  if (doctorNotes) appointment.doctorNotes = doctorNotes;
  if (diagnosis) appointment.diagnosis = diagnosis;
  if (treatment) appointment.treatment = treatment;
  if (followUpRequired !== undefined) appointment.followUpRequired = followUpRequired;
  if (followUpDate) appointment.followUpDate = followUpDate;
  if (followUpNotes) appointment.followUpNotes = followUpNotes;
  if (paymentStatus) appointment.paymentStatus = paymentStatus;
  if (paymentMethod) appointment.paymentMethod = paymentMethod;

  const updatedAppointment = await appointment.save();

  const populatedAppointment = await Appointment.findById(updatedAppointment._id)
    .populate('patient', 'name age gender phone')
    .populate('doctor', 'name email specialization');

  res.status(200).json({
    success: true,
    message: MESSAGES.UPDATED,
    data: populatedAppointment,
  });
});

/**
 * @desc    Cancel appointment
 * @route   DELETE /api/appointments/:id
 * @access  Private
 */
export const cancelAppointment = asyncHandler(async (req, res) => {
  const { cancellationReason } = req.body;

  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    throw createError(404, 'Appointment not found');
  }

  // Check if already completed or cancelled
  if (
    appointment.status === APPOINTMENT_STATUS.COMPLETED ||
    appointment.status === APPOINTMENT_STATUS.CANCELLED
  ) {
    throw createError(400, 'Cannot cancel this appointment');
  }

  // Check if can be cancelled (more than 2 hours before)
  if (!appointment.canBeCancelled() && req.user.role !== 'admin') {
    throw createError(400, 'Cannot cancel appointment less than 2 hours before scheduled time');
  }

  appointment.status = APPOINTMENT_STATUS.CANCELLED;
  appointment.cancelledBy = req.user._id;
  appointment.cancellationReason = cancellationReason || 'No reason provided';
  appointment.cancelledAt = new Date();

  await appointment.save();

  res.status(200).json({
    success: true,
    message: 'Appointment cancelled successfully',
    data: appointment,
  });
});

/**
 * @desc    Complete appointment
 * @route   POST /api/appointments/:id/complete
 * @access  Private (Doctor only)
 */
export const completeAppointment = asyncHandler(async (req, res) => {
  const { doctorNotes, diagnosis, treatment, followUpRequired, followUpDate } = req.body;

  const appointment = await Appointment.findById(req.params.id);

  if (!appointment) {
    throw createError(404, 'Appointment not found');
  }

  // Only doctor can complete
  if (
    req.user.role !== 'doctor' ||
    appointment.doctor.toString() !== req.user._id.toString()
  ) {
    throw createError(403, 'Only the assigned doctor can complete this appointment');
  }

  appointment.status = APPOINTMENT_STATUS.COMPLETED;
  if (doctorNotes) appointment.doctorNotes = doctorNotes;
  if (diagnosis) appointment.diagnosis = diagnosis;
  if (treatment) appointment.treatment = treatment;
  if (followUpRequired !== undefined) appointment.followUpRequired = followUpRequired;
  if (followUpDate) appointment.followUpDate = followUpDate;

  await appointment.save();

  res.status(200).json({
    success: true,
    message: 'Appointment completed successfully',
    data: appointment,
  });
});

/**
 * @desc    Get doctor's schedule
 * @route   GET /api/appointments/schedule/:doctorId
 * @access  Private
 */
export const getDoctorSchedule = asyncHandler(async (req, res) => {
  const { doctorId } = req.params;
  const { date } = req.query;

  if (!date) {
    throw createError(400, 'Date is required');
  }

  const startDate = new Date(date);
  startDate.setHours(0, 0, 0, 0);
  const endDate = new Date(date);
  endDate.setHours(23, 59, 59, 999);

  const appointments = await Appointment.find({
    doctor: doctorId,
    appointmentDate: {
      $gte: startDate,
      $lte: endDate,
    },
    status: { $nin: [APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.NO_SHOW] },
  })
    .populate('patient', 'name age gender phone')
    .sort('appointmentTime');

  res.status(200).json({
    success: true,
    data: {
      date,
      doctorId,
      appointments,
      totalAppointments: appointments.length,
    },
  });
});

/**
 * @desc    Get appointment statistics
 * @route   GET /api/appointments/stats
 * @access  Private
 */
export const getAppointmentStats = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo } = req.query;

  const query = {};
  if (req.user.role === 'doctor') {
    query.doctor = req.user._id;
  }

  if (dateFrom || dateTo) {
    query.appointmentDate = {};
    if (dateFrom) query.appointmentDate.$gte = new Date(dateFrom);
    if (dateTo) query.appointmentDate.$lte = new Date(dateTo);
  }

  const totalAppointments = await Appointment.countDocuments(query);

  const statusDistribution = await Appointment.aggregate([
    { $match: query },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const typeDistribution = await Appointment.aggregate([
    { $match: query },
    { $group: { _id: '$appointmentType', count: { $sum: 1 } } },
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayAppointments = await Appointment.countDocuments({
    ...query,
    appointmentDate: { $gte: today, $lt: tomorrow },
  });

  const pendingAppointments = await Appointment.countDocuments({
    ...query,
    status: APPOINTMENT_STATUS.PENDING,
  });

  res.status(200).json({
    success: true,
    data: {
      totalAppointments,
      statusDistribution,
      typeDistribution,
      todayAppointments,
      pendingAppointments,
    },
  });
});

export default {
  createAppointment,
  getAppointments,
  getAppointment,
  updateAppointment,
  cancelAppointment,
  completeAppointment,
  getDoctorSchedule,
  getAppointmentStats,
};
