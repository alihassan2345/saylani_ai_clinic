import DiagnosisLog from '../models/DiagnosisLog.js';
import Patient from '../models/Patient.js';
import { asyncHandler, createError } from '../middleware/errorHandler.js';
import { generateAIResponse, isAIAvailable } from '../config/ai.js';
import { MESSAGES, RISK_LEVELS, PAGINATION } from '../utils/constants.js';

/**
 * Build AI prompt for symptom checking
 * @param {Object} data - Symptom data
 * @returns {string} AI prompt
 */
const buildSymptomCheckerPrompt = (data) => {
  const {
    symptoms,
    patientAge,
    patientGender,
    symptomDescription,
    medicalHistory,
    currentMedications,
    allergies,
    vitalSigns,
  } = data;

  const symptomList = symptoms.map((s) => `- ${s.name}${s.severity ? ` (${s.severity})` : ''}`).join('\n');

  let prompt = `You are an expert medical diagnosis assistant. Analyze the following patient case and provide a structured assessment.

**PATIENT INFORMATION:**
- Age: ${patientAge} years
- Gender: ${patientGender}

**SYMPTOMS:**
${symptomList}

**SYMPTOM DESCRIPTION:**
${symptomDescription || 'No additional description provided'}

**MEDICAL HISTORY:**
${medicalHistory?.length > 0 ? medicalHistory.join(', ') : 'None reported'}

**CURRENT MEDICATIONS:**
${currentMedications?.length > 0 ? currentMedications.join(', ') : 'None'}

**ALLERGIES:**
${allergies?.length > 0 ? allergies.join(', ') : 'None known'}

${vitalSigns ? `**VITAL SIGNS:**
- Temperature: ${vitalSigns.temperature?.value ? vitalSigns.temperature.value + vitalSigns.temperature.unit : 'Not recorded'}
- Blood Pressure: ${vitalSigns.bloodPressure?.systolic ? `${vitalSigns.bloodPressure.systolic}/${vitalSigns.bloodPressure.diastolic}` : 'Not recorded'}
- Heart Rate: ${vitalSigns.heartRate ? vitalSigns.heartRate + ' bpm' : 'Not recorded'}
- Oxygen Saturation: ${vitalSigns.oxygenSaturation ? vitalSigns.oxygenSaturation + '%' : 'Not recorded'}
` : ''}

**TASK:**
Provide a comprehensive medical assessment in the following JSON format (do not include any text outside the JSON):

{
  "possibleConditions": [
    {
      "name": "Condition name",
      "probability": 0-100,
      "description": "Brief description",
      "icdCode": "ICD-10 code if known"
    }
  ],
  "suggestedTests": [
    {
      "testName": "Test name",
      "reason": "Why this test is needed",
      "priority": "low|medium|high"
    }
  ],
  "recommendations": ["List of recommendations"],
  "warnings": ["Important warnings"],
  "redFlags": ["Critical symptoms requiring immediate attention"],
  "riskLevel": "low|medium|high|critical",
  "riskFactors": ["List of risk factors"]
}

IMPORTANT: This is for educational and decision-support purposes only. Always include a disclaimer that this is not a substitute for professional medical advice.`;

  return prompt;
};

/**
 * Parse AI response into structured data
 * @param {string} response - AI response text
 * @returns {Object} Parsed data
 */
const parseAIResponse = (response) => {
  try {
    // Try to extract JSON from the response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    return JSON.parse(response);
  } catch (error) {
    console.error('Error parsing AI response:', error);
    // Return a default structure if parsing fails
    return {
      possibleConditions: [
        {
          name: 'Analysis unavailable',
          probability: 0,
          description: 'Could not parse AI response. Please consult a healthcare professional.',
        },
      ],
      suggestedTests: [],
      recommendations: ['Please consult a healthcare professional for proper diagnosis.'],
      warnings: ['AI analysis failed. Manual assessment required.'],
      redFlags: [],
      riskLevel: RISK_LEVELS.MEDIUM,
      riskFactors: ['AI analysis unavailable'],
    };
  }
};

/**
 * @desc    AI Symptom Checker
 * @route   POST /api/diagnosis/symptom-checker
 * @access  Private (Doctor only)
 */
export const symptomChecker = asyncHandler(async (req, res) => {
  const {
    symptoms,
    patientAge,
    patientGender,
    symptomDescription,
    medicalHistory,
    currentMedications,
    allergies,
    vitalSigns,
    patient: patientId,
    appointment: appointmentId,
  } = req.body;

  // Check if AI is available
  if (!isAIAvailable()) {
    return res.status(200).json({
      success: true,
      message: 'AI service is not configured. Please contact administrator.',
      aiAvailable: false,
      data: {
        possibleConditions: [
          {
            name: 'AI Unavailable',
            probability: 0,
            description: 'AI service is not configured. Please perform manual assessment.',
          },
        ],
        suggestedTests: [],
        recommendations: ['Perform manual clinical assessment'],
        warnings: ['AI diagnosis unavailable'],
        redFlags: [],
        riskLevel: RISK_LEVELS.MEDIUM,
        riskFactors: [],
      },
    });
  }

  // Build AI prompt
  const prompt = buildSymptomCheckerPrompt({
    symptoms,
    patientAge,
    patientGender,
    symptomDescription,
    medicalHistory,
    currentMedications,
    allergies,
    vitalSigns,
  });

  // Get AI response
  let aiResponse;
  try {
    aiResponse = await generateAIResponse(prompt);
  } catch (error) {
    console.error('AI service error:', error);
    return res.status(503).json({
      success: false,
      message: 'AI service temporarily unavailable',
      error: error.message,
    });
  }

  // Parse AI response
  const parsedData = parseAIResponse(aiResponse);

  // Create diagnosis log
  const diagnosisLog = await DiagnosisLog.create({
    patient: patientId,
    doctor: req.user._id,
    appointment: appointmentId,
    symptoms,
    symptomDescription,
    patientAge,
    patientGender,
    medicalHistory: medicalHistory || [],
    currentMedications: currentMedications || [],
    allergies: allergies || [],
    vitalSigns,
    aiPrompt: prompt,
    aiResponse: aiResponse,
    aiParsedData: parsedData,
    riskLevel: parsedData.riskLevel || RISK_LEVELS.MEDIUM,
    riskFactors: parsedData.riskFactors || [],
    flags: {
      isHighRisk: parsedData.riskLevel === RISK_LEVELS.HIGH || parsedData.riskLevel === RISK_LEVELS.CRITICAL,
      requiresImmediateAttention: parsedData.redFlags?.length > 0,
    },
  });

  res.status(200).json({
    success: true,
    message: 'AI analysis completed',
    data: {
      diagnosisId: diagnosisLog._id,
      ...parsedData,
      disclaimer: 'This AI analysis is for decision support only and should not replace professional medical judgment.',
    },
  });
});

/**
 * @desc    Get diagnosis history
 * @route   GET /api/diagnosis/history
 * @access  Private
 */
export const getDiagnosisHistory = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = PAGINATION.DEFAULT_LIMIT,
    patient,
    riskLevel,
    dateFrom,
    dateTo,
  } = req.query;

  const query = {};

  // Role-based filtering
  if (req.user.role === 'doctor') {
    query.doctor = req.user._id;
  }

  if (patient) query.patient = patient;
  if (riskLevel) query.riskLevel = riskLevel;

  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
    if (dateTo) query.createdAt.$lte = new Date(dateTo);
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);

  const diagnosisLogs = await DiagnosisLog.find(query)
    .populate('patient', 'name age gender')
    .populate('doctor', 'name specialization')
    .sort('-createdAt')
    .limit(parseInt(limit))
    .skip(skip);

  const total = await DiagnosisLog.countDocuments(query);

  res.status(200).json({
    success: true,
    data: {
      diagnosisLogs,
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
 * @desc    Get single diagnosis log
 * @route   GET /api/diagnosis/:id
 * @access  Private
 */
export const getDiagnosis = asyncHandler(async (req, res) => {
  const diagnosisLog = await DiagnosisLog.findById(req.params.id)
    .populate('patient', 'name age gender medicalHistory allergies')
    .populate('doctor', 'name specialization');

  if (!diagnosisLog) {
    throw createError(404, 'Diagnosis log not found');
  }

  res.status(200).json({
    success: true,
    data: diagnosisLog,
  });
});

/**
 * @desc    Update diagnosis review (Doctor)
 * @route   PUT /api/diagnosis/:id/review
 * @access  Private (Doctor only)
 */
export const updateDiagnosisReview = asyncHandler(async (req, res) => {
  const { agreesWithAI, doctorNotes, finalDiagnosis, modifications } = req.body;

  const diagnosisLog = await DiagnosisLog.findById(req.params.id);

  if (!diagnosisLog) {
    throw createError(404, 'Diagnosis log not found');
  }

  // Only the doctor who created can review
  if (diagnosisLog.doctor.toString() !== req.user._id.toString()) {
    throw createError(403, 'Not authorized to review this diagnosis');
  }

  diagnosisLog.doctorReview = {
    reviewed: true,
    reviewedAt: new Date(),
    agreesWithAI: agreesWithAI,
    doctorNotes: doctorNotes || '',
    finalDiagnosis: finalDiagnosis || '',
    modifications: modifications || '',
  };

  await diagnosisLog.save();

  res.status(200).json({
    success: true,
    message: 'Diagnosis review saved',
    data: diagnosisLog,
  });
});

/**
 * @desc    Get diagnosis statistics
 * @route   GET /api/diagnosis/stats
 * @access  Private
 */
export const getDiagnosisStats = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo } = req.query;

  const query = {};
  if (req.user.role === 'doctor') {
    query.doctor = req.user._id;
  }

  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
    if (dateTo) query.createdAt.$lte = new Date(dateTo);
  }

  const totalDiagnoses = await DiagnosisLog.countDocuments(query);

  const riskDistribution = await DiagnosisLog.aggregate([
    { $match: query },
    { $group: { _id: '$riskLevel', count: { $sum: 1 } } },
  ]);

  const highRiskCount = await DiagnosisLog.countDocuments({
    ...query,
    riskLevel: { $in: [RISK_LEVELS.HIGH, RISK_LEVELS.CRITICAL] },
  });

  const aiAgreementRate = await DiagnosisLog.aggregate([
    { $match: { ...query, 'doctorReview.reviewed': true } },
    {
      $group: {
        _id: '$doctorReview.agreesWithAI',
        count: { $sum: 1 },
      },
    },
  ]);

  res.status(200).json({
    success: true,
    data: {
      totalDiagnoses,
      riskDistribution,
      highRiskCount,
      highRiskPercentage: totalDiagnoses > 0 ? ((highRiskCount / totalDiagnoses) * 100).toFixed(2) : 0,
      aiAgreementRate,
    },
  });
});

/**
 * @desc    Get high-risk diagnoses (requires immediate attention)
 * @route   GET /api/diagnosis/high-risk
 * @access  Private (Doctor, Admin)
 */
export const getHighRiskDiagnoses = asyncHandler(async (req, res) => {
  const { dateFrom, dateTo } = req.query;

  const query = {
    'flags.isHighRisk': true,
    'doctorReview.reviewed': false,
  };

  if (req.user.role === 'doctor') {
    query.doctor = req.user._id;
  }

  if (dateFrom || dateTo) {
    query.createdAt = {};
    if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
    if (dateTo) query.createdAt.$lte = new Date(dateTo);
  }

  const highRiskDiagnoses = await DiagnosisLog.find(query)
    .populate('patient', 'name age phone')
    .sort('-createdAt')
    .limit(50);

  res.status(200).json({
    success: true,
    data: {
      highRiskDiagnoses,
      count: highRiskDiagnoses.length,
    },
  });
});

export default {
  symptomChecker,
  getDiagnosisHistory,
  getDiagnosis,
  updateDiagnosisReview,
  getDiagnosisStats,
  getHighRiskDiagnoses,
};
