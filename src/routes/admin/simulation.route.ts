import { Router } from 'express';
import simulationController from '../../controllers/admin/simulation.controller';
import simulationValidation from '../../validations/admin/simulation.validation';

const router = Router();

router.get(
  '/:id/results',
  simulationValidation.getSimulationResults,
  simulationController.getSimulationResults
);

export default router;
