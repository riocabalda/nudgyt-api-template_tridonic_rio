import createHttpError from 'http-errors';
import mongoose from 'mongoose';
import resultsHelper, {
  AdminSimulationResults,
  HARD_CODED_DATA
} from '../../helpers/simulation-results';
import Scenario from '../../models/scenario.model';
import Simulation from '../../models/simulation.model';
import Survey from '../../models/survey.model';
import Transcript from '../../models/transcript.model';
import User from '../../models/user.model';

async function getSimulationResults(simId: string) {
  let simIdObj: mongoose.Types.ObjectId;
  try {
    simIdObj = new mongoose.Types.ObjectId(simId);
  } catch {
    throw createHttpError.BadRequest();
  }

  const simulation = await Simulation.findOne({
    _id: simIdObj,
    ended_at: { $ne: null } // Simulation must be finished
  }).lean();
  if (simulation === null) {
    throw createHttpError.NotFound();
  }

  const scenario = await Scenario.findById(
    simulation.scenario_id
  ).lean();
  if (scenario === null) {
    throw createHttpError.NotFound(); // Should be impossible...
  }

  const learnerDoc = await User.findById(simulation.learner_id).lean();
  if (learnerDoc === null) {
    throw createHttpError.NotFound();
  }
  const learner: AdminSimulationResults['learner'] = {
    _id: String(learnerDoc._id),
    fullname: learnerDoc.fullname,
    email: learnerDoc.email,
    user_type: learnerDoc.user_type
  };

  const { allAttempts, previousAttempt, nextAttempt } =
    await resultsHelper.findAllAttempts(
      simulation.learner_id,
      simulation.scenario_id,
      simId
    );

  const score = HARD_CODED_DATA.scenario_score;
  const isCompetent = resultsHelper.isCompetent(score);
  const percentile = HARD_CODED_DATA.percentile;

  const softSkills = await resultsHelper.getSoftSkillsdata(simIdObj);
  const transcripts = await Transcript.find(
    { simulation_id: simIdObj },
    undefined,
    { sort: { created_at: 1 } } // Ensure sorted from oldest to newest
  )
    .populate({
      path: 'from',

      /** `fullname` for users, `name` for AI characters */
      select: 'fullname name'
    })
    .populate({
      path: 'to',

      /** `fullname` for users, `name` for AI characters */
      select: 'fullname name'
    })
    .populate({
      path: 'comments.from',
      select: 'fullname email'
    })
    .lean();

  const survey = await Survey.findOne({
    simulation_id: simIdObj
  }).lean();

  const results: AdminSimulationResults = {
    /** Can optimize response size by giving only index of requested simulation/scenario */
    ...{ simulation, scenario, learner },

    ...{ allAttempts, previousAttempt, nextAttempt },
    ...{ score, isCompetent, percentile },
    ...{ softSkills, transcripts },

    /** Miscellaneous data */
    ...{ survey }
  };

  return results;
}

export default {
  getSimulationResults
};
