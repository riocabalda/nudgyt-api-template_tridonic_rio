import asyncWrapper from '../../helpers/async-wrapper';
import scenarioService from '../../services/learner/scenario.service';
import createResponse from '../../utils/create-response';

const getScenarios = asyncWrapper(async (req, res, next) => {
  const scenarios = await scenarioService.getScrenarios();
  const response = createResponse({ data: scenarios });

  res.json(response);
});

const getScenarioExperience = asyncWrapper(async (req, res, next) => {
  const data = await scenarioService.getScenarioExperience(
    req.user._id
  );
  const response = createResponse({ data });
  res.json(response);
});

const getScenarioById = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;
  const scenario = await scenarioService.getScrenarioById(
    req.user._id,
    id
  );

  const response = createResponse({ data: scenario });

  res.json(response);
});

const getScenariosCurrentStatus = asyncWrapper(
  async (req, res, next) => {
    const scenario = await scenarioService.getScenariosCurrentStatus(
      req.user._id
    );

    const response = createResponse({ data: scenario });

    res.json(response);
  }
);

export default {
  getScenarios,
  getScenarioExperience,
  getScenarioById,
  getScenariosCurrentStatus
};
