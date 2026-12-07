import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'subtle' | 'icon';

interface NeuButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: ButtonVariant;
  href?: string;
  size?: 'sm' | 'md' | 'lg';
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-light-primary text-light-on-primary neu-primary hover:opacity-90',
  secondary:
    'bg-light-surface text-light-on-surface neu-raised-sm hover:text-light-primary',
  subtle:
    'bg-light-surface text-light-primary neu-raised-sm hover:opacity-80',
  icon: 'bg-light-surface text-light-on-surface neu-raised-sm rounded-full w-10 h-10 p-0 hover:text-light-primary',
};

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'px-md py-sm text-label-md',
  md: 'px-lg py-sm text-label-md',
  lg: 'px-xl py-md text-label-lg',
};

export function NeuButton({
  children,
  variant = 'primary',
  href,
  size = 'md',
  className = '',
  type = 'button',
  ...rest
}: NeuButtonProps) {
  const base = `cursor-pointer inline-flex items-center justify-center gap-sm font-label transition-all duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:opacity-50 disabled:cursor-not-allowed`;
  const shape = variant === 'icon' ? 'rounded-full' : 'rounded';
  const sizing = variant === 'icon' ? '' : SIZE_CLASSES[size];
  const fullClass = `${base} ${shape} ${sizing} ${VARIANT_CLASSES[variant]} ${className}`;

  if (href) {
    return (
      <Link href={href} className={fullClass}>
        {children}
      </Link>
    );
  }

  return (
    <button type={type} className={fullClass} {...rest}>
      {children}
    </button>
  );
}

