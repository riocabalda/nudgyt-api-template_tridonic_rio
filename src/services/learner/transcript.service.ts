import createHttpError from 'http-errors';
import mongoose from 'mongoose';
import messages from '../../constants/response-messages';
import Character from '../../models/character.model';
import Simulation from '../../models/simulation.model';
import Transcript, { TO_TYPES } from '../../models/transcript.model';
import { populateComments } from '../../utils/populate-transcript';
import logService from '../log.service';

async function determineTranscriptSenderObjectId(args: {
  fromType: 'user' | 'character';
  userId: string;
  characterId: string;
  characterName: string;
}) {
  const { fromType, userId, characterId, characterName } = args;

  if (fromType === 'user') {
    return new mongoose.Types.ObjectId(userId);
  }

  fromType satisfies 'character';

  /** Find character by Nudgyt ID */
  const characterDocById = await Character.findOne({
    character_id: characterId
  });
  if (characterDocById !== null) {
    return characterDocById._id;
  }

  /** As a fallback, find character by name */
  const characterDocByName = await Character.findOne({
    name: characterName
  });
  if (characterDocByName !== null) {
    return characterDocByName._id;
  }

  return null;
}

async function determineTranscriptRecipient(args: {
  fromType: 'user' | 'character';
  userId: string;
  characterId: string;
}) {
  const { fromType, userId, characterId } = args;

  if (fromType === 'character') {
    return {
      to_type: TO_TYPES.USER,
      to: new mongoose.Types.ObjectId(userId)
    };
  }

  fromType satisfies 'user';

  /** Find character by Nudgyt ID */
  const characterDocById = await Character.findOne({
    character_id: characterId
  });

  return {
    to_type: TO_TYPES.CHARACTER,
    to: characterDocById?._id ?? null
  };
}

async function createTranscript({
  simulationId,
  fromType,
  dialogueValue,
  userId,
  characterId,
  characterName
}: {
  simulationId: string;
  fromType: 'user' | 'character';
  dialogueValue: string;
  userId: string;
  characterId: string;
  characterName: string;
}) {
  const existingSimulation = await Simulation.findById(simulationId);

  if (!existingSimulation) {
    throw createHttpError.NotFound(messages.SIMULATION_NOT_FOUND);
  }

  const from = await determineTranscriptSenderObjectId({
    fromType,
    userId,
    characterId,
    characterName
  });
  const { to, to_type } = await determineTranscriptRecipient({
    fromType,
    userId,
    characterId
  });

  const newTranscript = await Transcript.create({
    from,
    simulation_id: existingSimulation._id,
    from_type: fromType,
    dialogue_value: dialogueValue,
    to,
    to_type
  });

  await logService.createLog({
    user_id: userId,
    model: Transcript.modelName,
    action: messages.TRANSCRIPT_CREATED
  });

  return newTranscript;
}

async function getTranscriptBySimulationId(simulationId: string) {
  const transcripts = await Transcript.find({
    simulation_id: simulationId
  })
    .populate({
      path: 'from',
      select: 'fullname email name'
    })
    .populate({
      path: 'to',
      select: 'fullname name'
    });

  const fullyPopulatedTranscripts = await populateComments(transcripts);

  return fullyPopulatedTranscripts;
}

export default { createTranscript, getTranscriptBySimulationId };
