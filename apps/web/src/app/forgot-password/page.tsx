'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronLeft, KeyRound } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { NeuInput } from '@/components/ui/NeuInput';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
  };

  return (
    <AuthShell maxWidth="md">
      <div className="w-12 h-12 rounded-full bg-light-surface neu-inset flex items-center justify-center text-light-primary self-center">
        <KeyRound className="w-6 h-6" aria-hidden="true" />
      </div>

      <div className="flex flex-col gap-xs text-center">
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Reset Your Password
        </h1>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Enter the email registered with your account and we will dispatch a
          time-limited reset link.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <NeuInput
          label="Work Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="raka@studiokarsa.co.id"
        />
        <NeuButton type="submit" size="lg">
          Send Reset Link
        </NeuButton>
      </form>

      {sent ? (
        <NeuCard
          variant="inset"
          padding="md"
          className="border border-success flex flex-col gap-xs text-center"
        >
          <span className="font-label text-label-md text-success">
            Reset Request Recorded
          </span>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Email reset delivery is not yet connected on the API; preview the reset
            screen below.
          </p>
          <Link
            href="/reset-password"
            className="font-label text-label-sm text-light-primary hover:underline pt-xs"
          >
            Open Reset Password Screen
          </Link>
        </NeuCard>
      ) : null}

      <div className="flex items-center justify-center pt-xs">
        <Link
          href="/login"
          className="font-label text-label-md text-light-on-surface-variant hover:text-light-primary inline-flex items-center gap-xs"
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </AuthShell>
  );
}

