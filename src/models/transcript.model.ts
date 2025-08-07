import mongoose, { Document, ObjectId } from 'mongoose';
import './character.model'; // Let Mongoose know about the AI model as it is not [yet] used anywhere

export const FROM_TYPES = {
  USER: 'user',
  CHARACTER: 'character'
} as const;
export const TO_TYPES = {
  USER: 'user',
  CHARACTER: 'character'
} as const;

export type TranscriptCommentTypeLean = {
  from: mongoose.Types.ObjectId;
  from_type: string;
  text: string;
};
export type TranscriptTypeLean = {
  from: ObjectId | null;
  from_type: string;
  to?: ObjectId | null;
  to_type?: string;
  simulation_id: ObjectId;
  dialogue_value: string;
  comments: TranscriptCommentTypeLean[];
};

export type TranscriptType = Document & TranscriptTypeLean;

const TranscriptCommentSchema = new mongoose.Schema(
  {
    from: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'from_type'
    },
    from_type: {
      type: String,
      required: true,
      enum: ['user', 'character']
    },
    text: String
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

const TranscriptSchema = new mongoose.Schema(
  {
    from: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'from_type',
      default: null
    },
    from_type: {
      type: String,
      required: true,
      enum: [FROM_TYPES.CHARACTER, FROM_TYPES.USER],
      default: FROM_TYPES.USER
    },
    to: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'to_type',
      default: null
    },
    to_type: {
      type: String,
      required: true,
      enum: [TO_TYPES.CHARACTER, TO_TYPES.USER],
      default: TO_TYPES.CHARACTER
    },
    simulation_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'simulation'
    },
    dialogue_value: { type: String, required: true, trim: true },
    comments: [TranscriptCommentSchema]
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

const Transcript = mongoose.model<TranscriptType>(
  'transcript',
  TranscriptSchema
);

export default Transcript;
