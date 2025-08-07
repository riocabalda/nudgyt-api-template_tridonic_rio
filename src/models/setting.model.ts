import mongoose, { Document, Schema } from 'mongoose';

export type TimeAdjustmentsSettingsType = Document & {
  time_change: number;
  type: 'add' | 'deduct';
  created_at: Date;
  updated_at: Date;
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

export type Setting = Document & {
  total_time: number;
  time_adjustments: TimeAdjustmentsSettingsType[];
};

const SettingSchema = new Schema<Setting>(
  {
    total_time: { type: Number, default: 0 },
    time_adjustments: { type: [TimeAdjustmentsSchema] }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

const Setting = mongoose.model<Setting>('setting', SettingSchema);

export default Setting;
