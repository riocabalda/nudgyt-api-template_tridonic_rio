import mongoose, { Document, Schema } from 'mongoose';

export type ScenarioTypeLean = {
  _id: string;
  scenario_number: number;
  simulation_link: string;
  title: string;
  summary: string;
  thumbnail: string;
  is_standalone?: boolean | null;
};
export type Scenario = Document & ScenarioTypeLean;

const ScenarioSchema = new Schema<Scenario>(
  {
    scenario_number: {
      type: Number,
      required: true,
      trim: true
    },
    simulation_link: {
      type: String,
      required: true,
      trim: true
    },
    title: {
      type: String,
      required: true,
      trim: true
    },
    summary: {
      type: String,
      required: true,
      trim: true
    },
    thumbnail: {
      type: String,
      required: true,
      trim: true
    },
    is_standalone: Boolean
  },
  { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } }
);

const Scenario = mongoose.model<Scenario>('scenario', ScenarioSchema);

export default Scenario;
