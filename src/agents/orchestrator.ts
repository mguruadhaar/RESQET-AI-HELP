import { ResqnetState } from '../types/resqnet';
import { runDisasterIntelligenceAgent } from './disasterIntelligenceAgent';
import { runFleetCoordinationAgent } from './fleetCoordinationAgent';
import { runMissionMonitoringAgent } from './missionMonitoringAgent';
import { runResourceOptimisationAgent } from './resourceOptimisationAgent';
import {
  buildFictionalReportsFromLocations,
  SIMULATED_ROAD_REPORTS,
} from './roadReports';
import { runRouteIntelligenceAgent } from './routeIntelligenceAgent';
import { runSupplyIntelligenceAgent } from './supplyIntelligenceAgent';
import {
  AgentExecutionLogEntry,
  DisasterIntelligenceOutput,
  ExecutionStatus,
  FleetCoordinationOutput,
  MissionMonitoringOutput,
  OrchestrationRunResult,
  ResourceOptimisationOutput,
  RouteIntelligenceOutput,
  SimulatedRoadReport,
  SupplyIntelligenceOutput,
} from './types';

function formatTimestampIST(date = new Date()): string {
  return (
    date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    }) + ' IST'
  );
}

export function runAgentOrchestrator(
  state: ResqnetState,
  roadReports: SimulatedRoadReport[] = SIMULATED_ROAD_REPORTS
): OrchestrationRunResult {
  const runStarted = new Date();
  const runId = `ORCH-${runStarted.getTime().toString().slice(-6)}`;
  const executionLogs: AgentExecutionLogEntry[] = [];
  const centralActivityLog: string[] = [];

  const reports = buildFictionalReportsFromLocations(state.locations);

  let disasterOutput: DisasterIntelligenceOutput = {
    assessments: [],
    totalAffectedPopulation: 0,
    criticalCount: 0,
    highCount: 0,
    summary: 'Not executed',
  };

  let supplyOutput: SupplyIntelligenceOutput = {
    categoryReports: [],
    availableQuantities: { food: 0, water: 0, medical: 0, hygiene: 0 },
    totalShortageUnits: 0,
    totalSurplusUnits: 0,
    summary: 'Not executed',
  };

  let optimisationOutput: ResourceOptimisationOutput = {
    allocations: [],
    totalAllocatedByCategory: { food: 0, water: 0, medical: 0, hygiene: 0 },
    remainingUnallocatedByCategory: { food: 0, water: 0, medical: 0, hygiene: 0 },
    summary: 'Not executed',
  };

  let routeOutput: RouteIntelligenceOutput = {
    routeAssessments: [],
    unknownCount: 0,
    closureOrDelayCount: 0,
    summary: 'Not executed',
  };

  let fleetOutput: FleetCoordinationOutput = {
    vehicleAssignments: [],
    unassignedLocations: [],
    availableVehiclesEvaluated: 0,
    summary: 'Not executed',
  };

  let monitoringOutput: MissionMonitoringOutput = {
    missionRecords: [],
    delayedCount: 0,
    incompleteCount: 0,
    pendingApprovalsCount: 0,
    monitoringLogs: [],
    summary: 'Not executed',
  };

  // Helper to run an individual step with structured error handling & timing
  const executeStep = <T,>(
    stepOrder: number,
    agentId: string,
    agentName: string,
    inputSummary: string,
    fn: () => { output: T; status: ExecutionStatus; outputSummary: string }
  ): { ok: boolean; output?: T } => {
    const startMs = performance.now();
    const startedAt = formatTimestampIST(new Date());
    try {
      const { output, status, outputSummary } = fn();
      const durationMs = Math.max(1, Math.round(performance.now() - startMs));
      const completedAt = formatTimestampIST(new Date());

      executionLogs.push({
        stepOrder,
        agentId,
        agentName,
        status,
        inputSummary,
        outputSummary,
        startedAt,
        completedAt,
        durationMs,
      });

      centralActivityLog.push(
        `[${completedAt}] [0${stepOrder} ${agentName}] (${status.toUpperCase()}) ${outputSummary}`
      );
      return { ok: true, output };
    } catch (err) {
      const durationMs = Math.max(1, Math.round(performance.now() - startMs));
      const completedAt = formatTimestampIST(new Date());
      const message = err instanceof Error ? err.message : 'Unknown deterministic execution error';

      executionLogs.push({
        stepOrder,
        agentId,
        agentName,
        status: 'failure',
        inputSummary,
        outputSummary: `Execution failed: ${message}`,
        startedAt,
        completedAt,
        durationMs,
        errorMessage: message,
      });

      centralActivityLog.push(
        `[${completedAt}] [0${stepOrder} ${agentName}] (FAILURE) ${message}`
      );
      return { ok: false };
    }
  };

  // 1. Disaster Intelligence Agent
  const step1 = executeStep(
    1,
    'agent-disaster',
    'Disaster Intelligence Agent',
    `${reports.length} simulated emergency report(s), ${state.locations.length} sector record(s)`,
    () => {
      const output = runDisasterIntelligenceAgent({ reports, locations: state.locations });
      const status: ExecutionStatus =
        output.assessments.length === 0 ? 'warning' : 'success';
      return { output, status, outputSummary: output.summary };
    }
  );
  if (step1.ok && step1.output) disasterOutput = step1.output;

  // 2. Supply Intelligence Agent
  const step2 = executeStep(
    2,
    'agent-supply',
    'Supply Intelligence Agent',
    `Disaster assessments (${disasterOutput.totalAffectedPopulation.toLocaleString()} affected), ${state.inventory.length} supply categories`,
    () => {
      if (!step1.ok) {
        throw new Error('Skipped or degraded because Agent 1 failed.');
      }
      const output = runSupplyIntelligenceAgent({
        disasterOutput,
        inventory: state.inventory,
      });
      const status: ExecutionStatus = output.totalShortageUnits > 0 ? 'warning' : 'success';
      return { output, status, outputSummary: output.summary };
    }
  );
  if (step2.ok && step2.output) supplyOutput = step2.output;

  // 3. Resource Optimisation Agent
  const step3 = executeStep(
    3,
    'agent-resource',
    'Resource Optimisation Agent',
    `${disasterOutput.assessments.length} ranked assessment(s), ${supplyOutput.categoryReports.length} inventory report(s)`,
    () => {
      if (!step1.ok || !step2.ok) {
        throw new Error('Missing upstream disaster or supply intelligence output.');
      }
      const output = runResourceOptimisationAgent({
        disasterOutput,
        supplyOutput,
      });
      const hasUnmet = output.allocations.some((a) => a.unmetDemandUnits > 0);
      const status: ExecutionStatus = hasUnmet ? 'warning' : 'success';
      return { output, status, outputSummary: output.summary };
    }
  );
  if (step3.ok && step3.output) optimisationOutput = step3.output;

  // 4. Route Intelligence Agent
  const step4 = executeStep(
    4,
    'agent-route',
    'Route Intelligence Agent',
    `${optimisationOutput.allocations.length} allocation target(s), ${roadReports.length} simulated road report(s)`,
    () => {
      if (!step3.ok) {
        throw new Error('Missing upstream resource optimisation allocations.');
      }
      const output = runRouteIntelligenceAgent({
        allocations: optimisationOutput.allocations,
        locations: state.locations,
        roadReports,
      });
      const status: ExecutionStatus =
        output.unknownCount > 0 || output.closureOrDelayCount > 0 ? 'warning' : 'success';
      return { output, status, outputSummary: output.summary };
    }
  );
  if (step4.ok && step4.output) routeOutput = step4.output;

  // 5. Fleet Coordination Agent
  const step5 = executeStep(
    5,
    'agent-fleet',
    'Fleet Coordination Agent',
    `${optimisationOutput.allocations.length} recommended cargo plan(s), ${state.vehicles.length} vehicles, ${state.missions.length} missions`,
    () => {
      if (!step3.ok || !step4.ok) {
        throw new Error('Missing upstream optimisation or route intelligence output.');
      }
      const output = runFleetCoordinationAgent({
        optimisationOutput,
        routeOutput,
        vehicles: state.vehicles,
        existingMissions: state.missions,
      });
      const status: ExecutionStatus =
        output.unassignedLocations.length > 0 || output.vehicleAssignments.length === 0
          ? 'warning'
          : 'success';
      return { output, status, outputSummary: output.summary };
    }
  );
  if (step5.ok && step5.output) fleetOutput = step5.output;

  // 6. Mission Monitoring Agent
  const step6 = executeStep(
    6,
    'agent-mission',
    'Mission Monitoring Agent',
    `${state.missions.length} mission record(s), ${fleetOutput.vehicleAssignments.length} proposed assignment(s)`,
    () => {
      if (!step4.ok || !step5.ok) {
        throw new Error('Missing upstream route or fleet coordination output.');
      }
      const output = runMissionMonitoringAgent({
        missions: state.missions,
        vehicles: state.vehicles,
        routeOutput,
        fleetOutput,
      });
      const status: ExecutionStatus = output.delayedCount > 0 ? 'warning' : 'success';
      return { output, status, outputSummary: output.summary };
    }
  );
  if (step6.ok && step6.output) monitoringOutput = step6.output;

  const hasFailure = executionLogs.some((l) => l.status === 'failure');
  const hasWarning = executionLogs.some((l) => l.status === 'warning');
  const overallStatus: ExecutionStatus = hasFailure
    ? 'failure'
    : hasWarning
    ? 'warning'
    : 'success';

  return {
    runId,
    executedAt: formatTimestampIST(runStarted),
    overallStatus,
    emergencyAssessments: disasterOutput.assessments,
    inventorySnapshot: state.inventory.map((i) => ({ ...i })),
    supplyReport: supplyOutput,
    resourceAllocations: optimisationOutput.allocations,
    routeAssessments: routeOutput.routeAssessments,
    vehicleAssignments: fleetOutput.vehicleAssignments,
    unassignedLocations: fleetOutput.unassignedLocations,
    missionRecords: monitoringOutput.missionRecords,
    agentExecutionLogs: executionLogs,
    centralActivityLog,
  };
}
