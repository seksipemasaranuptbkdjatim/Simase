import { AlertCircle, CalendarClock, CheckCircle2, Clock, FileWarning, ShieldCheck, ShieldOff } from 'lucide-react';
import { AsesorStatus } from '../types/portal';

export function StatusBadge({ status }: { status: AsesorStatus }) {
  const config: Record<
    AsesorStatus,
    { classes: string; icon: typeof Clock }
  > = {
    'Belum lengkap': {
      classes:
        'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
      icon: FileWarning,
    },
    'Menunggu verifikasi': {
      classes:
        'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-700/70',
      icon: Clock,
    },
    Wawancara: {
      classes:
        'bg-blue-50 text-[#2563EB] border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-700/70',
      icon: CalendarClock,
    },
    Disetujui: {
      classes:
        'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/70',
      icon: CheckCircle2,
    },
    Ditolak: {
      classes:
        'bg-red-50 text-red-700 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-700/70',
      icon: AlertCircle,
    },
  };

  const current = config[status] || config['Belum lengkap'];
  const Icon = current.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-[50px] border px-3 py-1 text-xs font-semibold whitespace-nowrap ${current.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{status}</span>
    </span>
  );
}

export function CertificateBadge({ active }: { active: boolean }) {
  return active ? (
    <span className="inline-flex items-center gap-1.5 rounded-[50px] border border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700/70 dark:bg-emerald-950/60 dark:text-emerald-300 px-3 py-1 text-xs font-semibold whitespace-nowrap">
      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
      <span>Aktif</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-[50px] border border-red-300 bg-red-50 text-red-700 dark:border-red-700/70 dark:bg-red-950/60 dark:text-red-300 px-3 py-1 text-xs font-semibold whitespace-nowrap">
      <ShieldOff className="w-3.5 h-3.5 shrink-0" />
      <span>Kedaluwarsa</span>
    </span>
  );
}
