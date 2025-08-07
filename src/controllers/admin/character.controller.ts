import createHttpError from 'http-errors';
import {
  TypedRequestBody,
  TypedRequestQuery
} from 'zod-express-middleware';
import asyncWrapper from '../../helpers/async-wrapper';
import { CharacterType } from '../../models/character.model';
import characterService from '../../services/admin/character.service';
import createResponse from '../../utils/create-response';
import {
  CreateCharacterFilesSchema,
  CreateCharacterSchema,
  DeleteCharacterSchema,
  EditCharacterFilesSchema,
  EditCharacterSchema,
  GetScenarioCharactersSchema,
  parseScenarioNumbers
} from '../../validations/admin/character.validation';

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

const createCharacter = asyncWrapper(
  async (
    req: TypedRequestBody<typeof CreateCharacterSchema>,
    res,
    next
  ) => {
    const data: CharacterType = {
      ...req.body,
      scenario_numbers: []
    };

    const { data: scenarioNumbers } = parseScenarioNumbers(
      req.body.scenario_numbers
    );
    if (scenarioNumbers === undefined) {
      throw createHttpError.BadRequest();
    }
    data.scenario_numbers = scenarioNumbers;

    const { data: files } = CreateCharacterFilesSchema.safeParse(
      req.files
    );
    if (files === undefined) {
      throw createHttpError.BadRequest();
    }
    if (files.image.length !== 1) {
      throw createHttpError.BadRequest('Unexpected image file count');
    }
    data.avatar = `/images/${files.image[0].filename}`;

    const newCharacter = await characterService.createCharacter(data);

    const response = createResponse({ data: newCharacter });
    res.json(response);
  }
);

const editCharacter = asyncWrapper(
  async (
    req: TypedRequestBody<typeof EditCharacterSchema>,
    res,
    next
  ) => {
    const { character_id } = req.body;
    const data: Partial<CharacterType> = {
      ...req.body,
      scenario_numbers: undefined
    };

    const { data: scenarioNumbers, success: isScenarioNumbersSuccess } =
      parseScenarioNumbers(req.body.scenario_numbers);
    if (!isScenarioNumbersSuccess) {
      throw createHttpError.BadRequest();
    }
    data.scenario_numbers = scenarioNumbers;

    const { data: files } = EditCharacterFilesSchema.safeParse(
      req.files
    );
    if (files !== undefined) {
      if (files.image.length !== 1) {
        throw createHttpError.BadRequest('Unexpected image file count');
      }

      data.avatar = `/images/${files.image[0].filename}`;
    }

    const editedCharacter = await characterService.editCharacter(
      character_id,
      data
    );

    const response = createResponse({ data: editedCharacter });
    res.json(response);
  }
);

const deleteCharacter = asyncWrapper(
  async (
    req: TypedRequestBody<typeof DeleteCharacterSchema>,
    res,
    next
  ) => {
    const { character_id } = req.body;

    await characterService.deleteCharacter(character_id);

    const response = createResponse({ data: true });
    res.json(response);
  }
);

export default {
  getCharacters,
  getScenarioCharacters,
  createCharacter,
  editCharacter,
  deleteCharacter
};
