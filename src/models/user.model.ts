import mongoose, { Document, Schema } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import { customLabels } from '../constants/pagination-custom-labels';
import { USER_ROLES, UserRole } from '../constants/roles';

export type TimeAdjustmentsUserType = Document & {
  time_change: number;
  type: 'add' | 'deduct';
};

const TimeAdjustmentsSchema = new Schema<TimeAdjustmentsUserType>(
  {
    time_change: { type: Number, default: 0 },
    type: { type: String }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

export type UserTypeLean = {
  _id: string;
  fullname: string;
  email: string;
  user_type: UserRole;
  password: string;
  is_guest: boolean;
  verification_token: string | null;
  email_verified_at: Date | null;
  deleted_at: Date | null;
  approved_at: Date | null;
  blocked_at: Date | null;
  archived_at: Date | null;
  last_logged_in_at: Date | null;
  total_time: number;
  time_adjustments: TimeAdjustmentsUserType[];
};
export type UserType = Document & UserTypeLean;

const UserSchema = new Schema<UserType>(
  {
    fullname: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },
    user_type: { type: String, enum: USER_ROLES, required: true },
    password: { type: String },
    verification_token: { type: String, default: null },
    is_guest: { type: Boolean, default: false },
    email_verified_at: { type: Date, default: null },
    deleted_at: { type: Date, default: null },
    approved_at: { type: Date, default: null },
    blocked_at: { type: Date, default: null },
    archived_at: { type: Date, default: null },
    last_logged_in_at: { type: Date, default: null },
    total_time: { type: Number, default: 0 },
    time_adjustments: { type: [TimeAdjustmentsSchema] }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);
mongoosePaginate.paginate.options = {
  customLabels
};

UserSchema.plugin(mongoosePaginate);

const User = mongoose.model<UserType, mongoose.PaginateModel<UserType>>(
  'user',
  UserSchema
);

export default User;
