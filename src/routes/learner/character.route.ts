import express from 'express';
import characterController from '../../controllers/learner/character.controller';
import characterValidation from '../../validations/learner/character.validation';

const router = express.Router();

router.get('/', characterController.getCharacters);

router.get(
  '/scenario',
  characterValidation.getScenarioCharacters,
  characterController.getScenarioCharacters
);

export default router;
