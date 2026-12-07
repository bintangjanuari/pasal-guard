'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Eye, EyeOff, Lock } from 'lucide-react';
import { AuthShell } from '@/components/layout/AuthShell';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuInput } from '@/components/ui/NeuInput';
import { api, ApiError } from '@/lib/api';
import { setAuthToken } from '@/lib/session';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.login({ email, password });
      setAuthToken(res.accessToken);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell maxWidth="md">
      <div className="flex flex-col gap-xs text-center">
        <h1 className="font-headline text-headline-md text-light-on-surface">
          Welcome Back
        </h1>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Sign in to access your encrypted contract workspace.
        </p>
      </div>

      <div className="flex flex-col gap-sm">
        <NeuButton
          variant="secondary"
          onClick={() =>
            setError(
              'Google OAuth requires NEXT_PUBLIC_GOOGLE_CLIENT_ID in apps/web/.env and GOOGLE_CLIENT_ID in apps/api/.env.',
            )
          }
        >
          <span>Continue with Google</span>
        </NeuButton>
        <NeuButton
          variant="secondary"
          onClick={() => setError('Enterprise SSO is available on Agency plans.')}
        >
          <Lock className="w-4 h-4" aria-hidden="true" />
          <span>Sign in with Enterprise SSO</span>
        </NeuButton>
      </div>

      <div className="flex items-center gap-md">
        <div className="flex-1 h-px bg-light-outline-variant" />
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          OR EMAIL
        </span>
        <div className="flex-1 h-px bg-light-outline-variant" />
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

        <NeuInput
          label="Password"
          type={showPwd ? 'text' : 'password'}
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your password"
          rightLabel={
            <Link
              href="/forgot-password"
              className="font-label text-label-sm text-light-primary hover:underline"
            >
              Forgot password?
            </Link>
          }
          rightAdornment={
            <button
              type="button"
              onClick={() => setShowPwd((v) => !v)}
              aria-label="Show password"
              className="cursor-pointer text-light-on-surface-variant hover:text-light-primary"
            >
              {showPwd ? (
                <EyeOff className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Eye className="w-5 h-5" aria-hidden="true" />
              )}
            </button>
          }
        />

        {error ? (
          <p className="font-body text-body-sm text-light-primary">{error}</p>
        ) : null}

        <NeuButton type="submit" size="lg" disabled={loading} className="mt-sm">
          {loading ? 'Signing In...' : 'Sign In to Workspace'}
        </NeuButton>
      </form>

      <p className="text-center font-body text-body-sm text-light-on-surface-variant">
        New to PasalGuard?{' '}
        <Link
          href="/register"
          className="font-label text-label-md text-light-primary hover:underline"
        >
          Create a free workspace
        </Link>
      </p>
    </AuthShell>
  );
}

