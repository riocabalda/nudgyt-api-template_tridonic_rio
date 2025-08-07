import express from 'express';
import transcriptValidation from '../../validations/learner/transcript.validation';
import transcriptController from '../../controllers/learner/transcript.controller';

const router = express.Router();

router.get(
  '/:id',
  transcriptValidation.getTranscriptsBySimulationId,
  transcriptController.getTranscriptsBySimulationId
);

router.post(
  '/',
  transcriptValidation.createTranscript,
  transcriptController.createTranscript
);

export default router;
