import z from 'zod';
import { validateRequest } from 'zod-express-middleware';
import { FROM_TYPES } from '../../models/transcript.model';

export const CreateTranscriptSchema = z.object({
  simulationId: z.string(),
  dialogueValue: z.string(),
  fromType: z.enum([FROM_TYPES.USER, FROM_TYPES.CHARACTER]),
  characterId: z.string(),
  characterName: z.string()
});

const createTranscript = validateRequest({
  body: CreateTranscriptSchema
});

const getTranscriptsBySimulationId = validateRequest({
  params: z.object({
    id: z.string()
  })
});

export default {
  createTranscript,
  getTranscriptsBySimulationId
};
