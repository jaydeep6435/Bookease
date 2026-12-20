import mongoose from 'mongoose';

const weekdays = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];
const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

const timeToMinutes = (time) => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

const timeSlotSchema = new mongoose.Schema(
  {
    startTime: {
      type: String,
      required: true,
      match: timePattern,
    },
    endTime: {
      type: String,
      required: true,
      match: timePattern,
      validate: {
        validator(endTime) {
          return (
            timePattern.test(endTime) &&
            timePattern.test(this.startTime || '') &&
            timeToMinutes(endTime) > timeToMinutes(this.startTime)
          );
        },
        message: 'endTime must be later than startTime.',
      },
    },
    isAvailable: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  { _id: false },
);

const scheduleSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    availableDays: {
      type: [{ type: String, enum: weekdays }],
      required: true,
      validate: {
        validator(days) {
          return (
            Array.isArray(days) &&
            days.length > 0 &&
            new Set(days).size === days.length
          );
        },
        message: 'availableDays must contain at least one unique weekday.',
      },
    },
    timeSlots: {
      type: [timeSlotSchema],
      required: true,
      validate: {
        validator(slots) {
          if (!Array.isArray(slots) || slots.length === 0) {
            return false;
          }

          if (
            slots.some(
              (slot) =>
                !slot ||
                !timePattern.test(slot.startTime || '') ||
                !timePattern.test(slot.endTime || ''),
            )
          ) {
            return false;
          }

          const orderedSlots = [...slots].sort(
            (left, right) =>
              timeToMinutes(left.startTime) - timeToMinutes(right.startTime),
          );

          return orderedSlots.every((slot, index) => {
            if (
              !timePattern.test(slot.startTime || '') ||
              !timePattern.test(slot.endTime || '') ||
              timeToMinutes(slot.endTime) <= timeToMinutes(slot.startTime)
            ) {
              return false;
            }

            return (
              index === 0 ||
              timeToMinutes(slot.startTime) >=
                timeToMinutes(orderedSlots[index - 1].endTime)
            );
          });
        },
        message: 'timeSlots must be valid, non-overlapping time ranges.',
      },
    },
    isAvailable: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  { timestamps: true },
);

scheduleSchema.index({ provider: 1, isAvailable: 1, availableDays: 1 });

export const Schedule =
  mongoose.models.Schedule || mongoose.model('Schedule', scheduleSchema);

export default Schedule;
