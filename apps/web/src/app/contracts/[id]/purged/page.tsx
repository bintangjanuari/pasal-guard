'use client';

import { useParams } from 'next/navigation';
import { ShieldCheck } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';

export default function PurgedDocumentPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <AuthShell maxWidth="lg" hideBrand>
      <div className="flex flex-col items-center text-center gap-lg">
        <div className="w-16 h-16 rounded-full bg-light-surface neu-inset flex items-center justify-center text-light-primary">
          <ShieldCheck className="w-8 h-8" aria-hidden="true" />
        </div>

        <div className="flex flex-col gap-xs">
          <span className="font-mono text-mono-sm text-light-primary">
            ZERO-RETENTION VAULT · AUTO-DELETED
          </span>
          <h1 className="font-headline text-headline-md text-light-on-surface">
            Document Automatically Purged
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            This contract file has passed its retention window and was permanently
            erased from encrypted storage in accordance with your workspace privacy
            policy.
          </p>
        </div>

        <NeuCard variant="inset" padding="md" className="w-full flex flex-col gap-sm text-left">
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Document Reference
            </span>
            <span className="font-mono text-mono-sm text-light-on-surface">
              {String(id).slice(0, 12).toUpperCase()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              Storage Status
            </span>
            <span className="font-mono text-mono-sm text-success">
              OBJECT PURGED FROM STORAGE
            </span>
          </div>
        </NeuCard>

        <div className="flex flex-wrap items-center justify-center gap-md w-full">
          <NeuButton href="/dashboard" variant="primary" size="lg">
            Return to Dashboard
          </NeuButton>
          <NeuButton href="/settings" variant="secondary" size="lg">
            Retention Settings
          </NeuButton>
        </div>
      </div>
    </AuthShell>
  );
}

