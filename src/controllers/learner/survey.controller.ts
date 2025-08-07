import { Types } from 'mongoose';
import asyncWrapper from '../../helpers/async-wrapper';
import surveyService from '../../services/learner/survey.service';
import createResponse from '../../utils/create-response';

const getSurveys = asyncWrapper(async (req, res, next) => {
  const { scenario_id, learner_id, simulation_id } = req.query;

  const learnerId: Types.ObjectId | undefined = learner_id
    ? new Types.ObjectId(learner_id as string)
    : undefined;
  const scenarioId: Types.ObjectId | undefined = scenario_id
    ? new Types.ObjectId(scenario_id as string)
    : undefined;
  const simulationId: Types.ObjectId | undefined = simulation_id
    ? new Types.ObjectId(simulation_id as string)
    : undefined;

  const surveys = await surveyService.getSurveys(
    learnerId,
    scenarioId,
    simulationId
  );

  const response = createResponse({
    customFields: surveys
  });

  res.json(response);
});

const createSurvey = asyncWrapper(async (req, res, next) => {
  const surveyData = req.body;

  const newSurvey = await surveyService.createSurvey(
    surveyData,
    req.user.id
  );

  const response = createResponse({ data: newSurvey });

  res.json(response);
});

export default {
  getSurveys,
  createSurvey
};
