import mongoose, { Schema } from 'mongoose';

type LogType = {
  user_id: string;
  model: string;
  action: string;
  details?: string;
};

const LogSchema = new Schema<LogType>(
  {
    user_id: { type: String, required: true, trim: true },
    model: { type: String, required: true, trim: true },
    action: { type: String, required: true, trim: true },
    details: {
      type: String,
      required: false,
      trim: true,
      default: null
    }
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
  }
);

const Log = mongoose.model('log', LogSchema);

/** https://mongoosejs.com/docs/typescript/virtuals.html */
type LogDocument = ReturnType<(typeof Log)['hydrate']>;

export type { LogDocument, LogType };
export default Log;
