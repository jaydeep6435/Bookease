import mongoose from 'mongoose';

const appointmentStatuses = [
  'pending',
  'confirmed',
  'cancelled',
  'completed',
];

const appointmentSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    service: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true,
    },
    // Store the provider for efficient conflict checks across their services.
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startAt: {
      type: Date,
      required: true,
    },
    endAt: {
      type: Date,
      required: true,
      validate: {
        validator(endAt) {
          return (
            endAt instanceof Date &&
            !Number.isNaN(endAt.getTime()) &&
            this.startAt instanceof Date &&
            !Number.isNaN(this.startAt.getTime()) &&
            endAt > this.startAt
          );
        },
        message: 'endAt must be later than startAt.',
      },
    },
    status: {
      type: String,
      enum: appointmentStatuses,
      default: 'pending',
      required: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
  },
  { timestamps: true },
);

appointmentSchema.index({ customer: 1, startAt: -1 });
appointmentSchema.index({
  provider: 1,
  status: 1,
  startAt: 1,
  endAt: 1,
});
appointmentSchema.index({ service: 1, startAt: 1, status: 1 });

export const Appointment =
  mongoose.models.Appointment ||
  mongoose.model('Appointment', appointmentSchema);

export default Appointment;
