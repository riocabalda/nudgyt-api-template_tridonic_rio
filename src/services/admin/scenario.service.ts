import createHttpError from 'http-errors';
import { Types } from 'mongoose';
import messages from '../../constants/response-messages';
import roles from '../../constants/roles';
import Request from '../../models/request.model';
import Scenario from '../../models/scenario.model';
import Simulation from '../../models/simulation.model';
import User from '../../models/user.model';
import {
  getPeriodBetweenDates,
  isCurrentOrPreviousPeriod
} from '../../utils/get-period-between-dates';
import {
  calculatePercentageChange,
  convertMilliseconds,
  determineChangeDirection,
  getSimulationUsedTime
} from '../../utils/metric-date-and-time-helpers';
import { CreateScenarioType } from '../../validations/admin/scenario.validation';

async function getScenarios() {
  const scenarios = await Scenario.find();
  return scenarios;
}

async function getScenarioById(id: string) {
  const scenario = await Scenario.findById(id);

  if (!scenario) {
    throw createHttpError.NotFound(messages.SCENARIO_NOT_FOUND);
  }

  return scenario;
}

async function createScenario(data: CreateScenarioType) {
  const scenario = await Scenario.create(data);
  return scenario;
}

async function getScenarioMetrics({
  startDate,
  endDate
}: {
  startDate: string;
  endDate: string;
}) {
  const period = getPeriodBetweenDates(startDate, endDate);

  const simulations = await Simulation.aggregate([
    {
      $lookup: {
        from: 'users',
        localField: 'learner_id',
        foreignField: '_id',
        as: 'users'
      }
    },
    { $unwind: '$users' },
    {
      $match: {
        started_at: { $gte: new Date(period.previous.start) },
        'users.user_type': roles.LEARNER,
        'users.approved_at': { $ne: null }
      }
    },
    { $sort: { end_at: -1 } }
  ]);

  const learners = await User.find({
    user_type: roles.LEARNER,
    approved_at: { $gte: new Date(period.previous.start) }
  });

  const requests = await Request.find({
    created_at: { $gte: new Date(period.previous.start) },
    requested_time: { $ne: null }
  });

  let periods = {
    current: {
      totalActiveMilSeconds: 0,
      totalSimulation: 0,
      totalRequests: 0,
      totalLearner: [] as string[]
    },
    previous: {
      totalActiveMilSeconds: 0,
      totalSimulation: 0,
      totalRequests: 0,
      totalLearner: [] as string[]
    }
  };

  for (const learner of learners) {
    if (learner.approved_at) {
      const { isCurrentPeriod, isPreviousPeriod } =
        isCurrentOrPreviousPeriod(learner.approved_at, period);

      if (isCurrentPeriod) {
        periods.current.totalLearner.push(learner._id.toString());
      }
      if (isPreviousPeriod) {
        periods.previous.totalLearner.push(learner._id.toString());
      }
    }
  }

  for (const request of requests) {
    if (request._id && request.created_at) {
      const { isCurrentPeriod, isPreviousPeriod } =
        isCurrentOrPreviousPeriod(request.created_at, period);

      if (isCurrentPeriod) {
        periods.current.totalRequests += 1;
      }
      if (isPreviousPeriod) {
        periods.previous.totalRequests += 1;
      }
    }
  }

  for (const simulation of simulations) {
    const startedAt = simulation.started_at;

    // simulation must be completed to calculate average
    if (startedAt) {
      const { isCurrentPeriod, isPreviousPeriod } =
        isCurrentOrPreviousPeriod(startedAt, period);

      // get the milliseconds of the total rendered time of the simulation
      const activeMilliseconds = getSimulationUsedTime(simulation);

      if (isCurrentPeriod) {
        periods.current.totalActiveMilSeconds += activeMilliseconds;
        periods.current.totalSimulation += 1;
      } else if (isPreviousPeriod) {
        periods.previous.totalActiveMilSeconds += activeMilliseconds;
        periods.previous.totalSimulation += 1;
      }
    }
  }

  // Calculate average duration in seconds for current and previous period
  const currentMilSeconds =
    periods.current.totalActiveMilSeconds /
    periods.current.totalSimulation;
  const previousMilSeconds =
    periods.previous.totalActiveMilSeconds /
    periods.previous.totalSimulation;

  // calculate percentage between current and previous period
  const averageTimePercentageChange = calculatePercentageChange(
    previousMilSeconds,
    currentMilSeconds
  );
  // check if the current average percentage is lowered than the previous average percentage time
  const averageTimeChangeDirection = determineChangeDirection(
    parseFloat(averageTimePercentageChange)
  );
  const averageTimeHourFormat = convertMilliseconds(currentMilSeconds);

  const averageTimeData = {
    value: averageTimeHourFormat.timeString,
    percentageChange: averageTimePercentageChange,
    changeDirection: averageTimeChangeDirection
  };

  const totalLearnerPercentageChange = calculatePercentageChange(
    periods.previous.totalLearner.length,
    periods.current.totalLearner.length
  );
  const totalLearnersChangeDirection = determineChangeDirection(
    parseFloat(totalLearnerPercentageChange)
  );
  const totalLearnersData = {
    value: periods.current.totalLearner.length,
    percentageChange: totalLearnerPercentageChange,
    changeDirection: totalLearnersChangeDirection
  };

  const totalRequestsPercentageChange = calculatePercentageChange(
    periods.previous.totalRequests,
    periods.current.totalRequests
  );
  const totalRequestsChangeDirection = determineChangeDirection(
    parseFloat(totalRequestsPercentageChange)
  );

  const totalRequestsData = {
    value: periods.current.totalRequests,
    percentageChange: totalRequestsPercentageChange,
    changeDirection: totalRequestsChangeDirection
  };

  const totalTimeUsedPercentageChange = calculatePercentageChange(
    periods.previous.totalActiveMilSeconds,
    periods.current.totalActiveMilSeconds
  );
  const totalTimeUsedChangeDirection = determineChangeDirection(
    parseFloat(totalTimeUsedPercentageChange)
  );
  const totalTimeUsedHourFormat = convertMilliseconds(
    periods.current.totalActiveMilSeconds
  );

  const totalTimeUsedData = {
    value: totalTimeUsedHourFormat.timeString,
    percentageChange: averageTimePercentageChange,
    changeDirection: totalTimeUsedChangeDirection
  };

  return {
    averageTimeData,
    totalLearnersData,
    totalRequestsData,
    totalTimeUsedData
  };
}

async function getScenarioStats() {
  return await Simulation.aggregate([
    {
      $lookup: {
        from: 'users',
        localField: 'learner_id',
        foreignField: '_id',
        as: 'user_details'
      }
    },
    { $unwind: '$user_details' },
    { $match: { 'user_details.user_type': 'Learner' } },
    {
      $group: {
        _id: { scenario_id: '$scenario_id', learner_id: '$learner_id' }
      }
    },
    { $group: { _id: '$_id.scenario_id', learners: { $sum: 1 } } },
    {
      $lookup: {
        from: 'scenarios',
        localField: '_id',
        foreignField: '_id',
        as: 'scenarios'
      }
    },
    {
      $project: {
        _id: 0,
        learners: 1,
        scenario_number: {
          $arrayElemAt: ['$scenarios.scenario_number', 0]
        },
        scenario_title: { $arrayElemAt: ['$scenarios.title', 0] },
        is_scenario_standalone: {
          $arrayElemAt: ['$scenarios.is_standalone', 0]
        }
      }
    },
    { $sort: { learners: -1 } },
    { $limit: 3 }
  ]);
}

async function getScenarioLearners(scenarioId: string) {
  // Validate scenario exists
  const scenario = await Scenario.findById(scenarioId);
  if (!scenario) {
    throw createHttpError.NotFound(messages.SCENARIO_NOT_FOUND);
  }

  const userSimulations = await Simulation.aggregate([
    {
      $match: {
        scenario_id: new Types.ObjectId(scenarioId),
        // Only include simulations that have started and finished
        started_at: { $ne: null },
        ended_at: { $ne: null }
      }
    },
    // Sort by date first to ensure we get the latest simulation per user
    { $sort: { started_at: -1 } },
    // Group by learner to get their latest simulation
    {
      $group: {
        _id: '$learner_id',
        latestSimulation: { $first: '$$ROOT' }
      }
    },
    // Lookup user details
    {
      $lookup: {
        from: 'users',
        localField: '_id',
        foreignField: '_id',
        as: 'user'
      }
    },
    { $unwind: '$user' },
    // Project only the needed fields
    {
      $project: {
        _id: 0,
        fullname: { $toLower: '$user.fullname' }, // Convert to lowercase for sorting
        originalFullname: '$user.fullname', // Keep original fullname for display
        simulation: '$latestSimulation'
      }
    },
    // Sort by lowercase fullname
    { $sort: { fullname: 1 } },
    // Project back to original format
    {
      $project: {
        fullname: '$originalFullname',
        simulation: 1
      }
    }
  ]);

  // Calculate time spent in JavaScript
  const userTimeSpent = userSimulations.map((item) => {
    const timeSpentMs = getSimulationUsedTime(item.simulation);
    const timeFormat = convertMilliseconds(timeSpentMs);

    return {
      id: item.simulation._id,
      fullname: item.fullname,
      time_spent: timeFormat.timeString
    };
  });

  return userTimeSpent;
}

export default {
  createScenario,
  getScenarioMetrics,
  getScenarioStats,
  getScenarios,
  getScenarioById,
  getScenarioLearners
};
