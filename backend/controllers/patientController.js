import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import DiagnosisLog from '../models/DiagnosisLog.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { MESSAGES, PAGINATION, APPOINTMENT_STATUS } from '../utils/constants.js';

/**
 * @desc    Create a new patient
 * @route   POST /api/patients
 * @access  Private (Admin, Doctor, Receptionist)
 */
export const createPatient = asyncHandler(async (req, res) => {
  const {
    name,
    age,
    gender,
    phone,
    email,
    dateOfBirth,
    bloodGroup,
    address,
    emergencyContact,
    medicalHistory,
    allergies,
    chronicConditions,
    assignedDoctor,
    notes,
  } = req.body;

  // Check if patient with same phone/email exists
  const existingPatient = await Patient.findOne({
    $or: [{ phone }, ...(email ? [{ email }] : [])],
  });

  if (existingPatient) {
    throw createError(400, 'Patient with this phone number or email already exists');
  }

  const patient = await Patient.create({
    name,
    age,
    gender,
    phone,
    email,
    dateOfBirth,
    bloodGroup,
    address,
    emergencyContact,
    medicalHistory: medicalHistory || [],
    allergies: allergies || [],
    chronicConditions: chronicConditions || [],
    createdBy: req.user._id,
    assignedDoctor,
    notes,
  });

  res.status(201).json({
    success: true,
    message: MESSAGES.CREATED,
    data: patient,
  });
});

/**
 * @desc    Get all patients
 * @route   GET /api/patients
 * @access  Private (Admin, Doctor, Receptionist)
 */
export const getPatients = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = PAGINATION.DEFAULT_LIMIT,
    sort = 'createdAt',
    order = 'desc',
    search,
    gender,
    assignedDoctor,
    bloodGroup,
    hasChronicCondition,
  } = req.query;

  // Build query
  const query = { isActive: true };

  // Search by name, phone, or email
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  if (gender) query.gender = gender;
  if (assignedDoctor) query.assignedDoctor = assignedDoctor;
  if (bloodGroup) query.bloodGroup = bloodGroup;
  if (hasChronicCondition === 'true') {
    query.chronicConditions = { $exists: true, $ne: [] };
  }

  // Non-admin users can only see their assigned patients or created patients
  if (req.user.role !== 'admin') {
    query.$or = [{ createdBy: req.user._id }, { assignedDoctor: req.user._id }];
  }

  // Pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);

  // Sort
  const sortOptions = { [sort]: order === 'asc' ? 1 : -1 };

  const patients = await Patient.find(query)
    .populate('assignedDoctor', 'name email specialization')
    .populate('createdBy', 'name email role')
    .sort(sortOptions)
    .limit(parseInt(limit))
    .skip(skip);

  const total = await Patient.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      patients,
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
 * @desc    Get single patient
 * @route   GET /api/patients/:id
 * @access  Private
 */
export const getPatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id)
    .populate('assignedDoctor', 'name email specialization phone')
    .populate('createdBy', 'name email role');

  if (!patient) {
    throw createError(404, 'Patient not found');
  }

  // Check access permissions
  if (
    req.user.role !== 'admin' &&
    patient.createdBy.toString() !== req.user._id.toString() &&
    patient.assignedDoctor?._id?.toString() !== req.user._id.toString()
  ) {
    throw createError(403, 'Not authorized to view this patient');
  }

  res.status(200).json({
    success: true,
    data: patient,
  });
});

/**
 * @desc    Update patient
 * @route   PUT /api/patients/:id
 * @access  Private (Admin, Doctor, Receptionist)
 */
export const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);

  if (!patient) {
    throw createError(404, 'Patient not found');
  }

  // Check access permissions
  if (
    req.user.role !== 'admin' &&
    patient.createdBy.toString() !== req.user._id.toString() &&
    patient.assignedDoctor?._id?.toString() !== req.user._id.toString()
  ) {
    throw createError(403, 'Not authorized to update this patient');
  }

  // Update allowed fields
  const allowedFields = [
    'name',
    'age',
    'gender',
    'phone',
    'email',
    'dateOfBirth',
    'bloodGroup',
    'address',
    'emergencyContact',
    'medicalHistory',
    'allergies',
    'chronicConditions',
    'currentMedications',
    'insurance',
    'assignedDoctor',
    'notes',
    'photo',
  ];

  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      patient[field] = req.body[field];
    }
  });

  const updatedPatient = await patient.save();

  res.status(200).json({
    success: true,
    message: MESSAGES.UPDATED,
    data: updatedPatient,
  });
});

/**
 * @desc    Delete patient (soft delete)
 * @route   DELETE /api/patients/:id
 * @access  Private (Admin, Doctor)
 */
export const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);

  if (!patient) {
    throw createError(404, 'Patient not found');
  }

  // Check access permissions
  if (
    req.user.role !== 'admin' &&
    patient.createdBy.toString() !== req.user._id.toString()
  ) {
    throw createError(403, 'Not authorized to delete this patient');
  }

  // Soft delete
  patient.isActive = false;
  patient.isArchived = true;
  await patient.save();

  res.status(200).json({
    success: true,
    message: MESSAGES.DELETED,
  });
});

/**
 * @desc    Get patient medical history
 * @route   GET /api/patients/:id/medical-history
 * @access  Private
 */
export const getMedicalHistory = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id)
    .select('medicalHistory allergies chronicConditions currentMedications');

  if (!patient) {
    throw createError(404, 'Patient not found');
  }

  res.status(200).json({
    success: true,
    data: {
      medicalHistory: patient.medicalHistory,
      allergies: patient.allergies,
      chronicConditions: patient.chronicConditions,
      currentMedications: patient.currentMedications,
    },
  });
});

/**
 * @desc    Add medical history entry
 * @route   POST /api/patients/:id/medical-history
 * @access  Private (Admin, Doctor)
 */
export const addMedicalHistory = asyncHandler(async (req, res) => {
  const { condition, diagnosedDate, status, notes } = req.body;

  const patient = await Patient.findById(req.params.id);

  if (!patient) {
    throw createError(404, 'Patient not found');
  }

  patient.medicalHistory.push({
    condition,
    diagnosedDate: diagnosedDate || new Date(),
    status: status || 'active',
    notes,
  });

  await patient.save();

  res.status(201).json({
    success: true,
    message: 'Medical history added',
    data: patient.medicalHistory,
  });
});

/**
 * @desc    Get patient statistics
 * @route   GET /api/patients/stats
 * @access  Private (Admin, Doctor)
 */
export const getPatientStats = asyncHandler(async (req, res) => {
  const totalPatients = await Patient.countDocuments({ isActive: true });

  const genderDistribution = await Patient.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$gender', count: { $sum: 1 } } },
  ]);

  const bloodGroupDistribution = await Patient.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$bloodGroup', count: { $sum: 1 } } },
  ]);

  const ageGroups = await Patient.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: {
          $switch: {
            branches: [
              { case: { $lt: ['$age', 18] }, then: '0-17' },
              { case: { $lt: ['$age', 30] }, then: '18-29' },
              { case: { $lt: ['$age', 45] }, then: '30-44' },
              { case: { $lt: ['$age', 60] }, then: '45-59' },
            ],
            default: '60+',
          },
        },
        count: { $sum: 1 },
      },
    },
  ]);

  const newPatientsThisMonth = await Patient.countDocuments({
    isActive: true,
    createdAt: {
      $gte: new Date(new Date().setDate(1)), // First day of current month
    },
  });

  res.status(200).json({
    success: true,
    data: {
      totalPatients,
      genderDistribution,
      bloodGroupDistribution,
      ageGroups,
      newPatientsThisMonth,
    },
  });
});

export default {
  createPatient,
  getPatients,
  getPatient,
  updatePatient,
  deletePatient,
  getMedicalHistory,
  addMedicalHistory,
  getPatientStats,
  getMedicalHistoryTimeline,
};

/**
 * @desc    Get patient complete medical history timeline
 * @route   GET /api/patients/:id/timeline
 * @access  Private
 */
export const getMedicalHistoryTimeline = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { limit = 50 } = req.query;

  const patient = await Patient.findById(id);

  if (!patient) {
    throw createError(404, 'Patient not found');
  }

  // Check access permissions
  if (
    req.user.role !== 'admin' &&
    patient.createdBy.toString() !== req.user._id.toString() &&
    patient.assignedDoctor?._id?.toString() !== req.user._id.toString()
  ) {
    throw createError(403, 'Not authorized to view this patient');
  }

  // Get all related records in parallel
  const [appointments, prescriptions, diagnosisLogs] = await Promise.all([
    Appointment.find({ patient: id })
      .populate('doctor', 'name specialization')
      .sort('-appointmentDate')
      .limit(parseInt(limit)),
    Prescription.find({ patient: id })
      .populate('doctor', 'name specialization')
      .sort('-prescriptionDate')
      .limit(parseInt(limit)),
    DiagnosisLog.find({ patient: id })
      .populate('doctor', 'name specialization')
      .sort('-createdAt')
      .limit(parseInt(limit)),
  ]);

  // Combine and sort all events by date
  const timeline = [
    ...appointments.map((apt) => ({
      _id: apt._id,
      type: 'appointment',
      date: apt.appointmentDate,
      time: apt.appointmentTime,
      title: `${apt.appointmentType} Appointment`,
      description: apt.reason,
      status: apt.status,
      doctor: apt.doctor,
      diagnosis: apt.diagnosis,
      treatment: apt.treatment,
      followUp: apt.followUpRequired ? { date: apt.followUpDate, notes: apt.followUpNotes } : null,
      metadata: apt,
    })),
    ...prescriptions.map((rx) => ({
      _id: rx._id,
      type: 'prescription',
      date: rx.prescriptionDate,
      title: 'Prescription',
      description: `${rx.medicines?.length || 0} medicines prescribed`,
      status: rx.status,
      doctor: rx.doctor,
      medicines: rx.medicines,
      instructions: rx.generalInstructions,
      followUp: rx.followUpRequired ? { date: rx.followUpDate, reason: rx.followUpReason } : null,
      metadata: rx,
    })),
    ...diagnosisLogs.map((diag) => ({
      _id: diag._id,
      type: 'diagnosis',
      date: diag.createdAt,
      title: 'AI Diagnosis',
      description: `${diag.symptoms?.length || 0} symptoms analyzed`,
      riskLevel: diag.riskLevel,
      doctor: diag.doctor,
      symptoms: diag.symptoms,
      aiResponse: diag.aiParsedData,
      flags: diag.flags,
      metadata: diag,
    })),
  ];

  // Sort by date descending (most recent first)
  timeline.sort((a, b) => new Date(b.date) - new Date(a.date));

  // Get summary statistics
  const stats = {
    totalAppointments: appointments.length,
    completedAppointments: appointments.filter((a) => a.status === APPOINTMENT_STATUS.COMPLETED).length,
    totalPrescriptions: prescriptions.length,
    activePrescriptions: prescriptions.filter((p) => p.status === 'active').length,
    totalDiagnoses: diagnosisLogs.length,
    highRiskDiagnoses: diagnosisLogs.filter((d) => d.flags?.isHighRisk).length,
  };

  res.status(200).json({
    success: true,
    data: {
      patient: {
        id: patient._id,
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        bloodGroup: patient.bloodGroup,
      },
      timeline: timeline.slice(0, parseInt(limit)),
      stats,
      hasMore: timeline.length > parseInt(limit),
    },
  });
});
