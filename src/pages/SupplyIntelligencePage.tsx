import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Package, Plus } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SeverityIndicator } from '../components/StatusIndicator';
import { useResqnet } from '../context/ResqnetContext';
import { SupplyCategory } from '../types/resqnet';

export function SupplyIntelligencePage() {
  const { state, supplyAnalysis, rankedLocations, restockSupply } = useResqnet();
  const [customAmounts, setCustomAmounts] = useState<Record<SupplyCategory, number>>({
    food: 250,
    water: 250,
    medical: 100,
    hygiene: 150,
  });

  const totalPrioritySum = rankedLocations.reduce((acc, l) => acc + l.priorityScore, 0);

  const chartData = supplyAnalysis.map((item) => ({
    name: item.name,
    Available: item.available,
    EstimatedNeed: item.estimatedNeed,
    Shortage: item.shortage,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-b border-[#374151] pb-5">
        <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
          <span className="font-semibold text-[#06B6D4]">SIMULATED DATA</span>
          <span aria-hidden="true">·</span>
          <span>Depot Stockpile & Shortage Intelligence</span>
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
          Supply Intelligence
        </h1>
        <p className="mt-0.5 text-sm text-[#9CA3AF]">
          Monitor relief kit inventory, identify deterministic shortages, and simulate depot restocks.
        </p>
      </div>

      {/* 4 Supply Category Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {supplyAnalysis.map((item) => {
          const itemMeta = state.inventory.find((i) => i.id === item.id);
          const hasShortage = item.shortage > 0;

          return (
            <article
              key={item.id}
              className="flex flex-col justify-between rounded-md border border-[#374151] bg-[#1F2937] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs text-[#9CA3AF]">{itemMeta?.depotLocation}</div>
                    <h2 className="mt-0.5 font-display text-base font-semibold text-white">
                      {item.name}
                    </h2>
                  </div>
                  <Package className="h-4 w-4 text-[#06B6D4] shrink-0" aria-hidden="true" />
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <span className="font-mono-tabular text-2xl font-bold text-white">
                    {item.available.toLocaleString()}
                  </span>
                  <span className="text-xs text-[#9CA3AF]">
                    Need: <span className="font-mono-tabular text-white">{item.estimatedNeed.toLocaleString()}</span>
                  </span>
                </div>

                <div className="mt-3 h-2 w-full overflow-hidden rounded bg-[#111827]">
                  <div
                    className={`h-full ${
                      item.coveragePercent < 50
                        ? 'bg-[#DC2626]'
                        : item.coveragePercent < 85
                        ? 'bg-[#F59E0B]'
                        : 'bg-[#16A34A]'
                    }`}
                    style={{ width: `${item.coveragePercent}%` }}
                  />
                </div>

                <div className="mt-2.5 flex items-center justify-between text-xs">
                  {hasShortage ? (
                    <span className="inline-flex items-center gap-1 font-medium text-[#FCA5A5]">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span className="font-mono-tabular">
                        Deficit: {item.shortage.toLocaleString()}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 font-medium text-[#86EFAC]">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sufficient</span>
                    </span>
                  )}
                  <span className="font-mono-tabular text-[#9CA3AF]">
                    In transit: {item.allocatedInTransit.toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="mt-4 border-t border-[#374151] pt-3">
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={10}
                    step={50}
                    aria-label={`Restock amount for ${item.name}`}
                    value={customAmounts[item.id]}
                    onChange={(e) =>
                      setCustomAmounts((prev) => ({
                        ...prev,
                        [item.id]: Math.max(1, Number(e.target.value) || 0),
                      }))
                    }
                    className="font-mono-tabular w-24 rounded border border-[#374151] bg-[#111827] px-2.5 py-1.5 text-xs text-white focus:border-[#2563EB] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => restockSupply(item.id, customAmounts[item.id])}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded bg-[#2563EB] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1D4ED8] transition-colors whitespace-nowrap"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Restock</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Recharts Comparison Chart */}
      <section className="rounded-md border border-[#374151] bg-[#1F2937] p-5">
        <div className="mb-4">
          <h2 className="font-display text-base font-semibold text-white">
            Available Stock vs. Estimated Demand
          </h2>
          <p className="text-xs text-[#9CA3AF]">
            SIMULATED DATA · Compares current depot units against active sector requirement
          </p>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid stroke="#374151" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#9CA3AF"
                tick={{ fill: '#D1D5DB', fontSize: 12 }}
                axisLine={{ stroke: '#374151' }}
              />
              <YAxis
                stroke="#9CA3AF"
                tick={{ fill: '#9CA3AF', fontSize: 12 }}
                axisLine={{ stroke: '#374151' }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#111827',
                  borderColor: '#374151',
                  color: '#FFFFFF',
                  borderRadius: '4px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', color: '#D1D5DB' }} />
              <Bar dataKey="Available" name="Available Stock" fill="#06B6D4" radius={[2, 2, 0, 0]} />
              <Bar dataKey="EstimatedNeed" name="Estimated Need" fill="#F59E0B" radius={[2, 2, 0, 0]} />
              <Bar dataKey="Shortage" name="Shortage" fill="#DC2626" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Deterministic Priority Allocation Matrix */}
      <section className="rounded-md border border-[#374151] bg-[#1F2937]">
        <div className="border-b border-[#374151] px-5 py-4">
          <h2 className="font-display text-base font-semibold text-white">
            Deterministic Sector Allocation Plan
          </h2>
          <p className="text-xs text-[#9CA3AF]">
            Proportional distribution weights calculated from sector priority index
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[#374151] bg-[#111827] text-xs font-medium text-[#9CA3AF]">
                <th className="px-5 py-3">Sector</th>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3 text-right">Priority Share</th>
                <th className="px-4 py-3 text-right">Rec. Food Kits</th>
                <th className="px-4 py-3 text-right">Rec. Water Packs</th>
                <th className="px-4 py-3 text-right">Rec. Medical Kits</th>
                <th className="px-5 py-3 text-right">Rec. Hygiene Kits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#374151]">
              {rankedLocations.map((loc) => {
                const share =
                  totalPrioritySum > 0 && loc.priorityScore > 0
                    ? loc.priorityScore / totalPrioritySum
                    : 0;
                const food = state.inventory.find((i) => i.id === 'food')?.available ?? 0;
                const water = state.inventory.find((i) => i.id === 'water')?.available ?? 0;
                const medical = state.inventory.find((i) => i.id === 'medical')?.available ?? 0;
                const hygiene = state.inventory.find((i) => i.id === 'hygiene')?.available ?? 0;

                return (
                  <tr key={loc.id} className="hover:bg-[#111827]/60">
                    <td className="px-5 py-3.5 font-medium text-white">{loc.name}</td>
                    <td className="px-4 py-3.5">
                      <SeverityIndicator level={loc.severity} />
                    </td>
                    <td className="font-mono-tabular px-4 py-3.5 text-right text-[#06B6D4]">
                      {Math.round(share * 100)}%
                    </td>
                    <td className="font-mono-tabular px-4 py-3.5 text-right text-white">
                      {Math.round(food * share).toLocaleString()}
                    </td>
                    <td className="font-mono-tabular px-4 py-3.5 text-right text-white">
                      {Math.round(water * share).toLocaleString()}
                    </td>
                    <td className="font-mono-tabular px-4 py-3.5 text-right text-white">
                      {Math.round(medical * share).toLocaleString()}
                    </td>
                    <td className="font-mono-tabular px-5 py-3.5 text-right text-white">
                      {Math.round(hygiene * share).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
