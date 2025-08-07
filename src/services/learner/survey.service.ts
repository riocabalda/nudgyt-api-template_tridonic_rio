import { Types } from 'mongoose';
import Survey, { SurveyType } from '../../models/survey.model';
import Simulation from '../../models/simulation.model';
import createHttpError from 'http-errors';
import messages from '../../constants/response-messages';
import { withFromAndTo } from '../../utils/with-from-to';

async function getSurveys(
  learnerId: Types.ObjectId | undefined,
  scenarioId: Types.ObjectId | undefined,
  simulationId: Types.ObjectId | undefined
) {
  let query: any = {};
  const andQueries = [];

  andQueries.push({ deleted_at: { $eq: null } });

  if (simulationId) {
    andQueries.push({ simulation_id: { $eq: simulationId } });
  }

  if (scenarioId) {
    andQueries.push({ scenario_id: { $eq: scenarioId } });
  }

  if (learnerId) {
    andQueries.push({ learner_id: { $eq: learnerId } });
  }

  if (andQueries.length) {
    query = { $and: andQueries };
  }

  let surveys = await Survey.paginate(query);

  surveys = withFromAndTo(surveys);
  return surveys;
}

async function createSurvey(
  surveyData: Partial<SurveyType>,
  userId: Types.ObjectId
) {
  const { simulation_id } = surveyData;

  const simulation = await Simulation.findById(simulation_id);

  if (!simulation)
    throw createHttpError.NotFound(messages.SURVEY_NOT_FOUND);

  const newSurvey = Survey.create({
    ...surveyData,
    scenario_id: simulation.scenario_id,
    creator: userId
  });

  return newSurvey;
}

export default {
  getSurveys,
  createSurvey
};
