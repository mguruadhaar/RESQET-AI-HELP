import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  EyeOff,
  Maximize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from 'react-leaflet';
import { SimulatedRoadCondition, SimulatedRoadReport } from '../agents/types';
import { FICTIONAL_WAREHOUSES } from '../data/initialData';
import {
  AffectedLocation,
  ReliefMission,
  ReliefVehicle,
  ReliefWarehouse,
  SeverityLevel,
} from '../types/resqnet';

export type MapSelection =
  | { type: 'location'; id: string }
  | { type: 'warehouse'; id: string }
  | { type: 'vehicle'; id: string }
  | { type: 'mission'; id: string }
  | { type: 'road'; id: string };

export interface ComputedVehiclePosition {
  vehicle: ReliefVehicle;
  lat: number;
  lng: number;
  assignedMission?: ReliefMission;
  originWarehouse: ReliefWarehouse;
  destinationLocation?: AffectedLocation;
}

export interface ComputedMissionRoute {
  id: string;
  label: string;
  statusLabel: string;
  isSimulatedProposal: boolean;
  isActive: boolean;
  lineStyle: 'proposed' | 'approved' | 'dispatched' | 'in_transit' | 'arrived' | 'completed' | 'cancelled';
  points: [number, number][];
  originName: string;
  destinationName: string;
  vehicleCallSign: string;
  mission?: ReliefMission;
}

interface LayerVisibility {
  locations: boolean;
  warehouses: boolean;
  vehicles: boolean;
  routes: boolean;
  roads: boolean;
}

interface HyderabadDisasterMapProps {
  locations: AffectedLocation[];
  warehouses?: ReliefWarehouse[];
  vehicles: ComputedVehiclePosition[];
  routes: ComputedMissionRoute[];
  roadReports: SimulatedRoadReport[];
  selection: MapSelection | null;
  highlightedMissionId: string | null;
  focusCoords: [number, number] | null;
  onSelect: (selection: MapSelection) => void;
}

const HYDERABAD_CENTER: [number, number] = [17.398, 78.458];

const SEVERITY_HEX: Record<SeverityLevel, string> = {
  Critical: '#DC2626',
  High: '#F59E0B',
  Moderate: '#2563EB',
  Low: '#06B6D4',
  Resolved: '#16A34A',
};

function createLocationIcon(severity: SeverityLevel, isSelected: boolean, count: number): L.DivIcon {
  const color = SEVERITY_HEX[severity];
  const ring = isSelected ? '#FFFFFF' : '#0B1220';
  const size = severity === 'Critical' ? 36 : 30;

  return L.divIcon({
    className: '',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
    html: `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:2.5px solid ${ring};display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:700;box-sizing:border-box;">${count}</div>`,
  });
}

function createWarehouseIcon(isSelected: boolean): L.DivIcon {
  const border = isSelected ? '#FFFFFF' : '#06B6D4';
  return L.divIcon({
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
    html: `<div style="width:28px;height:28px;border-radius:4px;background:#111827;border:2px solid ${border};display:flex;align-items:center;justify-content:center;color:#06B6D4;box-sizing:border-box;"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M3 21V8l9-5 9 5v13"/><path d="M9 21v-6h6v6"/></svg></div>`,
  });
}

function createVehicleIcon(status: ReliefVehicle['status'], isSelected: boolean): L.DivIcon {
  const bg = status === 'Available' ? '#16A34A' : status === 'Deployed' ? '#2563EB' : '#F59E0B';
  const border = isSelected ? '#FFFFFF' : '#0B1220';
  return L.divIcon({
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
    html: `<div style="width:28px;height:28px;border-radius:6px;background:${bg};border:2px solid ${border};display:flex;align-items:center;justify-content:center;color:#FFFFFF;box-sizing:border-box;"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M10 17h4V5H2v12h3"/><path d="M20 17h2v-3.34a4 4 0 0 0-1.17-2.83L19 9h-5v8h1"/><circle cx="7.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></svg></div>`,
  });
}

function createRoadConditionIcon(condition: SimulatedRoadCondition, isSelected: boolean): L.DivIcon {
  const bg =
    condition === 'CLOSED'
      ? '#DC2626'
      : condition === 'DELAYED'
      ? '#F59E0B'
      : condition === 'UNKNOWN'
      ? '#374151'
      : '#16A34A';
  const border = isSelected ? '#FFFFFF' : '#F9FAFB';
  const symbol = condition === 'CLOSED' ? '!' : condition === 'DELAYED' ? '~' : '?';

  return L.divIcon({
    className: '',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -12],
    html: `<div style="width:24px;height:24px;border-radius:4px;background:${bg};border:2px solid ${border};display:flex;align-items:center;justify-content:center;color:#FFFFFF;font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:700;box-sizing:border-box;">${symbol}</div>`,
  });
}

function getRouteStyle(route: ComputedMissionRoute, isHighlighted: boolean): L.PathOptions {
  const weight = isHighlighted ? 5.5 : 3;
  switch (route.lineStyle) {
    case 'proposed':
      return { color: '#F59E0B', weight, dashArray: '3 7', opacity: isHighlighted ? 1 : 0.85 };
    case 'approved':
      return { color: '#2563EB', weight, dashArray: '8 6', opacity: isHighlighted ? 1 : 0.9 };
    case 'dispatched':
      return { color: '#06B6D4', weight, dashArray: '6 6', opacity: isHighlighted ? 1 : 0.9 };
    case 'in_transit':
      return { color: '#06B6D4', weight: isHighlighted ? 5.5 : 3.5, opacity: 1 };
    case 'arrived':
      return { color: '#16A34A', weight: isHighlighted ? 5.5 : 3.5, opacity: 1 };
    case 'completed':
      return { color: '#16A34A', weight: isHighlighted ? 4.5 : 2.5, dashArray: '4 8', opacity: 0.7 };
    case 'cancelled':
      return { color: '#DC2626', weight: 2, dashArray: '2 6', opacity: 0.55 };
  }
}

function MapControllerBridge({
  mapRef,
  focusCoords,
  allBoundsPoints,
  fitTrigger,
}: {
  mapRef: React.MutableRefObject<L.Map | null>;
  focusCoords: [number, number] | null;
  allBoundsPoints: [number, number][];
  fitTrigger: number;
}) {
  const map = useMap();

  useEffect(() => {
    mapRef.current = map;
  }, [map, mapRef]);

  useEffect(() => {
    if (focusCoords) {
      map.panTo(focusCoords, { animate: true });
    }
  }, [focusCoords, map]);

  useEffect(() => {
    if (fitTrigger > 0 && allBoundsPoints.length > 0) {
      const bounds = L.latLngBounds(allBoundsPoints);
      map.fitBounds(bounds, { padding: [44, 44], maxZoom: 14 });
    }
  }, [fitTrigger, allBoundsPoints, map]);

  return null;
}

export function HyderabadDisasterMap({
  locations,
  warehouses = FICTIONAL_WAREHOUSES,
  vehicles,
  routes,
  roadReports,
  selection,
  highlightedMissionId,
  focusCoords,
  onSelect,
}: HyderabadDisasterMapProps) {
  const mapRef = useRef<L.Map | null>(null);
  const [tileError, setTileError] = useState(false);
  const [fitTrigger, setFitTrigger] = useState(0);
  const [layers, setLayers] = useState<LayerVisibility>({
    locations: true,
    warehouses: true,
    vehicles: true,
    routes: true,
    roads: true,
  });

  const allBoundsPoints = useMemo<[number, number][]>(() => {
    const pts: [number, number][] = [];
    if (layers.locations) locations.forEach((l) => pts.push([l.lat, l.lng]));
    if (layers.warehouses) warehouses.forEach((w) => pts.push([w.lat, w.lng]));
    if (layers.vehicles) vehicles.forEach((v) => pts.push([v.lat, v.lng]));
    if (layers.roads) {
      roadReports.forEach((r) => {
        if (typeof r.lat === 'number' && typeof r.lng === 'number') {
          pts.push([r.lat, r.lng]);
        }
      });
    }
    if (pts.length === 0) pts.push(HYDERABAD_CENTER);
    return pts;
  }, [locations, warehouses, vehicles, roadReports, layers]);

  const toggleLayer = (key: keyof LayerVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="flex flex-col rounded-md border border-[#374151] bg-[#1F2937] overflow-hidden">
      {/* Map Controls & Layer Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#374151] bg-[#111827] px-4 py-3">
        {/* Zoom & Fit Controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            className="flex items-center gap-1 rounded border border-[#374151] bg-[#1F2937] px-2.5 py-1.5 text-xs font-medium text-white hover:border-[#06B6D4] transition-colors"
            aria-label="Zoom in map"
          >
            <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Zoom In</span>
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            className="flex items-center gap-1 rounded border border-[#374151] bg-[#1F2937] px-2.5 py-1.5 text-xs font-medium text-white hover:border-[#06B6D4] transition-colors"
            aria-label="Zoom out map"
          >
            <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Zoom Out</span>
          </button>
          <button
            type="button"
            onClick={() => setFitTrigger((c) => c + 1)}
            className="flex items-center gap-1 rounded border border-[#374151] bg-[#1F2937] px-2.5 py-1.5 text-xs font-medium text-[#06B6D4] hover:border-[#06B6D4] transition-colors whitespace-nowrap"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Fit All Markers</span>
          </button>
        </div>

        {/* Layer Toggles */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: 'locations', label: 'Locations' },
              { key: 'warehouses', label: 'Warehouses' },
              { key: 'vehicles', label: 'Vehicles' },
              { key: 'routes', label: 'Routes' },
              { key: 'roads', label: 'Road Reports' },
            ] as const
          ).map((item) => {
            const active = layers[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => toggleLayer(item.key)}
                className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#2563EB] bg-[#2563EB] text-white'
                    : 'border-[#374151] bg-[#1F2937] text-[#9CA3AF] hover:text-white'
                }`}
              >
                {active ? (
                  <Eye className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tile Error Fallback Notice */}
      {tileError && (
        <div className="flex items-center gap-2 border-b border-[#F59E0B] bg-[#F59E0B]/15 px-4 py-2 text-xs text-[#FCD34D]">
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            OpenStreetMap map tiles failed to load (network offline or blocked). Simulated
            coordinates, markers, and mission routes remain active on the map canvas.
          </span>
        </div>
      )}

      {/* Map Viewport */}
      <div className="relative h-[540px] w-full bg-[#0B1220]">
        <MapContainer
          center={HYDERABAD_CENTER}
          zoom={12}
          zoomControl={false}
          attributionControl={true}
          className="h-full w-full z-0"
          style={{ background: '#0B1220' }}
        >
          <MapControllerBridge
            mapRef={mapRef}
            focusCoords={focusCoords}
            allBoundsPoints={allBoundsPoints}
            fitTrigger={fitTrigger}
          />

          <TileLayer
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            maxZoom={19}
            eventHandlers={{
              tileerror: () => setTileError(true),
              tileload: () => setTileError(false),
            }}
          />

          {/* Simulated Mission Routes */}
          {layers.routes &&
            routes.map((route) => {
              const isHighlighted =
                highlightedMissionId === route.id ||
                (selection?.type === 'mission' && selection.id === route.id);
              const pathOptions = getRouteStyle(route, isHighlighted);

              return (
                <Polyline
                  key={route.id}
                  positions={route.points}
                  pathOptions={pathOptions}
                  eventHandlers={{
                    click: () => onSelect({ type: 'mission', id: route.id }),
                  }}
                >
                  <Popup>
                    <div className="min-w-[210px] text-xs text-slate-900 space-y-1">
                      <div className="font-bold text-slate-950">
                        {route.label} ({route.statusLabel})
                      </div>
                      <div>
                        Route: {route.originName} → {route.destinationName}
                      </div>
                      <div>Vehicle: {route.vehicleCallSign}</div>
                      <div className="pt-1 text-[11px] font-medium text-amber-800 border-t border-slate-200">
                        SIMULATED ROUTE ONLY — Not verified road navigation, safe corridor, or open
                        travel confirmation.
                      </div>
                    </div>
                  </Popup>
                </Polyline>
              );
            })}

          {/* Fictional Relief Warehouses */}
          {layers.warehouses &&
            warehouses.map((wh) => {
              const isSelected = selection?.type === 'warehouse' && selection.id === wh.id;
              return (
                <Marker
                  key={wh.id}
                  position={[wh.lat, wh.lng]}
                  icon={createWarehouseIcon(isSelected)}
                  eventHandlers={{
                    click: () => onSelect({ type: 'warehouse', id: wh.id }),
                  }}
                >
                  <Popup>
                    <div className="min-w-[200px] text-xs text-slate-900 space-y-1">
                      <div className="font-bold text-slate-950">{wh.name}</div>
                      <div className="font-mono text-[11px] text-slate-600">{wh.code}</div>
                      <div>Supplies: {wh.managedSupplies.join(', ')}</div>
                      <div className="text-[11px] text-slate-600">{wh.addressNote}</div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

          {/* Simulated Road Condition Markers */}
          {layers.roads &&
            roadReports
              .filter((r) => typeof r.lat === 'number' && typeof r.lng === 'number')
              .map((report) => {
                const isSelected = selection?.type === 'road' && selection.id === report.corridorId;
                return (
                  <Marker
                    key={report.corridorId}
                    position={[report.lat!, report.lng!]}
                    icon={createRoadConditionIcon(report.condition, isSelected)}
                    eventHandlers={{
                      click: () => onSelect({ type: 'road', id: report.corridorId }),
                    }}
                  >
                    <Popup>
                      <div className="min-w-[220px] text-xs text-slate-900 space-y-1">
                        <div className="font-bold text-slate-950">
                          SIMULATED ROAD REPORT: {report.condition}
                        </div>
                        <div>Corridor: {report.locationName} ({report.corridorId})</div>
                        <div>Primary: {report.primaryRouteName}</div>
                        {report.reportedClosures.length > 0 && (
                          <div className="text-red-700 font-medium">
                            {report.reportedClosures.join('; ')}
                          </div>
                        )}
                        {report.condition === 'UNKNOWN' && (
                          <div className="text-amber-800 font-medium">
                            Road status UNKNOWN in simulated dataset — field verification required.
                          </div>
                        )}
                        <div className="text-[11px] text-slate-600">
                          Simulated report ({report.reportTimestamp}) — Not live traffic data.
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}

          {/* Affected Locations */}
          {layers.locations &&
            locations.map((loc) => {
              const isSelected = selection?.type === 'location' && selection.id === loc.id;
              return (
                <Marker
                  key={loc.id}
                  position={[loc.lat, loc.lng]}
                  icon={createLocationIcon(loc.severity, isSelected, loc.affectedPeople)}
                  eventHandlers={{
                    click: () => onSelect({ type: 'location', id: loc.id }),
                  }}
                >
                  <Popup>
                    <div className="min-w-[210px] text-xs text-slate-900 space-y-1">
                      <div className="font-bold text-slate-950">
                        {loc.name} ({loc.zoneCode})
                      </div>
                      <div>
                        Severity: <span className="font-semibold">{loc.severity}</span>
                      </div>
                      <div>
                        Affected Population:{' '}
                        <span className="font-semibold">{loc.affectedPeople.toLocaleString()}</span>
                      </div>
                      <div className="text-slate-700">{loc.incidentType}</div>
                      <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                        SIMULATED LOCATION — NOT LIVE DATA
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}

          {/* Fictional Relief Vehicles */}
          {layers.vehicles &&
            vehicles.map((vp) => {
              const isSelected = selection?.type === 'vehicle' && selection.id === vp.vehicle.id;
              return (
                <Marker
                  key={vp.vehicle.id}
                  position={[vp.lat, vp.lng]}
                  icon={createVehicleIcon(vp.vehicle.status, isSelected)}
                  eventHandlers={{
                    click: () => onSelect({ type: 'vehicle', id: vp.vehicle.id }),
                  }}
                >
                  <Popup>
                    <div className="min-w-[210px] text-xs text-slate-900 space-y-1">
                      <div className="font-bold text-slate-950">
                        {vp.vehicle.callSign} — {vp.vehicle.name}
                      </div>
                      <div>Status: {vp.vehicle.status}</div>
                      <div>Capacity: {vp.vehicle.capacityUnits.toLocaleString()} units</div>
                      <div>
                        Destination:{' '}
                        {vp.destinationLocation ? vp.destinationLocation.name : 'Unassigned (At Depot)'}
                      </div>
                      {vp.assignedMission && (
                        <div>
                          Mission: {vp.assignedMission.id} ({vp.assignedMission.progressPercent}%)
                        </div>
                      )}
                      <div className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                        SIMULATED VEHICLE COORDINATES ONLY
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
        </MapContainer>
      </div>

      {/* Legend & Mandatory OpenStreetMap Attribution Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#374151] bg-[#111827] px-4 py-2.5 text-[11px] text-[#9CA3AF]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
            Critical Location
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
            High Location
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm border border-[#06B6D4] bg-[#111827]" />
            Warehouse
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#2563EB]" />
            Vehicle
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4 bg-[#06B6D4]" />
            Simulated Route (Unverified)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#374151] border border-white" />
            Road Report
          </span>
        </div>

        <div className="whitespace-nowrap text-[#D1D5DB]">
          Map data &copy;{' '}
          <a
            href="https://www.openstreetmap.org/copyright"
            target="_blank"
            rel="noreferrer"
            className="text-[#06B6D4] hover:underline"
          >
            OpenStreetMap contributors
          </a>
        </div>
      </div>
    </div>
  );
}
