import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { SimulatedMissionStage } from '../types/resqnet';

const STAGES: SimulatedMissionStage[] = [
  'APPROVED',
  'DISPATCHED',
  'IN_TRANSIT',
  'ARRIVED',
  'COMPLETED',
];

const STAGE_INDEX: Record<SimulatedMissionStage, number> = {
  APPROVED: 0,
  DISPATCHED: 1,
  IN_TRANSIT: 2,
  ARRIVED: 3,
  COMPLETED: 4,
};

interface SimulatedStageTrackerProps {
  currentStage: SimulatedMissionStage;
  isSimulationPaused: boolean;
  onAdvanceStage?: () => void;
}

export function SimulatedStageTracker({
  currentStage,
  isSimulationPaused,
  onAdvanceStage,
}: SimulatedStageTrackerProps) {
  const activeIdx = STAGE_INDEX[currentStage];
  const progressPercent =
    currentStage === 'COMPLETED'
      ? 100
      : currentStage === 'ARRIVED'
      ? 85
      : currentStage === 'IN_TRANSIT'
      ? 55
      : currentStage === 'DISPATCHED'
      ? 25
      : 10;

  const nextStageLabel =
    currentStage === 'DISPATCHED'
      ? 'IN_TRANSIT'
      : currentStage === 'IN_TRANSIT'
      ? 'ARRIVED'
      : currentStage === 'ARRIVED'
      ? 'COMPLETED'
      : null;

  return (
    <div className="rounded border border-[#374151] bg-[#0B1220] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#06B6D4]">
          SIMULATED MISSION PROGRESS · {currentStage}
        </span>
        <span className="font-mono-tabular text-[11px] text-[#9CA3AF]">
          {progressPercent}%
        </span>
      </div>

      {/* Visual Progress Bar */}
      <div className="mt-2 h-2 w-full overflow-hidden rounded bg-[#1F2937]">
        <div
          className={`h-full transition-all duration-200 ${
            currentStage === 'COMPLETED' ? 'bg-[#16A34A]' : 'bg-[#06B6D4]'
          }`}
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* 5-Stage Step Labels */}
      <div className="mt-2.5 grid grid-cols-5 gap-1 text-center">
        {STAGES.map((stage, idx) => {
          const done = idx < activeIdx || currentStage === 'COMPLETED';
          const current = idx === activeIdx && currentStage !== 'COMPLETED';

          return (
            <div
              key={stage}
              className={`rounded border px-1 py-1 font-mono-tabular text-[10px] font-medium truncate ${
                done
                  ? 'border-[#16A34A] bg-[#16A34A]/15 text-[#86EFAC]'
                  : current
                  ? 'border-[#06B6D4] bg-[#06B6D4]/15 text-[#67E8F9]'
                  : 'border-[#374151] bg-[#111827] text-[#6B7280]'
              }`}
              title={`${stage} (Simulated)`}
            >
              {stage}
            </div>
          );
        })}
      </div>

      {onAdvanceStage && nextStageLabel && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#9CA3AF]">
            {isSimulationPaused
              ? 'Paused — resume simulation to advance stage'
              : 'Simulation-only manual step control'}
          </span>
          <button
            type="button"
            disabled={isSimulationPaused}
            onClick={onAdvanceStage}
            className="flex items-center gap-1.5 rounded bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40 transition-colors whitespace-nowrap"
          >
            <span>Advance to {nextStageLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {currentStage === 'COMPLETED' && (
        <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-[#86EFAC]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>COMPLETED (Simulated) — Vehicle released back to Available roster</span>
        </div>
      )}
    </div>
  );
}
