import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useResqnet } from '../context/ResqnetContext';

const SIMULATED_DISPATCH_TREND = [
  { window: '06:00', unitsDelivered: 220, incidentReports: 1 },
  { window: '07:00', unitsDelivered: 480, incidentReports: 2 },
  { window: '08:00', unitsDelivered: 840, incidentReports: 3 },
  { window: '09:00', unitsDelivered: 1410, incidentReports: 3 },
  { window: '10:00', unitsDelivered: 1610, incidentReports: 3 },
];

export function AnalyticsPage() {
  const { state, metrics, rankedLocations, supplyAnalysis } = useResqnet();

  const severityChartData = rankedLocations.map((loc) => ({
    sector: loc.name,
    AffectedPeople: loc.affectedPeople,
    PriorityScore: loc.priorityScore,
    severity: loc.severity,
  }));

  const supplyChartData = supplyAnalysis.map((s) => ({
    category: s.name,
    Available: s.available,
    Need: s.estimatedNeed,
  }));

  const fleetStatusData = [
    {
      name: 'Available',
      value: state.vehicles.filter((v) => v.status === 'Available').length,
      color: '#16A34A',
    },
    {
      name: 'Deployed',
      value: state.vehicles.filter((v) => v.status === 'Deployed').length,
      color: '#2563EB',
    },
    {
      name: 'Maintenance',
      value: state.vehicles.filter((v) => v.status === 'Maintenance').length,
      color: '#F59E0B',
    },
  ].filter((d) => d.value > 0);

  const handleExportSummary = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      notice: 'SIMULATED DATA EXPORT FROM RESQNET AI',
      summaryMetrics: metrics,
      locations: state.locations,
      inventory: state.inventory,
      vehicles: state.vehicles,
      missions: state.missions,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'resqnet-ai-simulated-report.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#374151] pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#9CA3AF]">
            <span className="font-semibold text-[#06B6D4]">SIMULATED DATA</span>
            <span aria-hidden="true">·</span>
            <span>Operational Metrics & Relief Coverage Charts</span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-white">
            Analytics
          </h1>
          <p className="mt-0.5 text-sm text-[#9CA3AF]">
            Visualize affected population distribution, supply coverage, and simulated convoy trends.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportSummary}
          className="flex items-center gap-2 rounded border border-[#374151] bg-[#1F2937] px-4 py-2 text-sm font-medium text-white hover:bg-[#374151] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Download className="h-4 w-4 text-[#06B6D4]" aria-hidden="true" />
          <span>Export Simulated Report</span>
        </button>
      </div>

      {/* 2x2 Recharts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Chart 1: Affected Population by Sector */}
        <section className="rounded-md border border-[#374151] bg-[#1F2937] p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Affected Population by Hyderabad Sector
          </h2>
          <p className="mb-4 text-xs text-[#9CA3AF]">
            SIMULATED DATA · Colored by sector severity level
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityChartData} margin={{ top: 10, right: 15, left: 0, bottom: 5 }}>
                <CartesianGrid stroke="#374151" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="sector"
                  stroke="#9CA3AF"
                  tick={{ fill: '#D1D5DB', fontSize: 12 }}
                />
                <YAxis stroke="#9CA3AF" tick={{ fill: '#9CA3AF', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: '#374151',
                    color: '#FFFFFF',
                    borderRadius: '4px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="AffectedPeople" name="Affected People" radius={[2, 2, 0, 0]}>
                  {severityChartData.map((entry, idx) => {
                    const fill =
                      entry.severity === 'Critical'
                        ? '#DC2626'
                        : entry.severity === 'High'
                        ? '#F59E0B'
                        : entry.severity === 'Resolved'
                        ? '#16A34A'
                        : '#2563EB';
                    return <Cell key={`cell-${idx}`} fill={fill} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 2: Supply Stock vs Need */}
        <section className="rounded-md border border-[#374151] bg-[#1F2937] p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Relief Supply Stock vs. Estimated Demand
          </h2>
          <p className="mb-4 text-xs text-[#9CA3AF]">
            SIMULATED DATA · Live inventory comparison across categories
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={supplyChartData} margin={{ top: 10, right: 15, left: 0, bottom: 5 }}>
                <CartesianGrid stroke="#374151" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="category"
                  stroke="#9CA3AF"
                  tick={{ fill: '#D1D5DB', fontSize: 12 }}
                />
                <YAxis stroke="#9CA3AF" tick={{ fill: '#9CA3AF', fontSize: 12 }} />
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
                <Bar dataKey="Need" name="Estimated Need" fill="#2563EB" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 3: Simulated Dispatch Volume Trend */}
        <section className="rounded-md border border-[#374151] bg-[#1F2937] p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Simulated Relief Units Dispatched (Morning Window)
          </h2>
          <p className="mb-4 text-xs text-[#9CA3AF]">
            SIMULATED DATA · Cumulative kit allocation progression
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={SIMULATED_DISPATCH_TREND}
                margin={{ top: 10, right: 15, left: 0, bottom: 5 }}
              >
                <CartesianGrid stroke="#374151" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="window"
                  stroke="#9CA3AF"
                  tick={{ fill: '#D1D5DB', fontSize: 12 }}
                />
                <YAxis stroke="#9CA3AF" tick={{ fill: '#9CA3AF', fontSize: 12 }} />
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
                <Line
                  type="monotone"
                  dataKey="unitsDelivered"
                  name="Cumulative Units Dispatched"
                  stroke="#06B6D4"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#06B6D4', stroke: '#0B1220', strokeWidth: 1.5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Chart 4: Fleet Status Distribution */}
        <section className="rounded-md border border-[#374151] bg-[#1F2937] p-5">
          <h2 className="font-display text-base font-semibold text-white">
            Fleet Operational Readiness Breakdown
          </h2>
          <p className="mb-4 text-xs text-[#9CA3AF]">
            SIMULATED DATA · Current allocation across {state.vehicles.length} relief vehicles
          </p>
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={fleetStatusData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {fleetStatusData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="#1F2937" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#111827',
                      borderColor: '#374151',
                      color: '#FFFFFF',
                      borderRadius: '4px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3">
              {fleetStatusData.map((item) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between rounded border border-[#374151] bg-[#111827] px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-block h-3 w-3 rounded-sm"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="font-medium text-white">{item.name}</span>
                  </div>
                  <span className="font-mono-tabular font-semibold text-white">
                    {item.value} vehicle(s)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
