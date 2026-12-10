import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Play,
  ShieldCheck,
  Terminal,
  Truck,
  XCircle,
} from 'lucide-react';
import { ApprovalState, ExecutionStatus } from '../agents/types';
import { useResqnet } from '../context/ResqnetContext';
import { SimulatedStageTracker } from './SimulatedStageTracker';

function ExecutionStatusBadge({ status }: { status: ExecutionStatus }) {
  const styles: Record<
    ExecutionStatus,
    { bg: string; border: string; text: string; label: string; Icon: typeof CheckCircle2 }
  > = {
    success: {
      bg: 'bg-[#16A34A]/15',
      border: 'border-[#16A34A]',
      text: 'text-[#86EFAC]',
      label: 'Success',
      Icon: CheckCircle2,
    },
    warning: {
      bg: 'bg-[#F59E0B]/15',
      border: 'border-[#F59E0B]',
      text: 'text-[#FCD34D]',
      label: 'Warning',
      Icon: AlertTriangle,
    },
    failure: {
      bg: 'bg-[#DC2626]/15',
      border: 'border-[#DC2626]',
      text: 'text-[#FCA5A5]',
      label: 'Failure',
      Icon: XCircle,
    },
  };
  const { bg, border, text, label, Icon } = styles[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${bg} ${border} ${text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

function ApprovalStateBadge({
  approvalStatus,
  missionId,
}: {
  approvalStatus: ApprovalState;
  missionId?: string;
}) {
  const map: Record<
    ApprovalState,
    { bg: string; border: string; text: string; label: string; Icon: typeof Clock }
  > = {
    PENDING_APPROVAL: {
      bg: 'bg-[#F59E0B]/15',
      border: 'border-[#F59E0B]',
      text: 'text-[#FCD34D]',
      label: 'Pending Human Approval',
      Icon: Clock,
    },
    APPROVED: {
      bg: 'bg-[#16A34A]/15',
      border: 'border-[#16A34A]',
      text: 'text-[#86EFAC]',
      label: 'Approved (Simulated)',
      Icon: ShieldCheck,
    },
    REJECTED: {
      bg: 'bg-[#DC2626]/15',
      border: 'border-[#DC2626]',
      text: 'text-[#FCA5A5]',
      label: 'Rejected by Coordinator',
      Icon: XCircle,
    },
    DISPATCHED: {
      bg: 'bg-[#06B6D4]/15',
      border: 'border-[#06B6D4]',
      text: 'text-[#67E8F9]',
      label: missionId ? `Dispatched (${missionId} · Simulated)` : 'Dispatched (Simulated)',
      Icon: Truck,
    },
  };
  const { bg, border, text, label, Icon } = map[approvalStatus];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0 ${bg} ${border} ${text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function AgentAnalysisPanel() {
  const {
    state,
    runAgentAnalysis,
    approveVehicleAssignment,
    rejectVehicleAssignment,
    dispatchApprovedAssignment,
    advanceSimulatedMissionStage,
    clearOrchestrationAnalysis,
  } = useResqnet();

  const [actionError, setActionError] = useState<string>('');
  const orchestration = state.orchestration;
  const isSimulationPaused = state.simulation.status === 'PAUSED';

  const handleDispatch = (assignmentId: string) => {
    setActionError('');
    const res = dispatchApprovedAssignment(assignmentId);
    if (!res.ok) {
      setActionError(res.error || 'Unable to create simulated dispatch.');
    }
  };

  const handleAdvanceStage = (missionId: string) => {
    setActionError('');
    const res = advanceSimulatedMissionStage(missionId);
    if (!res.ok) {
      setActionError(res.error || 'Unable to advance simulated mission stage.');
    }
  };

  if (!orchestration) {
    return (
      <section
        aria-label="Six-Agent Orchestration Results"
        className="rounded-md border border-[#374151] bg-[#1F2937] p-5"
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold text-[#06B6D4]">
              CENTRAL AGENT ORCHESTRATOR · READY
            </div>
            <h2 className="mt-1 font-display text-base font-semibold text-white">
              Six-Agent Emergency Intelligence Pipeline
            </h2>
            <p className="mt-1 text-xs text-[#9CA3AF]">
              Click &ldquo;Start Flood Emergency Simulation&rdquo; above or &ldquo;Run AI Agent
              Analysis&rdquo; to run all six deterministic agents sequentially and generate
              human-reviewed dispatch proposals.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setActionError('');
              runAgentAnalysis();
            }}
            className="flex items-center gap-2 rounded border border-[#374151] bg-[#111827] px-4 py-2 text-sm font-medium text-white hover:border-[#06B6D4] transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
          >
            <Play className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
            <span>Run AI Agent Analysis</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Six-Agent Orchestration Results"
      className="space-y-6 rounded-md border border-[#374151] bg-[#1F2937] p-5"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[#374151] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono-tabular text-xs font-semibold text-[#06B6D4]">
              RUN {orchestration.runId}
            </span>
            <ExecutionStatusBadge status={orchestration.overallStatus} />
            <span className="font-mono-tabular text-xs text-[#9CA3AF]">
              Executed at {orchestration.executedAt}
            </span>
          </div>
          <h2 className="mt-1 font-display text-lg font-semibold text-white">
            Six-Agent Orchestration Results & Human Approval Queue
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setActionError('');
              runAgentAnalysis();
            }}
            className="flex items-center gap-1.5 rounded bg-[#2563EB] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Re-run Analysis</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActionError('');
              clearOrchestrationAnalysis();
            }}
            className="rounded border border-[#374151] bg-[#111827] px-3 py-2 text-xs font-medium text-[#D1D5DB] hover:bg-[#0B1220] transition-colors whitespace-nowrap"
          >
            Clear
          </button>
        </div>
      </div>

      {/* 6-Agent Sequential Execution Logs */}
      <div>
        <h3 className="mb-3 text-xs font-semibold text-[#D1D5DB]">
          Agent Execution Pipeline (Sequential Handoff)
        </h3>
        <div className="overflow-x-auto rounded border border-[#374151]">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#374151] bg-[#111827] text-[#9CA3AF]">
                <th className="px-4 py-2.5">Step / Agent</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Input Summary</th>
                <th className="px-3 py-2.5">Output Summary</th>
                <th className="px-4 py-2.5 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#374151] bg-[#0B1220]">
              {orchestration.agentExecutionLogs.map((log) => (
                <tr key={log.agentId}>
                  <td className="px-4 py-3 align-top">
                    <div className="font-mono-tabular text-[11px] text-[#06B6D4]">
                      0{log.stepOrder}
                    </div>
                    <div className="font-medium text-white whitespace-nowrap">
                      {log.agentName}
                    </div>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <ExecutionStatusBadge status={log.status} />
                  </td>
                  <td className="px-3 py-3 align-top text-[#9CA3AF] max-w-xs">
                    {log.inputSummary}
                  </td>
                  <td className="px-3 py-3 align-top text-[#D1D5DB] max-w-md">
                    <div>{log.outputSummary}</div>
                    {log.errorMessage && (
                      <div className="mt-1 text-[#FCA5A5]">Error: {log.errorMessage}</div>
                    )}
                  </td>
                  <td className="font-mono-tabular px-4 py-3 align-top text-right text-[#9CA3AF] whitespace-nowrap">
                    <div>{log.completedAt}</div>
                    <div className="text-[11px] text-[#6B7280]">{log.durationMs}ms</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Deterministic Resource Allocation & Shortages Table */}
      <div>
        <h3 className="mb-3 text-xs font-semibold text-[#D1D5DB]">
          Resource Allocation & Supply Shortages (Deterministic · Never Exceeds Available Stock)
        </h3>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="overflow-x-auto rounded border border-[#374151]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#374151] bg-[#111827] text-[#9CA3AF]">
                  <th className="px-3 py-2">Sector (Rank)</th>
                  <th className="px-3 py-2">Severity</th>
                  <th className="px-3 py-2 text-right">Requested</th>
                  <th className="px-3 py-2 text-right">Allocated</th>
                  <th className="px-3 py-2 text-right">Unmet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#374151] bg-[#0B1220]">
                {orchestration.resourceAllocations.map((alloc) => (
                  <tr key={alloc.locationId}>
                    <td className="px-3 py-2.5 font-medium text-white">
                      #{alloc.priorityRank} {alloc.locationName}
                    </td>
                    <td className="px-3 py-2.5 text-[#FCD34D] font-medium">
                      {alloc.classifiedSeverity}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-[#9CA3AF]">
                      {alloc.requestedUnits.toLocaleString()}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-[#06B6D4] font-semibold">
                      {alloc.totalRecommendedUnits.toLocaleString()}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-[#FCA5A5]">
                      {alloc.unmetDemandUnits.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded border border-[#374151]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#374151] bg-[#111827] text-[#9CA3AF]">
                  <th className="px-3 py-2">Category</th>
                  <th className="px-3 py-2 text-right">Available</th>
                  <th className="px-3 py-2 text-right">Required</th>
                  <th className="px-3 py-2 text-right">Shortage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#374151] bg-[#0B1220]">
                {orchestration.supplyReport.categoryReports.map((cat) => (
                  <tr key={cat.category}>
                    <td className="px-3 py-2.5 font-medium text-white">{cat.name}</td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-[#06B6D4]">
                      {cat.availableQuantity.toLocaleString()}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right text-[#D1D5DB]">
                      {cat.requiredQuantity.toLocaleString()}
                    </td>
                    <td className="font-mono-tabular px-3 py-2.5 text-right font-semibold text-[#FCA5A5]">
                      {cat.shortageQuantity > 0
                        ? `-${cat.shortageQuantity.toLocaleString()}`
                        : '0'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Mission Approval Panel & Simulated Progress */}
      <div className="space-y-3">
        <div className="flex items-start gap-2.5 rounded border border-[#2563EB] bg-[#111827] p-3.5 text-xs text-[#D1D5DB]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#06B6D4]" aria-hidden="true" />
          <div>
            <span className="font-semibold text-white">Mission Approval Gate (Human Control):</span>{' '}
            Agent proposals never automatically dispatch vehicles. Approve each proposed mission
            before converting it into a simulated dispatch, then advance simulated stages manually.
          </div>
        </div>

        {actionError && (
          <div className="flex items-center justify-between gap-2 rounded border border-[#DC2626] bg-[#DC2626]/15 p-3 text-xs text-[#FCA5A5]">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError('')}
              className="shrink-0 font-medium text-white hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {orchestration.vehicleAssignments.map((assignment) => {
            const routeInfo = orchestration.routeAssessments.find(
              (r) => r.locationId === assignment.locationId
            );
            const linkedMission = assignment.dispatchedMissionId
              ? state.missions.find((m) => m.id === assignment.dispatchedMissionId)
              : undefined;

            const requestedTotal =
              assignment.requestedCargo.food +
              assignment.requestedCargo.water +
              assignment.requestedCargo.medical +
              assignment.requestedCargo.hygiene;

            return (
              <article
                key={assignment.assignmentId}
                className="flex flex-col justify-between rounded border border-[#374151] bg-[#111827] p-4"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-mono-tabular text-[11px] text-[#06B6D4]">
                        Mission ID: {assignment.proposedMissionId} · Priority:{' '}
                        {assignment.classifiedSeverity}
                      </div>
                      <h4 className="text-sm font-semibold text-white">
                        Destination: {assignment.locationName} · Vehicle:{' '}
                        {assignment.vehicleCallSign}
                      </h4>
                    </div>
                    <ApprovalStateBadge
                      approvalStatus={assignment.approvalStatus}
                      missionId={assignment.dispatchedMissionId}
                    />
                  </div>

                  {/* Requested vs Allocated Supplies */}
                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <div className="rounded border border-[#374151] bg-[#0B1220] p-2">
                      <div className="text-[#9CA3AF]">Food</div>
                      <div className="font-mono-tabular font-semibold text-white">
                        {assignment.allocatedCargo.food}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[#6B7280]">
                        Req: {assignment.requestedCargo.food}
                      </div>
                    </div>
                    <div className="rounded border border-[#374151] bg-[#0B1220] p-2">
                      <div className="text-[#9CA3AF]">Water</div>
                      <div className="font-mono-tabular font-semibold text-white">
                        {assignment.allocatedCargo.water}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[#6B7280]">
                        Req: {assignment.requestedCargo.water}
                      </div>
                    </div>
                    <div className="rounded border border-[#374151] bg-[#0B1220] p-2">
                      <div className="text-[#9CA3AF]">Medical</div>
                      <div className="font-mono-tabular font-semibold text-white">
                        {assignment.allocatedCargo.medical}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[#6B7280]">
                        Req: {assignment.requestedCargo.medical}
                      </div>
                    </div>
                    <div className="rounded border border-[#374151] bg-[#0B1220] p-2">
                      <div className="text-[#9CA3AF]">Hygiene</div>
                      <div className="font-mono-tabular font-semibold text-white">
                        {assignment.allocatedCargo.hygiene}
                      </div>
                      <div className="font-mono-tabular text-[10px] text-[#6B7280]">
                        Req: {assignment.requestedCargo.hygiene}
                      </div>
                    </div>
                  </div>

                  <div className="text-xs text-[#9CA3AF] space-y-1">
                    <div className="flex items-center justify-between">
                      <span>Allocated / Requested / Max Capacity:</span>
                      <span className="font-mono-tabular text-white">
                        {assignment.totalCargoUnits} / {requestedTotal} /{' '}
                        {assignment.vehicleCapacityUnits} units
                      </span>
                    </div>
                    {assignment.cargoCappedToCapacity && (
                      <div className="text-[#FCD34D]">
                        Payload capped strictly to {assignment.vehicleCallSign} maximum capacity.
                      </div>
                    )}
                    <div>
                      <span className="text-[#D1D5DB]">Route Assessment:</span>{' '}
                      {assignment.recommendedRouteName}
                    </div>
                    <div
                      className={
                        assignment.unknownRouteFlag
                          ? 'text-[#FCD34D] font-medium'
                          : 'text-[#9CA3AF]'
                      }
                    >
                      Condition: {assignment.routeCondition} —{' '}
                      {routeInfo?.disclaimer ||
                        'Simulated data only; not verified as open or safe.'}
                    </div>
                  </div>

                  {/* Show 5-stage visual progress once APPROVED or DISPATCHED */}
                  {assignment.approvalStatus === 'APPROVED' && (
                    <SimulatedStageTracker
                      currentStage="APPROVED"
                      isSimulationPaused={isSimulationPaused}
                    />
                  )}
                  {assignment.approvalStatus === 'DISPATCHED' && linkedMission && (
                    <SimulatedStageTracker
                      currentStage={linkedMission.simulatedStage || 'DISPATCHED'}
                      isSimulationPaused={isSimulationPaused}
                      onAdvanceStage={() => handleAdvanceStage(linkedMission.id)}
                    />
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-[#374151] pt-3">
                  {assignment.approvalStatus === 'PENDING_APPROVAL' && (
                    <>
                      <button
                        type="button"
                        onClick={() => rejectVehicleAssignment(assignment.assignmentId)}
                        className="rounded border border-[#DC2626] bg-[#0B1220] px-3 py-1.5 text-xs font-medium text-[#FCA5A5] hover:bg-[#DC2626] hover:text-white transition-colors"
                      >
                        Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => approveVehicleAssignment(assignment.assignmentId)}
                        className="rounded bg-[#16A34A] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#15803D] transition-colors"
                      >
                        Approve Mission
                      </button>
                    </>
                  )}

                  {assignment.approvalStatus === 'APPROVED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => rejectVehicleAssignment(assignment.assignmentId)}
                        className="rounded border border-[#374151] bg-[#0B1220] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] hover:bg-[#1F2937] transition-colors"
                      >
                        Revoke
                      </button>
                      <button
                        type="button"
                        disabled={isSimulationPaused}
                        onClick={() => handleDispatch(assignment.assignmentId)}
                        className="flex items-center gap-1.5 rounded bg-[#2563EB] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
                      >
                        <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Create Simulated Dispatch</span>
                      </button>
                    </>
                  )}

                  {assignment.approvalStatus === 'REJECTED' && (
                    <button
                      type="button"
                      onClick={() => approveVehicleAssignment(assignment.assignmentId)}
                      className="rounded border border-[#374151] bg-[#0B1220] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] hover:bg-[#1F2937] transition-colors"
                    >
                      Re-open & Approve
                    </button>
                  )}

                  {assignment.approvalStatus === 'DISPATCHED' && (
                    <span className="text-xs text-[#86EFAC]">
                      {linkedMission?.simulatedStage === 'COMPLETED'
                        ? 'Simulated mission COMPLETED'
                        : 'Simulated dispatch active'}
                    </span>
                  )}
                </div>
              </article>
            );
          })}

          {orchestration.vehicleAssignments.length === 0 &&
            orchestration.unassignedLocations.length === 0 && (
              <div className="col-span-full rounded border border-[#374151] bg-[#111827] p-6 text-center text-xs text-[#9CA3AF]">
                No dispatch proposals were generated for the current sector and fleet state.
              </div>
            )}

          {orchestration.unassignedLocations.map((unassigned) => (
            <div
              key={unassigned.locationId}
              className="rounded border border-[#F59E0B] bg-[#111827] p-4 text-xs"
            >
              <div className="flex items-center gap-2 font-semibold text-[#FCD34D]">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  Unassigned Sector: {unassigned.locationName} ({unassigned.classifiedSeverity})
                </span>
              </div>
              <p className="mt-1.5 text-[#D1D5DB]">{unassigned.reason}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Central Orchestrator Activity Log */}
      <div className="rounded border border-[#374151] bg-[#111827] p-4">
        <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-white">
          <Terminal className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
          <span>Central Orchestrator Activity Log</span>
        </div>
        <div className="max-h-48 space-y-1.5 overflow-y-auto font-mono-tabular text-[11px] text-[#D1D5DB]">
          {orchestration.centralActivityLog.map((line, i) => (
            <div key={i} className="border-b border-[#1F2937] pb-1 last:border-b-0">
              {line}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
