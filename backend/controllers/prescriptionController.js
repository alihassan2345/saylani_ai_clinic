import Prescription from '../models/Prescription.js';
import Appointment from '../models/Appointment.js';
import Patient from '../models/Patient.js';
import User from '../models/User.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { MESSAGES, PRESCRIPTION_STATUS, PAGINATION } from '../utils/constants.js';
import { generateAndUploadPrescription } from '../services/pdfGenerator.js';

/**
 * @desc    Create a new prescription
 * @route   POST /api/prescriptions
 * @access  Private (Doctor only)
 */
export const createPrescription = asyncHandler(async (req, res) => {
  const {
    patient: patientId,
    appointment: appointmentId,
    medicines,
    generalInstructions,
    lifestyleRecommendations,
    dietaryAdvice,
    warnings,
    testsRecommended,
    followUpRequired,
    followUpDate,
    followUpReason,
  } = req.body;

  // Verify patient exists
  const patient = await Patient.findById(patientId);
  if (!patient) {
    throw createError(404, 'Patient not found');
  }

  // Verify appointment if provided
  if (appointmentId) {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      throw createError(404, 'Appointment not found');
    }
  }

  // Create prescription
  const prescription = await Prescription.create({
    patient: patientId,
    doctor: req.user._id,
    appointment: appointmentId,
    medicines,
    generalInstructions,
    lifestyleRecommendations: lifestyleRecommendations || [],
    dietaryAdvice,
    warnings: warnings || [],
    testsRecommended: testsRecommended || [],
    followUpRequired: followUpRequired || false,
    followUpDate,
    followUpReason,
  });

  // Generate PDF and upload to Cloudinary
  try {
    const doctor = await User.findById(req.user._id);
    const pdfResult = await generateAndUploadPrescription(prescription, patient, doctor);

    // Save PDF URL to prescription
    prescription.attachments.push({
      url: pdfResult.url,
      filename: `${prescription.prescriptionNumber}.pdf`,
      fileType: 'application/pdf',
      size: pdfResult.size,
    });
    await prescription.save();
  } catch (error) {
    console.error('Error generating prescription PDF:', error);
    // Continue even if PDF generation fails
  }

  const populatedPrescription = await Prescription.findById(prescription._id)
    .populate('patient', 'name age gender')
    .populate('doctor', 'name email specialization');

  res.status(201).json({
    success: true,
    message: MESSAGES.CREATED,
    data: populatedPrescription,
  });
});

/**
 * @desc    Get all prescriptions
 * @route   GET /api/prescriptions
 * @access  Private
 */
export const getPrescriptions = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = PAGINATION.DEFAULT_LIMIT,
    sort = 'prescriptionDate',
    order = 'desc',
    patient,
    status,
    dateFrom,
    dateTo,
  } = req.query;

  // Build query
  const query = {};

  // Role-based filtering
  if (req.user.role === 'patient') {
    // Find patient record for this user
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
      return res.status(200).json({
        success: true,
        data: {
          prescriptions: [],
          pagination: { page: 1, limit: parseInt(limit), total: 0, pages: 0 },
        },
      });
    }
  } else if (req.user.role === 'doctor') {
    query.doctor = req.user._id;
  }
  // Admin and receptionist can see all

  // Apply filters
  if (patient) query.patient = patient;
  if (status) query.status = status;

  if (dateFrom || dateTo) {
    query.prescriptionDate = {};
    if (dateFrom) query.prescriptionDate.$gte = new Date(dateFrom);
    if (dateTo) query.prescriptionDate.$lte = new Date(dateTo);
  }

  // Pagination
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const sortOptions = { [sort]: order === 'asc' ? 1 : -1 };

  const prescriptions = await Prescription.find(query)
    .populate('patient', 'name age gender phone')
    .populate('doctor', 'name email specialization')
    .populate('appointment', 'appointmentDate appointmentType')
    .sort(sortOptions)
    .limit(parseInt(limit))
    .skip(skip);

  const total = await Prescription.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      prescriptions,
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
 * @desc    Get single prescription
 * @route   GET /api/prescriptions/:id
 * @access  Private
 */
export const getPrescription = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id)
    .populate('patient', 'name age gender phone email address')
    .populate('doctor', 'name email specialization phone')
    .populate('appointment', 'appointmentDate diagnosis');

  if (!prescription) {
    throw createError(404, 'Prescription not found');
  }

  // Check access permissions
  if (req.user.role === 'patient') {
    const patientRecord = await Patient.findOne({
      $or: [
        { phone: req.user.phone },
        { email: req.user.email },
        { userAccount: req.user._id },
      ],
    });

    if (!patientRecord || prescription.patient._id.toString() !== patientRecord._id.toString()) {
      throw createError(403, 'Not authorized to view this prescription');
    }

    // Mark as viewed
    await prescription.markAsViewed();
  }

  res.status(200).json({
    success: true,
    data: prescription,
  });
});

/**
 * @desc    Update prescription
 * @route   PUT /api/prescriptions/:id
 * @access  Private (Doctor only)
 */
export const updatePrescription = asyncHandler(async (req, res) => {
  const {
    status,
    generalInstructions,
    lifestyleRecommendations,
    dietaryAdvice,
    warnings,
    testsRecommended,
    followUpRequired,
    followUpDate,
  } = req.body;

  const prescription = await Prescription.findById(req.params.id);

  if (!prescription) {
    throw createError(404, 'Prescription not found');
  }

  // Only doctor who created can update
  if (
    req.user.role !== 'doctor' ||
    prescription.doctor.toString() !== req.user._id.toString()
  ) {
    throw createError(403, 'Not authorized to update this prescription');
  }

  // Update fields
  if (status) prescription.status = status;
  if (generalInstructions) prescription.generalInstructions = generalInstructions;
  if (lifestyleRecommendations) prescription.lifestyleRecommendations = lifestyleRecommendations;
  if (dietaryAdvice) prescription.dietaryAdvice = dietaryAdvice;
  if (warnings) prescription.warnings = warnings;
  if (testsRecommended) prescription.testsRecommended = testsRecommended;
  if (followUpRequired !== undefined) prescription.followUpRequired = followUpRequired;
  if (followUpDate) prescription.followUpDate = followUpDate;

  const updatedPrescription = await prescription.save();

  res.status(200).json({
    success: true,
    message: MESSAGES.UPDATED,
    data: updatedPrescription,
  });
});

/**
 * @desc    Delete prescription
 * @route   DELETE /api/prescriptions/:id
 * @access  Private (Doctor only)
 */
export const deletePrescription = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id);

  if (!prescription) {
    throw createError(404, 'Prescription not found');
  }

  // Only doctor who created can delete
  if (
    req.user.role !== 'doctor' ||
    prescription.doctor.toString() !== req.user._id.toString()
  ) {
    throw createError(403, 'Not authorized to delete this prescription');
  }

  await prescription.deleteOne();

  res.status(200).json({
    success: true,
    message: MESSAGES.DELETED,
  });
});

/**
 * @desc    Download prescription as PDF
 * @route   GET /api/prescriptions/:id/pdf
 * @access  Private
 */
export const downloadPrescriptionPDF = asyncHandler(async (req, res) => {
  const prescription = await Prescription.findById(req.params.id)
    .populate('patient', 'name age gender phone email bloodGroup')
    .populate('doctor', 'name email specialization licenseNumber');

  if (!prescription) {
    throw createError(404, 'Prescription not found');
  }

  // Check access permissions
  if (req.user.role === 'patient') {
    const patientRecord = await Patient.findOne({
      $or: [
        { phone: req.user.phone },
        { email: req.user.email },
        { userAccount: req.user._id },
      ],
    });

    if (!patientRecord || prescription.patient._id.toString() !== patientRecord._id.toString()) {
      throw createError(403, 'Not authorized to download this prescription');
    }
  }

  // Mark as downloaded
  await prescription.markAsDownloaded();

  // Check if PDF is already generated and stored in Cloudinary
  if (prescription.attachments && prescription.attachments.length > 0) {
    const pdfAttachment = prescription.attachments[0];
    
    // Return Cloudinary URL for redirect
    return res.status(200).json({
      success: true,
      message: 'PDF ready for download',
      data: {
        downloadUrl: pdfAttachment.url,
        filename: pdfAttachment.filename,
        size: pdfAttachment.size,
      },
    });
  }

  // Generate PDF on the fly if not already stored
  const { generatePrescriptionPDF } = await import('../services/pdfGenerator.js');
  
  try {
    const pdfBuffer = await generatePrescriptionPDF(
      prescription,
      prescription.patient,
      prescription.doctor
    );

    // Set headers for PDF download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${prescription.prescriptionNumber}.pdf"`
    );
    res.setHeader('Content-Length', pdfBuffer.length);

    return res.send(pdfBuffer);
  } catch (error) {
    console.error('Error generating PDF:', error);
    throw createError(500, 'Failed to generate PDF');
  }
});

/**
 * @desc    Get prescription statistics
 * @route   GET /api/prescriptions/stats
 * @access  Private
 */
export const getPrescriptionStats = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo } = req.query;

  const query = {};
  if (req.user.role === 'doctor') {
    query.doctor = req.user._id;
  }

  if (dateFrom || dateTo) {
    query.prescriptionDate = {};
    if (dateFrom) query.prescriptionDate.$gte = new Date(dateFrom);
    if (dateTo) query.prescriptionDate.$lte = new Date(dateTo);
  }

  const totalPrescriptions = await Prescription.countDocuments(query);

  const statusDistribution = await Prescription.aggregate([
    { $match: query },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  // Get average medicines per prescription
  const avgMedicines = await Prescription.aggregate([
    { $match: query },
    {
      $group: {
        _id: null,
        avgMedicines: { $avg: { $size: '$medicines' } },
      },
    },
  ]);

  // Prescriptions this month
  const startOfMonth = new Date(new Date().setDate(1));
  const prescriptionsThisMonth = await Prescription.countDocuments({
    ...query,
    prescriptionDate: { $gte: startOfMonth },
  });

  res.status(200).json({
    success: true,
    data: {
      totalPrescriptions,
      statusDistribution,
      avgMedicines: avgMedicines[0]?.avgMedicines || 0,
      prescriptionsThisMonth,
    },
  });
});

/**
 * @desc    Get patient's prescription history
 * @route   GET /api/prescriptions/patient/:patientId
 * @access  Private
 */
export const getPatientPrescriptions = asyncHandler(async (req, res) => {
  const { patientId } = req.params;
  const { limit = 50 } = req.query;

  const prescriptions = await Prescription.find({ patient: patientId })
    .populate('doctor', 'name specialization')
    .sort('-prescriptionDate')
    .limit(parseInt(limit));

  res.status(200).json({
    success: true,
    data: prescriptions,
  });
});

export default {
  createPrescription,
  getPrescriptions,
  getPrescription,
  updatePrescription,
  deletePrescription,
  downloadPrescriptionPDF,
  getPrescriptionStats,
  getPatientPrescriptions,
};
