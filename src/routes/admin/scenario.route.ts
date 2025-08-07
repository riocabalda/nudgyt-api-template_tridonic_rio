import express from 'express';
import scenarioController from '../../controllers/admin/scenario.controller';

const router = express.Router();

router.get('/', scenarioController.getScenarios);
router.get('/metrics', scenarioController.getScenarioMetrics);
router.get('/stats', scenarioController.getScenarioStats);
router.get('/:id', scenarioController.getScenarioById);
router.get('/:id/learners', scenarioController.getScenarioLearners);
// router.post('/', scenarioController.createScenario);

export default router;
