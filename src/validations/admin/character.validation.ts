import z from 'zod';
import { validateRequest } from 'zod-express-middleware';

export const GetScenarioCharactersSchema = z.object({
  scenarioNum: z.coerce.number()
});

export const CreateCharacterSchema = z.object({
  character_id: z.string(),
  name: z.string(),
  scenario_numbers: z.string()
});
export const CreateCharacterFilesSchema = z.object({
  image: z.object({ filename: z.string() }).array()
});

export const EditCharacterSchema = z.object({
  character_id: z.string(), // Required for identifying
  name: z.string().optional(),
  scenario_numbers: z.string().optional()
});
export const EditCharacterFilesSchema = z
  .object({
    image: z.object({ filename: z.string() }).array()
  })
  .optional();

export const DeleteCharacterSchema = z.object({
  character_id: z.string()
});

const ScenarioNumbersSchema = z.number().array();

export function parseScenarioNumbers(raw?: string) {
  if (raw === undefined) {
    return { success: true, data: undefined } as const;
  }

  try {
    const parsedUntyped = JSON.parse(raw);
    const parsed = ScenarioNumbersSchema.parse(parsedUntyped);

    return { success: true, data: parsed } as const;
  } catch (error) {
    return {
      success: false,
      error: new Error('Failed parsing scenario numbers')
    } as const;
  }
}

const getScenarioCharacters = validateRequest({
  query: GetScenarioCharactersSchema
});

const createCharacter = validateRequest({
  body: CreateCharacterSchema
});

const editCharacter = validateRequest({
  body: EditCharacterSchema
});

const deleteCharacter = validateRequest({
  body: DeleteCharacterSchema
});

export default {
  getScenarioCharacters,
  createCharacter,
  editCharacter,
  deleteCharacter
};
