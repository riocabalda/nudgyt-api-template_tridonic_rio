import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

export const GetSimulationResultsSchema = z.object({
  id: z.string()
});

const startSimulation = validateRequest({
  body: z.object({
    scenarioId: z.string()
  })
});

const stopSimulation = validateRequest({
  params: z.object({
    id: z.string()
  })
});
const cancelSimulation = validateRequest({
  params: z.object({
    id: z.string()
  })
});

const getSimulationById = validateRequest({
  params: z.object({
    id: z.string()
  })
});

const getSimulationResults = validateRequest({
  params: GetSimulationResultsSchema
});

const getPreviousSimulations = validateRequest({
  params: z.object({
    id: z.string()
  })
});

export default {
  startSimulation,
  stopSimulation,
  cancelSimulation,
  getSimulationById,
  getSimulationResults,
  getPreviousSimulations
};
