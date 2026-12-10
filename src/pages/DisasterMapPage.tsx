import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Package,
  Plus,
  Route,
  ShieldAlert,
  Truck,
  Warehouse,
  X,
} from 'lucide-react';
import {
  ComputedMissionRoute,
  ComputedVehiclePosition,
  HyderabadDisasterMap,
  MapSelection,
} from '../components/HyderabadDisasterMap';
import {
  MissionStatusIndicator,
  SeverityIndicator,
  VehicleStatusIndicator,
} from '../components/StatusIndicator';
import { useResqnet } from '../context/ResqnetContext';
import { FICTIONAL_WAREHOUSES } from '../data/initialData';
import { ReliefWarehouse, SeverityLevel } from '../types/resqnet';

interface DisasterMapPageProps {
  onOpenDispatch: (locationId?: string) => void;
}

const SEVERITY_FILTERS: Array<'All' | SeverityLevel> = [
  'All',
  'Critical',
  'High',
  'Moderate',
  'Resolved',
];

function resolveOriginWarehouse(baseDepot: string): ReliefWarehouse {
  if (baseDepot.toLowerCase().includes('koti')) {
    return FICTIONAL_WAREHOUSES[1];
  }
  return FICTIONAL_WAREHOUSES[0];
}

export function DisasterMapPage({ onOpenDispatch }: DisasterMapPageProps) {
  const {
    state,
    rankedLocations,
    supplyAnalysis,
    metrics,
    updateLocationSeverity,
    addSimulatedIncident,
  } = useResqnet();

  const [filter, setFilter] = useState<'All' | SeverityLevel>('All');
  const [selection, setSelection] = useState<MapSelection | null>({
    type: 'location',
    id: rankedLocations[0]?.id || 'loc-mehdipatnam',
  });
  const [highlightedMissionId, setHighlightedMissionId] = useState<string | null>(null);
  const [focusCoords, setFocusCoords] = useState<[number, number] | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const [newName, setNewName] = useState('');
  const [newZone, setNewZone] = useState('');
  const [newAffected, setNewAffected] = useState(400);
  const [newSeverity, setNewSeverity] = useState<SeverityLevel>('Moderate');
  const [newIncidentType, setNewIncidentType] = useState('Stormwater Flooding');
  const [newRoadAccess, setNewRoadAccess] = useState<'Clear' | 'Partial Blockage' | 'Restricted'>(
    'Partial Blockage'
  );
  const [newNotes, setNewNotes] = useState('');

  const filteredLocations = useMemo(
    () =>
      rankedLocations.filter((loc) => (filter === 'All' ? true : loc.severity === filter)),
    [rankedLocations, filter]
  );

  // Compute simulated vehicle coordinates from missions + warehouses
  const computedVehicles = useMemo<ComputedVehiclePosition[]>(() => {
    const depotOffsetCounters = new Map<string, number>();

    return state.vehicles.map((vehicle) => {
      const originWarehouse = resolveOriginWarehouse(vehicle.baseDepot);
      const activeMission = state.missions.find(
        (m) =>
          m.vehicleId === vehicle.id &&
          (m.status === 'Preparing' || m.status === 'En Route')
      );
      const destinationLocation = activeMission
        ? state.locations.find((l) => l.id === activeMission.locationId)
        : undefined;

      if (activeMission && destinationLocation) {
        const t = Math.min(0.92, Math.max(0.18, activeMission.progressPercent / 100));
        const lat = originWarehouse.lat + (destinationLocation.lat - originWarehouse.lat) * t;
        const lng = originWarehouse.lng + (destinationLocation.lng - originWarehouse.lng) * t;
        return {
          vehicle,
          lat,
          lng,
          assignedMission: activeMission,
          originWarehouse,
          destinationLocation,
        };
      }

      const countAtDepot = depotOffsetCounters.get(originWarehouse.id) ?? 0;
      depotOffsetCounters.set(originWarehouse.id, countAtDepot + 1);
      const angle = countAtDepot * 1.4;
      return {
        vehicle,
        lat: originWarehouse.lat + Math.sin(angle) * 0.0028,
        lng: originWarehouse.lng + Math.cos(angle) * 0.0032,
        originWarehouse,
      };
    });
  }, [state.vehicles, state.missions, state.locations]);

  // Compute simulated route lines from dispatched missions + pending/approved agent proposals
  const computedRoutes = useMemo<ComputedMissionRoute[]>(() => {
    const routes: ComputedMissionRoute[] = [];

    for (const mission of state.missions) {
      const dest = state.locations.find((l) => l.id === mission.locationId);
      const vehPos = computedVehicles.find((v) => v.vehicle.id === mission.vehicleId);
      const origin = vehPos?.originWarehouse || FICTIONAL_WAREHOUSES[0];
      if (!dest) continue;

      let lineStyle: ComputedMissionRoute['lineStyle'] = 'in_transit';
      if (mission.status === 'Cancelled') lineStyle = 'cancelled';
      else if (mission.status === 'Delivered' || mission.simulatedStage === 'COMPLETED')
        lineStyle = 'completed';
      else if (mission.simulatedStage === 'ARRIVED') lineStyle = 'arrived';
      else if (mission.status === 'Preparing' || mission.simulatedStage === 'DISPATCHED')
        lineStyle = 'dispatched';
      else lineStyle = 'in_transit';

      const isActive = mission.status === 'Preparing' || mission.status === 'En Route';
      const points: [number, number][] =
        isActive && vehPos
          ? [
              [origin.lat, origin.lng],
              [vehPos.lat, vehPos.lng],
              [dest.lat, dest.lng],
            ]
          : [
              [origin.lat, origin.lng],
              [dest.lat, dest.lng],
            ];

      routes.push({
        id: mission.id,
        label: mission.id,
        statusLabel: mission.simulatedStage
          ? `${mission.status} · ${mission.simulatedStage} (Simulated)`
          : `${mission.status} (Simulated)`,
        isSimulatedProposal: false,
        isActive,
        lineStyle,
        points,
        originName: origin.name,
        destinationName: dest.name,
        vehicleCallSign: mission.vehicleCallSign,
        mission,
      });
    }

    // Include pending/approved (not yet dispatched) agent proposals so coordinators can preview proposed corridors
    if (state.orchestration) {
      for (const prop of state.orchestration.vehicleAssignments) {
        if (prop.approvalStatus === 'DISPATCHED' || prop.approvalStatus === 'REJECTED') continue;
        const dest = state.locations.find((l) => l.id === prop.locationId);
        const vehicle = state.vehicles.find((v) => v.id === prop.vehicleId);
        const origin = resolveOriginWarehouse(vehicle?.baseDepot || '');
        if (!dest) continue;

        routes.push({
          id: prop.proposedMissionId,
          label: `${prop.proposedMissionId} (Proposed)`,
          statusLabel:
            prop.approvalStatus === 'APPROVED'
              ? 'Approved — Awaiting Dispatch (Simulated)'
              : 'Pending Human Approval (Simulated)',
          isSimulatedProposal: true,
          isActive: true,
          lineStyle: prop.approvalStatus === 'APPROVED' ? 'approved' : 'proposed',
          points: [
            [origin.lat, origin.lng],
            [dest.lat, dest.lng],
          ],
          originName: origin.name,
          destinationName: dest.name,
          vehicleCallSign: prop.vehicleCallSign,
        });
      }
    }

    return routes;
  }, [state.missions, state.locations, state.orchestration, state.vehicles, computedVehicles]);

  // Keep selection valid after simulation resets or location filtering
  useEffect(() => {
    if (!selection) {
      if (rankedLocations[0]) {
        setSelection({ type: 'location', id: rankedLocations[0].id });
      }
      return;
    }
    if (selection.type === 'location' && !state.locations.some((l) => l.id === selection.id)) {
      setSelection(rankedLocations[0] ? { type: 'location', id: rankedLocations[0].id } : null);
    }
    if (selection.type === 'mission' && !computedRoutes.some((r) => r.id === selection.id)) {
      setSelection(rankedLocations[0] ? { type: 'location', id: rankedLocations[0].id } : null);
      setHighlightedMissionId(null);
    }
  }, [state.locations, state.missions, state.orchestration, selection, rankedLocations, computedRoutes]);

  const handleSelectLocation = (id: string) => {
    const loc = state.locations.find((l) => l.id === id);
    setSelection({ type: 'location', id });
    setHighlightedMissionId(null);
    if (loc) setFocusCoords([loc.lat, loc.lng]);
  };

  const handleSelectVehicle = (id: string) => {
    const vp = computedVehicles.find((v) => v.vehicle.id === id);
    setSelection({ type: 'vehicle', id });
    setHighlightedMissionId(vp?.assignedMission?.id || null);
    if (vp) setFocusCoords([vp.lat, vp.lng]);
  };

  const handleSelectMission = (routeId: string) => {
    const route = computedRoutes.find((r) => r.id === routeId);
    setSelection({ type: 'mission', id: routeId });
    setHighlightedMissionId(routeId);
    if (route && route.points.length > 0) {
      const targetPt = route.points[route.points.length - 1];
      setFocusCoords(targetPt);
    }
  };

  const handleCreateIncident = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addSimulatedIncident({
      name: newName,
      zoneCode: newZone,
      affectedPeople: newAffected,
      severity: newSeverity,
      incidentType: newIncidentType,
      roadAccess: newRoadAccess,
      notes: newNotes,
    });
    setNewName('');
    setNewZone('');
    setNewAffected(400);
    setNewNotes('');
    setShowAddModal(false);
  };

  // Resolve selected item details for Right Sidebar inspector
  const selectedLocation =
    selection?.type === 'location'
      ? state.locations.find((l) => l.id === selection.id)
      : undefined;
  const selectedVehicle =
    selection?.type === 'vehicle'
      ? computedVehicles.find((v) => v.vehicle.id === selection.id)
      : undefined;
  const selectedWarehouse =
    selection?.type === 'warehouse'
      ? FICTIONAL_WAREHOUSES.find((w) => w.id === selection.id)
      : undefined;
  const selectedRoute =
    selection?.type === 'mission'
      ? computedRoutes.find((r) => r.id === selection.id)
      : undefined;
  const selectedRoad =
    selection?.type === 'road'
      ? state.roadReports.find((r) => r.corridorId === selection.id)
      : undefined;

  return (
    <div className="space-y-5">
      {/* Header + Permanent Notice */}
      <div className="flex flex-col gap-4 border-b border-[#374151] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded border border-[#F59E0B] bg-[#F59E0B]/15 px-2.5 py-0.5 font-semibold text-[#FCD34D]">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>SIMULATED DATA — NOT LIVE EMERGENCY INFORMATION</span>
            </span>
            <span className="text-[#9CA3AF]">Hyderabad, Telangana · OpenStreetMap Tiles</span>
          </div>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-white">
            Disaster Map
          </h1>
          <p className="mt-0.5 text-xs text-[#9CA3AF]">
            Interactive operational view synchronized with active missions, fleet positions, and
            fictional road condition reports. Simulated routes are not verified navigation paths.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex flex-wrap items-center gap-1 rounded border border-[#374151] bg-[#111827] p-1">
            {SEVERITY_FILTERS.map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setFilter(sev)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === sev
                    ? 'bg-[#2563EB] text-white'
                    : 'text-[#9CA3AF] hover:bg-[#1F2937] hover:text-white'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 rounded bg-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Log Simulated Incident</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Large Map + Compact Right Information Sidebar */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Large Map Area (8 cols on xl) */}
        <div className="xl:col-span-8">
          <HyderabadDisasterMap
            locations={filteredLocations}
            warehouses={FICTIONAL_WAREHOUSES}
            vehicles={computedVehicles}
            routes={computedRoutes}
            roadReports={state.roadReports}
            selection={selection}
            highlightedMissionId={highlightedMissionId}
            focusCoords={focusCoords}
            onSelect={(nextSel) => {
              setSelection(nextSel);
              if (nextSel.type === 'mission') {
                setHighlightedMissionId(nextSel.id);
              } else {
                setHighlightedMissionId(null);
              }
            }}
          />
        </div>

        {/* Compact Right Information Sidebar (4 cols on xl) */}
        <aside
          aria-label="Map Information Sidebar"
          className="flex flex-col gap-4 xl:col-span-4 xl:max-h-[650px] xl:overflow-y-auto xl:pr-1"
        >
          {/* 1. Emergency Overview */}
          <section className="rounded-md border border-[#374151] bg-[#1F2937] p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-white">
                Emergency Overview
              </h2>
              <span className="font-mono-tabular text-[11px] text-[#06B6D4]">
                Sim: {state.simulation.status}
              </span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-center">
              <div className="rounded border border-[#374151] bg-[#111827] p-2">
                <div className="font-mono-tabular text-base font-bold text-[#FCA5A5]">
                  {metrics.activeEmergenciesCount}
                </div>
                <div className="text-[11px] text-[#9CA3AF]">Sectors</div>
              </div>
              <div className="rounded border border-[#374151] bg-[#111827] p-2">
                <div className="font-mono-tabular text-base font-bold text-[#FCD34D]">
                  {metrics.totalAffectedPeople.toLocaleString()}
                </div>
                <div className="text-[11px] text-[#9CA3AF]">Affected</div>
              </div>
              <div className="rounded border border-[#374151] bg-[#111827] p-2">
                <div className="font-mono-tabular text-base font-bold text-[#67E8F9]">
                  {metrics.activeMissionsCount}
                </div>
                <div className="text-[11px] text-[#9CA3AF]">Missions</div>
              </div>
            </div>
          </section>

          {/* 2. Selected Marker Details */}
          <section className="rounded-md border border-[#2563EB] bg-[#1F2937] p-4">
            <h2 className="font-display text-sm font-semibold text-white">
              Selected Marker Details
            </h2>

            {selectedLocation && (
              <div className="mt-3 space-y-3 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono-tabular text-[11px] text-[#06B6D4]">
                      {selectedLocation.zoneCode} · {selectedLocation.lat.toFixed(4)},{' '}
                      {selectedLocation.lng.toFixed(4)}
                    </div>
                    <div className="text-base font-semibold text-white">
                      {selectedLocation.name}
                    </div>
                  </div>
                  <SeverityIndicator level={selectedLocation.severity} />
                </div>

                <div className="text-[#D1D5DB]">{selectedLocation.incidentType}</div>
                <div className="flex items-center justify-between rounded border border-[#374151] bg-[#111827] px-3 py-2">
                  <span className="text-[#9CA3AF]">Affected Population</span>
                  <span className="font-mono-tabular font-semibold text-white">
                    {selectedLocation.affectedPeople.toLocaleString()}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="map-severity-select"
                    className="text-[#9CA3AF] whitespace-nowrap"
                  >
                    Severity:
                  </label>
                  <select
                    id="map-severity-select"
                    value={selectedLocation.severity}
                    onChange={(e) =>
                      updateLocationSeverity(
                        selectedLocation.id,
                        e.target.value as SeverityLevel
                      )
                    }
                    className="flex-1 rounded border border-[#374151] bg-[#111827] px-2.5 py-1.5 text-xs text-white focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Low">Low</option>
                    <option value="Resolved">Resolved</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenDispatch(selectedLocation.id)}
                  disabled={metrics.availableVehiclesCount === 0}
                  className="flex w-full items-center justify-center gap-1.5 rounded bg-[#2563EB] px-3 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {metrics.availableVehiclesCount > 0
                      ? `Dispatch Relief to ${selectedLocation.name}`
                      : 'No Available Vehicles'}
                  </span>
                </button>
              </div>
            )}

            {selectedVehicle && (
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono-tabular text-[11px] text-[#06B6D4]">
                      {selectedVehicle.vehicle.callSign}
                    </div>
                    <div className="text-sm font-semibold text-white">
                      {selectedVehicle.vehicle.name}
                    </div>
                  </div>
                  <VehicleStatusIndicator status={selectedVehicle.vehicle.status} />
                </div>
                <div className="rounded border border-[#374151] bg-[#111827] p-2.5 space-y-1 text-[#D1D5DB]">
                  <div>
                    Capacity:{' '}
                    <span className="font-mono-tabular text-white">
                      {selectedVehicle.vehicle.capacityUnits.toLocaleString()} units
                    </span>
                  </div>
                  <div>
                    Assignment:{' '}
                    <span className="text-white">
                      {selectedVehicle.assignedMission
                        ? `${selectedVehicle.assignedMission.id} → ${selectedVehicle.destinationLocation?.name} (${selectedVehicle.assignedMission.progressPercent}%)`
                        : 'Unassigned — Staged at depot'}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#9CA3AF]">
                    Driver: {selectedVehicle.vehicle.driverName} · Fuel:{' '}
                    {selectedVehicle.vehicle.fuelPercent}%
                  </div>
                </div>
              </div>
            )}

            {selectedWarehouse && (
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-white font-semibold">
                  <Warehouse className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
                  <span>{selectedWarehouse.name}</span>
                </div>
                <div className="font-mono-tabular text-[11px] text-[#9CA3AF]">
                  {selectedWarehouse.code} · {selectedWarehouse.lat.toFixed(4)},{' '}
                  {selectedWarehouse.lng.toFixed(4)}
                </div>
                <div className="rounded border border-[#374151] bg-[#111827] p-2.5 text-[#D1D5DB]">
                  <div>Managed Kits: {selectedWarehouse.managedSupplies.join(', ')}</div>
                  <div className="mt-1 text-[11px] text-[#9CA3AF]">
                    {selectedWarehouse.addressNote}
                  </div>
                </div>
              </div>
            )}

            {selectedRoute && (
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-white">
                  <Route className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
                  <span>{selectedRoute.label}</span>
                </div>
                <div className="rounded border border-[#374151] bg-[#111827] p-2.5 space-y-1 text-[#D1D5DB]">
                  <div>Status: {selectedRoute.statusLabel}</div>
                  <div>
                    Corridor: {selectedRoute.originName} → {selectedRoute.destinationName}
                  </div>
                  <div>Vehicle: {selectedRoute.vehicleCallSign}</div>
                  <div className="pt-1 text-[11px] text-[#FCD34D]">
                    Simulated corridor line only — not verified road safety or open travel
                    guidance.
                  </div>
                </div>
              </div>
            )}

            {selectedRoad && (
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-semibold text-[#FCD34D]">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>
                    Simulated Road Report: {selectedRoad.condition} ({selectedRoad.locationName})
                  </span>
                </div>
                <div className="rounded border border-[#374151] bg-[#111827] p-2.5 space-y-1 text-[#D1D5DB]">
                  <div>Corridor: {selectedRoad.primaryRouteName}</div>
                  {selectedRoad.reportedClosures.length > 0 && (
                    <div className="text-[#FCA5A5]">
                      {selectedRoad.reportedClosures.join('; ')}
                    </div>
                  )}
                  <div className="text-[11px] text-[#9CA3AF]">
                    Timestamp: {selectedRoad.reportTimestamp} (Simulated only)
                  </div>
                </div>
              </div>
            )}

            {!selectedLocation &&
              !selectedVehicle &&
              !selectedWarehouse &&
              !selectedRoute &&
              !selectedRoad && (
                <p className="mt-2 text-xs text-[#9CA3AF]">
                  Click any location, warehouse, vehicle, route, or road report on the map to
                  inspect details.
                </p>
              )}
          </section>

          {/* 3. Location Severity List */}
          <section className="rounded-md border border-[#374151] bg-[#1F2937] p-4">
            <h2 className="font-display text-sm font-semibold text-white">
              Location Severity List
            </h2>
            <div className="mt-2.5 space-y-2">
              {filteredLocations.map((loc) => {
                const active = selection?.type === 'location' && selection.id === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => handleSelectLocation(loc.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'border-[#2563EB] bg-[#111827]'
                        : 'border-[#374151] bg-[#111827] hover:border-[#6B7280]'
                    }`}
                  >
                    <div>
                      <div className="font-medium text-white">{loc.name}</div>
                      <div className="font-mono-tabular text-[11px] text-[#9CA3AF]">
                        {loc.affectedPeople.toLocaleString()} affected
                      </div>
                    </div>
                    <SeverityIndicator level={loc.severity} />
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Vehicle Status */}
          <section className="rounded-md border border-[#374151] bg-[#1F2937] p-4">
            <h2 className="font-display text-sm font-semibold text-white">Vehicle Status</h2>
            <div className="mt-2.5 space-y-2">
              {computedVehicles.map((vp) => {
                const active = selection?.type === 'vehicle' && selection.id === vp.vehicle.id;
                return (
                  <button
                    key={vp.vehicle.id}
                    type="button"
                    onClick={() => handleSelectVehicle(vp.vehicle.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? 'border-[#2563EB] bg-[#111827]'
                        : 'border-[#374151] bg-[#111827] hover:border-[#6B7280]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono-tabular font-semibold text-white">
                        {vp.vehicle.callSign}
                      </div>
                      <div className="truncate text-[11px] text-[#9CA3AF]">
                        {vp.destinationLocation
                          ? `→ ${vp.destinationLocation.name}`
                          : vp.vehicle.baseDepot}
                      </div>
                    </div>
                    <VehicleStatusIndicator status={vp.vehicle.status} />
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. Mission Status (Click to highlight route) */}
          <section className="rounded-md border border-[#374151] bg-[#1F2937] p-4">
            <h2 className="font-display text-sm font-semibold text-white">
              Mission Status & Simulated Routes
            </h2>
            {computedRoutes.length === 0 ? (
              <p className="mt-2 text-xs text-[#9CA3AF]">
                No active or proposed mission routes in current session.
              </p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {computedRoutes.map((route) => {
                  const highlighted = highlightedMissionId === route.id;
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => handleSelectMission(route.id)}
                      className={`flex w-full items-center justify-between gap-2 rounded border px-3 py-2 text-left text-xs transition-colors ${
                        highlighted
                          ? 'border-[#06B6D4] bg-[#111827]'
                          : 'border-[#374151] bg-[#111827] hover:border-[#6B7280]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-mono-tabular font-semibold text-[#06B6D4]">
                          {route.label}
                        </div>
                        <div className="truncate text-[11px] text-[#D1D5DB]">
                          {route.vehicleCallSign} → {route.destinationName}
                        </div>
                      </div>
                      {route.mission ? (
                        <MissionStatusIndicator status={route.mission.status} />
                      ) : (
                        <span className="rounded border border-[#F59E0B] bg-[#F59E0B]/15 px-2 py-0.5 text-[10px] font-medium text-[#FCD34D] whitespace-nowrap">
                          Proposed
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {/* 6. Inventory Summary */}
          <section className="rounded-md border border-[#374151] bg-[#1F2937] p-4">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-white">
                Inventory Summary
              </h2>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
              {supplyAnalysis.map((s) => (
                <div
                  key={s.id}
                  className="rounded border border-[#374151] bg-[#111827] p-2.5"
                >
                  <div className="text-[#9CA3AF]">{s.name}</div>
                  <div className="font-mono-tabular mt-1 font-semibold text-white">
                    {s.available.toLocaleString()}
                  </div>
                  <div
                    className={`font-mono-tabular text-[10px] ${
                      s.shortage > 0 ? 'text-[#FCA5A5]' : 'text-[#86EFAC]'
                    }`}
                  >
                    {s.shortage > 0 ? `Short: ${s.shortage.toLocaleString()}` : 'Met'}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </aside>
      </div>

      {/* Add Simulated Incident Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-incident-title"
        >
          <div className="w-full max-w-lg rounded-md border border-[#374151] bg-[#1F2937] text-white">
            <div className="flex items-center justify-between border-b border-[#374151] px-6 py-4">
              <div>
                <h2 id="add-incident-title" className="text-base font-semibold text-white">
                  Log Simulated Hyderabad Incident
                </h2>
                <p className="text-xs text-[#9CA3AF]">
                  SIMULATED DATA · Updates map markers, supply demand, and priority queue
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded p-1.5 text-[#9CA3AF] hover:bg-[#111827] hover:text-white"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateIncident} className="space-y-4 p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="inc-name" className="mb-1 block text-xs font-medium text-[#D1D5DB]">
                    Sector / Neighborhood Name
                  </label>
                  <input
                    id="inc-name"
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g., Ameerpet"
                    className="w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inc-zone" className="mb-1 block text-xs font-medium text-[#D1D5DB]">
                    Zone Code
                  </label>
                  <input
                    id="inc-zone"
                    type="text"
                    value={newZone}
                    onChange={(e) => setNewZone(e.target.value)}
                    placeholder="e.g., HYD-NW-05"
                    className="w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="inc-affected" className="mb-1 block text-xs font-medium text-[#D1D5DB]">
                    People Affected
                  </label>
                  <input
                    id="inc-affected"
                    type="number"
                    min={10}
                    required
                    value={newAffected}
                    onChange={(e) => setNewAffected(Math.max(10, Number(e.target.value) || 0))}
                    className="font-mono-tabular w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inc-severity" className="mb-1 block text-xs font-medium text-[#D1D5DB]">
                    Severity
                  </label>
                  <select
                    id="inc-severity"
                    value={newSeverity}
                    onChange={(e) => setNewSeverity(e.target.value as SeverityLevel)}
                    className="w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="inc-road" className="mb-1 block text-xs font-medium text-[#D1D5DB]">
                    Road Access
                  </label>
                  <select
                    id="inc-road"
                    value={newRoadAccess}
                    onChange={(e) =>
                      setNewRoadAccess(e.target.value as 'Clear' | 'Partial Blockage' | 'Restricted')
                    }
                    className="w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                  >
                    <option value="Clear">Clear</option>
                    <option value="Partial Blockage">Partial Blockage</option>
                    <option value="Restricted">Restricted</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="inc-type" className="mb-1 block text-xs font-medium text-[#D1D5DB]">
                  Incident Type
                </label>
                <input
                  id="inc-type"
                  type="text"
                  required
                  value={newIncidentType}
                  onChange={(e) => setNewIncidentType(e.target.value)}
                  className="w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inc-notes" className="mb-1 block text-xs font-medium text-[#D1D5DB]">
                  Assessment Notes
                </label>
                <textarea
                  id="inc-notes"
                  rows={2}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="Describe simulated access conditions or relief priorities..."
                  className="w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#374151] pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded border border-[#374151] bg-[#111827] px-4 py-2 text-sm font-medium text-[#D1D5DB] hover:bg-[#0B1220]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8]"
                >
                  Add Simulated Incident
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
