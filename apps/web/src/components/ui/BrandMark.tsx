import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

interface BrandMarkProps {
  href?: string;
  size?: 'sm' | 'md';
  subtitle?: string;
}

export function BrandMark({ href = '/', size = 'md', subtitle }: BrandMarkProps) {
  const circleSize = size === 'sm' ? 'w-9 h-9' : 'w-10 h-10';
  const content = (
    <div className="flex items-center gap-sm">
      <div
        className={`${circleSize} rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-primary shrink-0`}
      >
        <ShieldCheck className="w-5 h-5" aria-hidden="true" />
      </div>
      <div className="flex flex-col">
        <span className="font-headline text-headline-sm text-light-on-surface">
          PasalGuard
        </span>
        {subtitle ? (
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            {subtitle}
          </span>
        ) : null}
      </div>
    </div>
  );

  if (!href) return content;
  return (
    <Link
      href={href}
      className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-sm"
    >
      {content}
    </Link>
  );
}

