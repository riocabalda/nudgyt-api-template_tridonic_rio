import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

const getSurveys = validateRequest({
  query: z.object({
    learner_id: z.string().optional(),
    scenario_id: z.string().optional(),
    simulation_id: z.string().optional()
  })
});

const createSurvey = validateRequest({
  body: z.object({
    simulation_id: z.string(),
    useful: z.number().int().min(1).max(6),
    easy: z.number().int().min(1).max(6),
    confident: z.number().int().min(1).max(6),
    comment: z.string().min(1, 'Comment is required')
  })
});

export default {
  getSurveys,
  createSurvey
};
