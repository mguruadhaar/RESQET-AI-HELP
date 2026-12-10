import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { runMissionMonitoringAgent } from '../agents/missionMonitoringAgent';
import { runAgentOrchestrator } from '../agents/orchestrator';
import { SIMULATED_ROAD_REPORTS } from '../agents/roadReports';
import { OrchestrationRunResult, ProposedVehicleAssignment } from '../agents/types';
import {
  calculateLocationPriorityScore,
  FLOOD_SCENARIO_VEHICLES,
  INITIAL_INVENTORY,
  INITIAL_LOCATIONS,
  INITIAL_RESQNET_STATE,
} from '../data/initialData';
import {
  ActivityEvent,
  AffectedLocation,
  AgentMode,
  MissionCargo,
  ReliefMission,
  ReliefVehicle,
  ResqnetState,
  SeverityLevel,
  SimulatedMissionStage,
  SupplyCategory,
  VehicleStatus,
} from '../types/resqnet';

const STORAGE_KEY = 'resqnet_ai_state_v1';

interface DispatchMissionInput {
  locationId: string;
  vehicleId: string;
  cargo: MissionCargo;
  notes: string;
}

interface AddIncidentInput {
  name: string;
  zoneCode: string;
  affectedPeople: number;
  severity: SeverityLevel;
  incidentType: string;
  roadAccess: 'Clear' | 'Partial Blockage' | 'Restricted';
  notes: string;
}

interface ResqnetContextValue {
  state: ResqnetState;
  metrics: {
    activeEmergenciesCount: number;
    totalAffectedPeople: number;
    totalAvailableSupplies: number;
    availableVehiclesCount: number;
    totalVehiclesCount: number;
    activeMissionsCount: number;
    proposedMissionsCount: number;
    completedSimulatedMissionsCount: number;
    deliveredMissionsCount: number;
    unreadNotificationsCount: number;
  };
  supplyAnalysis: Array<{
    id: SupplyCategory;
    name: string;
    unit: string;
    available: number;
    estimatedNeed: number;
    shortage: number;
    coveragePercent: number;
    allocatedInTransit: number;
    minThreshold: number;
  }>;
  rankedLocations: Array<AffectedLocation & { priorityScore: number }>;
  restockSupply: (category: SupplyCategory, amount: number) => void;
  updateLocationSeverity: (locationId: string, severity: SeverityLevel, affectedPeople?: number) => void;
  addSimulatedIncident: (input: AddIncidentInput) => void;
  updateVehicleStatus: (vehicleId: string, status: VehicleStatus) => void;
  dispatchMission: (input: DispatchMissionInput) => { ok: boolean; error?: string };
  advanceMission: (missionId: string, deltaPercent?: number) => void;
  completeMission: (missionId: string) => void;
  cancelMission: (missionId: string) => void;
  toggleAgentMode: (agentId: string, nextMode: AgentMode) => void;
  runAgentAnalysis: () => OrchestrationRunResult;
  startFloodSimulation: () => OrchestrationRunResult;
  pauseFloodSimulation: () => void;
  resumeFloodSimulation: () => void;
  resetFloodSimulation: () => void;
  approveVehicleAssignment: (assignmentId: string) => void;
  rejectVehicleAssignment: (assignmentId: string) => void;
  dispatchApprovedAssignment: (assignmentId: string) => { ok: boolean; error?: string };
  advanceSimulatedMissionStage: (missionId: string) => { ok: boolean; error?: string };
  clearOrchestrationAnalysis: () => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const ResqnetContext = createContext<ResqnetContextValue | null>(null);

function formatCurrentTimeIST(): string {
  const now = new Date();
  return (
    now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }) + ' IST'
  );
}

function loadInitialState(): ResqnetState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_RESQNET_STATE;
    const parsed = JSON.parse(raw) as Partial<ResqnetState>;
    if (
      Array.isArray(parsed.locations) &&
      Array.isArray(parsed.inventory) &&
      Array.isArray(parsed.vehicles) &&
      Array.isArray(parsed.missions) &&
      Array.isArray(parsed.agents) &&
      Array.isArray(parsed.activities)
    ) {
      const initialLocById = new Map(INITIAL_LOCATIONS.map((l) => [l.id, l]));
      const initialRoadByCorridor = new Map(SIMULATED_ROAD_REPORTS.map((r) => [r.corridorId, r]));

      const normalizedLocations = parsed.locations.map((loc, idx) => {
        const fallback = initialLocById.get(loc.id);
        return {
          ...loc,
          lat: typeof loc.lat === 'number' ? loc.lat : fallback?.lat ?? 17.395 + idx * 0.012,
          lng: typeof loc.lng === 'number' ? loc.lng : fallback?.lng ?? 78.445 + idx * 0.015,
        };
      });

      const normalizedRoads = Array.isArray(parsed.roadReports)
        ? parsed.roadReports.map((r) => {
            const fallback = initialRoadByCorridor.get(r.corridorId);
            return {
              ...r,
              lat: typeof r.lat === 'number' ? r.lat : fallback?.lat,
              lng: typeof r.lng === 'number' ? r.lng : fallback?.lng,
            };
          })
        : SIMULATED_ROAD_REPORTS;

      return {
        ...INITIAL_RESQNET_STATE,
        ...parsed,
        locations: normalizedLocations,
        roadReports: normalizedRoads,
        orchestration: parsed.orchestration ?? null,
        simulation: parsed.simulation ?? INITIAL_RESQNET_STATE.simulation,
      };
    }
    return INITIAL_RESQNET_STATE;
  } catch {
    return INITIAL_RESQNET_STATE;
  }
}

export function ResqnetProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ResqnetState>(loadInitialState);
  const dispatchLockRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted environments
    }
  }, [state]);

  useEffect(() => {
    if (state.simulation.status !== 'RUNNING') return;
    const interval = setInterval(() => {
      setState((prev) => {
        if (prev.simulation.status !== 'RUNNING') return prev;
        return {
          ...prev,
          simulation: {
            ...prev.simulation,
            elapsedSeconds: prev.simulation.elapsedSeconds + 1,
          },
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [state.simulation.status]);

  const rankedLocations = useMemo(() => {
    return [...state.locations]
      .map((loc) => ({
        ...loc,
        priorityScore: calculateLocationPriorityScore(loc),
      }))
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }, [state.locations]);

  const supplyAnalysis = useMemo(() => {
    const activeAffected = state.locations
      .filter((loc) => loc.severity !== 'Resolved')
      .reduce((acc, loc) => acc + loc.affectedPeople, 0);

    return state.inventory.map((item) => {
      const estimatedNeed = Math.ceil(activeAffected * item.perPersonRatio);
      const shortage = Math.max(0, estimatedNeed - item.available);
      const coveragePercent =
        estimatedNeed === 0 ? 100 : Math.min(100, Math.round((item.available / estimatedNeed) * 100));

      return {
        id: item.id,
        name: item.name,
        unit: item.unit,
        available: item.available,
        estimatedNeed,
        shortage,
        coveragePercent,
        allocatedInTransit: item.allocatedInTransit,
        minThreshold: item.minThreshold,
      };
    });
  }, [state.inventory, state.locations]);

  const metrics = useMemo(() => {
    const activeLocations = state.locations.filter((l) => l.severity !== 'Resolved');
    const activeEmergenciesCount = activeLocations.length;
    const totalAffectedPeople = activeLocations.reduce((sum, l) => sum + l.affectedPeople, 0);
    const totalAvailableSupplies = state.inventory.reduce((sum, item) => sum + item.available, 0);
    const availableVehiclesCount = state.vehicles.filter((v) => v.status === 'Available').length;
    const totalVehiclesCount = state.vehicles.length;
    const activeMissionsCount = state.missions.filter(
      (m) => m.status === 'Preparing' || m.status === 'En Route'
    ).length;
    const proposedMissionsCount =
      state.orchestration?.vehicleAssignments.filter(
        (a) => a.approvalStatus === 'PENDING_APPROVAL' || a.approvalStatus === 'APPROVED'
      ).length ?? 0;
    const completedSimulatedMissionsCount = state.missions.filter(
      (m) => m.isSimulationMission && (m.status === 'Delivered' || m.simulatedStage === 'COMPLETED')
    ).length;
    const deliveredMissionsCount = state.missions.filter((m) => m.status === 'Delivered').length;
    const unreadNotificationsCount = state.activities.filter((a) => !a.read).length;

    return {
      activeEmergenciesCount,
      totalAffectedPeople,
      totalAvailableSupplies,
      availableVehiclesCount,
      totalVehiclesCount,
      activeMissionsCount,
      proposedMissionsCount,
      completedSimulatedMissionsCount,
      deliveredMissionsCount,
      unreadNotificationsCount,
    };
  }, [state]);

  const syncOrchestrationMissions = (
    orchestration: OrchestrationRunResult | null,
    nextMissions: ReliefMission[],
    nextVehicles: ReliefVehicle[],
    nextAssignments?: ProposedVehicleAssignment[],
    extraLog?: string
  ): OrchestrationRunResult | null => {
    if (!orchestration) return null;
    const assignments = nextAssignments ?? orchestration.vehicleAssignments;
    const monitoring = runMissionMonitoringAgent({
      missions: nextMissions,
      vehicles: nextVehicles,
      routeOutput: {
        routeAssessments: orchestration.routeAssessments,
        unknownCount: orchestration.routeAssessments.filter((r) => r.unknownConditionFlag).length,
        closureOrDelayCount: orchestration.routeAssessments.filter(
          (r) => r.condition === 'CLOSED' || r.condition === 'DELAYED'
        ).length,
        summary: '',
      },
      fleetOutput: {
        vehicleAssignments: assignments,
        unassignedLocations: orchestration.unassignedLocations,
        availableVehiclesEvaluated: nextVehicles.length,
        summary: '',
      },
    });
    return {
      ...orchestration,
      vehicleAssignments: assignments,
      missionRecords: monitoring.missionRecords,
      centralActivityLog: extraLog
        ? [extraLog, ...orchestration.centralActivityLog]
        : orchestration.centralActivityLog,
    };
  };

  const appendActivity = (
    prev: ResqnetState,
    event: Omit<ActivityEvent, 'id' | 'timestamp' | 'read'>
  ): ActivityEvent[] => {
    const entry: ActivityEvent = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: formatCurrentTimeIST(),
      read: false,
      ...event,
    };
    return [entry, ...prev.activities].slice(0, 30);
  };

  const restockSupply = (category: SupplyCategory, amount: number) => {
    if (amount <= 0) return;
    setState((prev) => {
      const target = prev.inventory.find((i) => i.id === category);
      if (!target) return prev;
      return {
        ...prev,
        inventory: prev.inventory.map((item) =>
          item.id === category
            ? {
                ...item,
                available: item.available + amount,
                lastUpdated: formatCurrentTimeIST(),
              }
            : item
        ),
        activities: appendActivity(prev, {
          category: 'Supply',
          severity: 'success',
          title: `Restocked ${amount.toLocaleString()} ${target.name}`,
          detail: `${target.depotLocation} inventory increased to ${(target.available + amount).toLocaleString()} ${target.unit}.`,
        }),
      };
    });
  };

  const updateLocationSeverity = (
    locationId: string,
    severity: SeverityLevel,
    affectedPeople?: number
  ) => {
    setState((prev) => {
      const loc = prev.locations.find((l) => l.id === locationId);
      if (!loc) return prev;
      const nextAffected = typeof affectedPeople === 'number' ? Math.max(0, affectedPeople) : loc.affectedPeople;
      return {
        ...prev,
        locations: prev.locations.map((l) =>
          l.id === locationId ? { ...l, severity, affectedPeople: nextAffected } : l
        ),
        activities: appendActivity(prev, {
          category: 'Incident',
          severity: severity === 'Critical' ? 'critical' : severity === 'Resolved' ? 'success' : 'warning',
          title: `${loc.name} status updated to ${severity}`,
          detail: `Affected count recorded at ${nextAffected.toLocaleString()} people.`,
        }),
      };
    });
  };

  const addSimulatedIncident = (input: AddIncidentInput) => {
    setState((prev) => {
      const idx = prev.locations.length;
      const presetCoords = [
        { x: 640, y: 245, lat: 17.4375, lng: 78.4483 }, // Ameerpet area
        { x: 430, y: 195, lat: 17.4447, lng: 78.4664 }, // Begumpet area
        { x: 710, y: 410, lat: 17.3616, lng: 78.4747 }, // Charminar / Old City area
        { x: 290, y: 455, lat: 17.4239, lng: 78.4738 }, // Khairatabad / Necklace Rd
      ];
      const coords = presetCoords[idx % presetCoords.length];
      const newLoc: AffectedLocation = {
        id: `loc-${Date.now()}`,
        name: input.name.trim(),
        zoneCode: input.zoneCode.trim().toUpperCase() || `HYD-S-0${idx + 1}`,
        affectedPeople: Math.max(10, input.affectedPeople),
        severity: input.severity,
        incidentType: input.incidentType.trim() || 'Simulated Urban Emergency',
        reportedAt: formatCurrentTimeIST(),
        notes: input.notes.trim() || 'Logged manually in simulation workspace.',
        lat: coords.lat,
        lng: coords.lng,
        mapX: coords.x,
        mapY: coords.y,
        roadAccess: input.roadAccess,
      };
      return {
        ...prev,
        locations: [newLoc, ...prev.locations],
        activities: appendActivity(prev, {
          category: 'Incident',
          severity: input.severity === 'Critical' ? 'critical' : 'warning',
          title: `New simulated incident logged: ${newLoc.name}`,
          detail: `${newLoc.affectedPeople.toLocaleString()} affected · ${newLoc.severity} severity.`,
        }),
      };
    });
  };

  const updateVehicleStatus = (vehicleId: string, status: VehicleStatus) => {
    setState((prev) => {
      const vehicle = prev.vehicles.find((v) => v.id === vehicleId);
      if (!vehicle) return prev;
      const hasActiveMission = prev.missions.some(
        (m) => m.vehicleId === vehicleId && (m.status === 'Preparing' || m.status === 'En Route')
      );
      if (hasActiveMission) return prev;

      return {
        ...prev,
        vehicles: prev.vehicles.map((v) =>
          v.id === vehicleId
            ? {
                ...v,
                status,
                currentLocation: status === 'Available' ? v.baseDepot : v.currentLocation,
                currentLoadUnits: status === 'Available' ? 0 : v.currentLoadUnits,
              }
            : v
        ),
        activities: appendActivity(prev, {
          category: 'Fleet',
          severity: status === 'Maintenance' ? 'warning' : 'info',
          title: `${vehicle.callSign} marked ${status}`,
          detail: `${vehicle.name} status updated at ${vehicle.baseDepot}.`,
        }),
      };
    });
  };

  const dispatchMission = (input: DispatchMissionInput): { ok: boolean; error?: string } => {
    if (dispatchLockRef.current.has('manual-dispatch')) {
      return { ok: false, error: 'A manual dispatch request is already being processed.' };
    }

    const location = state.locations.find((l) => l.id === input.locationId);
    const vehicle = state.vehicles.find((v) => v.id === input.vehicleId);
    if (!location) return { ok: false, error: 'Selected destination location was not found.' };
    if (!vehicle) return { ok: false, error: 'Selected relief vehicle was not found.' };
    if (vehicle.status !== 'Available') {
      return { ok: false, error: `${vehicle.callSign} is currently ${vehicle.status} and cannot be dispatched.` };
    }

    const alreadyAssignedActive = state.missions.some(
      (m) => m.vehicleId === vehicle.id && (m.status === 'Preparing' || m.status === 'En Route')
    );
    if (alreadyAssignedActive) {
      return {
        ok: false,
        error: `${vehicle.callSign} is already assigned to an active mission.`,
      };
    }

    const totalUnits =
      input.cargo.food + input.cargo.water + input.cargo.medical + input.cargo.hygiene;
    if (totalUnits <= 0) {
      return { ok: false, error: 'Select at least 1 relief unit before dispatching.' };
    }
    if (
      input.cargo.food < 0 ||
      input.cargo.water < 0 ||
      input.cargo.medical < 0 ||
      input.cargo.hygiene < 0
    ) {
      return { ok: false, error: 'Cargo quantities cannot be negative.' };
    }
    if (totalUnits > vehicle.capacityUnits) {
      return {
        ok: false,
        error: `Payload (${totalUnits.toLocaleString()} units) exceeds ${vehicle.callSign} max capacity (${vehicle.capacityUnits.toLocaleString()} units).`,
      };
    }

    const stockMap: Record<SupplyCategory, number> = {
      food: state.inventory.find((i) => i.id === 'food')?.available ?? 0,
      water: state.inventory.find((i) => i.id === 'water')?.available ?? 0,
      medical: state.inventory.find((i) => i.id === 'medical')?.available ?? 0,
      hygiene: state.inventory.find((i) => i.id === 'hygiene')?.available ?? 0,
    };

    if (
      input.cargo.food > stockMap.food ||
      input.cargo.water > stockMap.water ||
      input.cargo.medical > stockMap.medical ||
      input.cargo.hygiene > stockMap.hygiene
    ) {
      return { ok: false, error: 'Requested cargo exceeds currently available depot inventory.' };
    }

    dispatchLockRef.current.add('manual-dispatch');

    setState((prev) => {
      const prevLocation = prev.locations.find((l) => l.id === input.locationId);
      const prevVehicle = prev.vehicles.find((v) => v.id === input.vehicleId);
      if (!prevLocation || !prevVehicle || prevVehicle.status !== 'Available') return prev;

      const prevAssignedActive = prev.missions.some(
        (m) => m.vehicleId === prevVehicle.id && (m.status === 'Preparing' || m.status === 'En Route')
      );
      if (prevAssignedActive) return prev;
      if (totalUnits > prevVehicle.capacityUnits) return prev;

      const prevStock = {
        food: prev.inventory.find((i) => i.id === 'food')?.available ?? 0,
        water: prev.inventory.find((i) => i.id === 'water')?.available ?? 0,
        medical: prev.inventory.find((i) => i.id === 'medical')?.available ?? 0,
        hygiene: prev.inventory.find((i) => i.id === 'hygiene')?.available ?? 0,
      };
      if (
        input.cargo.food > prevStock.food ||
        input.cargo.water > prevStock.water ||
        input.cargo.medical > prevStock.medical ||
        input.cargo.hygiene > prevStock.hygiene
      ) {
        return prev;
      }

      const usedIds = new Set(prev.missions.map((m) => m.id));
      let nextMissionNumber = 201 + prev.missions.length;
      while (usedIds.has(`MSN-${nextMissionNumber}`)) {
        nextMissionNumber += 1;
      }
      const ts = formatCurrentTimeIST();
      const newMission: ReliefMission = {
        id: `MSN-${nextMissionNumber}`,
        locationId: prevLocation.id,
        locationName: prevLocation.name,
        vehicleId: prevVehicle.id,
        vehicleCallSign: prevVehicle.callSign,
        cargo: { ...input.cargo },
        status: 'En Route',
        progressPercent: 15,
        etaMinutes:
          prevLocation.roadAccess === 'Restricted'
            ? 42
            : prevLocation.roadAccess === 'Partial Blockage'
            ? 28
            : 19,
        priorityLevel: prevLocation.severity,
        createdAt: ts,
        dispatchedBy: 'Coordinator Desk',
        notes: input.notes.trim() || `Simulated relief dispatch to ${prevLocation.name}.`,
      };

      const nextMissions = [newMission, ...prev.missions];
      const nextVehicles = prev.vehicles.map((v) =>
        v.id === prevVehicle.id
          ? {
              ...v,
              status: 'Deployed' as VehicleStatus,
              currentLoadUnits: totalUnits,
              currentLocation: `En route to ${prevLocation.name}`,
            }
          : v
      );

      return {
        ...prev,
        inventory: prev.inventory.map((item) => {
          const delta = input.cargo[item.id];
          return {
            ...item,
            available: Math.max(0, item.available - delta),
            allocatedInTransit: item.allocatedInTransit + delta,
            lastUpdated: ts,
          };
        }),
        vehicles: nextVehicles,
        missions: nextMissions,
        orchestration: syncOrchestrationMissions(
          prev.orchestration,
          nextMissions,
          nextVehicles,
          undefined,
          `[${ts}] [MANUAL DISPATCH] ${newMission.id} dispatched (${prevVehicle.callSign} -> ${prevLocation.name}, ${totalUnits} units).`
        ),
        activities: appendActivity(prev, {
          category: 'Mission',
          severity: 'info',
          title: `Mission ${newMission.id} dispatched to ${prevLocation.name}`,
          detail: `${prevVehicle.callSign} carrying ${totalUnits.toLocaleString()} total units.`,
        }),
      };
    });

    queueMicrotask(() => dispatchLockRef.current.delete('manual-dispatch'));
    return { ok: true };
  };

  const advanceMission = (missionId: string, deltaPercent = 25) => {
    setState((prev) => {
      const mission = prev.missions.find((m) => m.id === missionId);
      if (!mission || mission.status === 'Delivered' || mission.status === 'Cancelled') return prev;
      const nextProgress = Math.min(100, mission.progressPercent + deltaPercent);
      const isComplete = nextProgress >= 100;
      const nextEta = isComplete ? 0 : Math.max(5, Math.round(mission.etaMinutes * 0.55));

      const nextMissions = prev.missions.map((m) =>
        m.id === missionId
          ? {
              ...m,
              progressPercent: nextProgress,
              etaMinutes: nextEta,
              status: (isComplete ? 'Delivered' : 'En Route') as ReliefMission['status'],
            }
          : m
      );
      const nextVehicles = isComplete
        ? prev.vehicles.map((v) =>
            v.id === mission.vehicleId
              ? {
                  ...v,
                  status: 'Available' as VehicleStatus,
                  currentLoadUnits: 0,
                  currentLocation: v.baseDepot,
                }
              : v
          )
        : prev.vehicles;

      return {
        ...prev,
        missions: nextMissions,
        vehicles: nextVehicles,
        inventory: isComplete
          ? prev.inventory.map((item) => ({
              ...item,
              allocatedInTransit: Math.max(0, item.allocatedInTransit - mission.cargo[item.id]),
            }))
          : prev.inventory,
        orchestration: syncOrchestrationMissions(prev.orchestration, nextMissions, nextVehicles),
        activities: isComplete
          ? appendActivity(prev, {
              category: 'Mission',
              severity: 'success',
              title: `Mission ${mission.id} delivered at ${mission.locationName}`,
              detail: `${mission.vehicleCallSign} unloaded cargo and returned to Available roster.`,
            })
          : prev.activities,
      };
    });
  };

  const completeMission = (missionId: string) => {
    advanceMission(missionId, 100);
  };

  const cancelMission = (missionId: string) => {
    setState((prev) => {
      const mission = prev.missions.find((m) => m.id === missionId);
      if (!mission || mission.status === 'Delivered' || mission.status === 'Cancelled') return prev;
      const ts = formatCurrentTimeIST();

      const nextMissions = prev.missions.map((m) =>
        m.id === missionId ? { ...m, status: 'Cancelled' as ReliefMission['status'], etaMinutes: 0 } : m
      );
      const nextVehicles = prev.vehicles.map((v) =>
        v.id === mission.vehicleId
          ? {
              ...v,
              status: 'Available' as VehicleStatus,
              currentLoadUnits: 0,
              currentLocation: v.baseDepot,
            }
          : v
      );

      return {
        ...prev,
        missions: nextMissions,
        vehicles: nextVehicles,
        inventory: prev.inventory.map((item) => ({
          ...item,
          available: item.available + mission.cargo[item.id],
          allocatedInTransit: Math.max(0, item.allocatedInTransit - mission.cargo[item.id]),
          lastUpdated: ts,
        })),
        orchestration: syncOrchestrationMissions(
          prev.orchestration,
          nextMissions,
          nextVehicles,
          undefined,
          `[${ts}] [MISSION CANCELLED] ${mission.id} cancelled; cargo restored to stock.`
        ),
        activities: appendActivity(prev, {
          category: 'Mission',
          severity: 'warning',
          title: `Mission ${mission.id} cancelled`,
          detail: `Cargo returned to depot stock and ${mission.vehicleCallSign} set to Available.`,
        }),
      };
    });
  };

  const toggleAgentMode = (agentId: string, nextMode: AgentMode) => {
    setState((prev) => {
      const agent = prev.agents.find((a) => a.id === agentId);
      if (!agent) return prev;
      return {
        ...prev,
        agents: prev.agents.map((a) =>
          a.id === agentId
            ? {
                ...a,
                mode: nextMode,
                lastRuleCheck:
                  nextMode === 'Rule-Based Active'
                    ? `Activated locally at ${formatCurrentTimeIST()}`
                    : `Placed on ${nextMode} at ${formatCurrentTimeIST()}`,
              }
            : a
        ),
        activities: appendActivity(prev, {
          category: 'System',
          severity: 'info',
          title: `${agent.name} set to ${nextMode}`,
          detail: 'Local deterministic module configuration updated.',
        }),
      };
    });
  };

  const runAgentAnalysis = (): OrchestrationRunResult => {
    const result = runAgentOrchestrator(state, state.roadReports);

    setState((prev) => ({
      ...prev,
      agents: prev.agents.map((agent) => {
        const log = result.agentExecutionLogs.find((l) => l.agentId === agent.id);
        return {
          ...agent,
          mode: 'Rule-Based Active',
          lastRuleCheck: log
            ? `${log.status.toUpperCase()} at ${log.completedAt}`
            : `Executed at ${result.executedAt}`,
        };
      }),
      orchestration: result,
      activities: appendActivity(prev, {
        category: 'System',
        severity:
          result.overallStatus === 'failure'
            ? 'critical'
            : result.overallStatus === 'warning'
            ? 'warning'
            : 'success',
        title: `6-Agent Orchestration ${result.runId} completed (${result.overallStatus.toUpperCase()})`,
        detail: `${result.emergencyAssessments.length} sectors evaluated, ${result.vehicleAssignments.length} dispatch proposal(s) awaiting human approval.`,
      }),
    }));

    return result;
  };

  const startFloodSimulation = (): OrchestrationRunResult => {
    const startedAt = formatCurrentTimeIST();
    const scenarioLocations = INITIAL_LOCATIONS.map((l) => ({ ...l }));
    const scenarioInventory = INITIAL_INVENTORY.map((item) => ({
      ...item,
      allocatedInTransit: 0,
      lastUpdated: startedAt,
    }));
    const scenarioVehicles = FLOOD_SCENARIO_VEHICLES.map((v) => ({ ...v }));
    const scenarioRoadReports = INITIAL_RESQNET_STATE.roadReports.map((r) => ({ ...r }));

    const scenarioState: ResqnetState = {
      ...state,
      locations: scenarioLocations,
      inventory: scenarioInventory,
      vehicles: scenarioVehicles,
      missions: [],
      roadReports: scenarioRoadReports,
    };

    const result = runAgentOrchestrator(scenarioState, scenarioRoadReports);
    result.centralActivityLog = [
      `[${startedAt}] [SIMULATION STARTED] Hyderabad Flood Emergency Simulation initialized (SIMULATED DATA — NOT LIVE).`,
      ...result.centralActivityLog,
    ];

    setState((prev) => ({
      ...prev,
      locations: scenarioLocations,
      inventory: scenarioInventory,
      vehicles: scenarioVehicles,
      missions: [],
      roadReports: scenarioRoadReports,
      agents: prev.agents.map((agent) => {
        const log = result.agentExecutionLogs.find((l) => l.agentId === agent.id);
        return {
          ...agent,
          mode: 'Rule-Based Active',
          lastRuleCheck: log
            ? `${log.status.toUpperCase()} at ${log.completedAt}`
            : `Executed at ${result.executedAt}`,
        };
      }),
      orchestration: result,
      simulation: {
        status: 'RUNNING',
        startedAt,
        pausedAt: null,
        elapsedSeconds: 0,
        scenarioName: 'Hyderabad Urban Flood Emergency (Simulated)',
      },
      activities: [
        {
          id: `act-sim-${Date.now()}`,
          timestamp: startedAt,
          category: 'System',
          severity: 'warning',
          title: 'Hyderabad Flood Emergency Simulation Started (SIMULATED)',
          detail: `6 agents executed (${result.runId}). ${result.vehicleAssignments.length} mission proposal(s) awaiting human approval.`,
          read: false,
        },
        ...prev.activities.slice(0, 20),
      ],
    }));

    return result;
  };

  const pauseFloodSimulation = () => {
    const ts = formatCurrentTimeIST();
    setState((prev) => {
      if (prev.simulation.status !== 'RUNNING') return prev;
      return {
        ...prev,
        simulation: {
          ...prev.simulation,
          status: 'PAUSED',
          pausedAt: ts,
        },
        orchestration: prev.orchestration
          ? {
              ...prev.orchestration,
              centralActivityLog: [
                `[${ts}] [SIMULATION PAUSED] Coordinator paused simulation at ${prev.simulation.elapsedSeconds}s elapsed.`,
                ...prev.orchestration.centralActivityLog,
              ],
            }
          : null,
        activities: appendActivity(prev, {
          category: 'System',
          severity: 'warning',
          title: 'Flood Emergency Simulation Paused',
          detail: 'Simulated dispatch and convoy progression paused by coordinator.',
        }),
      };
    });
  };

  const resumeFloodSimulation = () => {
    const ts = formatCurrentTimeIST();
    setState((prev) => {
      if (prev.simulation.status !== 'PAUSED') return prev;
      return {
        ...prev,
        simulation: {
          ...prev.simulation,
          status: 'RUNNING',
          pausedAt: null,
        },
        orchestration: prev.orchestration
          ? {
              ...prev.orchestration,
              centralActivityLog: [
                `[${ts}] [SIMULATION RESUMED] Coordinator resumed simulation.`,
                ...prev.orchestration.centralActivityLog,
              ],
            }
          : null,
        activities: appendActivity(prev, {
          category: 'System',
          severity: 'info',
          title: 'Flood Emergency Simulation Resumed',
          detail: 'Simulated dispatch and mission progression controls active.',
        }),
      };
    });
  };

  const resetFloodSimulation = () => {
    setState(INITIAL_RESQNET_STATE);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_RESQNET_STATE));
    } catch {
      // ignore
    }
  };

  const approveVehicleAssignment = (assignmentId: string) => {
    setState((prev) => {
      if (!prev.orchestration) return prev;
      const target = prev.orchestration.vehicleAssignments.find(
        (a) => a.assignmentId === assignmentId
      );
      if (!target || target.approvalStatus === 'DISPATCHED') return prev;
      const approvedAt = formatCurrentTimeIST();

      return {
        ...prev,
        orchestration: {
          ...prev.orchestration,
          vehicleAssignments: prev.orchestration.vehicleAssignments.map((a) =>
            a.assignmentId === assignmentId
              ? { ...a, approvalStatus: 'APPROVED', approvedAt }
              : a
          ),
          centralActivityLog: [
            `[${approvedAt}] [HUMAN APPROVAL] Approved ${target.proposedMissionId} (${target.vehicleCallSign} -> ${target.locationName}, ${target.totalCargoUnits} units).`,
            ...prev.orchestration.centralActivityLog,
          ],
        },
        activities: appendActivity(prev, {
          category: 'System',
          severity: 'success',
          title: `Coordinator approved ${target.proposedMissionId}`,
          detail: `${target.vehicleCallSign} to ${target.locationName} approved for manual simulated dispatch.`,
        }),
      };
    });
  };

  const rejectVehicleAssignment = (assignmentId: string) => {
    setState((prev) => {
      if (!prev.orchestration) return prev;
      const target = prev.orchestration.vehicleAssignments.find(
        (a) => a.assignmentId === assignmentId
      );
      if (!target || target.approvalStatus === 'DISPATCHED') return prev;
      const ts = formatCurrentTimeIST();

      return {
        ...prev,
        orchestration: {
          ...prev.orchestration,
          vehicleAssignments: prev.orchestration.vehicleAssignments.map((a) =>
            a.assignmentId === assignmentId ? { ...a, approvalStatus: 'REJECTED' } : a
          ),
          centralActivityLog: [
            `[${ts}] [HUMAN CONTROL] Rejected ${target.proposedMissionId} (${target.vehicleCallSign} -> ${target.locationName}).`,
            ...prev.orchestration.centralActivityLog,
          ],
        },
        activities: appendActivity(prev, {
          category: 'System',
          severity: 'warning',
          title: `Coordinator rejected ${target.proposedMissionId}`,
          detail: `No simulated dispatch created for ${target.locationName}.`,
        }),
      };
    });
  };

  const dispatchApprovedAssignment = (
    assignmentId: string
  ): { ok: boolean; error?: string } => {
    if (dispatchLockRef.current.has(assignmentId)) {
      return { ok: false, error: 'Simulated dispatch is already in progress.' };
    }
    if (state.simulation.status === 'PAUSED') {
      return {
        ok: false,
        error: 'Simulation is currently paused. Resume simulation before dispatching.',
      };
    }

    const assignment = state.orchestration?.vehicleAssignments.find(
      (a) => a.assignmentId === assignmentId
    );
    if (!assignment) {
      return { ok: false, error: 'Proposed mission assignment was not found.' };
    }
    if (assignment.approvalStatus === 'DISPATCHED') {
      return { ok: false, error: `${assignment.proposedMissionId} has already been dispatched.` };
    }
    if (assignment.approvalStatus !== 'APPROVED') {
      return {
        ok: false,
        error: 'Human approval is required before creating a simulated dispatch.',
      };
    }

    const duplicateMission = state.missions.some(
      (m) => m.sourceAssignmentId === assignmentId || m.id === assignment.proposedMissionId
    );
    if (duplicateMission) {
      return { ok: false, error: `Duplicate mission blocked for ${assignment.proposedMissionId}.` };
    }

    const location = state.locations.find((l) => l.id === assignment.locationId);
    const vehicle = state.vehicles.find((v) => v.id === assignment.vehicleId);
    if (!location || !vehicle) {
      return { ok: false, error: 'Target sector or assigned vehicle no longer exists.' };
    }
    if (vehicle.status !== 'Available') {
      return {
        ok: false,
        error: `${vehicle.callSign} is ${vehicle.status} and cannot be double-assigned.`,
      };
    }

    const alreadyAssignedActive = state.missions.some(
      (m) =>
        m.vehicleId === vehicle.id && (m.status === 'Preparing' || m.status === 'En Route')
    );
    if (alreadyAssignedActive) {
      return {
        ok: false,
        error: `${vehicle.callSign} is already assigned to an active mission.`,
      };
    }

    const totalUnits =
      assignment.allocatedCargo.food +
      assignment.allocatedCargo.water +
      assignment.allocatedCargo.medical +
      assignment.allocatedCargo.hygiene;
    if (totalUnits <= 0) {
      return { ok: false, error: 'Cannot dispatch a mission with zero allocated supplies.' };
    }
    if (totalUnits > vehicle.capacityUnits) {
      return {
        ok: false,
        error: `Allocated cargo (${totalUnits}) exceeds ${vehicle.callSign} capacity (${vehicle.capacityUnits}).`,
      };
    }

    const stockMap: Record<SupplyCategory, number> = {
      food: state.inventory.find((i) => i.id === 'food')?.available ?? 0,
      water: state.inventory.find((i) => i.id === 'water')?.available ?? 0,
      medical: state.inventory.find((i) => i.id === 'medical')?.available ?? 0,
      hygiene: state.inventory.find((i) => i.id === 'hygiene')?.available ?? 0,
    };

    if (
      assignment.allocatedCargo.food > stockMap.food ||
      assignment.allocatedCargo.water > stockMap.water ||
      assignment.allocatedCargo.medical > stockMap.medical ||
      assignment.allocatedCargo.hygiene > stockMap.hygiene
    ) {
      return {
        ok: false,
        error: 'Available inventory is insufficient to fulfill this allocation without going negative.',
      };
    }

    dispatchLockRef.current.add(assignmentId);
    const ts = formatCurrentTimeIST();
    const missionId = assignment.proposedMissionId;

    setState((prev) => {
      if (prev.simulation.status === 'PAUSED' || !prev.orchestration) return prev;
      const prevAssignment = prev.orchestration.vehicleAssignments.find(
        (a) => a.assignmentId === assignmentId
      );
      if (!prevAssignment || prevAssignment.approvalStatus !== 'APPROVED') return prev;
      if (
        prev.missions.some(
          (m) => m.sourceAssignmentId === assignmentId || m.id === prevAssignment.proposedMissionId
        )
      ) {
        return prev;
      }

      const prevLoc = prev.locations.find((l) => l.id === prevAssignment.locationId);
      const prevVehicle = prev.vehicles.find((v) => v.id === prevAssignment.vehicleId);
      if (!prevLoc || !prevVehicle || prevVehicle.status !== 'Available') return prev;

      const prevAlreadyActive = prev.missions.some(
        (m) => m.vehicleId === prevVehicle.id && (m.status === 'Preparing' || m.status === 'En Route')
      );
      if (prevAlreadyActive) return prev;

      const prevTotalUnits =
        prevAssignment.allocatedCargo.food +
        prevAssignment.allocatedCargo.water +
        prevAssignment.allocatedCargo.medical +
        prevAssignment.allocatedCargo.hygiene;
      if (prevTotalUnits <= 0 || prevTotalUnits > prevVehicle.capacityUnits) return prev;

      const prevStock = {
        food: prev.inventory.find((i) => i.id === 'food')?.available ?? 0,
        water: prev.inventory.find((i) => i.id === 'water')?.available ?? 0,
        medical: prev.inventory.find((i) => i.id === 'medical')?.available ?? 0,
        hygiene: prev.inventory.find((i) => i.id === 'hygiene')?.available ?? 0,
      };
      if (
        prevAssignment.allocatedCargo.food > prevStock.food ||
        prevAssignment.allocatedCargo.water > prevStock.water ||
        prevAssignment.allocatedCargo.medical > prevStock.medical ||
        prevAssignment.allocatedCargo.hygiene > prevStock.hygiene
      ) {
        return prev;
      }

      const newMission: ReliefMission = {
        id: missionId,
        locationId: prevLoc.id,
        locationName: prevLoc.name,
        vehicleId: prevVehicle.id,
        vehicleCallSign: prevVehicle.callSign,
        cargo: { ...prevAssignment.allocatedCargo },
        status: 'Preparing',
        progressPercent: 25,
        etaMinutes:
          prevLoc.roadAccess === 'Restricted'
            ? 40
            : prevLoc.roadAccess === 'Partial Blockage'
            ? 28
            : 18,
        priorityLevel: prevLoc.severity,
        createdAt: ts,
        dispatchedBy: 'Human Coordinator (Simulated)',
        notes: `Simulated dispatch from ${prevAssignment.assignmentId} via ${prevAssignment.recommendedRouteName}`,
        isSimulationMission: true,
        simulatedStage: 'DISPATCHED',
        sourceAssignmentId: assignmentId,
      };

      const nextMissions = [newMission, ...prev.missions];
      const nextVehicles = prev.vehicles.map((v) =>
        v.id === prevVehicle.id
          ? {
              ...v,
              status: 'Deployed' as VehicleStatus,
              currentLoadUnits: prevTotalUnits,
              currentLocation: `Dispatched toward ${prevLoc.name}`,
            }
          : v
      );
      const nextAssignments = prev.orchestration.vehicleAssignments.map((a) =>
        a.assignmentId === assignmentId
          ? {
              ...a,
              approvalStatus: 'DISPATCHED' as const,
              dispatchedMissionId: missionId,
            }
          : a
      );

      return {
        ...prev,
        inventory: prev.inventory.map((item) => {
          const delta = prevAssignment.allocatedCargo[item.id];
          return {
            ...item,
            available: Math.max(0, item.available - delta),
            allocatedInTransit: item.allocatedInTransit + delta,
            lastUpdated: ts,
          };
        }),
        vehicles: nextVehicles,
        missions: nextMissions,
        orchestration: syncOrchestrationMissions(
          prev.orchestration,
          nextMissions,
          nextVehicles,
          nextAssignments,
          `[${ts}] [SIMULATED DISPATCH] ${missionId} dispatched (${prevVehicle.callSign} -> ${prevLoc.name}, ${prevTotalUnits} units). Stage: DISPATCHED (SIMULATED).`
        ),
        activities: appendActivity(prev, {
          category: 'Mission',
          severity: 'info',
          title: `Simulated mission ${missionId} dispatched to ${prevLoc.name}`,
          detail: `${prevVehicle.callSign} loaded with ${prevTotalUnits.toLocaleString()} units (Stage: DISPATCHED).`,
        }),
      };
    });

    queueMicrotask(() => dispatchLockRef.current.delete(assignmentId));
    return { ok: true };
  };

  const advanceSimulatedMissionStage = (
    missionId: string
  ): { ok: boolean; error?: string } => {
    if (state.simulation.status === 'PAUSED') {
      return {
        ok: false,
        error: 'Simulation is paused. Resume simulation to advance simulated mission stage.',
      };
    }

    const mission = state.missions.find((m) => m.id === missionId);
    if (!mission) {
      return { ok: false, error: 'Simulated mission record not found.' };
    }

    const currentStage: SimulatedMissionStage = mission.simulatedStage || 'DISPATCHED';
    if (currentStage === 'COMPLETED' || mission.status === 'Delivered') {
      return { ok: false, error: 'Mission is already COMPLETED (Simulated).' };
    }

    let nextStage: SimulatedMissionStage = 'IN_TRANSIT';
    let nextStatus: ReliefMission['status'] = 'En Route';
    let nextProgress = 55;
    let nextEta = Math.max(10, Math.round(mission.etaMinutes * 0.6));

    if (currentStage === 'DISPATCHED' || currentStage === 'APPROVED') {
      nextStage = 'IN_TRANSIT';
      nextStatus = 'En Route';
      nextProgress = 55;
    } else if (currentStage === 'IN_TRANSIT') {
      nextStage = 'ARRIVED';
      nextStatus = 'En Route';
      nextProgress = 85;
      nextEta = 0;
    } else if (currentStage === 'ARRIVED') {
      nextStage = 'COMPLETED';
      nextStatus = 'Delivered';
      nextProgress = 100;
      nextEta = 0;
    }

    const isCompleted = nextStage === 'COMPLETED';
    const ts = formatCurrentTimeIST();

    setState((prev) => {
      const prevMission = prev.missions.find((m) => m.id === missionId);
      if (!prevMission || prevMission.status === 'Delivered' || prevMission.simulatedStage === 'COMPLETED') {
        return prev;
      }

      const nextMissions = prev.missions.map((m) =>
        m.id === missionId
          ? {
              ...m,
              simulatedStage: nextStage,
              status: nextStatus,
              progressPercent: nextProgress,
              etaMinutes: nextEta,
            }
          : m
      );
      const nextVehicles = prev.vehicles.map((v) => {
        if (v.id !== prevMission.vehicleId) return v;
        if (isCompleted) {
          return {
            ...v,
            status: 'Available' as VehicleStatus,
            currentLoadUnits: 0,
            currentLocation: v.baseDepot,
          };
        }
        return {
          ...v,
          currentLocation:
            nextStage === 'ARRIVED'
              ? `Arrived at ${prevMission.locationName} (Simulated)`
              : `In transit to ${prevMission.locationName} (Simulated)`,
        };
      });

      return {
        ...prev,
        missions: nextMissions,
        vehicles: nextVehicles,
        inventory: isCompleted
          ? prev.inventory.map((item) => ({
              ...item,
              allocatedInTransit: Math.max(0, item.allocatedInTransit - prevMission.cargo[item.id]),
              lastUpdated: ts,
            }))
          : prev.inventory,
        orchestration: syncOrchestrationMissions(
          prev.orchestration,
          nextMissions,
          nextVehicles,
          undefined,
          `[${ts}] [MISSION STAGE] ${prevMission.id} (${prevMission.vehicleCallSign} -> ${prevMission.locationName}) transitioned to ${nextStage} (SIMULATED).`
        ),
        activities: appendActivity(prev, {
          category: 'Mission',
          severity: isCompleted ? 'success' : 'info',
          title: `${prevMission.id} stage updated to ${nextStage} (Simulated)`,
          detail: isCompleted
            ? `${prevMission.vehicleCallSign} completed simulated delivery at ${prevMission.locationName} and returned to Available roster.`
            : `${prevMission.vehicleCallSign} progressing toward ${prevMission.locationName} (${nextProgress}%).`,
        }),
      };
    });

    return { ok: true };
  };

  const clearOrchestrationAnalysis = () => {
    setState((prev) => ({
      ...prev,
      orchestration: null,
    }));
  };

  const markAllNotificationsRead = () => {
    setState((prev) => ({
      ...prev,
      activities: prev.activities.map((a) => ({ ...a, read: true })),
    }));
  };

  const resetDemoData = () => {
    setState(INITIAL_RESQNET_STATE);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_RESQNET_STATE));
    } catch {
      // ignore
    }
  };

  const value: ResqnetContextValue = {
    state,
    metrics,
    supplyAnalysis,
    rankedLocations,
    restockSupply,
    updateLocationSeverity,
    addSimulatedIncident,
    updateVehicleStatus,
    dispatchMission,
    advanceMission,
    completeMission,
    cancelMission,
    toggleAgentMode,
    runAgentAnalysis,
    startFloodSimulation,
    pauseFloodSimulation,
    resumeFloodSimulation,
    resetFloodSimulation,
    approveVehicleAssignment,
    rejectVehicleAssignment,
    dispatchApprovedAssignment,
    advanceSimulatedMissionStage,
    clearOrchestrationAnalysis,
    markAllNotificationsRead,
    resetDemoData,
  };

  return <ResqnetContext.Provider value={value}>{children}</ResqnetContext.Provider>;
}

export function useResqnet(): ResqnetContextValue {
  const ctx = useContext(ResqnetContext);
  if (!ctx) {
    throw new Error('useResqnet must be used within a ResqnetProvider');
  }
  return ctx;
}
