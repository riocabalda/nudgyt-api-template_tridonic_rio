import createHttpError from 'http-errors';
import mongoose from 'mongoose';
import messages from '../../constants/response-messages';
import Scenario from '../../models/scenario.model';
import Simulation from '../../models/simulation.model';
import Transcript from '../../models/transcript.model';
import { isScenarioLocked } from '../../utils/check-lock-scenario';
import { getTierLevels } from '../../utils/get-tier-level';

async function getScrenarios() {
  const scenarios = await Scenario.find();
  return scenarios;
}

async function getScrenarioById(userId: string, id: string) {
  const scenario = await Scenario.findById(id);

  if (!scenario) {
    throw createHttpError.NotFound(messages.SCENARIO_NOT_FOUND);
  }

  if (
    !scenario.is_standalone &&
    scenario.scenario_number !== 1 &&
    scenario.scenario_number > 0
  ) {
    const previousScenario = await Scenario.findOne({
      scenario_number: scenario.scenario_number - 1
    });

    if (!previousScenario) {
      throw createHttpError.Forbidden(
        'You are not allowed to take this scenario.11'
      );
    }

    const simulatedScenarios = (await Simulation.aggregate([
      {
        $match: {
          scenario_id: previousScenario._id,
          learner_id: userId,
          started_at: { $ne: null },
          ended_at: { $ne: null }
        }
      },
      {
        $group: {
          _id: '$scenario_id',
          learner_id: { $first: '$learner_id' },
          scenario_id: { $first: '$scenario_id' },
          simulations: { $push: '$_id' }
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
      {
        $project: {
          learner_id: 1,
          scenario_id: 1,
          scenario: 1,
          simulations: 1
        }
      }
    ])) as any;

    const simulationsIds = simulatedScenarios
      .map((simulatedScenario: any) =>
        simulatedScenario.simulations.flat()
      )
      .flat();

    const transcripts = await Transcript.find({
      simulation_id: { $in: simulationsIds },
      from_type: 'character'
    });

    if (!transcripts?.length) {
      throw createHttpError.Forbidden(
        'You are not allowed to take this scenario.'
      );
    }
  }

  return scenario;
}

export async function getScenarioExperience(userId: string) {
  const scenarios = await Scenario.aggregate([
    {
      $lookup: {
        from: 'simulations',
        localField: '_id',
        foreignField: 'scenario_id',
        pipeline: [
          {
            $match: { learner_id: new mongoose.Types.ObjectId(userId) }
          }
        ],
        as: 'simulations'
      }
    },
    { $sort: { scenario_number: 1 } },
    {
      $project: {
        _id: 1,
        scenario_number: 1,
        title: 1,
        summary: 1,
        simulations: 1
      }
    }
  ]);

  let experience = 0;
  const SCENARIO_EXPERIENCE_GAIN = 2000;
  const SCENARIO_RETRY_EXPERIENCE_GAIN = 500;
  const SCENARIO_PASSING_SCORE = 26;

  for (const scenario of scenarios) {
    let isScenarioPassedAlready = false;

    for (const simulation of scenario?.simulations) {
      if (simulation?.score >= SCENARIO_PASSING_SCORE) {
        if (!isScenarioPassedAlready) {
          isScenarioPassedAlready = true;
          experience += SCENARIO_EXPERIENCE_GAIN;
        } else {
          experience += SCENARIO_RETRY_EXPERIENCE_GAIN;
        }
      }
    }
  }

  const tier = getTierLevels(experience);

  return { ...tier, experience };
}

async function getScenariosCurrentStatus(userId: string) {
  const scenarios = await Scenario.aggregate([
    {
      $lookup: {
        from: 'simulations',
        localField: '_id',
        foreignField: 'scenario_id',
        pipeline: [
          {
            $match: { learner_id: new mongoose.Types.ObjectId(userId) }
          }
        ],
        as: 'simulations'
      }
    },
    { $sort: { scenario_number: 1 } },
    {
      $project: {
        _id: 1,
        scenario_number: 1,
        title: 1,
        summary: 1,
        simulations: 1,
        thumbnail: 1,
        is_standalone: 1
      }
    }
  ]);

  const completedScenarioNumber: number[] = [];

  const simulationIds = scenarios
    .map((scenario) =>
      scenario.simulations.map((simulation: any) => simulation._id)
    )
    .flat();

  const transcripts = await Transcript.find({
    simulation_id: { $in: simulationIds },
    from_type: 'character'
  });

  const simulationsFromTranscripts = transcripts.map((transcript) =>
    transcript.simulation_id.toString()
  );

  const modifiedScenarios = scenarios.map((scenario) => {
    const isSimulationHasInteraction = scenario.simulations.some(
      (simulation: any) =>
        simulationsFromTranscripts.includes(simulation._id.toString())
    );

    const isNotStarted = !!scenario.simulations?.length;

    if (isSimulationHasInteraction) {
      completedScenarioNumber.push(scenario.scenario_number);
    }

    const isLocked = isScenarioLocked(
      completedScenarioNumber,
      scenario
    );

    const lastAttempt = scenario.simulations.pop();

    const requiredScenario = scenario.is_standalone
      ? null
      : scenario.scenario_number - 1;

    return {
      ...scenario,
      isLocked,
      requiredScenario,
      isPassed: isSimulationHasInteraction,
      isNotStarted,
      simulation: lastAttempt
    };
  });

  const multiLevelScenarios = modifiedScenarios.filter(
    (scenario) => scenario.scenario_number > 0
  );
  const standaloneScenarios = modifiedScenarios
    .filter((scenario) => scenario.scenario_number < 0)
    .toReversed();
  const reorderedScenarios = [
    ...multiLevelScenarios,
    ...standaloneScenarios
  ];

  return reorderedScenarios;
}

export default {
  getScenarioExperience,
  getScrenarios,
  getScrenarioById,
  getScenariosCurrentStatus
};
