import type { InputHTMLAttributes, ReactNode } from 'react';

interface NeuInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  rightLabel?: ReactNode;
  leftIcon?: ReactNode;
  rightAdornment?: ReactNode;
}

export function NeuInput({
  label,
  hint,
  rightLabel,
  leftIcon,
  rightAdornment,
  className = '',
  ...props
}: NeuInputProps) {
  const padLeft = leftIcon ? 'pl-11' : 'px-md';
  const padRight = rightAdornment ? 'pr-12' : 'pr-md';

  return (
    <label className="flex flex-col gap-xs">
      <div className="flex items-center justify-between">
        <span className="font-label text-label-md text-light-on-surface">
          {label}
        </span>
        {rightLabel}
      </div>
      <div className="relative flex items-center">
        {leftIcon ? (
          <span
            aria-hidden="true"
            className="absolute left-4 text-light-on-surface-variant pointer-events-none"
          >
            {leftIcon}
          </span>
        ) : null}
        <input
          className={`w-full bg-light-surface text-light-on-surface placeholder:text-light-on-surface-variant rounded-sm border-0 py-md ${padLeft} ${padRight} neu-inset focus:ring-2 focus:ring-accent focus:outline-none ${className}`}
          {...props}
        />
        {rightAdornment ? (
          <div className="absolute right-3 flex items-center">{rightAdornment}</div>
        ) : null}
      </div>
      {hint ? (
        <span className="font-body text-body-sm text-light-on-surface-variant">
          {hint}
        </span>
      ) : null}
    </label>
  );
}

