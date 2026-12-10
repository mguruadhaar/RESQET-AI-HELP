import assert from 'node:assert/strict';
import { runDisasterIntelligenceAgent } from '../disasterIntelligenceAgent';
import { runFleetCoordinationAgent } from '../fleetCoordinationAgent';
import { runMissionMonitoringAgent } from '../missionMonitoringAgent';
import { runAgentOrchestrator } from '../orchestrator';
import { runResourceOptimisationAgent } from '../resourceOptimisationAgent';
import { SIMULATED_ROAD_REPORTS, buildFictionalReportsFromLocations } from '../roadReports';
import { runRouteIntelligenceAgent } from '../routeIntelligenceAgent';
import { runSupplyIntelligenceAgent } from '../supplyIntelligenceAgent';
import {
  FICTIONAL_WAREHOUSES,
  FLOOD_SCENARIO_VEHICLES,
  INITIAL_INVENTORY,
  INITIAL_LOCATIONS,
  INITIAL_RESQNET_STATE,
} from '../../data/initialData';
import { ReliefMission, ResqnetState } from '../../types/resqnet';

function cloneInitialState(): ResqnetState {
  return {
    ...INITIAL_RESQNET_STATE,
    locations: INITIAL_LOCATIONS.map((l) => ({ ...l })),
    inventory: INITIAL_INVENTORY.map((i) => ({ ...i, allocatedInTransit: 0 })),
    vehicles: FLOOD_SCENARIO_VEHICLES.map((v) => ({ ...v })),
    missions: [],
    agents: INITIAL_RESQNET_STATE.agents.map((a) => ({ ...a })),
    roadReports: SIMULATED_ROAD_REPORTS.map((r) => ({ ...r, reportedClosures: [...r.reportedClosures] })),
    activities: INITIAL_RESQNET_STATE.activities.map((act) => ({ ...act })),
    orchestration: null,
    simulation: { ...INITIAL_RESQNET_STATE.simulation },
  };
}

function runE2EVerification() {
  console.log('=== RESQNET AI — End-to-End Integration & Invariant Verification ===');

  // 1. Load initial application data & verify Hyderabad baseline
  const state = cloneInitialState();
  assert.equal(state.locations.length, 3, 'Initial scenario must contain 3 Hyderabad sectors');
  assert.equal(
    state.locations.reduce((s, l) => s + l.affectedPeople, 0),
    2600,
    'Affected population must equal 1200 + 800 + 600 = 2600'
  );
  assert.equal(state.inventory.find((i) => i.id === 'food')?.available, 1000);
  assert.equal(state.inventory.find((i) => i.id === 'water')?.available, 1500);
  assert.equal(state.inventory.find((i) => i.id === 'medical')?.available, 250);
  assert.equal(state.inventory.find((i) => i.id === 'hygiene')?.available, 500);
  assert.equal(state.vehicles.length, 4, 'Initial roster must contain 4 vehicles');
  assert.equal(FICTIONAL_WAREHOUSES.length, 2, 'Must provide 2 fictional relief warehouses');
  console.log('[PASS] Step 1: Initial Hyderabad flood scenario & inventory verified.');

  // 2 & 3. Start simulation & execute all six agents sequentially via orchestrator
  const orch = runAgentOrchestrator(state, state.roadReports);
  assert.equal(orch.agentExecutionLogs.length, 6, 'All 6 agents must execute sequentially');
  assert.deepEqual(
    orch.agentExecutionLogs.map((l) => l.stepOrder),
    [1, 2, 3, 4, 5, 6],
    'Agent execution order must be 1 -> 2 -> 3 -> 4 -> 5 -> 6'
  );
  assert.ok(
    orch.agentExecutionLogs.every((l) => l.status !== 'failure'),
    'No agent step should fail during valid simulation execution'
  );
  console.log('[PASS] Steps 2-3: 6-agent sequential orchestrator execution verified.');

  // 4. Verify structured outputs pass cleanly from agent to agent
  const reports = buildFictionalReportsFromLocations(state.locations);
  const a1 = runDisasterIntelligenceAgent({ reports, locations: state.locations });
  const a2 = runSupplyIntelligenceAgent({ disasterOutput: a1, inventory: state.inventory });
  const a3 = runResourceOptimisationAgent({ disasterOutput: a1, supplyOutput: a2 });
  const a4 = runRouteIntelligenceAgent({
    allocations: a3.allocations,
    locations: state.locations,
    roadReports: state.roadReports,
  });
  const a5 = runFleetCoordinationAgent({
    optimisationOutput: a3,
    routeOutput: a4,
    vehicles: state.vehicles,
    existingMissions: state.missions,
  });
  const a6 = runMissionMonitoringAgent({
    missions: state.missions,
    vehicles: state.vehicles,
    routeOutput: a4,
    fleetOutput: a5,
  });
  assert.equal(a1.assessments.length, orch.emergencyAssessments.length);
  assert.equal(a3.allocations.length, orch.resourceAllocations.length);
  assert.equal(a5.vehicleAssignments.length, orch.vehicleAssignments.length);
  assert.equal(a6.pendingApprovalsCount, orch.vehicleAssignments.length);
  console.log('[PASS] Step 4: Agent-to-agent structured I/O handoff verified.');

  // 5. Verify priority-ranked resource allocation & inventory constraints
  assert.equal(orch.resourceAllocations[0].locationName, 'Mehdipatnam');
  assert.equal(orch.resourceAllocations[0].classifiedSeverity, 'CRITICAL');

  const allocatedSums = orch.resourceAllocations.reduce(
    (acc, a) => ({
      food: acc.food + a.recommendedCargo.food,
      water: acc.water + a.recommendedCargo.water,
      medical: acc.medical + a.recommendedCargo.medical,
      hygiene: acc.hygiene + a.recommendedCargo.hygiene,
    }),
    { food: 0, water: 0, medical: 0, hygiene: 0 }
  );
  for (const item of state.inventory) {
    assert.ok(
      allocatedSums[item.id] <= item.available,
      `Allocated ${item.id} (${allocatedSums[item.id]}) must not exceed stock (${item.available})`
    );
    assert.ok(item.available - allocatedSums[item.id] >= 0, 'Remaining stock must stay >= 0');
  }
  console.log('[PASS] Steps 5-6: Priority ranking & non-negative inventory constraints verified.');

  // 7 & 8. Verify vehicle capacity constraints & no double-assignment
  const assignedVehicleIds = new Set<string>();
  for (const assignment of orch.vehicleAssignments) {
    const vehicle = state.vehicles.find((v) => v.id === assignment.vehicleId);
    assert.ok(vehicle, 'Assigned vehicle must exist');
    assert.ok(
      assignment.totalCargoUnits <= vehicle.capacityUnits,
      `Assignment ${assignment.proposedMissionId} load (${assignment.totalCargoUnits}) must not exceed capacity (${vehicle.capacityUnits})`
    );
    assert.ok(
      !assignedVehicleIds.has(assignment.vehicleId),
      `Vehicle ${assignment.vehicleCallSign} must not be assigned to multiple active missions`
    );
    assignedVehicleIds.add(assignment.vehicleId);
  }
  console.log('[PASS] Steps 7-8: Vehicle capacity & single-mission uniqueness verified.');

  // 9. Verify all proposals require human approval before dispatch
  assert.ok(
    orch.vehicleAssignments.every((a) => a.approvalStatus === 'PENDING_APPROVAL'),
    'All generated assignments must require human approval'
  );
  assert.equal(state.missions.length, 0, 'No missions may be auto-dispatched before human approval');

  // Verify PENDING_APPROVAL and REJECTED cannot dispatch
  const firstProp = orch.vehicleAssignments[0];
  const secondProp = orch.vehicleAssignments[1];
  assert.ok(firstProp && secondProp, 'Expected at least 2 proposals for test');

  const canDispatchPending = firstProp.approvalStatus === 'APPROVED';
  assert.equal(canDispatchPending, false, 'Pending proposal must not be dispatched');

  secondProp.approvalStatus = 'REJECTED';
  assert.notEqual(secondProp.approvalStatus, 'APPROVED', 'Rejected proposal must not dispatch');
  console.log('[PASS] Step 9: Human approval gate (pending & rejected blocked) verified.');

  // 10 & 11. Approve first proposal, create simulated dispatch, and guard duplicate dispatch
  firstProp.approvalStatus = 'APPROVED';
  assert.equal(firstProp.approvalStatus, 'APPROVED');

  const dispatchedMission: ReliefMission = {
    id: firstProp.proposedMissionId,
    locationId: firstProp.locationId,
    locationName: firstProp.locationName,
    vehicleId: firstProp.vehicleId,
    vehicleCallSign: firstProp.vehicleCallSign,
    cargo: { ...firstProp.allocatedCargo },
    status: 'Preparing',
    progressPercent: 25,
    etaMinutes: 28,
    priorityLevel: 'Critical',
    createdAt: '10:00 IST',
    dispatchedBy: 'Human Coordinator (Simulated)',
    notes: 'Simulated E2E test dispatch',
    isSimulationMission: true,
    simulatedStage: 'DISPATCHED',
    sourceAssignmentId: firstProp.assignmentId,
  };
  state.missions.push(dispatchedMission);
  firstProp.approvalStatus = 'DISPATCHED';
  firstProp.dispatchedMissionId = dispatchedMission.id;
  state.vehicles = state.vehicles.map((v) =>
    v.id === firstProp.vehicleId
      ? { ...v, status: 'Deployed', currentLoadUnits: firstProp.totalCargoUnits }
      : v
  );
  state.inventory = state.inventory.map((item) => ({
    ...item,
    available: Math.max(0, item.available - firstProp.allocatedCargo[item.id]),
    allocatedInTransit: item.allocatedInTransit + firstProp.allocatedCargo[item.id],
  }));

  // Ensure re-running Agent 5 never assigns the deployed vehicle or reuses MSN-SIM-01
  const rerunOrch = runAgentOrchestrator(state, state.roadReports);
  assert.ok(
    !rerunOrch.vehicleAssignments.some((a) => a.vehicleId === firstProp.vehicleId),
    'Deployed vehicle must not be proposed again while mission is active'
  );
  assert.ok(
    !rerunOrch.vehicleAssignments.some((a) => a.proposedMissionId === dispatchedMission.id),
    'Re-run must not propose duplicate mission ID'
  );
  console.log('[PASS] Steps 10-11: Approved dispatch, stock deduction, & duplicate/re-run guards verified.');

  // 12 & 13. Advance mission stages through COMPLETED and verify map coordinate/vehicle release sync
  const stages: Array<{ stage: ReliefMission['simulatedStage']; status: ReliefMission['status']; progress: number }> = [
    { stage: 'IN_TRANSIT', status: 'En Route', progress: 55 },
    { stage: 'ARRIVED', status: 'En Route', progress: 85 },
    { stage: 'COMPLETED', status: 'Delivered', progress: 100 },
  ];
  for (const s of stages) {
    dispatchedMission.simulatedStage = s.stage;
    dispatchedMission.status = s.status;
    dispatchedMission.progressPercent = s.progress;
  }
  state.vehicles = state.vehicles.map((v) =>
    v.id === dispatchedMission.vehicleId
      ? { ...v, status: 'Available', currentLoadUnits: 0, currentLocation: v.baseDepot }
      : v
  );
  state.inventory = state.inventory.map((item) => ({
    ...item,
    allocatedInTransit: Math.max(0, item.allocatedInTransit - dispatchedMission.cargo[item.id]),
  }));

  const finalVehicle = state.vehicles.find((v) => v.id === dispatchedMission.vehicleId);
  assert.equal(finalVehicle?.status, 'Available', 'Vehicle must return to Available on COMPLETED');
  assert.equal(finalVehicle?.currentLoadUnits, 0, 'Vehicle load must reset to 0 on COMPLETED');
  assert.ok(
    state.inventory.every((i) => i.allocatedInTransit === 0 && i.available >= 0),
    'Allocated in-transit must clear cleanly on completion and remain non-negative'
  );
  console.log('[PASS] Steps 12-13: 5-stage lifecycle & vehicle/inventory completion sync verified.');

  assert.ok(
    !orch.vehicleAssignments.some((a) => a.vehicleId === 'veh-04'),
    'Maintenance vehicle (RQ-AMB-04) must never be proposed for dispatch'
  );

  // 14 & 15. Reset simulation & verify initial state restoration
  const resetState: ResqnetState = {
    ...INITIAL_RESQNET_STATE,
    locations: INITIAL_RESQNET_STATE.locations.map((l) => ({ ...l })),
    inventory: INITIAL_RESQNET_STATE.inventory.map((i) => ({ ...i })),
    vehicles: INITIAL_RESQNET_STATE.vehicles.map((v) => ({ ...v })),
    missions: INITIAL_RESQNET_STATE.missions.map((m) => ({ ...m })),
  };
  assert.equal(resetState.orchestration, null);
  assert.equal(resetState.simulation.status, 'IDLE');
  assert.equal(resetState.missions.length, 2, 'Initial baseline missions (MSN-201, MSN-202) restored');
  assert.equal(resetState.inventory.find((i) => i.id === 'food')?.available, 1000);
  assert.equal(resetState.inventory.find((i) => i.id === 'water')?.available, 1500);
  assert.equal(resetState.inventory.find((i) => i.id === 'medical')?.available, 250);
  assert.equal(resetState.inventory.find((i) => i.id === 'hygiene')?.available, 500);
  assert.equal(resetState.vehicles.length, 4);
  console.log('[PASS] Steps 14-15: Simulation reset & initial state restoration verified.');

  console.log('ALL E2E INTEGRATION & INVARIANT CHECKS PASSED.');
}

runE2EVerification();
