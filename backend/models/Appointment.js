import mongoose from 'mongoose';
import { APPOINTMENT_STATUS, DAYS_OF_WEEK } from '../utils/constants.js';

const appointmentSchema = new mongoose.Schema(
  {
    // Patient & Doctor References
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

    // Appointment Details
    appointmentDate: {
      type: Date,
      required: [true, 'Appointment date is required'],
      validate: {
        validator: function (value) {
          // Cannot book appointment in the past
          return value >= new Date(Date.now() - 24 * 60 * 60 * 1000);
        },
        message: 'Appointment date cannot be in the past',
      },
    },
    appointmentTime: {
      type: String,
      required: [true, 'Appointment time is required'],
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Please provide a valid time (HH:MM)'],
    },
    duration: {
      type: Number, // in minutes
      default: 30,
      min: [15, 'Minimum duration is 15 minutes'],
      max: [120, 'Maximum duration is 120 minutes'],
    },

    // Appointment Type
    appointmentType: {
      type: String,
      enum: ['consultation', 'follow-up', 'checkup', 'emergency', 'procedure', 'other'],
      default: 'consultation',
    },

    // Status
    status: {
      type: String,
      enum: Object.values(APPOINTMENT_STATUS),
      default: APPOINTMENT_STATUS.PENDING,
    },

    // Reason & Notes
    reason: {
      type: String,
      required: [true, 'Reason for appointment is required'],
      maxlength: [500, 'Reason cannot exceed 500 characters'],
    },
    symptoms: [String],
    notes: {
      type: String,
      maxlength: [1000, 'Notes cannot exceed 1000 characters'],
    },

    // Doctor's Notes (filled after appointment)
    doctorNotes: {
      type: String,
      maxlength: [2000, 'Doctor notes cannot exceed 2000 characters'],
    },
    diagnosis: {
      type: String,
      maxlength: [1000, 'Diagnosis cannot exceed 1000 characters'],
    },
    treatment: {
      type: String,
      maxlength: [2000, 'Treatment cannot exceed 2000 characters'],
    },

    // Follow-up
    followUpRequired: {
      type: Boolean,
      default: false,
    },
    followUpDate: {
      type: Date,
    },
    followUpNotes: String,

    // Financial
    consultationFee: {
      type: Number,
      min: [0, 'Fee cannot be negative'],
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'refunded', 'waived'],
      default: 'pending',
    },
    paymentMethod: {
      type: String,
      enum: ['cash', 'card', 'online', 'insurance', 'other'],
    },

    // Cancellation
    cancelledBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    cancellationReason: {
      type: String,
      maxlength: [500, 'Cancellation reason cannot exceed 500 characters'],
    },
    cancelledAt: Date,

    // No-show tracking
    noShowReason: String,

    // Attachments
    attachments: [
      {
        url: String,
        filename: String,
        uploadedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],

    // Reminders
    reminderSent: {
      type: Boolean,
      default: false,
    },
    reminderSentAt: Date,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes for efficient queries
appointmentSchema.index({ patient: 1, appointmentDate: -1 });
appointmentSchema.index({ doctor: 1, appointmentDate: -1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ appointmentDate: 1 });
appointmentSchema.index({ createdAt: -1 });

/**
 * Validate that appointment time doesn't conflict with existing appointments
 */
appointmentSchema.statics.checkTimeConflict = async function (doctorId, date, time, duration, excludeId = null) {
  const appointmentStart = new Date(`${date}T${time}`);
  const appointmentEnd = new Date(appointmentStart.getTime() + duration * 60000);

  const existingAppointment = await this.findOne({
    doctor: doctorId,
    appointmentDate: date,
    _id: { $ne: excludeId },
    status: { $nin: [APPOINTMENT_STATUS.CANCELLED, APPOINTMENT_STATUS.NO_SHOW] },
    $or: [
      {
        appointmentTime: {
          $gte: appointmentStart.toTimeString().slice(0, 5),
          $lt: appointmentEnd.toTimeString().slice(0, 5),
        },
      },
      {
        $expr: {
          $and: [
            { $gte: [{ $toDate: '$appointmentDate' }, appointmentStart] },
            { $lt: [{ $toDate: '$appointmentDate' }, appointmentEnd] },
          ],
        },
      },
    ],
  });

  return existingAppointment;
};

/**
 * Get appointment duration in hours
 */
appointmentSchema.virtual('durationHours').get(function () {
  return this.duration / 60;
});

/**
 * Check if appointment is upcoming
 */
appointmentSchema.virtual('isUpcoming').get(function () {
  const appointmentDateTime = new Date(`${this.appointmentDate}T${this.appointmentTime}`);
  return appointmentDateTime > new Date() && this.status === APPOINTMENT_STATUS.CONFIRMED;
});

/**
 * Check if appointment can be cancelled
 */
appointmentSchema.methods.canBeCancelled = function () {
  const appointmentDateTime = new Date(`${this.appointmentDate}T${this.appointmentTime}`);
  const now = new Date();
  const hoursUntilAppointment = (appointmentDateTime - now) / (1000 * 60 * 60);
  
  // Can cancel if more than 2 hours before appointment
  return hoursUntilAppointment > 2 && this.status !== APPOINTMENT_STATUS.COMPLETED;
};

/**
 * Get appointment summary
 */
appointmentSchema.methods.getSummary = function () {
  return {
    id: this._id,
    patient: this.patient,
    doctor: this.doctor,
    dateTime: `${this.appointmentDate} ${this.appointmentTime}`,
    type: this.appointmentType,
    status: this.status,
    reason: this.reason,
  };
};

const Appointment = mongoose.model('Appointment', appointmentSchema);

export default Appointment;
