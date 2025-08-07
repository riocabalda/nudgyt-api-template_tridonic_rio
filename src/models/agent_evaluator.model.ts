import mongoose, { Schema } from 'mongoose';

const Agent_EvaluatorSchema = new Schema({
  simulation_id: { type: mongoose.Types.ObjectId, required: true },
  transcript_tips_prompt1: String,
  transcript_tips_prompt2: String,
  transcript_tips_prompt3: String
});

const Agent_Evaluator = mongoose.model(
  'Agent_Evaluator',
  Agent_EvaluatorSchema,
  'Agent_Evaluator' // Force collection name as it is from Nudgyt
);

export default Agent_Evaluator;
