import createHttpError from 'http-errors';
import Character, { CharacterType } from '../../models/character.model';
import uploaderService from '../uploader.service';

async function getCharacters() {
  const characterDocs = await Character.find().lean();

  const characters: CharacterType[] = characterDocs.map((doc) => {
    const avatar = doc.avatar ?? undefined;
    return { ...doc, avatar };
  });

  return characters;
}

async function getScenarioCharacters(scenarioNum: number) {
  const characterDocs = await Character.find({
    scenario_numbers: scenarioNum
  }).lean();

  const characters: CharacterType[] = characterDocs.map((doc) => {
    const avatar = doc.avatar ?? undefined;
    return { ...doc, avatar };
  });

  return characters;
}

async function createCharacter(data: CharacterType) {
  const { character_id } = data;

  const existingCharacter = await Character.findOne({
    character_id
  }).lean();
  if (existingCharacter !== null) {
    await uploaderService.deleteFile(`public/${data.avatar}`);

    throw createHttpError.Conflict('Character already exists');
  }

  const newCharacterDoc = await Character.create(data);
  if (!newCharacterDoc) {
    await uploaderService.deleteFile(`public/${data.avatar}`);

    throw createHttpError.InternalServerError(
      'Failed creating character'
    );
  }

  const avatar = newCharacterDoc.avatar ?? undefined;
  const newCharacter: CharacterType = {
    ...newCharacterDoc.toObject(),
    avatar
  };

  return newCharacter;
}

async function editCharacter(
  character_id: string,
  data: Partial<CharacterType>
) {
  const existingCharacter = await Character.findOne({
    character_id
  }).lean();
  if (existingCharacter === null) {
    await uploaderService.deleteFile(`public/${data.avatar}`);

    throw createHttpError.NotFound();
  }

  const updatedCharacterDoc = await Character.findOneAndUpdate(
    { character_id },
    data,
    { returnDocument: 'after' } // Give updated document
  ).lean();
  if (updatedCharacterDoc === null) {
    await uploaderService.deleteFile(`public/${data.avatar}`);

    throw createHttpError.InternalServerError(
      'Failed updating character'
    );
  }

  const newAvatar = data.avatar ?? undefined;
  const previousAvatar = existingCharacter.avatar ?? undefined;
  /** Delete previous avatar if new is provided */
  if (newAvatar !== undefined && previousAvatar !== undefined) {
    await uploaderService.deleteFile(`public/${previousAvatar}`);
  }

  const avatar = updatedCharacterDoc.avatar ?? undefined;
  const updatedCharacter: CharacterType = {
    ...updatedCharacterDoc,
    avatar
  };

  return updatedCharacter;
}

async function deleteCharacter(character_id: string) {
  const deletedCharacterDoc = await Character.findOneAndDelete({
    character_id
  });
  if (deletedCharacterDoc === null) throw createHttpError.NotFound();

  /** Also delete avatar */
  const avatar = deletedCharacterDoc.avatar ?? undefined;
  if (avatar !== undefined) {
    await uploaderService.deleteFile(`public/${avatar}`);
  }
}

export default {
  getCharacters,
  getScenarioCharacters,
  createCharacter,
  editCharacter,
  deleteCharacter
};
