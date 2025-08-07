import mongoose, { Document, Schema, Types } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import { customLabels } from '../constants/pagination-custom-labels';
import { UserType } from './user.model';

export type RequestType = Document & {
  creator: Types.ObjectId | Partial<UserType>;
  scenario_id: Types.ObjectId;
  approved_at: Date | null;
  approved_by: Types.ObjectId;
  denied_at: Date | null;
  denied_by: Types.ObjectId;
  requested_time: number;
  created_at: Date;
  updated_at: Date;
  is_read: boolean;
};

const RequestSchema = new Schema<RequestType>(
  {
    creator: {
      type: Schema.Types.ObjectId,
      ref: 'user',
      required: true
    },
    scenario_id: {
      type: Schema.Types.ObjectId,
      ref: 'scenario',
      required: true
    },
    approved_at: { type: Date, default: null },
    approved_by: { type: Schema.Types.ObjectId, ref: 'user' },
    denied_at: { type: Date, default: null },
    denied_by: { type: Schema.Types.ObjectId, ref: 'user' },
    requested_time: Number,
    is_read: { type: Boolean, default: false }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    versionKey: false
  }
);

mongoosePaginate.paginate.options = {
  customLabels,
  lean: true,
  leanWithId: true
};

RequestSchema.plugin(mongoosePaginate);

const Request = mongoose.model<
  RequestType,
  mongoose.PaginateModel<RequestType>
>('request', RequestSchema);

export default Request;
