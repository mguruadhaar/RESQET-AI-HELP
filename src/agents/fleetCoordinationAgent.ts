import { MissionCargo } from '../types/resqnet';
import {
  FleetCoordinationInput,
  FleetCoordinationOutput,
  ProposedVehicleAssignment,
  UnassignedLocationNotice,
} from './types';

function scaleCargoToCapacity(cargo: MissionCargo, capacity: number): MissionCargo {
  const total = cargo.food + cargo.water + cargo.medical + cargo.hygiene;
  if (total <= capacity || total === 0) return { ...cargo };

  const ratio = capacity / total;
  let food = Math.floor(cargo.food * ratio);
  let water = Math.floor(cargo.water * ratio);
  let medical = Math.floor(cargo.medical * ratio);
  let hygiene = Math.floor(cargo.hygiene * ratio);

  // Distribute remaining integer slots safely up to capacity without exceeding original cargo
  let used = food + water + medical + hygiene;
  while (used < capacity) {
    if (food < cargo.food) {
      food += 1;
      used += 1;
      continue;
    }
    if (water < cargo.water) {
      water += 1;
      used += 1;
      continue;
    }
    if (hygiene < cargo.hygiene) {
      hygiene += 1;
      used += 1;
      continue;
    }
    if (medical < cargo.medical) {
      medical += 1;
      used += 1;
      continue;
    }
    break;
  }

  return { food, water, medical, hygiene };
}

export function runFleetCoordinationAgent(
  input: FleetCoordinationInput
): FleetCoordinationOutput {
  if (!input.optimisationOutput || !input.routeOutput || !Array.isArray(input.vehicles)) {
    throw new Error('Fleet Coordination Agent requires allocations, routes, and vehicle roster.');
  }

  // Vehicles already on active missions must not be assigned again
  const activeMissionVehicleIds = new Set(
    input.existingMissions
      .filter((m) => m.status === 'Preparing' || m.status === 'En Route')
      .map((m) => m.vehicleId)
  );

  // Available vehicles sorted largest capacity first to serve high-priority payloads efficiently
  const availableVehicles = input.vehicles
    .filter((v) => v.status === 'Available' && !activeMissionVehicleIds.has(v.id))
    .sort((a, b) => b.capacityUnits - a.capacityUnits);

  const routeMap = new Map(input.routeOutput.routeAssessments.map((r) => [r.locationId, r]));
  const assignedVehicleIds = new Set<string>();

  const usedMissionIds = new Set(input.existingMissions.map((m) => m.id));
  let nextSeq = 1;

  const vehicleAssignments: ProposedVehicleAssignment[] = [];
  const unassignedLocations: UnassignedLocationNotice[] = [];

  for (const allocation of input.optimisationOutput.allocations) {
    if (allocation.totalRecommendedUnits <= 0) {
      unassignedLocations.push({
        locationId: allocation.locationId,
        locationName: allocation.locationName,
        classifiedSeverity: allocation.classifiedSeverity,
        reason: 'Zero allocatable inventory units available for this sector.',
      });
      continue;
    }

    const candidateVehicle = availableVehicles.find((v) => !assignedVehicleIds.has(v.id));

    if (!candidateVehicle) {
      unassignedLocations.push({
        locationId: allocation.locationId,
        locationName: allocation.locationName,
        classifiedSeverity: allocation.classifiedSeverity,
        reason: 'No unassigned Available relief vehicle remaining in roster.',
      });
      continue;
    }

    // Prevent double assignment
    assignedVehicleIds.add(candidateVehicle.id);

    const exceedsCapacity = allocation.totalRecommendedUnits > candidateVehicle.capacityUnits;
    const finalCargo = exceedsCapacity
      ? scaleCargoToCapacity(allocation.recommendedCargo, candidateVehicle.capacityUnits)
      : { ...allocation.recommendedCargo };

    const finalCargoTotal =
      finalCargo.food + finalCargo.water + finalCargo.medical + finalCargo.hygiene;

    const route = routeMap.get(allocation.locationId);
    while (usedMissionIds.has(`MSN-SIM-${String(nextSeq).padStart(2, '0')}`)) {
      nextSeq += 1;
    }
    const seqNumber = String(nextSeq).padStart(2, '0');
    const proposedMissionId = `MSN-SIM-${seqNumber}`;
    usedMissionIds.add(proposedMissionId);
    nextSeq += 1;

    vehicleAssignments.push({
      assignmentId: `PROP-${allocation.priorityRank}-${candidateVehicle.callSign}`,
      proposedMissionId,
      locationId: allocation.locationId,
      locationName: allocation.locationName,
      classifiedSeverity: allocation.classifiedSeverity,
      vehicleId: candidateVehicle.id,
      vehicleCallSign: candidateVehicle.callSign,
      vehicleCapacityUnits: candidateVehicle.capacityUnits,
      requestedCargo: { ...allocation.recommendedCargo },
      allocatedCargo: finalCargo,
      totalCargoUnits: finalCargoTotal,
      cargoCappedToCapacity: exceedsCapacity,
      recommendedRouteName: route?.recommendedRouteName ?? `Corridor to ${allocation.locationName}`,
      routeCondition: route?.condition ?? 'UNKNOWN',
      unknownRouteFlag: route?.unknownConditionFlag ?? true,
      approvalStatus: 'PENDING_APPROVAL',
    });
  }

  return {
    vehicleAssignments,
    unassignedLocations,
    availableVehiclesEvaluated: availableVehicles.length,
    summary: `Prepared ${vehicleAssignments.length} vehicle assignment proposal(s) awaiting human approval; ${unassignedLocations.length} location(s) unassigned.`,
  };
}
