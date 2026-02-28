import mongoose from 'mongoose';
import { GENDER_OPTIONS, BLOOD_GROUPS } from '../utils/constants.js';

const patientSchema = new mongoose.Schema(
  {
    // Personal Information
    name: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    dateOfBirth: {
      type: Date,
      required: [true, 'Date of birth is required'],
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age cannot be negative'],
      max: [150, 'Invalid age'],
    },
    gender: {
      type: String,
      enum: Object.values(GENDER_OPTIONS),
      required: [true, 'Gender is required'],
    },
    bloodGroup: {
      type: String,
      enum: BLOOD_GROUPS,
    },

    // Contact Information
    email: {
      type: String,
      lowercase: true,
      trim: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email',
      ],
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [/^[\d\s\-\+\(\)]+$/, 'Please provide a valid phone number'],
    },
    alternatePhone: {
      type: String,
      trim: true,
    },

    // Address
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: {
        type: String,
        default: 'Pakistan',
      },
    },

    // Emergency Contact
    emergencyContact: {
      name: {
        type: String,
        required: true,
      },
      relationship: {
        type: String,
        required: true,
      },
      phone: {
        type: String,
        required: true,
      },
    },

    // Medical Information
    medicalHistory: [
      {
        condition: {
          type: String,
          required: true,
        },
        diagnosedDate: {
          type: Date,
          required: true,
        },
        status: {
          type: String,
          enum: ['active', 'resolved', 'chronic'],
          default: 'active',
        },
        notes: String,
      },
    ],
    allergies: [
      {
        name: {
          type: String,
          required: true,
        },
        severity: {
          type: String,
          enum: ['mild', 'moderate', 'severe'],
          default: 'moderate',
        },
        reaction: String,
      },
    ],
    chronicConditions: [String],
    currentMedications: [
      {
        name: String,
        dosage: String,
        frequency: String,
        startDate: Date,
        endDate: Date,
      },
    ],

    // Insurance Information
    insurance: {
      provider: String,
      policyNumber: String,
      groupNumber: String,
      expiryDate: Date,
    },

    // Relationships
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    assignedDoctor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    userAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    }, // Link to patient's own user account if they have one

    // Profile
    photo: {
      type: String, // Cloudinary URL
      default: '',
    },
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },

    // Status
    isActive: {
      type: Boolean,
      default: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for efficient queries
patientSchema.index({ name: 'text' });
patientSchema.index({ email: 1 });
patientSchema.index({ phone: 1 });
patientSchema.index({ createdBy: 1 });
patientSchema.index({ assignedDoctor: 1 });
patientSchema.index({ dateOfBirth: 1 });

/**
 * Calculate age from date of birth if not provided
 */
patientSchema.pre('save', function (next) {
  if (this.dateOfBirth && !this.age) {
    const today = new Date();
    const birthDate = new Date(this.dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    this.age = age;
  }
  next();
});

/**
 * Get full address as string
 */
patientSchema.virtual('fullAddress').get(function () {
  const { street, city, state, zipCode, country } = this.address || {};
  return [street, city, state, zipCode, country].filter(Boolean).join(', ');
});

/**
 * Get medical history summary
 */
patientSchema.methods.getMedicalSummary = function () {
  return {
    conditions: this.medicalHistory.length,
    allergies: this.allergies.length,
    chronicConditions: this.chronicConditions.length,
    currentMedications: this.currentMedications.length,
  };
};

const Patient = mongoose.model('Patient', patientSchema);

export default Patient;
