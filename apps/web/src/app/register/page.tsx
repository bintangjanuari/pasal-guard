'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthShell } from '@/components/layout/AuthShell';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuInput } from '@/components/ui/NeuInput';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { api, ApiError } from '@/lib/api';
import { setAuthToken, setSavedWorkspaceId } from '@/lib/session';

const PROFILES = [
  { key: 'freelancer', title: 'Freelancer', subtitle: 'Solo' },
  { key: 'agency', title: 'Agency', subtitle: 'Studio / IT' },
  { key: 'sme', title: 'SME', subtitle: 'Procurement' },
] as const;

export default function RegisterPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<'freelancer' | 'agency' | 'sme'>('agency');
  const [fullName, setFullName] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.register({ email, password, fullName });
      setAuthToken(res.accessToken);
      setSavedWorkspaceId(res.workspace.id);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to register');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell maxWidth="lg">
      <div className="flex flex-col gap-xs text-center items-center">
        <StatusBadge label="+3 FREE STARTER CREDITS" tone="danger" mono />
        <h1 className="font-headline text-headline-md text-light-on-surface mt-xs">
          Set Up Your Workspace
        </h1>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Select your profile type so AI risk weights match your contract position.
        </p>
      </div>

      <div className="flex flex-col gap-xs">
        <span className="font-label text-label-md text-light-on-surface">
          Profile Type
        </span>
        <div className="grid grid-cols-3 gap-sm">
          {PROFILES.map((item) => {
            const active = profile === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setProfile(item.key)}
                className={`cursor-pointer rounded-sm p-md bg-light-surface flex flex-col items-center gap-xs text-center ${
                  active
                    ? 'neu-inset border-2 border-accent'
                    : 'neu-raised-sm hover:opacity-90'
                }`}
              >
                <span
                  className={`font-label text-label-md ${
                    active ? 'text-light-primary' : 'text-light-on-surface'
                  }`}
                >
                  {item.title}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {item.subtitle}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <NeuInput
            label="Full Name"
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Raka Pratama"
          />
          <NeuInput
            label="Workspace Name"
            type="text"
            value={workspaceName}
            onChange={(e) => setWorkspaceName(e.target.value)}
            placeholder="Studio Karsa Digital"
          />
        </div>

        <NeuInput
          label="Work Email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="raka@studiokarsa.co.id"
        />

        <NeuInput
          label="Password"
          type="password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
        />

        {error ? (
          <p className="font-body text-body-sm text-light-primary">{error}</p>
        ) : null}

        <NeuButton type="submit" size="lg" disabled={loading} className="mt-sm">
          {loading ? 'Creating Workspace...' : 'Create Workspace & Claim 3 Free Credits'}
        </NeuButton>
      </form>

      <p className="text-center font-body text-body-sm text-light-on-surface-variant">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-label text-label-md text-light-primary hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

