import { useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  LayoutDashboard,
  MapPin,
  Package,
  RotateCcw,
  ShieldAlert,
  Truck,
  X,
} from 'lucide-react';
import { useResqnet } from '../context/ResqnetContext';
import { NavPage } from '../types/resqnet';

interface SidebarProps {
  activePage: NavPage;
  onSelectPage: (page: NavPage) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{ id: NavPage; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'command-center', label: 'Command Center', icon: LayoutDashboard },
  { id: 'disaster-map', label: 'Disaster Map', icon: MapPin },
  { id: 'ai-agents', label: 'AI Agent Network', icon: Bot },
  { id: 'supply-intelligence', label: 'Supply Intelligence', icon: Package },
  { id: 'fleet-operations', label: 'Fleet Operations', icon: Truck },
  { id: 'mission-control', label: 'Mission Control', icon: Activity },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

export function Sidebar({ activePage, onSelectPage, mobileOpen, onCloseMobile }: SidebarProps) {
  const { metrics, resetDemoData } = useResqnet();
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full w-64 flex-col border-r border-[#374151] bg-[#111827] text-white">
      <div className="flex items-center justify-between border-b border-[#374151] px-5 py-4 lg:hidden">
        <span className="font-display text-sm font-bold tracking-tight text-white">Navigation</span>
        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded p-1.5 text-[#9CA3AF] hover:bg-[#1F2937] hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="border-b border-[#374151] px-5 py-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#06B6D4]">
          <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>DEMONSTRATION MODE</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
          All data is simulated. Fictional Hyderabad emergency sandbox stored locally in browser.
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Primary Sidebar Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectPage(item.id);
                onCloseMobile();
              }}
              className={`flex w-full items-center justify-between rounded px-3 py-2.5 text-left text-sm font-medium transition-colors duration-150 whitespace-nowrap ${
                isActive
                  ? 'bg-[#2563EB] text-white'
                  : 'text-[#D1D5DB] hover:bg-[#1F2937] hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${isActive ? 'text-white' : 'text-[#9CA3AF]'}`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </span>
              {item.id === 'mission-control' && metrics.activeMissionsCount > 0 && (
                <span
                  className={`font-mono-tabular rounded px-1.5 py-0.5 text-xs ${
                    isActive ? 'bg-[#111827] text-white' : 'bg-[#1F2937] text-[#06B6D4]'
                  }`}
                >
                  {metrics.activeMissionsCount}
                </span>
              )}
              {item.id === 'command-center' && metrics.activeEmergenciesCount > 0 && (
                <span
                  className={`font-mono-tabular rounded px-1.5 py-0.5 text-xs ${
                    isActive ? 'bg-[#111827] text-white' : 'bg-[#1F2937] text-[#FCA5A5]'
                  }`}
                >
                  {metrics.activeEmergenciesCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#374151] p-4 space-y-3">
        <div className="rounded border border-[#374151] bg-[#1F2937] p-3">
          <div className="text-xs font-medium text-white">RESQNET AI</div>
          <p className="mt-1 text-xs leading-relaxed text-[#9CA3AF]">
            When disaster strikes, intelligence delivers hope.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmResetOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded border border-[#374151] bg-[#1F2937] px-3 py-2 text-xs font-medium text-[#D1D5DB] hover:bg-[#374151] hover:text-white transition-colors duration-150 whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Reset Demo</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">{sidebarContent}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 h-full w-64">{sidebarContent}</aside>
        </div>
      )}

      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-demo-modal-title"
        >
          <div className="w-full max-w-md rounded-md border border-[#374151] bg-[#1F2937] p-6 text-white">
            <h2 id="reset-demo-modal-title" className="font-display text-base font-semibold">
              Reset Demo Scenario?
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#D1D5DB]">
              This will restore the original fictional Hyderabad scenario (Mehdipatnam, Tolichowki,
              and Nampally), reset depot inventory and the four relief vehicles, and clear all
              simulated dispatches and orchestration logs.
            </p>
            <div className="mt-5 flex items-center justify-end gap-3">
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
                  resetDemoData();
                  setConfirmResetOpen(false);
                  onCloseMobile();
                }}
                className="rounded bg-[#DC2626] px-4 py-2 text-xs font-semibold text-white hover:bg-[#B91C1C]"
              >
                Confirm Reset Demo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
