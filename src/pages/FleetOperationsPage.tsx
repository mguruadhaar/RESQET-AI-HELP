import { useState } from 'react';
import { Fuel, MapPin, Search, Truck, UserCheck } from 'lucide-react';
import { VehicleStatusIndicator } from '../components/StatusIndicator';
import { useResqnet } from '../context/ResqnetContext';
import { VehicleStatus } from '../types/resqnet';

interface FleetOperationsPageProps {
  onOpenDispatchWithVehicle: (vehicleId: string) => void;
}

const STATUS_FILTERS: Array<'All' | VehicleStatus> = [
  'All',
  'Available',
  'Deployed',
  'Maintenance',
];

export function FleetOperationsPage({ onOpenDispatchWithVehicle }: FleetOperationsPageProps) {
  const { state, updateVehicleStatus } = useResqnet();
  const [filter, setFilter] = useState<'All' | VehicleStatus>('All');
  const [search, setSearch] = useState('');

  const filteredVehicles = state.vehicles.filter((v) => {
    const matchesStatus = filter === 'All' ? true : v.status === filter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      v.callSign.toLowerCase().includes(q) ||
      v.name.toLowerCase().includes(q) ||
      v.driverName.toLowerCase().includes(q) ||
      v.baseDepot.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const totalCapacity = state.vehicles.reduce((s, v) => s + v.capacityUnits, 0);
  const currentLoad = state.vehicles.reduce((s, v) => s + v.currentLoadUnits, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#374151] pb-5">
        <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
          <span className="font-semibold text-[#06B6D4]">SIMULATED DATA</span>
          <span aria-hidden="true">·</span>
          <span>Hyderabad Relief Fleet Roster</span>
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
          Fleet Operations
        </h1>
        <p className="mt-0.5 text-sm text-[#9CA3AF]">
          Manage relief vehicles, payload capacities, maintenance status, and mission assignments.
        </p>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-md border border-[#374151] bg-[#1F2937] p-4">
          <div className="text-xs text-[#9CA3AF]">Total Vehicles</div>
          <div className="font-mono-tabular mt-2 text-2xl font-bold text-white">
            {state.vehicles.length}
          </div>
        </div>
        <div className="rounded-md border border-[#374151] bg-[#1F2937] p-4">
          <div className="text-xs text-[#9CA3AF]">Available for Dispatch</div>
          <div className="font-mono-tabular mt-2 text-2xl font-bold text-[#86EFAC]">
            {state.vehicles.filter((v) => v.status === 'Available').length}
          </div>
        </div>
        <div className="rounded-md border border-[#374151] bg-[#1F2937] p-4">
          <div className="text-xs text-[#9CA3AF]">Currently Deployed</div>
          <div className="font-mono-tabular mt-2 text-2xl font-bold text-[#93C5FD]">
            {state.vehicles.filter((v) => v.status === 'Deployed').length}
          </div>
        </div>
        <div className="rounded-md border border-[#374151] bg-[#1F2937] p-4">
          <div className="text-xs text-[#9CA3AF]">Fleet Load Utilization</div>
          <div className="font-mono-tabular mt-2 text-2xl font-bold text-[#06B6D4]">
            {totalCapacity > 0 ? Math.round((currentLoad / totalCapacity) * 100) : 0}%
          </div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded border border-[#374151] bg-[#111827] p-1">
          {STATUS_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === st
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#9CA3AF] hover:bg-[#1F2937] hover:text-white'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search call sign, driver, or depot..."
            aria-label="Search vehicles"
            className="w-full rounded border border-[#374151] bg-[#111827] py-2 pl-9 pr-3 text-sm text-white placeholder-[#6B7280] focus:border-[#2563EB] focus:outline-none"
          />
        </div>
      </div>

      {/* Vehicle Cards Grid */}
      {filteredVehicles.length === 0 ? (
        <div className="rounded-md border border-[#374151] bg-[#1F2937] p-10 text-center text-sm text-[#9CA3AF]">
          No relief vehicles match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredVehicles.map((vehicle) => {
            const loadPct = Math.round((vehicle.currentLoadUnits / vehicle.capacityUnits) * 100);
            const isDeployed = vehicle.status === 'Deployed';

            return (
              <article
                key={vehicle.id}
                className="flex flex-col justify-between rounded-md border border-[#374151] bg-[#1F2937] p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded border border-[#374151] bg-[#111827] text-[#06B6D4]">
                        <Truck className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <div className="font-mono-tabular text-xs font-semibold text-[#06B6D4]">
                          {vehicle.callSign}
                        </div>
                        <h2 className="font-display text-base font-semibold text-white">
                          {vehicle.name}
                        </h2>
                        <div className="text-xs text-[#9CA3AF]">{vehicle.vehicleType}</div>
                      </div>
                    </div>
                    <VehicleStatusIndicator status={vehicle.status} />
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                    <div className="flex items-center gap-2 rounded border border-[#374151] bg-[#111827] px-3 py-2">
                      <UserCheck className="h-3.5 w-3.5 text-[#9CA3AF] shrink-0" aria-hidden="true" />
                      <span className="truncate text-[#D1D5DB]">{vehicle.driverName}</span>
                    </div>
                    <div className="flex items-center gap-2 rounded border border-[#374151] bg-[#111827] px-3 py-2">
                      <Fuel className="h-3.5 w-3.5 text-[#9CA3AF] shrink-0" aria-hidden="true" />
                      <span className="font-mono-tabular text-[#D1D5DB]">
                        Fuel: {vehicle.fuelPercent}%
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2 text-xs text-[#9CA3AF]">
                    <MapPin className="h-3.5 w-3.5 text-[#06B6D4] shrink-0" aria-hidden="true" />
                    <span>
                      Base: {vehicle.baseDepot} · Current:{' '}
                      <span className="text-white">{vehicle.currentLocation}</span>
                    </span>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#9CA3AF]">Payload Utilization</span>
                      <span className="font-mono-tabular text-white">
                        {vehicle.currentLoadUnits.toLocaleString()} /{' '}
                        {vehicle.capacityUnits.toLocaleString()} units ({loadPct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded bg-[#111827]">
                      <div
                        className="h-full bg-[#2563EB]"
                        style={{ width: `${loadPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#374151] pt-4">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`status-${vehicle.id}`}
                      className="text-xs text-[#9CA3AF] whitespace-nowrap"
                    >
                      Roster Status:
                    </label>
                    <select
                      id={`status-${vehicle.id}`}
                      value={vehicle.status}
                      disabled={isDeployed}
                      onChange={(e) =>
                        updateVehicleStatus(vehicle.id, e.target.value as VehicleStatus)
                      }
                      className="rounded border border-[#374151] bg-[#111827] px-2.5 py-1 text-xs text-white disabled:opacity-50 focus:border-[#2563EB] focus:outline-none"
                    >
                      <option value="Available">Available</option>
                      {isDeployed && <option value="Deployed">Deployed</option>}
                      <option value="Maintenance">Maintenance</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={vehicle.status !== 'Available'}
                    onClick={() => onOpenDispatchWithVehicle(vehicle.id)}
                    className="rounded bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40 transition-colors whitespace-nowrap"
                  >
                    Assign to Mission
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
