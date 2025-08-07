import { StatusCodes } from 'http-status-codes';
import { TypedRequestBody } from 'zod-express-middleware';
import asyncWrapper from '../../helpers/async-wrapper';
import transcriptService from '../../services/learner/transcript.service';
import createResponse from '../../utils/create-response';
import { CreateTranscriptSchema } from '../../validations/learner/transcript.validation';

const createTranscript = asyncWrapper(
  async (req: TypedRequestBody<typeof CreateTranscriptSchema>, res) => {
    const userId = req.user.id;
    const { fromType, simulationId, dialogueValue } = req.body;
    const { characterId, characterName } = req.body;

    const transcript = await transcriptService.createTranscript({
      dialogueValue,
      fromType,
      simulationId,
      userId,
      characterId,
      characterName
    });

    const response = createResponse({
      data: transcript
    });

    res.status(StatusCodes.CREATED).json(response);
  }
);

const getTranscriptsBySimulationId = asyncWrapper(async (req, res) => {
  const simulationId = req.params.id;

  const transcripts =
    await transcriptService.getTranscriptBySimulationId(simulationId);

  const response = createResponse({
    data: transcripts
  });
  res.json(response);
});

export default {
  createTranscript,
  getTranscriptsBySimulationId
};
