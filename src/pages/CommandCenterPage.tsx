import {
  Activity,
  AlertOctagon,
  ArrowRight,
  Bot,
  CheckCircle2,
  ClipboardList,
  Package,
  Play,
  Plus,
  Truck,
  Users,
} from 'lucide-react';
import { AgentAnalysisPanel } from '../components/AgentAnalysisPanel';
import { SimulationControlPanel } from '../components/SimulationControlPanel';
import {
  AgentModeIndicator,
  SeverityIndicator,
} from '../components/StatusIndicator';
import { useResqnet } from '../context/ResqnetContext';
import { NavPage } from '../types/resqnet';

interface CommandCenterPageProps {
  onNavigate: (page: NavPage) => void;
  onOpenDispatch: (locationId?: string) => void;
}

export function CommandCenterPage({ onNavigate, onOpenDispatch }: CommandCenterPageProps) {
  const { state, metrics, rankedLocations, supplyAnalysis, runAgentAnalysis } = useResqnet();

  const pendingProposals =
    state.orchestration?.vehicleAssignments.filter((a) => a.approvalStatus === 'PENDING_APPROVAL')
      .length ?? 0;
  const approvedAwaitingDispatch =
    state.orchestration?.vehicleAssignments.filter((a) => a.approvalStatus === 'APPROVED').length ??
    0;

  const primaryKpis = [
    {
      label: 'Active Emergencies',
      value: metrics.activeEmergenciesCount.toLocaleString(),
      subtext: `${rankedLocations.filter((l) => l.severity === 'Critical').length} Critical priority`,
      icon: AlertOctagon,
      accentColor: 'text-[#DC2626]',
      onClick: () => onNavigate('disaster-map'),
    },
    {
      label: 'Affected Population',
      value: metrics.totalAffectedPeople.toLocaleString(),
      subtext: 'Across active Hyderabad sectors',
      icon: Users,
      accentColor: 'text-[#F59E0B]',
      onClick: () => onNavigate('disaster-map'),
    },
    {
      label: 'Available Supplies',
      value: metrics.totalAvailableSupplies.toLocaleString(),
      subtext: `${supplyAnalysis.filter((s) => s.shortage > 0).length} categories in deficit`,
      icon: Package,
      accentColor: 'text-[#06B6D4]',
      onClick: () => onNavigate('supply-intelligence'),
    },
    {
      label: 'Available Vehicles',
      value: `${metrics.availableVehiclesCount} / ${metrics.totalVehiclesCount}`,
      subtext: `${state.vehicles.filter((v) => v.status === 'Deployed').length} deployed on routes`,
      icon: Truck,
      accentColor: 'text-[#16A34A]',
      onClick: () => onNavigate('fleet-operations'),
    },
  ];

  const missionKpis = [
    {
      label: 'Proposed Missions',
      value: metrics.proposedMissionsCount.toLocaleString(),
      subtext:
        metrics.proposedMissionsCount > 0
          ? `${pendingProposals} pending approval · ${approvedAwaitingDispatch} ready to dispatch`
          : 'Run agents or flood simulation to generate proposals',
      icon: ClipboardList,
      accentColor: 'text-[#F59E0B]',
      onClick: () => onNavigate('ai-agents'),
    },
    {
      label: 'Active Missions',
      value: metrics.activeMissionsCount.toLocaleString(),
      subtext: `${metrics.deliveredMissionsCount} total delivered in session`,
      icon: Activity,
      accentColor: 'text-[#2563EB]',
      onClick: () => onNavigate('mission-control'),
    },
    {
      label: 'Completed Simulated Missions',
      value: metrics.completedSimulatedMissionsCount.toLocaleString(),
      subtext: 'Verified through 5-stage human-approved simulation',
      icon: CheckCircle2,
      accentColor: 'text-[#16A34A]',
      onClick: () => onNavigate('mission-control'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 border-b border-[#374151] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
            <span className="font-semibold text-[#06B6D4]">SIMULATED DATA</span>
            <span aria-hidden="true">·</span>
            <span>Hyderabad Regional Operations</span>
            <span aria-hidden="true">·</span>
            <span>Deterministic Local Logic</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
            Command Center
          </h1>
          <p className="mt-0.5 text-sm text-[#9CA3AF]">
            When disaster strikes, intelligence delivers hope.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => runAgentAnalysis()}
            className="flex items-center gap-2 rounded bg-[#06B6D4] px-4 py-2 text-sm font-semibold text-[#0B1220] hover:bg-[#22D3EE] transition-colors whitespace-nowrap"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Run AI Agent Analysis</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('disaster-map')}
            className="rounded border border-[#374151] bg-[#1F2937] px-4 py-2 text-sm font-medium text-white hover:bg-[#374151] transition-colors whitespace-nowrap"
          >
            View Disaster Map
          </button>
          <button
            type="button"
            onClick={() => onOpenDispatch()}
            className="flex items-center gap-2 rounded bg-[#2563EB] px-4 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Dispatch Mission</span>
          </button>
        </div>
      </div>

      {/* Simulation Control Panel */}
      <SimulationControlPanel />

      {/* Operational & Mission Pipeline KPI Cards */}
      <section aria-label="Operational Summary Metrics" className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {primaryKpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <button
                key={kpi.label}
                type="button"
                onClick={kpi.onClick}
                className="flex flex-col justify-between rounded-md border border-[#374151] bg-[#1F2937] p-4 text-left hover:border-[#2563EB] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#D1D5DB]">{kpi.label}</span>
                  <Icon className={`h-4 w-4 shrink-0 ${kpi.accentColor}`} aria-hidden="true" />
                </div>
                <div className="font-mono-tabular mt-3 text-2xl font-bold text-white">
                  {kpi.value}
                </div>
                <div className="mt-1.5 text-xs text-[#9CA3AF]">{kpi.subtext}</div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {missionKpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <button
                key={kpi.label}
                type="button"
                onClick={kpi.onClick}
                className="flex flex-col justify-between rounded-md border border-[#374151] bg-[#1F2937] p-4 text-left hover:border-[#2563EB] transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#D1D5DB]">{kpi.label}</span>
                  <Icon className={`h-4 w-4 shrink-0 ${kpi.accentColor}`} aria-hidden="true" />
                </div>
                <div className="font-mono-tabular mt-3 text-2xl font-bold text-white">
                  {kpi.value}
                </div>
                <div className="mt-1.5 text-xs text-[#9CA3AF]">{kpi.subtext}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Six-Agent Orchestration & Human Approval Panel */}
      <AgentAnalysisPanel />

      {/* Main Operational Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Left 2 columns: Emergency Severity Overview + Supply Snapshot */}
        <div className="space-y-6 xl:col-span-2">
          {/* Emergency Severity Overview */}
          <section className="rounded-md border border-[#374151] bg-[#1F2937]">
            <div className="flex items-center justify-between border-b border-[#374151] px-5 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Emergency Severity Overview
                </h2>
                <p className="text-xs text-[#9CA3AF]">
                  SIMULATED DATA · Ranked by deterministic priority score
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('disaster-map')}
                className="flex items-center gap-1 text-xs font-medium text-[#06B6D4] hover:underline whitespace-nowrap"
              >
                <span>Inspect sectors</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#374151] bg-[#111827] text-xs font-medium text-[#9CA3AF]">
                    <th className="px-5 py-3">Location</th>
                    <th className="px-4 py-3">Severity</th>
                    <th className="px-4 py-3 text-right">People Affected</th>
                    <th className="px-4 py-3 text-right">Priority Index</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#374151]">
                  {rankedLocations.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-xs text-[#9CA3AF]">
                        No emergency locations recorded in the current sandbox session.
                      </td>
                    </tr>
                  ) : (
                    rankedLocations.map((loc) => (
                      <tr key={loc.id} className="hover:bg-[#111827]/60 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-medium text-white">{loc.name}</div>
                          <div className="text-xs text-[#9CA3AF]">
                            {loc.zoneCode} · {loc.incidentType}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <SeverityIndicator level={loc.severity} />
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 text-right font-medium text-white">
                          {loc.affectedPeople.toLocaleString()}
                        </td>
                        <td className="font-mono-tabular px-4 py-3.5 text-right text-[#06B6D4]">
                          {loc.priorityScore}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenDispatch(loc.id)}
                            disabled={metrics.availableVehiclesCount === 0}
                            className="rounded border border-[#374151] bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:border-[#2563EB] hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-40 transition-colors whitespace-nowrap"
                          >
                            Dispatch Relief
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Supply Stock vs Demand Snapshot */}
          <section className="rounded-md border border-[#374151] bg-[#1F2937] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Relief Inventory Readiness
                </h2>
                <p className="text-xs text-[#9CA3AF]">
                  Available depot stock vs estimated requirement for {metrics.totalAffectedPeople.toLocaleString()} people
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('supply-intelligence')}
                className="flex items-center gap-1 text-xs font-medium text-[#06B6D4] hover:underline whitespace-nowrap"
              >
                <span>Manage stock</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {supplyAnalysis.map((item) => {
                const isLow = item.coveragePercent < 50;
                const barColor = isLow
                  ? 'bg-[#DC2626]'
                  : item.coveragePercent < 85
                  ? 'bg-[#F59E0B]'
                  : 'bg-[#16A34A]';

                return (
                  <div
                    key={item.id}
                    className="rounded border border-[#374151] bg-[#111827] p-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-white">{item.name}</span>
                      <span className="font-mono-tabular text-xs font-semibold text-white">
                        {item.available.toLocaleString()} / {item.estimatedNeed.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded bg-[#1F2937]">
                      <div
                        className={`h-full ${barColor}`}
                        style={{ width: `${item.coveragePercent}%` }}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs text-[#9CA3AF]">
                      <span className="font-mono-tabular">{item.coveragePercent}% covered</span>
                      <span className={item.shortage > 0 ? 'font-mono-tabular text-[#FCA5A5]' : 'text-[#86EFAC]'}>
                        {item.shortage > 0
                          ? `Shortage: ${item.shortage.toLocaleString()}`
                          : 'Demand Met'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right column: Recent Activity Feed + Agent Network Status */}
        <div className="space-y-6">
          {/* Agent Network Status */}
          <section className="rounded-md border border-[#374151] bg-[#1F2937]">
            <div className="flex items-center justify-between border-b border-[#374151] px-5 py-4">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-white">
                  Agent Network Status
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('ai-agents')}
                className="text-xs font-medium text-[#06B6D4] hover:underline whitespace-nowrap"
              >
                Open Network
              </button>
            </div>
            <div className="divide-y divide-[#374151]">
              {state.agents.map((agent) => (
                <div
                  key={agent.id}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-white">
                      {agent.order}. {agent.name}
                    </div>
                    <div className="truncate text-[11px] text-[#9CA3AF]">{agent.shortRole}</div>
                  </div>
                  <AgentModeIndicator mode={agent.mode} />
                </div>
              ))}
            </div>
          </section>

          {/* Recent Activity Feed */}
          <section className="rounded-md border border-[#374151] bg-[#1F2937]">
            <div className="flex items-center justify-between border-b border-[#374151] px-5 py-4">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Recent Activity Feed
                </h2>
                <p className="text-xs text-[#9CA3AF]">SIMULATED DATA · Local event ledger</p>
              </div>
            </div>
            <div className="max-h-80 divide-y divide-[#374151] overflow-y-auto">
              {state.activities.length === 0 ? (
                <div className="px-5 py-8 text-center text-xs text-[#9CA3AF]">
                  No activity events recorded yet.
                </div>
              ) : (
                state.activities.slice(0, 8).map((act) => (
                  <div key={act.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[#06B6D4]">{act.category}</span>
                      <span className="font-mono-tabular text-[11px] text-[#9CA3AF]">
                        {act.timestamp}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-white">{act.title}</div>
                    <p className="mt-0.5 text-xs text-[#9CA3AF]">{act.detail}</p>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
