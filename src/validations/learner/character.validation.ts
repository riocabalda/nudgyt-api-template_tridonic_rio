import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

export const GetScenarioCharactersSchema = z.object({
  scenarioNum: z.coerce.number()
});

const getScenarioCharacters = validateRequest({
  query: GetScenarioCharactersSchema
});

export default {
  getScenarioCharacters
};
