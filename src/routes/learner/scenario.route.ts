import express from 'express';
import scenarioController from '../../controllers/learner/scenario.controller';
const router = express.Router();

router.get('/', scenarioController.getScenarios)
router.get('/experience', scenarioController.getScenarioExperience)
router.get('/scenarios-current-status', scenarioController.getScenariosCurrentStatus)
router.get('/:id', scenarioController.getScenarioById);

export default router;

