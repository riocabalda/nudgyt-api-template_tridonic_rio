import { Types } from 'mongoose';
import { TypedRequestQuery } from 'zod-express-middleware';
import asyncWrapper from '../../helpers/async-wrapper';
import surveyService from '../../services/admin/survey.service';
import createResponse from '../../utils/create-response';
import { GetAverageSurveySchema } from '../../validations/admin/survey.validation';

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

const getSurveyById = asyncWrapper(async (req, res, next) => {
  const { id } = req.params;

  const survey = await surveyService.getSurveyById(id);

  const response = createResponse({
    data: survey
  });

  res.json(response);
});

const getAverageSurvey = asyncWrapper(
  async (
    req: TypedRequestQuery<typeof GetAverageSurveySchema>,
    res,
    next
  ) => {
    const { scenario_id } = req.query;

    const averageSurvey = await surveyService.getAverageSurvey(
      scenario_id
    );

    const response = createResponse({
      data: averageSurvey
    });
    res.json(response);
  }
);

export default {
  getSurveys,
  getSurveyById,
  getAverageSurvey
};
