import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Appointment from '../models/Appointment.js';
import Prescription from '../models/Prescription.js';
import DiagnosisLog from '../models/DiagnosisLog.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { MESSAGES, APPOINTMENT_STATUS } from '../utils/constants.js';

/**
 * @desc    Get dashboard analytics
 * @route   GET /api/analytics/dashboard
 * @access  Private
 */
export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const { period = '30' } = req.query; // Days
  const days = parseInt(period);

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - days);

  // Base query for date range
  const dateQuery = {
    createdAt: { $gte: dateFrom },
  };

  // Role-based filtering
  const roleFilter = {};
  if (req.user.role === 'doctor') {
    roleFilter.doctor = req.user._id;
  }

  // === PATIENT STATISTICS ===
  const totalPatients = await Patient.countDocuments({ isActive: true, ...roleFilter });
  const newPatients = await Patient.countDocuments({
    isActive: true,
    createdAt: { $gte: dateFrom },
    ...roleFilter,
  });

  // === APPOINTMENT STATISTICS ===
  const appointmentQuery = { ...dateQuery, ...roleFilter };
  const totalAppointments = await Appointment.countDocuments(appointmentQuery);

  const appointmentStatusCounts = await Appointment.aggregate([
    { $match: appointmentQuery },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayAppointments = await Appointment.countDocuments({
    doctor: req.user.role === 'doctor' ? req.user._id : { $exists: true },
    appointmentDate: { $gte: today, $lt: tomorrow },
    status: { $nin: [APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.NO_SHOW] },
  });

  const pendingAppointments = await Appointment.countDocuments({
    ...appointmentQuery,
    status: APPOINTMENT_STATUS.PENDING,
  });

  // === PRESCRIPTION STATISTICS ===
  const prescriptionQuery = { ...dateQuery, ...roleFilter };
  const totalPrescriptions = await Prescription.countDocuments(prescriptionQuery);

  // === REVENUE (Simulated) ===
  const revenueData = await Appointment.aggregate([
    {
      $match: {
        ...appointmentQuery,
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

  const totalRevenue = revenueData[0]?.total || 0;

  // === DIAGNOSIS STATISTICS ===
  const diagnosisQuery = { ...dateQuery, ...roleFilter };
  const totalDiagnoses = await DiagnosisLog.countDocuments(diagnosisQuery);

  const highRiskDiagnoses = await DiagnosisLog.countDocuments({
    ...diagnosisQuery,
    riskLevel: { $in: ['high', 'critical'] },
  });

  // === DOCTOR-SPECIFIC STATS ===
  let doctorStats = null;
  if (req.user.role === 'doctor') {
    const completedAppointments = await Appointment.countDocuments({
      ...appointmentQuery,
      doctor: req.user._id,
      status: APPOINTMENT_STATUS.COMPLETED,
    });

    const avgPatientsPerDay = days > 0 ? (completedAppointments / days).toFixed(2) : 0;

    doctorStats = {
      completedAppointments,
      avgPatientsPerDay,
      totalPrescriptions,
    };
  }

  // === ADMIN-SPECIFIC STATS ===
  let adminStats = null;
  if (req.user.role === 'admin') {
    const totalDoctors = await User.countDocuments({ role: 'doctor', isActive: true });
    const totalReceptionists = await User.countDocuments({ role: 'receptionist', isActive: true });
    const totalUsers = await User.countDocuments({ isActive: true });

    const subscriptionDistribution = await User.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$subscriptionPlan', count: { $sum: 1 } } },
    ]);

    adminStats = {
      totalDoctors,
      totalReceptionists,
      totalUsers,
      subscriptionDistribution,
    };
  }

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalPatients,
        newPatients,
        totalAppointments,
        totalPrescriptions,
        totalRevenue,
        todayAppointments,
        pendingAppointments,
      },
      appointments: {
        total: totalAppointments,
        byStatus: appointmentStatusCounts.reduce((acc, item) => {
          acc[item._id] = item.count;
          return acc;
        }, {}),
      },
      diagnoses: {
        total: totalDiagnoses,
        highRisk: highRiskDiagnoses,
      },
      doctorStats,
      adminStats,
      period: {
        days,
        from: dateFrom,
        to: new Date(),
      },
    },
  });
});

/**
 * @desc    Get trend data for charts
 * @route   GET /api/analytics/trends
 * @access  Private
 */
export const getTrends = asyncHandler(async (req, res) => {
  const { type = 'appointments', period = '30' } = req.query;
  const days = parseInt(period);

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - days);

  const roleFilter = {};
  if (req.user.role === 'doctor') {
    roleFilter.doctor = req.user._id;
  }

  let trends = [];

  switch (type) {
    case 'appointments':
      trends = await Appointment.aggregate([
        {
          $match: {
            appointmentDate: { $gte: dateFrom },
            ...roleFilter,
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$appointmentDate' } },
            count: { $sum: 1 },
            completed: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            cancelled: {
              $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
            },
          },
        },
        { $sort: { _id: 1 } },
      ]);
      break;

    case 'patients':
      trends = await Patient.aggregate([
        {
          $match: {
            createdAt: { $gte: dateFrom },
            isActive: true,
            ...roleFilter,
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);
      break;

    case 'prescriptions':
      trends = await Prescription.aggregate([
        {
          $match: {
            prescriptionDate: { $gte: dateFrom },
            ...roleFilter,
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$prescriptionDate' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);
      break;

    case 'revenue':
      trends = await Appointment.aggregate([
        {
          $match: {
            appointmentDate: { $gte: dateFrom },
            status: APPOINTMENT_STATUS.COMPLETED,
            paymentStatus: 'paid',
            ...roleFilter,
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$appointmentDate' } },
            revenue: { $sum: '$consultationFee' },
          },
        },
        { $sort: { _id: 1 } },
      ]);
      break;

    default:
      throw createError(400, 'Invalid trend type. Use: appointments, patients, prescriptions, or revenue');
  }

  res.status(200).json({
    success: true,
    data: {
      type,
      period: { days, from: dateFrom, to: new Date() },
      trends,
    },
  });
});

/**
 * @desc    Get disease/condition statistics
 * @route   GET /api/analytics/diseases
 * @access  Private
 */
export const getDiseaseStats = asyncHandler(async (req, res) => {
  const { period = '90' } = req.query;
  const days = parseInt(period);

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - days);

  const roleFilter = {};
  if (req.user.role === 'doctor') {
    roleFilter.doctor = req.user._id;
  }

  // Get most common diagnoses from appointments
  const commonDiagnoses = await Appointment.aggregate([
    {
      $match: {
        appointmentDate: { $gte: dateFrom },
        diagnosis: { $exists: true, $ne: '' },
        ...roleFilter,
      },
    },
    { $group: { _id: '$diagnosis', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  // Get symptoms from diagnosis logs
  const commonSymptoms = await DiagnosisLog.aggregate([
    {
      $match: {
        createdAt: { $gte: dateFrom },
        ...roleFilter,
      },
    },
    { $unwind: '$symptoms' },
    { $group: { _id: '$symptoms.name', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: 10 },
  ]);

  res.status(200).json({
    success: true,
    data: {
      period: { days, from: dateFrom, to: new Date() },
      commonDiagnoses,
      commonSymptoms,
    },
  });
});

/**
 * @desc    Get patient demographics
 * @route   GET /api/analytics/demographics
 * @access  Private
 */
export const getDemographics = asyncHandler(async (req, res) => {
  const roleFilter = {};
  if (req.user.role === 'doctor') {
    roleFilter.createdBy = req.user._id;
  }

  // Gender distribution
  const genderDistribution = await Patient.aggregate([
    { $match: { isActive: true, ...roleFilter } },
    { $group: { _id: '$gender', count: { $sum: 1 } } },
  ]);

  // Age groups
  const ageGroups = await Patient.aggregate([
    { $match: { isActive: true, ...roleFilter } },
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
    { $sort: { _id: 1 } },
  ]);

  // Blood group distribution
  const bloodGroupDistribution = await Patient.aggregate([
    { $match: { isActive: true, ...roleFilter } },
    { $group: { _id: '$bloodGroup', count: { $sum: 1 } } },
  ]);

  res.status(200).json({
    success: true,
    data: {
      genderDistribution,
      ageGroups,
      bloodGroupDistribution,
    },
  });
});

/**
 * @desc    Get doctor performance metrics
 * @route   GET /api/analytics/doctor-performance
 * @access  Private (Admin only)
 */
export const getDoctorPerformance = asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    throw createError(403, 'Only admins can view doctor performance');
  }

  const { period = '30' } = req.query;
  const days = parseInt(period);

  const dateFrom = new Date();
  dateFrom.setDate(dateFrom.getDate() - days);

  const doctors = await User.find({ role: 'doctor', isActive: true });

  const performance = await Promise.all(
    doctors.map(async (doctor) => {
      const appointments = await Appointment.countDocuments({
        doctor: doctor._id,
        appointmentDate: { $gte: dateFrom },
      });

      const completed = await Appointment.countDocuments({
        doctor: doctor._id,
        appointmentDate: { $gte: dateFrom },
        status: APPOINTMENT_STATUS.COMPLETED,
      });

      const prescriptions = await Prescription.countDocuments({
        doctor: doctor._id,
        prescriptionDate: { $gte: dateFrom },
      });

      const revenue = await Appointment.aggregate([
        {
          $match: {
            doctor: doctor._id,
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
        doctor: {
          id: doctor._id,
          name: doctor.name,
          specialization: doctor.specialization,
        },
        metrics: {
          totalAppointments: appointments,
          completedAppointments: completed,
          completionRate: appointments > 0 ? ((completed / appointments) * 100).toFixed(2) : 0,
          prescriptions,
          revenue: revenue[0]?.total || 0,
        },
      };
    })
  );

  res.status(200).json({
    success: true,
    data: {
      period: { days, from: dateFrom, to: new Date() },
      performance,
    },
  });
});

export default {
  getDashboardAnalytics,
  getTrends,
  getDiseaseStats,
  getDemographics,
  getDoctorPerformance,
};
