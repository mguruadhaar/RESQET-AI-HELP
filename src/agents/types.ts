import {
  AffectedLocation,
  MissionCargo,
  MissionStatus,
  ReliefMission,
  ReliefVehicle,
  SupplyCategory,
  SupplyItem,
} from '../types/resqnet';

export type ClassifiedSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ExecutionStatus = 'success' | 'warning' | 'failure';

export type ApprovalState = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'DISPATCHED';

export interface FictionalEmergencyReport {
  reportId: string;
  locationId: string;
  locationName: string;
  zoneCode: string;
  reportedSeverity: ClassifiedSeverity;
  reportedAffected: number;
  incidentType: string;
  sourceNote: string;
  reportedAt: string;
}

export interface EmergencyAssessment {
  locationId: string;
  locationName: string;
  zoneCode: string;
  classifiedSeverity: ClassifiedSeverity;
  estimatedAffectedPopulation: number;
  priorityIndex: number;
  incidentSummary: string;
  roadAccessNote: string;
}

export interface DisasterIntelligenceInput {
  reports: FictionalEmergencyReport[];
  locations: AffectedLocation[];
}

export interface DisasterIntelligenceOutput {
  assessments: EmergencyAssessment[];
  totalAffectedPopulation: number;
  criticalCount: number;
  highCount: number;
  summary: string;
}

export interface SupplyCategoryReport {
  category: SupplyCategory;
  name: string;
  unit: string;
  availableQuantity: number;
  requiredQuantity: number;
  shortageQuantity: number;
  surplusQuantity: number;
  coveragePercent: number;
  status: 'CRITICAL_SHORTAGE' | 'SHORTAGE' | 'SUFFICIENT' | 'SURPLUS';
}

export interface SupplyIntelligenceInput {
  disasterOutput: DisasterIntelligenceOutput;
  inventory: SupplyItem[];
}

export interface SupplyIntelligenceOutput {
  categoryReports: SupplyCategoryReport[];
  availableQuantities: Record<SupplyCategory, number>;
  totalShortageUnits: number;
  totalSurplusUnits: number;
  summary: string;
}

export interface RecommendedAllocation {
  locationId: string;
  locationName: string;
  classifiedSeverity: ClassifiedSeverity;
  priorityRank: number;
  recommendedCargo: MissionCargo;
  totalRecommendedUnits: number;
  requestedUnits: number;
  unmetDemandUnits: number;
  fulfilmentPercent: number;
}

export interface ResourceOptimisationInput {
  disasterOutput: DisasterIntelligenceOutput;
  supplyOutput: SupplyIntelligenceOutput;
}

export interface ResourceOptimisationOutput {
  allocations: RecommendedAllocation[];
  totalAllocatedByCategory: MissionCargo;
  remainingUnallocatedByCategory: MissionCargo;
  summary: string;
}

export type SimulatedRoadCondition = 'REPORTED_OPEN' | 'DELAYED' | 'CLOSED' | 'UNKNOWN';

export interface SimulatedRoadReport {
  corridorId: string;
  locationId: string;
  locationName: string;
  primaryRouteName: string;
  alternateRouteName: string;
  condition: SimulatedRoadCondition;
  reportedClosures: string[];
  estimatedDelayMinutes: number;
  baseTransitMinutes: number;
  reportTimestamp: string;
  lat?: number;
  lng?: number;
}

export interface RouteAssessment {
  locationId: string;
  locationName: string;
  corridorId: string;
  recommendedRouteName: string;
  condition: SimulatedRoadCondition;
  reportedClosures: string[];
  estimatedDelayMinutes: number;
  estimatedTotalTransitMinutes: number;
  unknownConditionFlag: boolean;
  disclaimer: string;
}

export interface RouteIntelligenceInput {
  allocations: RecommendedAllocation[];
  locations: AffectedLocation[];
  roadReports: SimulatedRoadReport[];
}

export interface RouteIntelligenceOutput {
  routeAssessments: RouteAssessment[];
  unknownCount: number;
  closureOrDelayCount: number;
  summary: string;
}

export interface ProposedVehicleAssignment {
  assignmentId: string;
  proposedMissionId: string;
  locationId: string;
  locationName: string;
  classifiedSeverity: ClassifiedSeverity;
  vehicleId: string;
  vehicleCallSign: string;
  vehicleCapacityUnits: number;
  requestedCargo: MissionCargo;
  allocatedCargo: MissionCargo;
  totalCargoUnits: number;
  cargoCappedToCapacity: boolean;
  recommendedRouteName: string;
  routeCondition: SimulatedRoadCondition;
  unknownRouteFlag: boolean;
  approvalStatus: ApprovalState;
  approvedAt?: string;
  dispatchedMissionId?: string;
}

export interface UnassignedLocationNotice {
  locationId: string;
  locationName: string;
  classifiedSeverity: ClassifiedSeverity;
  reason: string;
}

export interface FleetCoordinationInput {
  optimisationOutput: ResourceOptimisationOutput;
  routeOutput: RouteIntelligenceOutput;
  vehicles: ReliefVehicle[];
  existingMissions: ReliefMission[];
}

export interface FleetCoordinationOutput {
  vehicleAssignments: ProposedVehicleAssignment[];
  unassignedLocations: UnassignedLocationNotice[];
  availableVehiclesEvaluated: number;
  summary: string;
}

export interface MonitoredMissionRecord {
  missionId: string;
  locationName: string;
  vehicleCallSign: string;
  status: MissionStatus;
  progressPercent: number;
  etaMinutes: number;
  totalAllocatedUnits: number;
  isDelayed: boolean;
  delayReason?: string;
  isIncomplete: boolean;
}

export interface MissionMonitoringInput {
  missions: ReliefMission[];
  vehicles: ReliefVehicle[];
  routeOutput: RouteIntelligenceOutput;
  fleetOutput: FleetCoordinationOutput;
}

export interface MissionMonitoringOutput {
  missionRecords: MonitoredMissionRecord[];
  delayedCount: number;
  incompleteCount: number;
  pendingApprovalsCount: number;
  monitoringLogs: string[];
  summary: string;
}

export interface AgentExecutionLogEntry {
  stepOrder: number;
  agentId: string;
  agentName: string;
  status: ExecutionStatus;
  inputSummary: string;
  outputSummary: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  errorMessage?: string;
}

export interface OrchestrationRunResult {
  runId: string;
  executedAt: string;
  overallStatus: ExecutionStatus;
  emergencyAssessments: EmergencyAssessment[];
  inventorySnapshot: SupplyItem[];
  supplyReport: SupplyIntelligenceOutput;
  resourceAllocations: RecommendedAllocation[];
  routeAssessments: RouteAssessment[];
  vehicleAssignments: ProposedVehicleAssignment[];
  unassignedLocations: UnassignedLocationNotice[];
  missionRecords: MonitoredMissionRecord[];
  agentExecutionLogs: AgentExecutionLogEntry[];
  centralActivityLog: string[];
}
