import mongoose, { Document, Schema } from 'mongoose';

export type TimeAdjustmentsSettingsType = Document & {
  time_change: number;
  type: 'add' | 'deduct';
};

const TimeAdjustmentsSchema = new Schema<TimeAdjustmentsSettingsType>(
  {
    time_change: { type: Number, default: 0 },
    type: { type: String }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

const TimeAdjustment = mongoose.model<TimeAdjustmentsSettingsType>(
  'time_adjustments',
  TimeAdjustmentsSchema
);

export default TimeAdjustment;
