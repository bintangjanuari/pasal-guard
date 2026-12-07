import type { ReactNode } from 'react';

type CardVariant = 'raised' | 'raised-sm' | 'inset';
type CardPadding = 'md' | 'lg' | 'xl';

interface NeuCardProps {
  children: ReactNode;
  variant?: CardVariant;
  padding?: CardPadding;
  highlighted?: boolean;
  className?: string;
  as?: 'div' | 'article' | 'section' | 'aside';
}

const SHADOW_CLASS: Record<CardVariant, string> = {
  raised: 'neu-raised',
  'raised-sm': 'neu-raised-sm',
  inset: 'neu-inset',
};

const PAD_CLASS: Record<CardPadding, string> = {
  md: 'p-md',
  lg: 'p-lg',
  xl: 'p-xl',
};

export function NeuCard({
  children,
  variant = 'raised',
  padding = 'lg',
  highlighted = false,
  className = '',
  as: Tag = 'div',
}: NeuCardProps) {
  const radius = variant === 'inset' ? 'rounded-sm' : 'rounded';
  const border = highlighted ? 'border-2 border-accent' : '';
  return (
    <Tag
      className={`bg-light-surface ${radius} ${PAD_CLASS[padding]} ${SHADOW_CLASS[variant]} ${border} ${className}`}
    >
      {children}
    </Tag>
  );
}

