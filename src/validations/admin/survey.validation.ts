import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

export const AverageSurveySchema = z.object({
  confident: z.number(),
  useful: z.number(),
  easy: z.number()
});

export const GetAverageSurveySchema = z.object({
  scenario_id: z.string()
});

const getAverageSurvey = validateRequest({
  query: GetAverageSurveySchema
});

const getSurveys = validateRequest({
  query: z.object({
    learner_id: z.string().optional(),
    scenario_id: z.string().optional(),
    simulation_id: z.string().optional()
  })
});

const getSurveyById = validateRequest({
  params: z.object({
    id: z.string()
  })
});

export default {
  getAverageSurvey,
  getSurveys,
  getSurveyById
};
