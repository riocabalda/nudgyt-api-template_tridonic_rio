import Character, { CharacterType } from '../../models/character.model';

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

export default {
  getCharacters,
  getScenarioCharacters
};
