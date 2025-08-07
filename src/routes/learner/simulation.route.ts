import express from 'express';
import simulationController from '../../controllers/learner/simulation.controller';
import simulationValidation from '../../validations/learner/simulation.validation';

const router = express.Router();

router.get('/user', simulationController.getSimulationsByUser);

router.post(
  '/start',
  simulationValidation.startSimulation,
  simulationController.startSimulation
);

router.get(
  '/:id',
  simulationValidation.getSimulationById,
  simulationController.getSimulationById
);

router.get(
  '/:id/results',
  simulationValidation.getSimulationResults,
  simulationController.getSimulationResults
);

router.patch(
  '/:id/stop',
  simulationValidation.stopSimulation,
  simulationController.stopSimulation
);

router.patch(
  '/:id/cancel',
  simulationValidation.cancelSimulation,
  simulationController.cancelSimulation
);

router.get(
  '/:id/previous-attempts',
  simulationValidation.getPreviousSimulations,
  simulationController.getPreviousSimulations
);

export default router;
