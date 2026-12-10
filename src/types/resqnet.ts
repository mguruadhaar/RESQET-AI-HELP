import type { OrchestrationRunResult, SimulatedRoadReport } from '../agents/types';

export type NavPage =
  | 'command-center'
  | 'disaster-map'
  | 'ai-agents'
  | 'supply-intelligence'
  | 'fleet-operations'
  | 'mission-control'
  | 'analytics';

export type SeverityLevel = 'Critical' | 'High' | 'Moderate' | 'Low' | 'Resolved';

export type SupplyCategory = 'food' | 'water' | 'medical' | 'hygiene';

export type VehicleStatus = 'Available' | 'Deployed' | 'Maintenance';

export type MissionStatus = 'Preparing' | 'En Route' | 'Delivered' | 'Cancelled';

export type SimulatedMissionStage =
  | 'APPROVED'
  | 'DISPATCHED'
  | 'IN_TRANSIT'
  | 'ARRIVED'
  | 'COMPLETED';

export type SimulationRunStatus = 'IDLE' | 'RUNNING' | 'PAUSED';

export interface SimulationSessionState {
  status: SimulationRunStatus;
  startedAt: string | null;
  pausedAt: string | null;
  elapsedSeconds: number;
  scenarioName: string;
}

export type AgentMode = 'Rule-Based Active' | 'Standby' | 'Planned';

export interface AffectedLocation {
  id: string;
  name: string;
  zoneCode: string;
  affectedPeople: number;
  severity: SeverityLevel;
  incidentType: string;
  reportedAt: string;
  notes: string;
  lat: number;
  lng: number;
  /** Schematic coordinates (0-1000 x 0-600 SVG canvas) */
  mapX: number;
  mapY: number;
  roadAccess: 'Clear' | 'Partial Blockage' | 'Restricted';
}

export interface ReliefWarehouse {
  id: string;
  name: string;
  code: string;
  lat: number;
  lng: number;
  addressNote: string;
  managedSupplies: string[];
}

export interface SupplyItem {
  id: SupplyCategory;
  name: string;
  unit: string;
  available: number;
  allocatedInTransit: number;
  minThreshold: number;
  perPersonRatio: number;
  depotLocation: string;
  lastUpdated: string;
}

export interface ReliefVehicle {
  id: string;
  callSign: string;
  name: string;
  vehicleType: 'Heavy Cargo Truck' | 'Rapid Medical Van' | 'All-Terrain Carrier' | 'Mobile Triage & Supply';
  capacityUnits: number;
  currentLoadUnits: number;
  status: VehicleStatus;
  driverName: string;
  baseDepot: string;
  currentLocation: string;
  fuelPercent: number;
}

export interface MissionCargo {
  food: number;
  water: number;
  medical: number;
  hygiene: number;
}

export interface ReliefMission {
  id: string;
  locationId: string;
  locationName: string;
  vehicleId: string;
  vehicleCallSign: string;
  cargo: MissionCargo;
  status: MissionStatus;
  progressPercent: number;
  etaMinutes: number;
  priorityLevel: SeverityLevel;
  createdAt: string;
  dispatchedBy: string;
  notes: string;
  isSimulationMission?: boolean;
  simulatedStage?: SimulatedMissionStage;
  sourceAssignmentId?: string;
}

export interface AgentDefinition {
  id: string;
  order: number;
  name: string;
  shortRole: string;
  mode: AgentMode;
  plannedResponsibilities: string[];
  deterministicRule: string;
  inputs: string[];
  outputs: string[];
  lastRuleCheck: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  category: 'Incident' | 'Mission' | 'Supply' | 'Fleet' | 'System';
  severity: 'info' | 'warning' | 'critical' | 'success';
  title: string;
  detail: string;
  read: boolean;
}

export interface ResqnetState {
  locations: AffectedLocation[];
  inventory: SupplyItem[];
  vehicles: ReliefVehicle[];
  missions: ReliefMission[];
  agents: AgentDefinition[];
  activities: ActivityEvent[];
  roadReports: SimulatedRoadReport[];
  orchestration: OrchestrationRunResult | null;
  simulation: SimulationSessionState;
}
