import type { RiskLevel } from '@/lib/types';

type BadgeTone = 'danger' | 'warning' | 'success' | 'neutral' | 'solid-danger';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
  mono?: boolean;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  danger: 'bg-light-primary-container text-light-on-primary-container',
  'solid-danger': 'bg-light-primary text-light-on-primary',
  warning: 'bg-warning text-on-warning',
  success: 'bg-success text-on-success',
  neutral: 'bg-light-surface-container text-light-on-surface-variant',
};

export function riskTone(level: RiskLevel): BadgeTone {
  if (level === 'HIGH') return 'danger';
  if (level === 'MEDIUM') return 'warning';
  return 'success';
}

export function riskLabel(level: RiskLevel): string {
  if (level === 'HIGH') return 'High Risk';
  if (level === 'MEDIUM') return 'Caution';
  return 'Safe Clause';
}

export function StatusBadge({
  label,
  tone = 'neutral',
  dot = false,
  mono = false,
}: StatusBadgeProps) {
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 shrink-0 ${
        mono ? 'font-mono text-mono-sm' : 'font-label text-label-sm'
      } ${TONE_CLASSES[tone]}`}
    >
      {dot ? (
        <span
          className={`w-2 h-2 rounded-full ${
            tone === 'danger' ? 'bg-error' : 'bg-current'
          }`}
          aria-hidden="true"
        />
      ) : null}
      <span>{label}</span>
    </span>
  );
}

