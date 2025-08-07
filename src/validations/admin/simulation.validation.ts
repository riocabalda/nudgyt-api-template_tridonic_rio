import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

export const GetSimulationResultsSchema = z.object({
  id: z.string()
});

const getSimulationResults = validateRequest({
  params: GetSimulationResultsSchema
});

export default {
  getSimulationResults
};
