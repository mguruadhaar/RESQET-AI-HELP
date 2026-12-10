import { useState } from 'react';
import { AlertCircle, CheckCircle2, FastForward, Plus, XCircle } from 'lucide-react';
import { SimulatedStageTracker } from '../components/SimulatedStageTracker';
import {
  MissionStatusIndicator,
  SeverityIndicator,
} from '../components/StatusIndicator';
import { useResqnet } from '../context/ResqnetContext';
import { MissionStatus } from '../types/resqnet';

interface MissionControlPageProps {
  onOpenDispatch: () => void;
}

const MISSION_FILTERS: Array<'All' | MissionStatus> = [
  'All',
  'En Route',
  'Preparing',
  'Delivered',
  'Cancelled',
];

export function MissionControlPage({ onOpenDispatch }: MissionControlPageProps) {
  const {
    state,
    metrics,
    advanceMission,
    advanceSimulatedMissionStage,
    completeMission,
    cancelMission,
  } = useResqnet();
  const [filter, setFilter] = useState<'All' | MissionStatus>('All');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string>('');
  const isSimulationPaused = state.simulation.status === 'PAUSED';

  const filteredMissions = state.missions.filter((m) =>
    filter === 'All' ? true : m.status === filter
  );

  const missionPendingCancel = confirmCancelId
    ? state.missions.find((m) => m.id === confirmCancelId)
    : undefined;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#374151] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
            <span className="font-semibold text-[#06B6D4]">SIMULATED DATA</span>
            <span aria-hidden="true">·</span>
            <span>Convoy Dispatch & Delivery Tracking</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
            Mission Control
          </h1>
          <p className="mt-0.5 text-sm text-[#9CA3AF]">
            Create relief missions, track convoy progress, and confirm delivery completion.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenDispatch}
          disabled={metrics.availableVehiclesCount === 0}
          className="flex items-center gap-2 rounded bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40 transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create Relief Mission</span>
        </button>
      </div>

      {actionError && (
        <div className="flex items-center justify-between gap-3 rounded border border-[#DC2626] bg-[#DC2626]/15 px-4 py-3 text-xs text-[#FCA5A5]">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError('')}
            className="text-xs font-medium text-white hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 rounded border border-[#374151] bg-[#111827] p-1">
          {MISSION_FILTERS.map((st) => (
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

        <div className="font-mono-tabular text-xs text-[#9CA3AF]">
          Showing {filteredMissions.length} of {state.missions.length} missions
        </div>
      </div>

      {/* Missions List */}
      {filteredMissions.length === 0 ? (
        <div className="rounded-md border border-[#374151] bg-[#1F2937] p-10 text-center">
          <p className="text-sm font-medium text-white">
            {state.missions.length === 0
              ? 'No dispatched missions in the current simulation session.'
              : 'No missions match the selected status filter.'}
          </p>
          <p className="mt-1 text-xs text-[#9CA3AF]">
            {state.missions.length === 0
              ? 'Approve a proposal from the Six-Agent Orchestration queue or manually create a relief mission.'
              : 'Select another filter tab or dispatch a new relief convoy.'}
          </p>
          {metrics.availableVehiclesCount > 0 && (
            <button
              type="button"
              onClick={onOpenDispatch}
              className="mt-4 rounded bg-[#2563EB] px-4 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8]"
            >
              Create New Mission
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredMissions.map((mission) => {
            const totalUnits =
              mission.cargo.food +
              mission.cargo.water +
              mission.cargo.medical +
              mission.cargo.hygiene;
            const isActive = mission.status === 'En Route' || mission.status === 'Preparing';

            return (
              <article
                key={mission.id}
                className="rounded-md border border-[#374151] bg-[#1F2937] p-5"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono-tabular text-sm font-bold text-[#06B6D4]">
                        {mission.id}
                      </span>
                      <MissionStatusIndicator status={mission.status} />
                      <SeverityIndicator level={mission.priorityLevel} />
                    </div>
                    <h2 className="font-display text-lg font-semibold text-white">
                      Target: {mission.locationName} · Vehicle {mission.vehicleCallSign}
                    </h2>
                    <p className="text-xs text-[#9CA3AF]">
                      Dispatched at {mission.createdAt} · {mission.notes}
                    </p>
                  </div>

                  {isActive && !mission.isSimulationMission && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => advanceMission(mission.id, 25)}
                        className="flex items-center gap-1.5 rounded border border-[#374151] bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:border-[#06B6D4] transition-colors whitespace-nowrap"
                      >
                        <FastForward className="h-3.5 w-3.5 text-[#06B6D4]" aria-hidden="true" />
                        <span>Advance +25%</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => completeMission(mission.id)}
                        className="flex items-center gap-1.5 rounded bg-[#16A34A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#15803D] transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark Delivered</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCancelId(mission.id)}
                        className="flex items-center gap-1.5 rounded border border-[#DC2626] bg-[#111827] px-3 py-1.5 text-xs font-medium text-[#FCA5A5] hover:bg-[#DC2626] hover:text-white transition-colors whitespace-nowrap"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Cancel</span>
                      </button>
                    </div>
                  )}
                </div>

                {mission.isSimulationMission && (
                  <div className="mt-4 border-t border-[#374151] pt-4">
                    <SimulatedStageTracker
                      currentStage={mission.simulatedStage || 'DISPATCHED'}
                      isSimulationPaused={isSimulationPaused}
                      onAdvanceStage={() => {
                        setActionError('');
                        const res = advanceSimulatedMissionStage(mission.id);
                        if (!res.ok) {
                          setActionError(res.error || 'Unable to advance simulated stage.');
                        }
                      }}
                    />
                  </div>
                )}

                {/* Cargo Manifest & Progress */}
                <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#374151] pt-4 lg:grid-cols-2">
                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <div className="rounded border border-[#374151] bg-[#111827] p-2.5">
                      <div className="text-[#9CA3AF]">Food</div>
                      <div className="font-mono-tabular mt-1 font-semibold text-white">
                        {mission.cargo.food.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded border border-[#374151] bg-[#111827] p-2.5">
                      <div className="text-[#9CA3AF]">Water</div>
                      <div className="font-mono-tabular mt-1 font-semibold text-white">
                        {mission.cargo.water.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded border border-[#374151] bg-[#111827] p-2.5">
                      <div className="text-[#9CA3AF]">Medical</div>
                      <div className="font-mono-tabular mt-1 font-semibold text-white">
                        {mission.cargo.medical.toLocaleString()}
                      </div>
                    </div>
                    <div className="rounded border border-[#374151] bg-[#111827] p-2.5">
                      <div className="text-[#9CA3AF]">Hygiene</div>
                      <div className="font-mono-tabular mt-1 font-semibold text-white">
                        {mission.cargo.hygiene.toLocaleString()}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center rounded border border-[#374151] bg-[#111827] p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#9CA3AF]">
                        Total Payload:{' '}
                        <span className="font-mono-tabular text-white">
                          {totalUnits.toLocaleString()} units
                        </span>
                      </span>
                      <span className="font-mono-tabular text-[#06B6D4]">
                        {mission.progressPercent}% Complete
                        {isActive ? ` · ETA ${mission.etaMinutes} min` : ''}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded bg-[#1F2937]">
                      <div
                        className={`h-full ${
                          mission.status === 'Delivered'
                            ? 'bg-[#16A34A]'
                            : mission.status === 'Cancelled'
                            ? 'bg-[#DC2626]'
                            : 'bg-[#06B6D4]'
                        }`}
                        style={{ width: `${mission.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel Mission Confirmation Modal */}
      {missionPendingCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-mission-title"
        >
          <div className="w-full max-w-md rounded-md border border-[#374151] bg-[#1F2937] p-6 text-white">
            <h2 id="cancel-mission-title" className="font-display text-base font-semibold">
              Cancel Mission {missionPendingCancel.id}?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#D1D5DB]">
              Cancelling this simulated mission to {missionPendingCancel.locationName} will return
              all allocated supplies to depot inventory and return{' '}
              {missionPendingCancel.vehicleCallSign} to Available status.
            </p>
            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmCancelId(null)}
                className="rounded border border-[#374151] bg-[#111827] px-4 py-2 text-xs font-medium text-[#D1D5DB] hover:bg-[#0B1220]"
              >
                Keep Active
              </button>
              <button
                type="button"
                onClick={() => {
                  cancelMission(missionPendingCancel.id);
                  setConfirmCancelId(null);
                }}
                className="rounded bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
