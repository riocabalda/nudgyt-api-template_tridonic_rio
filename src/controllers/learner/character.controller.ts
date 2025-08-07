import { TypedRequestQuery } from 'zod-express-middleware';
import asyncWrapper from '../../helpers/async-wrapper';
import characterService from '../../services/learner/character.service';
import createResponse from '../../utils/create-response';
import { GetScenarioCharactersSchema } from '../../validations/learner/character.validation';

const getCharacters = asyncWrapper(async (req, res, next) => {
  const characters = await characterService.getCharacters();

  const response = createResponse({ data: characters });
  res.json(response);
});

const getScenarioCharacters = asyncWrapper(
  async (
    req: TypedRequestQuery<typeof GetScenarioCharactersSchema>,
    res,
    next
  ) => {
    const { scenarioNum } = req.query;

    const characters = await characterService.getScenarioCharacters(
      scenarioNum
    );

    const response = createResponse({ data: characters });
    res.json(response);
  }
);

export default {
  getCharacters,
  getScenarioCharacters
};
