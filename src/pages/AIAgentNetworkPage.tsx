import { useState } from 'react';
import { ArrowRight, Bot, Cpu, Info } from 'lucide-react';
import { AgentAnalysisPanel } from '../components/AgentAnalysisPanel';
import { AgentModeIndicator } from '../components/StatusIndicator';
import { useResqnet } from '../context/ResqnetContext';
import { AgentMode } from '../types/resqnet';

export function AIAgentNetworkPage() {
  const { state, toggleAgentMode } = useResqnet();
  const [selectedAgentId, setSelectedAgentId] = useState<string>(state.agents[0]?.id || '');

  const selectedAgent =
    state.agents.find((a) => a.id === selectedAgentId) || state.agents[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#374151] pb-5">
        <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
          <span className="font-semibold text-[#06B6D4]">SIMULATED DATA</span>
          <span aria-hidden="true">·</span>
          <span>Planned Agent Architecture</span>
          <span aria-hidden="true">·</span>
          <span>Local Deterministic Logic Only</span>
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
          AI Agent Network
        </h1>
        <p className="mt-0.5 text-sm text-[#9CA3AF]">
          Planned responsibilities and deterministic operational rules for the six coordination agents.
        </p>
      </div>

      {/* Explicit Honest Disclaimer Banner */}
      <div className="flex items-start gap-3 rounded-md border border-[#2563EB] bg-[#1F2937] p-4">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#06B6D4]" aria-hidden="true" />
        <div className="text-xs leading-relaxed text-[#D1D5DB]">
          <span className="font-semibold text-white">Local Deterministic Simulation Notice:</span>{' '}
          External LLM or live AI services are not connected. All six TypeScript agent modules
          execute sequentially through the central orchestrator using deterministic local logic on
          your simulated Hyderabad dataset, and require human approval before simulated dispatch.
        </div>
      </div>

      {/* Live Orchestrator Run Panel */}
      <AgentAnalysisPanel />

      {/* 6-Agent Sequential Handoff Pipeline */}
      <section className="rounded-md border border-[#374151] bg-[#1F2937] p-5">
        <h2 className="font-display text-sm font-semibold text-white">
          Planned Coordination Pipeline
        </h2>
        <p className="mt-0.5 text-xs text-[#9CA3AF]">
          Click any module in the pipeline to inspect its rule specification and inputs/outputs.
        </p>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          {state.agents.map((agent, index) => {
            const isSelected = selectedAgent?.id === agent.id;
            return (
              <div key={agent.id} className="flex items-center gap-2 flex-1">
                <button
                  type="button"
                  onClick={() => setSelectedAgentId(agent.id)}
                  className={`w-full rounded border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-[#2563EB] bg-[#111827]'
                      : 'border-[#374151] bg-[#111827] hover:border-[#6B7280]'
                  }`}
                >
                  <div className="font-mono-tabular text-[11px] font-semibold text-[#06B6D4]">
                    Stage 0{agent.order}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-white leading-snug">
                    {agent.name.replace(' Agent', '')}
                  </div>
                  <div className="mt-1.5">
                    <AgentModeIndicator mode={agent.mode} />
                  </div>
                </button>
                {index < state.agents.length - 1 && (
                  <ArrowRight
                    className="hidden h-4 w-4 shrink-0 text-[#6B7280] lg:block"
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 6 Agent Cards Grid */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {state.agents.map((agent) => {
          const isSelected = selectedAgent?.id === agent.id;
          return (
            <article
              key={agent.id}
              className={`flex flex-col justify-between rounded-md border bg-[#1F2937] p-5 transition-colors ${
                isSelected ? 'border-[#2563EB]' : 'border-[#374151]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded border border-[#374151] bg-[#111827] text-[#06B6D4]">
                      <Bot className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="font-mono-tabular text-[11px] text-[#9CA3AF]">
                        Module 0{agent.order}
                      </div>
                      <h3 className="font-display text-sm font-semibold text-white">
                        {agent.name}
                      </h3>
                    </div>
                  </div>
                  <AgentModeIndicator mode={agent.mode} />
                </div>

                <p className="mt-2 text-xs font-medium text-[#06B6D4]">{agent.shortRole}</p>

                <div className="mt-4">
                  <div className="text-xs font-semibold text-[#D1D5DB]">
                    Planned Responsibilities
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {agent.plannedResponsibilities.map((resp, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-[#9CA3AF]">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#6B7280]" />
                        <span>{resp}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 rounded border border-[#374151] bg-[#111827] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#D1D5DB]">
                    <Cpu className="h-3.5 w-3.5 text-[#06B6D4]" aria-hidden="true" />
                    <span>Deterministic Local Rule</span>
                  </div>
                  <code className="font-mono-tabular mt-1 block text-[11px] leading-relaxed text-[#93C5FD]">
                    {agent.deterministicRule}
                  </code>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#374151] pt-3">
                <span className="text-[11px] text-[#9CA3AF] truncate">{agent.lastRuleCheck}</span>
                <select
                  aria-label={`Change mode for ${agent.name}`}
                  value={agent.mode}
                  onChange={(e) => toggleAgentMode(agent.id, e.target.value as AgentMode)}
                  className="rounded border border-[#374151] bg-[#111827] px-2.5 py-1 text-xs text-white focus:border-[#2563EB] focus:outline-none shrink-0"
                >
                  <option value="Rule-Based Active">Rule-Based Active</option>
                  <option value="Standby">Standby</option>
                  <option value="Planned">Planned</option>
                </select>
              </div>
            </article>
          );
        })}
      </div>

      {/* Selected Agent I/O Contract */}
      {selectedAgent && (
        <section className="rounded-md border border-[#374151] bg-[#1F2937] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#374151] pb-3">
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                {selectedAgent.name} — Data Contract
              </h2>
              <p className="text-xs text-[#9CA3AF]">
                Structured inputs and outputs used by deterministic coordinator workflows
              </p>
            </div>
            <AgentModeIndicator mode={selectedAgent.mode} />
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded border border-[#374151] bg-[#111827] p-4">
              <div className="text-xs font-semibold text-[#D1D5DB]">Module Inputs</div>
              <ul className="mt-2 space-y-1.5 text-xs text-[#9CA3AF]">
                {selectedAgent.inputs.map((inp) => (
                  <li key={inp}>• {inp}</li>
                ))}
              </ul>
            </div>
            <div className="rounded border border-[#374151] bg-[#111827] p-4">
              <div className="text-xs font-semibold text-[#D1D5DB]">Module Outputs</div>
              <ul className="mt-2 space-y-1.5 text-xs text-[#9CA3AF]">
                {selectedAgent.outputs.map((out) => (
                  <li key={out}>• {out}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
