import {
  Document,
  model,
  PaginateModel,
  Schema,
  Types
} from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import { customLabels } from '../constants/pagination-custom-labels';
import { UserType } from './user.model';

export type SurveyTypeLean = {
  creator: Types.ObjectId | Partial<UserType>;
  scenario_id: Types.ObjectId;
  simulation_id: Types.ObjectId;
  useful: number;
  easy: number;
  confident: number;
  comment: string;
};

export type SurveyType = Document & SurveyTypeLean;

const SurveySchema = new Schema<SurveyType>(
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
    simulation_id: {
      type: Schema.Types.ObjectId,
      ref: 'scenario',
      required: true
    },
    useful: {
      type: Number,
      enum: [1, 2, 3, 4, 5, 6],
      required: true
    },
    easy: {
      type: Number,
      enum: [1, 2, 3, 4, 5, 6],
      required: true
    },
    confident: {
      type: Number,
      enum: [1, 2, 3, 4, 5, 6],
      required: true
    },
    comment: { type: String, required: true }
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

SurveySchema.plugin(mongoosePaginate);

const Survey = model<SurveyType, PaginateModel<SurveyType>>(
  'survey',
  SurveySchema
);

export default Survey;
