import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    duration: {
      type: Number,
      required: true,
      min: 5,
      max: 1440,
      validate: {
        validator: Number.isInteger,
        message: 'duration must be a whole number of minutes.',
      },
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    category: {
      type: String,
      trim: true,
      minlength: 1,
      maxlength: 80,
    },
    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  { timestamps: true },
);

serviceSchema.index({ isActive: 1, category: 1, name: 1 });
serviceSchema.index({ provider: 1, isActive: 1 });

export const Service =
  mongoose.models.Service || mongoose.model('Service', serviceSchema);

export default Service;
