import { StatusCodes } from 'http-status-codes';
import { TypedRequestParams } from 'zod-express-middleware';
import asyncWrapper from '../../helpers/async-wrapper';
import simulationService from '../../services/learner/simulation.service';
import createResponse from '../../utils/create-response';
import { GetSimulationResultsSchema } from '../../validations/learner/simulation.validation';

const startSimulation = asyncWrapper(async (req, res, next) => {
  const { scenarioId } = req.body;
  const simulation = await simulationService.startSimulation(
    scenarioId,
    req.user.id
  );
  const response = createResponse({
    data: simulation
  });

  res.status(StatusCodes.CREATED).json(response);
});

const stopSimulation = asyncWrapper(async (req, res, next) => {
  const simulationId = req.params.id;
  const userId = req.user.id;

  const updatedSimulation = await simulationService.stopSimulation(
    simulationId,
    userId
  );

  const response = createResponse({
    data: updatedSimulation
  });

  res.json(response);
});

const cancelSimulation = asyncWrapper(async (req, res, next) => {
  const simulationId = req.params.id;
  const userId = req.user.id;

  const updatedSimulation = await simulationService.cancelSimulation(
    simulationId,
    userId
  );

  const response = createResponse({
    data: updatedSimulation
  });

  res.json(response);
});

const getSimulationById = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;

  const simulation = await simulationService.getSimulationById(id);

  const response = createResponse({
    data: simulation
  });

  res.json(response);
});

const getSimulationResults = asyncWrapper(
  async (
    req: TypedRequestParams<typeof GetSimulationResultsSchema>,
    res,
    next
  ) => {
    const { id } = req.params;

    const results = await simulationService.getSimulationResults(id);

    const response = createResponse({
      data: results
    });
    res.json(response);
  }
);

const getSimulationsByUser = asyncWrapper(async (req, res, next) => {
  const userId = req.user.id;

  const simulationsAttempt =
    await simulationService.getSimulationsByUser(userId);

  const response = createResponse({
    data: simulationsAttempt
  });

  res.json(response);
});

const getPreviousSimulations = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;
  const learnerId = req.user._id;
  const { page } = req.query;

  const allPreviousAttempts =
    await simulationService.getPreviousSimulations({
      learnerId: String(learnerId),
      scenarioId: String(id),
      page: Number(String(page))
    });

  const response = createResponse({
    customFields: allPreviousAttempts
  });

  res.json(response);
});

export default {
  startSimulation,
  stopSimulation,
  cancelSimulation,
  getSimulationById,
  getSimulationResults,
  getSimulationsByUser,
  getPreviousSimulations
};
