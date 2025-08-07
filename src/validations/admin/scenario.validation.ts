import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

const CreateScenarioSchema = z.object({
  scenario_number: z.number(),
  title: z.string(),
  summary: z.string()
});

const createScenario = validateRequest({ body: CreateScenarioSchema });

export type CreateScenarioType = z.infer<typeof CreateScenarioSchema>;

export default {
  createScenario
};
