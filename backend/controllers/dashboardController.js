import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import DiagnosisLog from '../models/DiagnosisLog.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { MESSAGES, SUBSCRIPTION_PLANS, PLAN_FEATURES, APPOINTMENT_STATUS } from '../utils/constants.js';

/**
 * @desc    Get dashboard data based on user role
 * @route   GET /api/dashboard/:role
 * @access  Private
 */
export const getDashboardData = asyncHandler(async (req, res) => {
  const { role } = req.params;
  const userId = req.user._id;

  let dashboardData = {};

  switch (role) {
    case 'admin':
      dashboardData = await getAdminDashboardData(userId);
      break;
    case 'doctor':
      dashboardData = await getDoctorDashboardData(userId);
      break;
    case 'receptionist':
      dashboardData = await getReceptionistDashboardData(userId);
      break;
    case 'patient':
      dashboardData = await getPatientDashboardData(userId);
      break;
    default:
      throw createError(400, 'Invalid role');
  }

  res.status(200).json({
    success: true,
    data: dashboardData,
  });
});

/**
 * Admin Dashboard Data
 */
const getAdminDashboardData = async (userId) => {
  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 30);

  // Total counts
  const totalDoctors = await User.countDocuments({ role: 'doctor', isActive: true });
  const totalReceptionists = await User.countDocuments({ role: 'receptionist', isActive: true });
  const totalPatients = await Patient.countDocuments({ isActive: true });
  const totalUsers = await User.countDocuments({ isActive: true });

  // Subscription distribution
  const subscriptionDistribution = await User.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$subscriptionPlan', count: { $sum: 1 } } },
  ]);

  // Appointments stats
  const totalAppointments = await Appointment.countDocuments({
    appointmentDate: { $gte: dateFrom },
  });
  const completedAppointments = await Appointment.countDocuments({
    appointmentDate: { $gte: dateFrom },
    status: APPOINTMENT_STATUS.COMPLETED,
  });
  const pendingAppointments = await Appointment.countDocuments({
    appointmentDate: { $gte: dateFrom },
    status: APPOINTMENT_STATUS.PENDING,
  });

  // Revenue (simulated)
  const revenueData = await Appointment.aggregate([
    {
      $match: {
        appointmentDate: { $gte: dateFrom },
        status: APPOINTMENT_STATUS.COMPLETED,
        paymentStatus: 'paid',
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$consultationFee' },
      },
    },
  ]);

  // Recent doctors
  const recentDoctors = await User.find({ role: 'doctor', isActive: true })
    .select('name email specialization createdAt')
    .sort('-createdAt')
    .limit(5);

  // System usage
  const totalPrescriptions = await Prescription.countDocuments({
    prescriptionDate: { $gte: dateFrom },
  });
  const totalDiagnoses = await DiagnosisLog.countDocuments({
    createdAt: { $gte: dateFrom },
  });

  // Monthly trend (last 6 months)
  const monthlyTrend = await Appointment.aggregate([
    {
      $match: {
        appointmentDate: {
          $gte: new Date(new Date().setMonth(new Date().getMonth() - 6)),
        },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$appointmentDate' } },
        appointments: { $sum: 1 },
        revenue: { $sum: '$consultationFee' },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return {
    overview: {
      totalDoctors,
      totalReceptionists,
      totalPatients,
      totalUsers,
      totalAppointments,
      completedAppointments,
      pendingAppointments,
      totalRevenue: revenueData[0]?.total || 0,
    },
    subscriptions: {
      distribution: subscriptionDistribution.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      features: PLAN_FEATURES,
    },
    recentDoctors,
    usage: {
      totalPrescriptions,
      totalDiagnoses,
      aiUsage: totalDiagnoses,
    },
    trends: {
      monthly: monthlyTrend,
    },
    quickStats: {
      growthRate: ((totalPatients - 50) / 50 * 100).toFixed(1), // Simulated
      occupancyRate: ((completedAppointments / (totalAppointments || 1)) * 100).toFixed(1),
      avgRevenue: (revenueData[0]?.total || 0) / (completedAppointments || 1),
    },
  };
};

/**
 * Doctor Dashboard Data
 */
const getDoctorDashboardData = async (userId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - 30);

  // Today's appointments
  const todayAppointments = await Appointment.find({
    doctor: userId,
    appointmentDate: { $gte: today, $lt: tomorrow },
    status: { $nin: [APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.NO_SHOW] },
  })
    .populate('patient', 'name age gender phone')
    .sort('appointmentTime');

  // Upcoming appointments count
  const upcomingAppointments = await Appointment.countDocuments({
    doctor: userId,
    appointmentDate: { $gte: tomorrow },
    status: APPOINTMENT_STATUS.CONFIRMED,
  });

  // Pending appointments
  const pendingAppointments = await Appointment.countDocuments({
    doctor: userId,
    status: APPOINTMENT_STATUS.PENDING,
  });

  // Stats (last 30 days)
  const totalAppointments = await Appointment.countDocuments({
    doctor: userId,
    appointmentDate: { $gte: dateFrom },
  });
  const completedAppointments = await Appointment.countDocuments({
    doctor: userId,
    appointmentDate: { $gte: dateFrom },
    status: APPOINTMENT_STATUS.COMPLETED,
  });

  const totalPrescriptions = await Prescription.countDocuments({
    doctor: userId,
    prescriptionDate: { $gte: dateFrom },
  });

  const totalDiagnoses = await DiagnosisLog.countDocuments({
    doctor: userId,
    createdAt: { $gte: dateFrom },
  });

  // High risk diagnoses requiring attention
  const highRiskDiagnoses = await DiagnosisLog.find({
    doctor: userId,
    'flags.isHighRisk': true,
    'doctorReview.reviewed': false,
  })
    .populate('patient', 'name')
    .sort('-createdAt')
    .limit(5);

  // Recent patients
  const recentPatients = await Patient.find({
    assignedDoctor: userId,
    isActive: true,
  })
    .select('name age gender phone')
    .sort('-createdAt')
    .limit(5);

  // Weekly trend
  const weeklyTrend = await Appointment.aggregate([
    {
      $match: {
        doctor: userId,
        appointmentDate: { $gte: dateFrom },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m-%d', date: '$appointmentDate' } },
        count: { $sum: 1 },
        completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  // Revenue (simulated)
  const revenueData = await Appointment.aggregate([
    {
      $match: {
        doctor: userId,
        appointmentDate: { $gte: dateFrom },
        status: APPOINTMENT_STATUS.COMPLETED,
        paymentStatus: 'paid',
      },
    },
    {
      $group: {
        _id: null,
        total: { $sum: '$consultationFee' },
      },
    },
  ]);

  return {
    today: {
      appointments: todayAppointments,
      count: todayAppointments.length,
    },
    overview: {
      totalAppointments,
      completedAppointments,
      pendingAppointments,
      upcomingAppointments,
      totalPrescriptions,
      totalDiagnoses,
      totalRevenue: revenueData[0]?.total || 0,
    },
    highRiskDiagnoses,
    recentPatients,
    trends: {
      weekly: weeklyTrend,
    },
    quickStats: {
      completionRate: ((completedAppointments / (totalAppointments || 1)) * 100).toFixed(1),
      avgPatientsPerDay: (totalAppointments / 30).toFixed(1),
      prescriptionRate: (totalPrescriptions / (totalAppointments || 1)).toFixed(2),
    },
  };
};

/**
 * Receptionist Dashboard Data
 */
const getReceptionistDashboardData = async (userId) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Today's appointments
  const todayAppointments = await Appointment.find({
    appointmentDate: { $gte: today, $lt: tomorrow },
    status: { $nin: [APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.NO_SHOW] },
  })
    .populate('patient', 'name age phone')
    .populate('doctor', 'name specialization')
    .sort('appointmentTime');

  // Pending appointments to confirm
  const pendingAppointments = await Appointment.countDocuments({
    status: APPOINTMENT_STATUS.PENDING,
  });

  // Stats
  const totalPatients = await Patient.countDocuments({ isActive: true });
  const totalDoctors = await User.countDocuments({ role: 'doctor', isActive: true });

  const appointmentsThisWeek = await Appointment.countDocuments({
    appointmentDate: {
      $gte: new Date(new Date().setDate(new Date().getDate() - 7)),
    },
  });

  const appointmentsThisMonth = await Appointment.countDocuments({
    appointmentDate: {
      $gte: new Date(new Date().setDate(new Date().getDate() - 30)),
    },
  });

  // Recent patients
  const recentPatients = await Patient.find({ isActive: true })
    .select('name age phone createdAt')
    .sort('-createdAt')
    .limit(5);

  // Doctor availability
  const doctors = await User.find({ role: 'doctor', isActive: true })
    .select('name specialization')
    .limit(10);

  return {
    today: {
      appointments: todayAppointments,
      count: todayAppointments.length,
    },
    overview: {
      totalPatients,
      totalDoctors,
      pendingAppointments,
      appointmentsThisWeek,
      appointmentsThisMonth,
    },
    recentPatients,
    doctors,
    quickStats: {
      avgAppointmentsPerDay: (appointmentsThisWeek / 7).toFixed(1),
      patientGrowth: ((totalPatients - 100) / 100 * 100).toFixed(1), // Simulated
    },
  };
};

/**
 * Patient Dashboard Data
 */
const getPatientDashboardData = async (userId) => {
  // Find patient record for this user
  const patientRecord = await Patient.findOne({
    $or: [
      { userAccount: userId },
      { email: req.user.email },
      { phone: req.user.phone },
    ],
    isActive: true,
  });

  if (!patientRecord) {
    return {
      hasProfile: false,
      message: 'No patient profile found. Please register at the reception.',
    };
  }

  const patientId = patientRecord._id;

  // Upcoming appointments
  const upcomingAppointments = await Appointment.find({
    patient: patientId,
    appointmentDate: { $gte: new Date() },
    status: { $in: [APPOINTMENT_STATUS.PENDING, APPOINTMENT_STATUS.CONFIRMED] },
  })
    .populate('doctor', 'name specialization')
    .sort('appointmentDate')
    .limit(5);

  // Recent prescriptions
  const recentPrescriptions = await Prescription.find({
    patient: patientId,
    status: 'active',
  })
    .populate('doctor', 'name specialization')
    .sort('-prescriptionDate')
    .limit(5);

  // Appointment history
  const totalAppointments = await Appointment.countDocuments({
    patient: patientId,
  });
  const completedAppointments = await Appointment.countDocuments({
    patient: patientId,
    status: APPOINTMENT_STATUS.COMPLETED,
  });

  // Total prescriptions
  const totalPrescriptions = await Prescription.countDocuments({
    patient: patientId,
  });

  // Medical summary
  const medicalSummary = {
    conditions: patientRecord.medicalHistory?.length || 0,
    allergies: patientRecord.allergies?.length || 0,
    chronicConditions: patientRecord.chronicConditions?.length || 0,
    currentMedications: patientRecord.currentMedications?.length || 0,
  };

  // Recent visits
  const recentVisits = await Appointment.find({
    patient: patientId,
    status: APPOINTMENT_STATUS.COMPLETED,
  })
    .populate('doctor', 'name specialization')
    .sort('-appointmentDate')
    .limit(5);

  return {
    hasProfile: true,
    patient: {
      name: patientRecord.name,
      age: patientRecord.age,
      gender: patientRecord.gender,
      bloodGroup: patientRecord.bloodGroup,
    },
    upcoming: {
      appointments: upcomingAppointments,
      count: upcomingAppointments.length,
    },
    prescriptions: {
      active: recentPrescriptions,
      total: totalPrescriptions,
    },
    history: {
      totalAppointments,
      completedAppointments,
      recentVisits,
    },
    medicalSummary,
  };
};

/**
 * @desc    Update user subscription (Admin only)
 * @route   PUT /api/dashboard/users/:id/subscription
 * @access  Private (Admin only)
 */
export const updateSubscription = asyncHandler(async (req, res) => {
  const { plan } = req.body;
  const { id } = req.params;

  if (!Object.values(SUBSCRIPTION_PLANS).includes(plan)) {
    throw createError(400, 'Invalid subscription plan');
  }

  const user = await User.findById(id);

  if (!user) {
    throw createError(404, 'User not found');
  }

  user.subscriptionPlan = plan;
  user.isSubscriptionActive = true;
  user.subscriptionExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Subscription updated successfully',
    data: {
      plan: user.subscriptionPlan,
      expiryDate: user.subscriptionExpiry,
      features: PLAN_FEATURES[user.subscriptionPlan],
    },
  });
});

/**
 * @desc    Get all users for management (Admin only)
 * @route   GET /api/dashboard/users
 * @access  Private (Admin only)
 */
export const getAllUsersForManagement = asyncHandler(async (req, res) => {
  const { role, page = 1, limit = 10, search } = req.query;

  const query = { isActive: true };
  if (role) query.role = role;
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const users = await User.find(query)
    .select('-password')
    .sort('-createdAt')
    .limit(parseInt(limit))
    .skip(skip);

  const total = await User.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      users,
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
 * @desc    Delete user (Admin only)
 * @route   DELETE /api/dashboard/users/:id
 * @access  Private (Admin only)
 */
export const deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (id === req.user._id.toString()) {
    throw createError(400, 'You cannot delete your own account');
  }

  const user = await User.findById(id);

  if (!user) {
    throw createError(404, 'User not found');
  }

  // Soft delete
  user.isActive = false;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'User deactivated successfully',
  });
});

export default {
  getDashboardData,
  updateSubscription,
  getAllUsersForManagement,
  deleteUser,
};
