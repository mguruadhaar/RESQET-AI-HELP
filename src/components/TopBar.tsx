import { useEffect, useState } from 'react';
import { Bell, CheckCheck, Menu, ShieldCheck, User } from 'lucide-react';
import { useResqnet } from '../context/ResqnetContext';
import { NavPage } from '../types/resqnet';

interface TopBarProps {
  onOpenMobileMenu: () => void;
  onNavigate: (page: NavPage) => void;
}

export function TopBar({ onOpenMobileMenu, onNavigate }: TopBarProps) {
  const { state, metrics, markAllNotificationsRead } = useResqnet();
  const [now, setNow] = useState<Date>(() => new Date());
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = now.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  return (
    <header className="relative z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#374151] bg-[#111827] px-4 sm:px-6">
      {/* Left: Mobile toggle + RESQNET AI Logo & Name */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded border border-[#374151] bg-[#1F2937] p-2 text-[#D1D5DB] hover:text-white lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('command-center')}
          className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#2563EB]"
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="32" height="32" rx="6" fill="#2563EB" />
            <path
              d="M16 6L24 10V16.5C24 21.1 20.6 25.1 16 26.5C11.4 25.1 8 21.1 8 16.5V10L16 6Z"
              stroke="#FFFFFF"
              strokeWidth="1.75"
              fill="#0B1220"
            />
            <path d="M16 11.5V20.5M11.5 16H20.5" stroke="#06B6D4" strokeWidth="2" strokeLinecap="square" />
          </svg>
          <div className="whitespace-nowrap">
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold tracking-tight text-white">
                RESQNET AI
              </span>
              <span className="rounded border border-[#F59E0B] bg-[#F59E0B]/15 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[#FCD34D] xl:hidden">
                DEMO · SIMULATED
              </span>
            </div>
            <div className="hidden text-[11px] text-[#9CA3AF] sm:block">
              Emergency Relief Coordination · Hyderabad Hub
            </div>
          </div>
        </button>
      </div>

      {/* Center: Persistent Demonstration Mode Label */}
      <div
        className="hidden xl:flex items-center gap-2 rounded border border-[#F59E0B] bg-[#1F2937] px-3 py-1 text-[11px] font-semibold tracking-wide text-[#FCD34D] whitespace-nowrap"
        title="All emergency reports, routes, vehicles, and dispatches are simulated for demonstration only"
      >
        <span>DEMONSTRATION MODE — ALL DATA IS SIMULATED</span>
      </div>

      {/* Right: System Status, Date/Time, Notifications, User Profile */}
      <div className="flex items-center gap-3 sm:gap-5 shrink-0">
        {/* System status indicator (explicitly non-live simulation mode) */}
        <div
          className="hidden md:flex items-center gap-2 rounded border border-[#374151] bg-[#1F2937] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] whitespace-nowrap"
          title="Deterministic local simulation engine — not connected to live emergency feeds"
        >
          <ShieldCheck className="h-3.5 w-3.5 text-[#16A34A] shrink-0" aria-hidden="true" />
          <span>Local Simulation Active</span>
        </div>

        {/* Current date and time */}
        <div className="hidden sm:flex flex-col items-end whitespace-nowrap">
          <span className="font-mono-tabular text-xs font-semibold text-white">{formattedTime}</span>
          <span className="font-mono-tabular text-[11px] text-[#9CA3AF]">{formattedDate}</span>
        </div>

        {/* Notification icon */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            className="relative flex h-9 w-9 items-center justify-center rounded border border-[#374151] bg-[#1F2937] text-[#D1D5DB] hover:bg-[#374151] hover:text-white transition-colors"
            aria-label="Open notifications"
          >
            <Bell className="h-4 w-4" />
            {metrics.unreadNotificationsCount > 0 && (
              <span className="font-mono-tabular absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded bg-[#DC2626] px-1 text-[10px] font-semibold text-white">
                {metrics.unreadNotificationsCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-md border border-[#374151] bg-[#1F2937] p-3 text-white z-50">
              <div className="flex items-center justify-between border-b border-[#374151] pb-2">
                <span className="text-xs font-semibold text-white">Simulated Alerts</span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="flex items-center gap-1 text-xs text-[#06B6D4] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mark read</span>
                </button>
              </div>
              <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">
                {state.activities.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className={`rounded border p-2.5 text-xs ${
                      item.read
                        ? 'border-[#374151] bg-[#111827] text-[#9CA3AF]'
                        : 'border-[#2563EB] bg-[#111827] text-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{item.title}</span>
                      <span className="font-mono-tabular text-[10px] text-[#9CA3AF] shrink-0">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#9CA3AF]">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User profile area */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="flex items-center gap-2.5 rounded border border-[#374151] bg-[#1F2937] px-2.5 py-1.5 text-left hover:bg-[#374151] transition-colors whitespace-nowrap shrink-0"
            aria-label="User profile menu"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded bg-[#2563EB] text-white">
              <User className="h-3.5 w-3.5" aria-hidden="true" />
            </div>
            <div className="hidden md:block">
              <div className="text-xs font-medium text-white">Ops Coordinator</div>
              <div className="text-[11px] text-[#9CA3AF]">Hyderabad Demo Hub</div>
            </div>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-md border border-[#374151] bg-[#1F2937] p-3 text-xs text-[#D1D5DB] z-50">
              <div className="border-b border-[#374151] pb-2">
                <div className="font-semibold text-white">Operations Coordinator</div>
                <div className="text-[#9CA3AF]">Local Sandbox Profile · Hyderabad</div>
              </div>
              <div className="pt-2 space-y-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('command-center');
                    setProfileOpen(false);
                  }}
                  className="block w-full rounded px-2 py-1.5 text-left hover:bg-[#111827] hover:text-white"
                >
                  Command Center Overview
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('ai-agents');
                    setProfileOpen(false);
                  }}
                  className="block w-full rounded px-2 py-1.5 text-left hover:bg-[#111827] hover:text-white"
                >
                  Configure Agent Modules
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
