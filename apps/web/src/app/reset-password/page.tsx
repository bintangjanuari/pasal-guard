'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthShell } from '@/components/layout/AuthShell';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { NeuInput } from '@/components/ui/NeuInput';

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    router.push('/login');
  };

  return (
    <AuthShell maxWidth="md">
      <div className="flex flex-col gap-xs text-center">
        <span className="font-mono text-mono-sm text-light-primary">
          TOKEN VERIFIED · EXPIRES IN 14:20
        </span>
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Create New Password
        </h1>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Choose a strong password for your PasalGuard workspace account.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <NeuInput
          label="New Password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
        />

        <NeuInput
          label="Confirm New Password"
          type="password"
          required
          minLength={8}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          placeholder="Re-enter new password"
        />

        <NeuCard variant="inset" padding="md" className="flex flex-col gap-xs">
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            PASSWORD REQUIREMENTS
          </span>
          <div className="flex items-center gap-xs font-body text-body-sm text-light-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
            <span>At least 8 characters with 1 uppercase &amp; 1 number</span>
          </div>
        </NeuCard>

        {error ? (
          <p className="font-body text-body-sm text-light-primary">{error}</p>
        ) : null}

        <NeuButton type="submit" size="lg">
          Update Password &amp; Sign In
        </NeuButton>
      </form>
    </AuthShell>
  );
}

