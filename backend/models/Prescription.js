import mongoose from 'mongoose';
import { PRESCRIPTION_STATUS } from '../utils/constants.js';

const prescriptionSchema = new mongoose.Schema(
  {
    // References
    patient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient is required'],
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

    // Prescription Details
    prescriptionDate: {
      type: Date,
      default: Date.now,
    },
    prescriptionNumber: {
      type: String,
      unique: true,
    },

    // Medicines
    medicines: [
      {
        name: {
          type: String,
          required: [true, 'Medicine name is required'],
          trim: true,
        },
        genericName: String,
        dosage: {
          type: String,
          required: [true, 'Dosage is required'],
          trim: true,
        },
        frequency: {
          type: String,
          required: [true, 'Frequency is required'],
          enum: [
            'once daily',
            'twice daily',
            'three times daily',
            'four times daily',
            'every 4 hours',
            'every 6 hours',
            'every 8 hours',
            'every 12 hours',
            'as needed',
            'at bedtime',
            'before meals',
            'after meals',
            'with meals',
            'on empty stomach',
            'other',
          ],
        },
        duration: {
          type: String,
          required: true,
          trim: true,
        }, // e.g., "7 days", "2 weeks"
        durationDays: {
          type: Number,
          min: [1, 'Duration must be at least 1 day'],
        },
        quantity: {
          type: String,
          trim: true,
        },
        instructions: {
          type: String,
          maxlength: [500, 'Instructions cannot exceed 500 characters'],
        },
        refills: {
          type: Number,
          default: 0,
          min: [0, 'Refills cannot be negative'],
        },
      },
    ],

    // Additional Instructions
    generalInstructions: {
      type: String,
      maxlength: [2000, 'Instructions cannot exceed 2000 characters'],
    },
    lifestyleRecommendations: [String],
    dietaryAdvice: {
      type: String,
      maxlength: [1000, 'Dietary advice cannot exceed 1000 characters'],
    },
    warnings: [String],

    // Tests & Investigations
    testsRecommended: [
      {
        testName: {
          type: String,
          required: true,
        },
        reason: String,
        urgency: {
          type: String,
          enum: ['routine', 'urgent', 'emergency'],
          default: 'routine',
        },
        labName: String,
      },
    ],

    // Follow-up
    followUpRequired: {
      type: Boolean,
      default: false,
    },
    followUpDate: {
      type: Date,
    },
    followUpReason: String,

    // Status
    status: {
      type: String,
      enum: Object.values(PRESCRIPTION_STATUS),
      default: PRESCRIPTION_STATUS.ACTIVE,
    },
    expiryDate: {
      type: Date,
    },

    // AI Generated Content
    aiExplanation: {
      type: String,
      maxlength: [3000, 'AI explanation cannot exceed 3000 characters'],
    },
    aiGeneratedAt: Date,

    // Attachments (PDF, images)
    attachments: [
      {
        url: String,
        filename: String,
        fileType: String,
        size: Number,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // Audit
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
    viewedByPatient: {
      type: Boolean,
      default: false,
    },
    viewedAt: Date,
    downloadedByPatient: {
      type: Boolean,
      default: false,
    },
    downloadedAt: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for efficient queries
prescriptionSchema.index({ patient: 1, prescriptionDate: -1 });
prescriptionSchema.index({ doctor: 1, prescriptionDate: -1 });
prescriptionSchema.index({ appointment: 1 });
prescriptionSchema.index({ status: 1 });
prescriptionSchema.index({ prescriptionNumber: 1 });

/**
 * Generate unique prescription number
 */
prescriptionSchema.pre('save', async function (next) {
  if (!this.prescriptionNumber) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    this.prescriptionNumber = `RX-${year}${month}${day}-${random}`;
  }

  // Set expiry date if not set (default 30 days)
  if (!this.expiryDate && this.status === PRESCRIPTION_STATUS.ACTIVE) {
    this.expiryDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  }

  next();
});

/**
 * Check if prescription is expired
 */
prescriptionSchema.virtual('isExpired').get(function () {
  if (this.expiryDate) {
    return new Date() > this.expiryDate;
  }
  return false;
});

/**
 * Get total medicines count
 */
prescriptionSchema.virtual('totalMedicines').get(function () {
  return this.medicines.length;
});

/**
 * Get prescription summary
 */
prescriptionSchema.methods.getSummary = function () {
  return {
    id: this._id,
    prescriptionNumber: this.prescriptionNumber,
    patient: this.patient,
    doctor: this.doctor,
    date: this.prescriptionDate,
    totalMedicines: this.medicines.length,
    status: this.status,
  };
};

/**
 * Mark as viewed by patient
 */
prescriptionSchema.methods.markAsViewed = function () {
  this.viewedByPatient = true;
  this.viewedAt = new Date();
  return this.save();
};

/**
 * Mark as downloaded by patient
 */
prescriptionSchema.methods.markAsDownloaded = function () {
  this.downloadedByPatient = true;
  this.downloadedAt = new Date();
  return this.save();
};

const Prescription = mongoose.model('Prescription', prescriptionSchema);

export default Prescription;
