'use client';

import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthShell } from '@/components/layout/AuthShell';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { NeuInput } from '@/components/ui/NeuInput';
import { StatusBadge } from '@/components/ui/StatusBadge';

export default function InviteAcceptPage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push('/login');
  };

  return (
    <AuthShell maxWidth="lg">
      <div className="flex items-center justify-between">
        <span className="font-mono text-mono-sm text-light-primary">
          TEAM INVITATION · #{String(token).slice(0, 8)}
        </span>
        <StatusBadge label="ROLE: ADMIN" tone="danger" mono />
      </div>

      <div className="flex flex-col gap-xs">
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Join Workspace
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Collaborate on contract reviews, clause redlining, and version diffs in your
          team workspace.
        </p>
      </div>

      <NeuCard variant="inset" padding="md" className="flex flex-col gap-sm">
        <div className="flex items-center justify-between">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Assigned Role
          </span>
          <span className="font-mono text-mono-sm text-light-primary">
            ADMIN (Upload, Review &amp; Export)
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            Access
          </span>
          <span className="font-mono text-mono-sm text-success">
            Shared Workspace Credits
          </span>
        </div>
      </NeuCard>

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <NeuInput
          label="Your Full Name"
          type="text"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Bagas Kurniawan"
        />
        <NeuInput
          label="Set Account Password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
        />

        <div className="flex flex-col sm:flex-row gap-md pt-sm">
          <NeuButton type="submit" size="lg" className="flex-1">
            Accept &amp; Join Workspace
          </NeuButton>
          <NeuButton href="/" variant="secondary" size="lg">
            Decline
          </NeuButton>
        </div>
      </form>
    </AuthShell>
  );
}

