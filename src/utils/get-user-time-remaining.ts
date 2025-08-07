import moment from 'moment-timezone';
import { SimulationTypeLean } from '../models/simulation.model';

function calcTimeDiffInMillisec(
  startDateTime: Date | string,
  endDateTime: Date | string
): number {
  // Parse the UTC datetime strings into moment objects
  const startMoment = moment.utc(startDateTime);
  const endMoment = moment.utc(endDateTime);

  // Calculate the difference in milliseconds
  const diffMilliseconds: number = endMoment.diff(startMoment);

  return diffMilliseconds;
}

function getSimulationUsedTime(simulation: SimulationTypeLean) {
  if (!simulation.started_at) return 0;

  if (simulation.resumed_at?.length) {
    let timeUsed = 0;
    const parsedResumeValues = simulation.resumed_at;
    const parsedPauseValues = simulation.paused_at;

    timeUsed += calcTimeDiffInMillisec(
      simulation.started_at.toISOString(),
      parsedPauseValues[0].toISOString()
    );

    parsedResumeValues.forEach((resumedAt, i) => {
      if (!!parsedPauseValues[i + 1]) {
        timeUsed += calcTimeDiffInMillisec(
          resumedAt.toISOString(),
          parsedPauseValues[i + 1].toISOString()
        );
      } else {
        if (simulation.ended_at === null) {
          timeUsed += calcTimeDiffInMillisec(
            resumedAt.toISOString(),
            moment.utc().toISOString()
          );
        } else {
          timeUsed += calcTimeDiffInMillisec(
            resumedAt.toISOString(),
            simulation.ended_at.toISOString()
          );
        }
      }
    });

    return timeUsed;
  }

  if (simulation.paused_at?.length) {
    const parsedPauseValues = simulation.paused_at;

    const timeUsed = calcTimeDiffInMillisec(
      simulation.started_at.toISOString(),
      parsedPauseValues[0].toISOString()
    );
    return timeUsed;
  }

  if (simulation.ended_at !== null) {
    const timeUsed = calcTimeDiffInMillisec(
      simulation.started_at.toISOString(),
      simulation.ended_at.toISOString()
    );
    return timeUsed;
  }

  if (simulation.started_at !== null) {
    const timeUsed = calcTimeDiffInMillisec(
      simulation.started_at.toISOString(),
      moment.utc().toISOString()
    );
    return timeUsed;
  }

  return 0;
}

function getUserTimeRemaining(
  simulations: SimulationTypeLean[],
  userTotalTime: number
) {
  const timeSpentInMs =
    simulations.reduce(
      (accumulator, simulation) =>
        accumulator + getSimulationUsedTime(simulation),
      0
    ) ?? 0;

  const userTimeRemaining = userTotalTime - timeSpentInMs;

  return Math.max(userTimeRemaining, 0);
}

export default getUserTimeRemaining;
