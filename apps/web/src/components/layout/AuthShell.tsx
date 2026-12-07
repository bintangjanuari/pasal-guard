import type { ReactNode } from 'react';
import { BrandMark } from '../ui/BrandMark';
import { NeuCard } from '../ui/NeuCard';

interface AuthShellProps {
  children: ReactNode;
  maxWidth?: 'md' | 'lg';
  hideBrand?: boolean;
}

export function AuthShell({
  children,
  maxWidth = 'md',
  hideBrand = false,
}: AuthShellProps) {
  const widthClass = maxWidth === 'lg' ? 'max-w-lg' : 'max-w-md';
  return (
    <div className="min-h-screen schematic-grid flex flex-col justify-center items-center p-lg">
      <main className={`w-full ${widthClass} flex flex-col gap-lg`}>
        {!hideBrand ? (
          <div className="self-center">
            <BrandMark href="/" />
          </div>
        ) : null}
        <NeuCard as="section" variant="raised" padding="xl" className="flex flex-col gap-lg">
          {children}
        </NeuCard>
      </main>
    </div>
  );
}

