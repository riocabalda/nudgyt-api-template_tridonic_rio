import mongoose, { Types } from 'mongoose';
import messages from '../../constants/response-messages';
import Survey, { SurveyTypeLean } from '../../models/survey.model';
import { withFromAndTo } from '../../utils/with-from-to';
import { AverageSurveySchema } from '../../validations/admin/survey.validation';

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

async function getSurveyById(id: string) {
  const survey = await Survey.findById(id);

  if (!survey) throw Error(messages.SURVEY_NOT_FOUND);

  return survey;
}

async function getAverageSurvey(caseId: string) {
  const caseIdObj = new mongoose.Types.ObjectId(caseId);
  const aggregation = await Survey.aggregate([
    { $match: { scenario_id: caseIdObj } },
    {
      $group: {
        _id: null,
        useful: { $avg: '$useful' },
        easy: { $avg: '$easy' },
        confident: { $avg: '$confident' }
      }
    }
  ]);

  const { data: averageSurvey } = AverageSurveySchema.safeParse(
    aggregation[0]
  );
  if (averageSurvey === undefined) {
    return null;
  }

  averageSurvey satisfies Pick<
    SurveyTypeLean,
    'useful' | 'easy' | 'confident'
  >;

  return averageSurvey;
}

export default {
  getSurveys,
  getSurveyById,
  getAverageSurvey
};
