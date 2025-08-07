import { Scenario } from '../models/scenario.model';

export function isScenarioLocked(
  completedScenario: number[],
  currentScenario: Scenario
) {
  const currentScenarioNum = currentScenario.scenario_number;

  if (
    !currentScenario.is_standalone &&
    !completedScenario.includes(currentScenarioNum) &&
    completedScenario.every(
      (scenarioNumber) => currentScenarioNum > scenarioNumber
    ) &&
    !completedScenario.some(
      (scenarioNumber) => currentScenarioNum - scenarioNumber === 1
    ) &&
    currentScenarioNum !== 1
  ) {
    return true;
  }

  return false;
}
