import { MissionCargo } from '../types/resqnet';
import {
  ClassifiedSeverity,
  RecommendedAllocation,
  ResourceOptimisationInput,
  ResourceOptimisationOutput,
} from './types';

const SEVERITY_PRIORITY_ORDER: Record<ClassifiedSeverity, number> = {
  CRITICAL: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

export function runResourceOptimisationAgent(
  input: ResourceOptimisationInput
): ResourceOptimisationOutput {
  if (!input.disasterOutput || !input.supplyOutput) {
    throw new Error('Resource Optimisation Agent requires emergency assessments and supply report.');
  }

  const remainingPool: MissionCargo = {
    food: Math.max(0, input.supplyOutput.availableQuantities.food),
    water: Math.max(0, input.supplyOutput.availableQuantities.water),
    medical: Math.max(0, input.supplyOutput.availableQuantities.medical),
    hygiene: Math.max(0, input.supplyOutput.availableQuantities.hygiene),
  };

  // Prioritise CRITICAL locations first, then HIGH/MEDIUM/LOW, then by priorityIndex
  const sortedAssessments = [...input.disasterOutput.assessments].sort((a, b) => {
    const sevDiff =
      SEVERITY_PRIORITY_ORDER[b.classifiedSeverity] -
      SEVERITY_PRIORITY_ORDER[a.classifiedSeverity];
    if (sevDiff !== 0) return sevDiff;
    return b.priorityIndex - a.priorityIndex;
  });

  // Weight critical locations higher so scarce inventory protects critical sectors first
  const totalCriticalReserveFactor = (severity: ClassifiedSeverity): number => {
    switch (severity) {
      case 'CRITICAL':
        return 0.75; // Critical sectors target up to 75% of immediate need from available pool before cascading
      case 'HIGH':
        return 0.5;
      case 'MEDIUM':
        return 0.35;
      case 'LOW':
        return 0.25;
    }
  };

  const allocations: RecommendedAllocation[] = sortedAssessments.map((assessment, idx) => {
    const reqFood = assessment.estimatedAffectedPopulation;
    const reqWater = assessment.estimatedAffectedPopulation;
    const reqMedical = Math.ceil(assessment.estimatedAffectedPopulation * 0.25);
    const reqHygiene = Math.ceil(assessment.estimatedAffectedPopulation * 0.5);

    const targetRatio = totalCriticalReserveFactor(assessment.classifiedSeverity);

    const allocFood = Math.min(remainingPool.food, Math.ceil(reqFood * targetRatio));
    const allocWater = Math.min(remainingPool.water, Math.ceil(reqWater * targetRatio));
    const allocMedical = Math.min(remainingPool.medical, Math.ceil(reqMedical * targetRatio));
    const allocHygiene = Math.min(remainingPool.hygiene, Math.ceil(reqHygiene * targetRatio));

    // Strictly deduct from remainingPool so sum(allocations) never exceeds available inventory
    remainingPool.food -= allocFood;
    remainingPool.water -= allocWater;
    remainingPool.medical -= allocMedical;
    remainingPool.hygiene -= allocHygiene;

    const totalRecommendedUnits = allocFood + allocWater + allocMedical + allocHygiene;
    const requestedUnits = reqFood + reqWater + reqMedical + reqHygiene;
    const unmetDemandUnits = Math.max(0, requestedUnits - totalRecommendedUnits);
    const fulfilmentPercent =
      requestedUnits === 0
        ? 100
        : Math.min(100, Math.round((totalRecommendedUnits / requestedUnits) * 100));

    return {
      locationId: assessment.locationId,
      locationName: assessment.locationName,
      classifiedSeverity: assessment.classifiedSeverity,
      priorityRank: idx + 1,
      recommendedCargo: {
        food: allocFood,
        water: allocWater,
        medical: allocMedical,
        hygiene: allocHygiene,
      },
      totalRecommendedUnits,
      requestedUnits,
      unmetDemandUnits,
      fulfilmentPercent,
    };
  });

  const totalAllocatedByCategory: MissionCargo = {
    food: allocations.reduce((s, a) => s + a.recommendedCargo.food, 0),
    water: allocations.reduce((s, a) => s + a.recommendedCargo.water, 0),
    medical: allocations.reduce((s, a) => s + a.recommendedCargo.medical, 0),
    hygiene: allocations.reduce((s, a) => s + a.recommendedCargo.hygiene, 0),
  };

  const grandTotalAllocated =
    totalAllocatedByCategory.food +
    totalAllocatedByCategory.water +
    totalAllocatedByCategory.medical +
    totalAllocatedByCategory.hygiene;

  return {
    allocations,
    totalAllocatedByCategory,
    remainingUnallocatedByCategory: remainingPool,
    summary: `Prioritised ${allocations.length} location(s); recommended ${grandTotalAllocated.toLocaleString()} total units strictly within available inventory.`,
  };
}
