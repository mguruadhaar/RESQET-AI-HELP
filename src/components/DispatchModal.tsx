import { useEffect, useState } from 'react';
import { X, Truck, AlertCircle } from 'lucide-react';
import { useResqnet } from '../context/ResqnetContext';
import { MissionCargo } from '../types/resqnet';

interface DispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultLocationId?: string;
  defaultVehicleId?: string;
}

export function DispatchModal({
  isOpen,
  onClose,
  defaultLocationId,
  defaultVehicleId,
}: DispatchModalProps) {
  const { state, rankedLocations, dispatchMission } = useResqnet();

  const availableVehicles = state.vehicles.filter((v) => v.status === 'Available');
  const activeLocations = rankedLocations.filter((l) => l.severity !== 'Resolved');

  const [locationId, setLocationId] = useState<string>('');
  const [vehicleId, setVehicleId] = useState<string>('');
  const [cargo, setCargo] = useState<MissionCargo>({
    food: 150,
    water: 200,
    medical: 30,
    hygiene: 50,
  });
  const [notes, setNotes] = useState<string>('');
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setLocationId(defaultLocationId || activeLocations[0]?.id || state.locations[0]?.id || '');
    setVehicleId(defaultVehicleId || availableVehicles[0]?.id || '');
    setNotes('');
  }, [isOpen, defaultLocationId, defaultVehicleId]);

  if (!isOpen) return null;

  const selectedVehicle = state.vehicles.find((v) => v.id === vehicleId);
  const totalCargoUnits = cargo.food + cargo.water + cargo.medical + cargo.hygiene;
  const maxCapacity = selectedVehicle?.capacityUnits ?? 0;
  const overCapacity = selectedVehicle ? totalCargoUnits > maxCapacity : false;

  const stockMap = {
    food: state.inventory.find((i) => i.id === 'food')?.available ?? 0,
    water: state.inventory.find((i) => i.id === 'water')?.available ?? 0,
    medical: state.inventory.find((i) => i.id === 'medical')?.available ?? 0,
    hygiene: state.inventory.find((i) => i.id === 'hygiene')?.available ?? 0,
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = dispatchMission({
      locationId,
      vehicleId,
      cargo,
      notes,
    });
    if (!res.ok) {
      setError(res.error || 'Unable to dispatch simulated mission.');
      return;
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dispatch-modal-title"
    >
      <div className="w-full max-w-xl rounded-md border border-[#374151] bg-[#1F2937] text-white">
        <div className="flex items-center justify-between border-b border-[#374151] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Truck className="h-5 w-5 text-[#06B6D4]" aria-hidden="true" />
            <div>
              <h2 id="dispatch-modal-title" className="text-base font-semibold text-white">
                Dispatch Simulated Relief Mission
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                SIMULATED DATA · Validates vehicle capacity and local depot stock
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1.5 text-[#9CA3AF] hover:bg-[#111827] hover:text-white focus-visible:outline-2 focus-visible:outline-[#2563EB]"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="flex items-start gap-2 rounded border border-[#DC2626] bg-[#DC2626]/15 px-3 py-2.5 text-xs text-[#FCA5A5]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="dispatch-location" className="mb-1.5 block text-xs font-medium text-[#D1D5DB]">
                Target Sector
              </label>
              <select
                id="dispatch-location"
                value={locationId}
                onChange={(e) => setLocationId(e.target.value)}
                className="w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                required
              >
                {state.locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.severity} · {loc.affectedPeople.toLocaleString()} affected)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dispatch-vehicle" className="mb-1.5 block text-xs font-medium text-[#D1D5DB]">
                Available Relief Vehicle
              </label>
              <select
                id="dispatch-vehicle"
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className="w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                required
              >
                {availableVehicles.length === 0 ? (
                  <option value="">No Available Vehicles</option>
                ) : (
                  availableVehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.callSign} (Max {v.capacityUnits.toLocaleString()} units)
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div className="rounded border border-[#374151] bg-[#111827] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#D1D5DB]">Relief Cargo Manifest</span>
              <span
                className={`font-mono-tabular text-xs font-medium ${
                  overCapacity ? 'text-[#FCA5A5]' : 'text-[#06B6D4]'
                }`}
              >
                Load: {totalCargoUnits.toLocaleString()} / {maxCapacity.toLocaleString()} units
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(
                [
                  { key: 'food', label: 'Food kits', max: stockMap.food },
                  { key: 'water', label: 'Water packs', max: stockMap.water },
                  { key: 'medical', label: 'Medical kits', max: stockMap.medical },
                  { key: 'hygiene', label: 'Hygiene kits', max: stockMap.hygiene },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label htmlFor={`cargo-${field.key}`} className="mb-1 block text-xs text-[#9CA3AF]">
                    {field.label}
                  </label>
                  <input
                    id={`cargo-${field.key}`}
                    type="number"
                    min={0}
                    max={field.max}
                    value={cargo[field.key]}
                    onChange={(e) =>
                      setCargo((prev) => ({
                        ...prev,
                        [field.key]: Math.max(0, Number(e.target.value) || 0),
                      }))
                    }
                    className="font-mono-tabular w-full rounded border border-[#374151] bg-[#0B1220] px-2.5 py-1.5 text-sm text-white focus:border-[#2563EB] focus:outline-none"
                  />
                  <span className="font-mono-tabular mt-1 block text-[11px] text-[#9CA3AF]">
                    Stock: {field.max.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="dispatch-notes" className="mb-1.5 block text-xs font-medium text-[#D1D5DB]">
              Convoy Notes (Optional)
            </label>
            <input
              id="dispatch-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Route via Jubilee Hills arterial corridor"
              className="w-full rounded border border-[#374151] bg-[#111827] px-3 py-2 text-sm text-white placeholder-[#6B7280] focus:border-[#2563EB] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#374151] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-[#374151] bg-[#111827] px-4 py-2 text-sm font-medium text-[#D1D5DB] hover:bg-[#0B1220] whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={availableVehicles.length === 0 || overCapacity}
              className="rounded bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              Confirm Dispatch
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
