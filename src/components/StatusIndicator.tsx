import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  PauseCircle,
  Truck,
  Wrench,
  XCircle,
} from 'lucide-react';
import { AgentMode, MissionStatus, SeverityLevel, VehicleStatus } from '../types/resqnet';

export function SeverityIndicator({ level }: { level: SeverityLevel }) {
  const config: Record<
    SeverityLevel,
    { bg: string; border: string; text: string; Icon: typeof AlertOctagon }
  > = {
    Critical: {
      bg: 'bg-[#DC2626]/15',
      border: 'border-[#DC2626]',
      text: 'text-[#FCA5A5]',
      Icon: AlertOctagon,
    },
    High: {
      bg: 'bg-[#F59E0B]/15',
      border: 'border-[#F59E0B]',
      text: 'text-[#FCD34D]',
      Icon: AlertTriangle,
    },
    Moderate: {
      bg: 'bg-[#2563EB]/15',
      border: 'border-[#2563EB]',
      text: 'text-[#93C5FD]',
      Icon: Info,
    },
    Low: {
      bg: 'bg-[#06B6D4]/15',
      border: 'border-[#06B6D4]',
      text: 'text-[#67E8F9]',
      Icon: Info,
    },
    Resolved: {
      bg: 'bg-[#16A34A]/15',
      border: 'border-[#16A34A]',
      text: 'text-[#86EFAC]',
      Icon: CheckCircle2,
    },
  };

  const { bg, border, text, Icon } = config[level];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium border whitespace-nowrap shrink-0 ${bg} ${border} ${text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{level}</span>
    </span>
  );
}

export function VehicleStatusIndicator({ status }: { status: VehicleStatus }) {
  const config: Record<
    VehicleStatus,
    { bg: string; border: string; text: string; Icon: typeof Truck }
  > = {
    Available: {
      bg: 'bg-[#16A34A]/15',
      border: 'border-[#16A34A]',
      text: 'text-[#86EFAC]',
      Icon: CheckCircle2,
    },
    Deployed: {
      bg: 'bg-[#2563EB]/15',
      border: 'border-[#2563EB]',
      text: 'text-[#93C5FD]',
      Icon: Truck,
    },
    Maintenance: {
      bg: 'bg-[#F59E0B]/15',
      border: 'border-[#F59E0B]',
      text: 'text-[#FCD34D]',
      Icon: Wrench,
    },
  };
  const { bg, border, text, Icon } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium border whitespace-nowrap shrink-0 ${bg} ${border} ${text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function MissionStatusIndicator({ status }: { status: MissionStatus }) {
  const config: Record<
    MissionStatus,
    { bg: string; border: string; text: string; Icon: typeof Truck }
  > = {
    Preparing: {
      bg: 'bg-[#F59E0B]/15',
      border: 'border-[#F59E0B]',
      text: 'text-[#FCD34D]',
      Icon: Clock,
    },
    'En Route': {
      bg: 'bg-[#06B6D4]/15',
      border: 'border-[#06B6D4]',
      text: 'text-[#67E8F9]',
      Icon: Truck,
    },
    Delivered: {
      bg: 'bg-[#16A34A]/15',
      border: 'border-[#16A34A]',
      text: 'text-[#86EFAC]',
      Icon: CheckCircle2,
    },
    Cancelled: {
      bg: 'bg-[#DC2626]/15',
      border: 'border-[#DC2626]',
      text: 'text-[#FCA5A5]',
      Icon: XCircle,
    },
  };
  const { bg, border, text, Icon } = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium border whitespace-nowrap shrink-0 ${bg} ${border} ${text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}

export function AgentModeIndicator({ mode }: { mode: AgentMode }) {
  const config: Record<
    AgentMode,
    { bg: string; border: string; text: string; Icon: typeof CheckCircle2 }
  > = {
    'Rule-Based Active': {
      bg: 'bg-[#16A34A]/15',
      border: 'border-[#16A34A]',
      text: 'text-[#86EFAC]',
      Icon: CheckCircle2,
    },
    Standby: {
      bg: 'bg-[#F59E0B]/15',
      border: 'border-[#F59E0B]',
      text: 'text-[#FCD34D]',
      Icon: PauseCircle,
    },
    Planned: {
      bg: 'bg-[#2563EB]/15',
      border: 'border-[#2563EB]',
      text: 'text-[#93C5FD]',
      Icon: Clock,
    },
  };
  const { bg, border, text, Icon } = config[mode];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-xs font-medium border whitespace-nowrap shrink-0 ${bg} ${border} ${text}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{mode}</span>
    </span>
  );
}
