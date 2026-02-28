import mongoose from 'mongoose';
import { RISK_LEVELS } from '../utils/constants.js';

const diagnosisLogSchema = new mongoose.Schema(
  {
    // References
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
    },
    doctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Doctor is required'],
    },
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
    },

    // Input Data
    symptoms: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
        },
        severity: {
          type: String,
          enum: ['mild', 'moderate', 'severe'],
          default: 'moderate',
        },
        duration: String, // e.g., "3 days", "2 weeks"
        notes: String,
      },
    ],
    symptomDescription: {
      type: String,
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },

    // Patient Context
    patientAge: {
      type: Number,
      required: true,
      min: [0, 'Age cannot be negative'],
      max: [150, 'Invalid age'],
    },
    patientGender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: true,
    },
    medicalHistory: [String],
    currentMedications: [String],
    allergies: [String],

    // Vital Signs (optional)
    vitalSigns: {
      temperature: {
        value: Number, // in Fahrenheit or Celsius
        unit: {
          type: String,
          enum: ['F', 'C'],
          default: 'F',
        },
      },
      bloodPressure: {
        systolic: Number,
        diastolic: Number,
      },
      heartRate: Number, // BPM
      respiratoryRate: Number, // Breaths per minute
      oxygenSaturation: Number, // SpO2 percentage
      weight: Number, // kg
      height: Number, // cm
    },

    // AI Response
    aiModel: {
      type: String,
      default: 'gemini-pro',
    },
    aiPrompt: {
      type: String,
      required: true,
    },
    aiResponse: {
      type: String,
      required: true,
    },
    aiParsedData: {
      possibleConditions: [
        {
          name: String,
          probability: Number, // 0-100
          description: String,
          icdCode: String,
        },
      ],
      suggestedTests: [
        {
          testName: String,
          reason: String,
          priority: {
            type: String,
            enum: ['low', 'medium', 'high'],
          },
        },
      ],
      recommendations: [String],
      warnings: [String],
      redFlags: [String],
    },

    // Risk Assessment
    riskLevel: {
      type: String,
      enum: Object.values(RISK_LEVELS),
      default: RISK_LEVELS.LOW,
    },
    riskFactors: [String],
    riskAssessmentNotes: String,

    // Doctor's Review
    doctorReview: {
      reviewed: {
        type: Boolean,
        default: false,
      },
      reviewedAt: Date,
      agreesWithAI: {
        type: Boolean,
      },
      doctorNotes: String,
      finalDiagnosis: String,
      modifications: String,
    },

    // Outcome Tracking
    outcome: {
      diagnosisConfirmed: {
        type: Boolean,
      },
      actualDiagnosis: String,
      treatmentResponse: String,
      followUpRequired: {
        type: Boolean,
        default: false,
      },
    },

    // Flags & Alerts
    flags: {
      isHighRisk: {
        type: Boolean,
        default: false,
      },
      requiresImmediateAttention: {
        type: Boolean,
        default: false,
      },
      isRecurringPattern: {
        type: Boolean,
        default: false,
      },
      chronicSymptomsDetected: {
        type: Boolean,
        default: false,
      },
    },

    // Metadata
    sessionId: {
      type: String,
      index: true,
    },
    ipAddress: String,
    userAgent: String,

    // Status
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for efficient queries
diagnosisLogSchema.index({ patient: 1, createdAt: -1 });
diagnosisLogSchema.index({ doctor: 1, createdAt: -1 });
diagnosisLogSchema.index({ riskLevel: 1 });
diagnosisLogSchema.index({ 'flags.isHighRisk': 1 });
diagnosisLogSchema.index({ createdAt: -1 });
diagnosisLogSchema.index({ symptoms: 'text' });

/**
 * Update risk level based on flags
 */
diagnosisLogSchema.pre('save', function (next) {
  if (this.flags.requiresImmediateAttention) {
    this.riskLevel = RISK_LEVELS.CRITICAL;
  } else if (this.flags.isHighRisk) {
    this.riskLevel = RISK_LEVELS.HIGH;
  } else if (this.flags.chronicSymptomsDetected || this.flags.isRecurringPattern) {
    this.riskLevel = RISK_LEVELS.MEDIUM;
  }
  next();
});

/**
 * Get diagnosis summary
 */
diagnosisLogSchema.methods.getSummary = function () {
  return {
    id: this._id,
    symptoms: this.symptoms.map((s) => s.name),
    riskLevel: this.riskLevel,
    possibleConditions: this.aiParsedData?.possibleConditions?.slice(0, 3) || [],
    createdAt: this.createdAt,
  };
};

/**
 * Mark as reviewed by doctor
 */
diagnosisLogSchema.methods.markAsReviewed = function (agrees, notes = '') {
  this.doctorReview = {
    reviewed: true,
    reviewedAt: new Date(),
    agreesWithAI: agrees,
    doctorNotes: notes,
  };
  return this.save();
};

/**
 * Get risk assessment summary
 */
diagnosisLogSchema.methods.getRiskSummary = function () {
  return {
    level: this.riskLevel,
    factors: this.riskFactors,
    requiresImmediateAttention: this.flags.requiresImmediateAttention,
    isHighRisk: this.flags.isHighRisk,
    notes: this.riskAssessmentNotes,
  };
};

const DiagnosisLog = mongoose.model('DiagnosisLog', diagnosisLogSchema);

export default DiagnosisLog;
