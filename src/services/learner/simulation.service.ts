import createHttpError from 'http-errors';
import mongoose from 'mongoose';
import messages from '../../constants/response-messages';
import resultsHelper, {
  HARD_CODED_DATA,
  LearnerSimulationResults
} from '../../helpers/simulation-results';
import Request from '../../models/request.model';
import Scenario from '../../models/scenario.model';
import Simulation from '../../models/simulation.model';
import Transcript from '../../models/transcript.model';
import User from '../../models/user.model';
import dayjsUTCDate from '../../utils/dayjs-utc-date';
import getUserTimeRemaining from '../../utils/get-user-time-remaining';
import { withFromAndTo } from '../../utils/with-from-to';

async function startSimulation(scenarioId: string, userId: string) {
  const userSimulations = await Simulation.find({ learner_id: userId });

  const user = await User.findById(userId);

  const runningSimulation = await Simulation.findOne({
    learner_id: new mongoose.Types.ObjectId(userId),
    scenario_id: new mongoose.Types.ObjectId(scenarioId),
    started_at: { $ne: null },
    ended_at: null,
    cancelled_at: null
  });

  const userTotalTime = user?.total_time || 0;

  const userTimeRemaining = getUserTimeRemaining(
    userSimulations,
    userTotalTime
  );

  if (!userTimeRemaining) throw createHttpError.BadRequest();

  if (runningSimulation) return runningSimulation;

  const createdSimulation = await Simulation.create({
    learner_id: userId,
    scenario_id: scenarioId,
    started_at: new Date()
  });

  return createdSimulation;
}

async function stopSimulation(
  simulationId: string,
  userId: string
): Promise<{ message: string }> {
  const existingSimulation = await Simulation.findOne({
    _id: new mongoose.Types.ObjectId(simulationId),
    learner_id: new mongoose.Types.ObjectId(userId)
  });

  if (!existingSimulation) throw Error(messages.SIMULATION_NOT_FOUND);

  if (existingSimulation.ended_at)
    throw Error(messages.SIMULATION_ENDED);

  await Simulation.findByIdAndUpdate(simulationId, {
    ended_at: new Date()
  });

  return { message: messages.SIMULATION_UPDATED };
}

async function cancelSimulation(
  simulationId: string,
  userId: string
): Promise<{ message: string }> {
  const existingSimulation = await Simulation.findOne({
    _id: new mongoose.Types.ObjectId(simulationId),
    learner_id: new mongoose.Types.ObjectId(userId)
  });

  if (!existingSimulation) throw Error(messages.SIMULATION_NOT_FOUND);

  if (existingSimulation.cancelled_at)
    throw Error(messages.SIMULATION_CANCELLED);

  await Simulation.findByIdAndUpdate(simulationId, {
    cancelled_at: new Date()
  });

  return { message: messages.SIMULATION_UPDATED };
}

async function getSimulationById(id: string) {
  const simulation = await Simulation.findById(id);

  if (!simulation) throw Error(messages.SIMULATION_NOT_FOUND);

  return simulation;
}

async function pauseSimulationTime(simulationId: string) {
  const simulation = (await Simulation.findById(simulationId)) as any;

  if (
    (simulation?.started_at &&
      simulation?.resumed_at.length === 0 &&
      simulation?.paused_at.length === 0) ||
    (simulation?.started_at &&
      simulation?.resumed_at.length >= simulation?.paused_at.length)
  ) {
    const updatedSimulation = await Simulation.findByIdAndUpdate(
      simulationId,
      { $push: { paused_at: dayjsUTCDate() } },
      {
        new: true
      }
    );

    if (!updatedSimulation) throw createHttpError.NotFound();
  }
}

async function resumeSimulationTime(simulationId: string) {
  const simulation = (await Simulation.findById(simulationId)) as any;

  if (
    simulation?.started_at &&
    simulation?.paused_at.length > simulation?.resumed_at.length
  ) {
    const updatedSimulation = await Simulation.findByIdAndUpdate(
      simulationId,
      { $push: { resumed_at: dayjsUTCDate() } },
      {
        new: true
      }
    );
    if (!updatedSimulation) throw createHttpError.NotFound();
  }
}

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

  const statuses = await resultsHelper.getScenarioStatuses(
    simulation.learner_id
  );
  const nextScenario = await resultsHelper.determineNextScenario(
    statuses,
    scenario
  );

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

  const pendingRequest = await Request.findOne({
    creator: simulation.learner_id,
    approved_at: null, // Only pending requests
    denied_at: null
  });
  const hasPendingRequest = pendingRequest !== null;

  const tips = await resultsHelper.getLearnerTips(simIdObj);

  const results: LearnerSimulationResults = {
    /** Can optimize response size by giving only index of requested simulation/scenario */
    ...{ simulation, scenario, nextScenario },

    ...{ allAttempts, previousAttempt, nextAttempt },
    ...{ score, isCompetent, percentile },
    ...{ softSkills, transcripts },

    /** Miscellaneous data */
    ...{ hasPendingRequest, tips }
  };

  return results;
}

async function getSimulationsByUser(userId: string) {
  const simulationAttempts = await Simulation.find({
    learner_id: userId
  });

  return simulationAttempts;
}

async function getPreviousSimulations({
  learnerId,
  scenarioId,
  page = 1,
  limit = 10
}: {
  learnerId: string;
  scenarioId: string;
  page?: number;
  limit?: number;
}) {
  let paginatedResults = await Simulation.paginate(
    {
      scenario_id: { $eq: scenarioId },
      learner_id: { $eq: learnerId },
      ended_at: { $ne: null }
    },
    {
      sort: { created_at: -1 },
      lean: true,
      leanWithId: false,
      page,
      limit
    }
  );

  paginatedResults = withFromAndTo(paginatedResults);

  return paginatedResults;
}

export default {
  startSimulation,
  stopSimulation,
  getSimulationById,
  pauseSimulationTime,
  resumeSimulationTime,
  getSimulationResults,
  cancelSimulation,
  getSimulationsByUser,
  getPreviousSimulations
};
