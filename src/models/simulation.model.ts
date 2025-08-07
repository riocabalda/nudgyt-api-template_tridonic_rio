import mongoose, { Document, ObjectId, Schema } from 'mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import { customLabels } from '../constants/pagination-custom-labels';

export type SimulationTypeLean = {
  _id: string;
  learner_id: ObjectId;
  scenario_id: ObjectId;
  started_at: Date | null;
  paused_at: Date[];
  resumed_at: Date[];
  ended_at: Date | null;
  cancelled_at: Date | null;
};
export type SimulationType = Document & SimulationTypeLean;

export const SimulationSchema = new Schema<SimulationType>(
  {
    learner_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'user',
      required: true
    },
    scenario_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'scenario',
      required: true
    },
    started_at: { type: Date, default: null },
    paused_at: { type: [Date], default: [] },
    resumed_at: { type: [Date], default: [] },
    ended_at: { type: Date, default: null },
    cancelled_at: { type: Date, default: null }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);
mongoosePaginate.paginate.options = {
  customLabels
};

SimulationSchema.plugin(mongoosePaginate);

const Simulation = mongoose.model<
  SimulationType,
  mongoose.PaginateModel<SimulationType>
>('simulation', SimulationSchema);

export default Simulation;
