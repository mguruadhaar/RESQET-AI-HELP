import { useState } from 'react';
import {
  AlertTriangle,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useResqnet } from '../context/ResqnetContext';

function formatElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function SimulationControlPanel() {
  const {
    state,
    metrics,
    startFloodSimulation,
    pauseFloodSimulation,
    resumeFloodSimulation,
    resetFloodSimulation,
  } = useResqnet();

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const sim = state.simulation;
  const orch = state.orchestration;

  const activeProposedMissions = orch
    ? orch.vehicleAssignments.filter(
        (a) => a.approvalStatus === 'PENDING_APPROVAL' || a.approvalStatus === 'APPROVED'
      ).length
    : 0;

  const suppliesAllocated = orch
    ? orch.resourceAllocations.reduce((sum, a) => sum + a.totalRecommendedUnits, 0)
    : 0;

  const vehiclesAssigned =
    (orch
      ? orch.vehicleAssignments.filter((a) => a.approvalStatus !== 'REJECTED').length
      : 0) ||
    state.vehicles.filter((v) => v.status === 'Deployed').length;

  const statusBadgeColor =
    sim.status === 'RUNNING'
      ? 'border-[#16A34A] bg-[#16A34A]/15 text-[#86EFAC]'
      : sim.status === 'PAUSED'
      ? 'border-[#F59E0B] bg-[#F59E0B]/15 text-[#FCD34D]'
      : 'border-[#374151] bg-[#111827] text-[#D1D5DB]';

  return (
    <>
      <section
        aria-label="Hyderabad Flood Emergency Simulation Controls"
        className="rounded-md border border-[#2563EB] bg-[#1F2937] p-5"
      >
        {/* Top Row: Notice + Controls */}
        <div className="flex flex-col gap-4 border-b border-[#374151] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded border border-[#F59E0B] bg-[#F59E0B]/15 px-2.5 py-0.5 text-xs font-semibold text-[#FCD34D]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>SIMULATED EMERGENCY — NOT LIVE DATA</span>
              </span>
              <span
                className={`inline-flex items-center rounded border px-2.5 py-0.5 font-mono-tabular text-xs font-semibold ${statusBadgeColor}`}
              >
                Status: {sim.status}
              </span>
            </div>
            <h2 className="mt-2 font-display text-lg font-bold text-white">
              Hyderabad Flood Emergency Simulation
            </h2>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">
              Launches the fictional Hyderabad flood scenario (Mehdipatnam, Tolichowki, Nampally)
              and coordinates all six deterministic agents for human-approved dispatch.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {sim.status === 'IDLE' && (
              <button
                type="button"
                onClick={() => startFloodSimulation()}
                className="flex items-center gap-2 rounded bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Start Flood Emergency Simulation</span>
              </button>
            )}

            {sim.status === 'RUNNING' && (
              <button
                type="button"
                onClick={pauseFloodSimulation}
                className="flex items-center gap-2 rounded border border-[#F59E0B] bg-[#111827] px-4 py-2 text-sm font-medium text-[#FCD34D] hover:bg-[#F59E0B]/15 transition-colors whitespace-nowrap"
              >
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pause Simulation</span>
              </button>
            )}

            {sim.status === 'PAUSED' && (
              <button
                type="button"
                onClick={resumeFloodSimulation}
                className="flex items-center gap-2 rounded bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#15803D] transition-colors whitespace-nowrap"
              >
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>Resume Simulation</span>
              </button>
            )}

            {sim.status !== 'IDLE' && (
              <button
                type="button"
                onClick={() => startFloodSimulation()}
                className="flex items-center gap-2 rounded border border-[#374151] bg-[#111827] px-3.5 py-2 text-xs font-medium text-white hover:border-[#06B6D4] transition-colors whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 text-[#06B6D4]" aria-hidden="true" />
                <span>Restart Flood Scenario</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="flex items-center gap-2 rounded border border-[#DC2626] bg-[#111827] px-3.5 py-2 text-xs font-medium text-[#FCA5A5] hover:bg-[#DC2626] hover:text-white transition-colors whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Simulation</span>
            </button>
          </div>
        </div>

        {/* Simulation Telemetry Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded border border-[#374151] bg-[#111827] p-3">
            <div className="text-[11px] text-[#9CA3AF]">Start Time / Elapsed</div>
            <div className="font-mono-tabular mt-1 text-sm font-semibold text-white">
              {sim.startedAt ? `${sim.startedAt}` : 'Not Started'}
            </div>
            <div className="font-mono-tabular text-[11px] text-[#06B6D4]">
              Elapsed: {formatElapsed(sim.elapsedSeconds)}
            </div>
          </div>

          <div className="rounded border border-[#374151] bg-[#111827] p-3">
            <div className="text-[11px] text-[#9CA3AF]">Affected Locations</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-white">
              {metrics.activeEmergenciesCount}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">Hyderabad sectors</div>
          </div>

          <div className="rounded border border-[#374151] bg-[#111827] p-3">
            <div className="text-[11px] text-[#9CA3AF]">Est. Affected Population</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-[#FCD34D]">
              {metrics.totalAffectedPeople.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">Simulated residents</div>
          </div>

          <div className="rounded border border-[#374151] bg-[#111827] p-3">
            <div className="text-[11px] text-[#9CA3AF]">Active Proposed Missions</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-[#06B6D4]">
              {activeProposedMissions}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">Awaiting approval / dispatch</div>
          </div>

          <div className="rounded border border-[#374151] bg-[#111827] p-3">
            <div className="text-[11px] text-[#9CA3AF]">Supplies Allocated</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-white">
              {suppliesAllocated.toLocaleString()}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">Recommended units</div>
          </div>

          <div className="rounded border border-[#374151] bg-[#111827] p-3">
            <div className="text-[11px] text-[#9CA3AF]">Vehicles Assigned</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-[#86EFAC]">
              {vehiclesAssigned} / {metrics.totalVehiclesCount}
            </div>
            <div className="text-[11px] text-[#9CA3AF]">Proposed or deployed</div>
          </div>
        </div>
      </section>

      {/* Reset Confirmation Modal */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-reset-title"
        >
          <div className="w-full max-w-md rounded-md border border-[#374151] bg-[#1F2937] text-white">
            <div className="flex items-center justify-between border-b border-[#374151] px-5 py-4">
              <div className="flex items-center gap-2 text-[#FCD34D]">
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h3 id="confirm-reset-title" className="text-base font-semibold text-white">
                  Confirm Simulation Reset
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded p-1 text-[#9CA3AF] hover:bg-[#111827] hover:text-white"
                aria-label="Close confirmation dialog"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-5 text-xs leading-relaxed text-[#D1D5DB]">
              <p>
                Resetting the Hyderabad Flood Emergency Simulation will stop the active run,
                clear all simulation-specific missions and execution logs, and restore initial
                fictional inventory, fleet availability, and sector conditions.
              </p>
              <p className="text-[#9CA3AF]">
                Any un-dispatched agent proposals and local simulation progress will be cleared.
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-[#374151] px-5 py-4">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="rounded border border-[#374151] bg-[#111827] px-4 py-2 text-xs font-medium text-[#D1D5DB] hover:bg-[#0B1220]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  resetFloodSimulation();
                  setConfirmResetOpen(false);
                }}
                className="rounded bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
