import asyncWrapper from '../../helpers/async-wrapper';
import scenarioService from '../../services/admin/scenario.service';
import createResponse from '../../utils/create-response';

const getScenarios = asyncWrapper(async (req, res, next) => {
  const scenarios = await scenarioService.getScenarios();
  const response = createResponse({ data: scenarios });
  res.json(response);
});

const getScenarioById = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;
  const scenario = await scenarioService.getScenarioById(id);
  const response = createResponse({ data: scenario });
  res.json(response);
});

const createScenario = asyncWrapper(async (req, res, next) => {
  const scenarioData = req.body;
  const newScenario = await scenarioService.createScenario(
    scenarioData
  );
  const response = createResponse({ data: newScenario });
  res.json(response);
});

const getScenarioMetrics = asyncWrapper(async (req, res, next) => {
  const { startDate, endDate } = req.query as {
    startDate: string;
    endDate: string;
  };
  const data = await scenarioService.getScenarioMetrics({
    startDate,
    endDate
  });
  const response = createResponse({ data });
  res.json(response);
});

const getScenarioStats = asyncWrapper(async (req, res, next) => {
  const data = await scenarioService.getScenarioStats();
  const response = createResponse({ data });
  res.json(response);
});

const getScenarioLearners = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;
  const data = await scenarioService.getScenarioLearners(id);
  const response = createResponse({ data });
  res.json(response);
});

export default {
  getScenarios,
  getScenarioById,
  createScenario,
  getScenarioMetrics,
  getScenarioStats,
  getScenarioLearners
};
