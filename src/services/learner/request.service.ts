import RequestModel from '../../models/request.model';
import messages from '../../constants/response-messages';
import Scenario from '../../models/scenario.model';
import createHttpError from 'http-errors';
import Simulation from '../../models/simulation.model';
import mongoose from 'mongoose';
import { io } from '../../app';

async function createRequest(userId: string) {
  let scenarioId = undefined;
  const THIRD_SCENARIO = 3;
  const FIRST_SCENARIO = 1;
  // get the completed scenario
  const simulation = await Simulation.aggregate([
    {
      $match: {
        learner_id: new mongoose.Types.ObjectId(userId),
        ended_at: { $ne: null }
      }
    },
    {
      $lookup: {
        from: 'scenarios',
        localField: 'scenario_id',
        foreignField: '_id',
        as: 'scenario'
      }
    },
    { $unwind: '$scenario' },
    { $sort: { 'scenario.scenario_number': -1 } },
    { $limit: 1 }
  ]);

  if (simulation[0]) {
    const lastScenarioNumber = simulation[0].scenario.scenario_number;
    const currentScenarioNumber =
      lastScenarioNumber === THIRD_SCENARIO
        ? THIRD_SCENARIO
        : lastScenarioNumber + 1;

    // get the next scenario scenario based on the last completed scenario
    const currentScenario = await Scenario.findOne({
      scenario_number: currentScenarioNumber
    });

    if (currentScenario) {
      scenarioId = currentScenario._id;
    }
  } else {
    // get the first scenario
    const firstScenario = await Scenario.findOne({
      scenario_number: FIRST_SCENARIO
    });
    if (firstScenario) {
      scenarioId = firstScenario._id;
    }
  }

  if (!scenarioId)
    throw createHttpError.NotFound(messages.SCENARIO_NOT_FOUND);

  const existingUserRequest = await RequestModel.findOne({
    creator: userId,
    approved_at: { $eq: null },
    denied_at: { $eq: null }
  });

  if (existingUserRequest)
    throw createHttpError[409]('You have an existing request.');

  const newRequest = await RequestModel.create({
    creator: userId,
    scenario_id: scenarioId,
    requested_time: 3600000
  });

  io.emit('new_request', {
    message: `A new request has been created by user ${userId}.`
  });

  return newRequest;
}

export default {
  createRequest
};
