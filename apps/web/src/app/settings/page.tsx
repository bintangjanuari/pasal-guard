'use client';

import { useState } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { NeuInput } from '@/components/ui/NeuInput';
import { api, ApiError } from '@/lib/api';
import { getInitials } from '@/lib/session';
import { useWorkspaceSession } from '@/lib/use-workspace';

export default function SettingsPage() {
  const { user, workspace, userInitials, logout } = useWorkspaceSession();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'MEMBER'>('MEMBER');
  const [autoDelete, setAutoDelete] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!workspace) return;
    setStatusMsg(null);
    try {
      await api.addMember(workspace.id, { email: inviteEmail, role: inviteRole });
      setStatusMsg(`Added ${inviteEmail} as ${inviteRole}.`);
      setInviteEmail('');
    } catch (err) {
      setStatusMsg(err instanceof ApiError ? err.message : 'Unable to add member');
    }
  };

  return (
    <>
      <AppHeader
        credits={workspace?.creditBalance ?? 0}
        userName={user?.fullName ?? 'Workspace'}
        userInitials={userInitials}
        onLogout={logout}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-lg py-xl flex flex-col gap-xl">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Workspace &amp; Security Settings
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Manage your workspace profile, add team members, and configure storage
            retention preferences.
          </p>
        </div>

        <NeuCard as="section" variant="raised" padding="xl" className="flex flex-col gap-lg">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Workspace Profile
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-md">
            <NeuInput
              label="Workspace Name"
              type="text"
              readOnly
              value={workspace?.name ?? ''}
            />
            <NeuInput
              label="Plan Tier"
              type="text"
              readOnly
              value={workspace?.planTier ?? 'FREE'}
            />
          </div>
        </NeuCard>

        <NeuCard as="section" variant="raised" padding="xl" className="flex flex-col gap-lg">
          <div className="flex flex-col gap-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Team Members
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Add registered users to collaborate on contract reviews in this workspace.
            </p>
          </div>

          <form onSubmit={handleInvite} className="grid grid-cols-1 md:grid-cols-12 gap-md items-end">
            <div className="md:col-span-6">
              <NeuInput
                label="Member Email"
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@agency.co.id"
              />
            </div>
            <label className="md:col-span-3 flex flex-col gap-xs">
              <span className="font-label text-label-md text-light-on-surface">Role</span>
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'ADMIN' | 'MEMBER')}
                className="bg-light-surface text-light-on-surface rounded-sm border-0 px-md py-md neu-inset focus:ring-2 focus:ring-accent focus:outline-none"
              >
                <option value="MEMBER">MEMBER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </label>
            <div className="md:col-span-3">
              <NeuButton type="submit" variant="primary" size="lg" className="w-full">
                Add Member
              </NeuButton>
            </div>
          </form>

          {statusMsg ? (
            <p className="font-body text-body-sm text-light-primary">{statusMsg}</p>
          ) : null}

          {user ? (
            <div className="divide-y divide-light-outline-variant">
              <div className="py-md flex items-center justify-between gap-md">
                <div className="flex items-center gap-md">
                  <div className="w-9 h-9 rounded-full bg-light-surface neu-inset flex items-center justify-center font-label text-label-sm text-light-primary">
                    {getInitials(user.fullName)}
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-light-on-surface">
                      {user.fullName}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {user.email}
                    </span>
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-light-primary">
                  {workspace?.role ?? 'OWNER'}
                </span>
              </div>
            </div>
          ) : null}
        </NeuCard>

        <NeuCard as="section" variant="raised" padding="xl" className="flex items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Auto-Delete Sensitive Contracts
            </h2>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Automatically purge encrypted PDF/DOCX files from storage 30 days after
              analysis.
            </p>
          </div>
          <input
            type="checkbox"
            checked={autoDelete}
            onChange={(e) => setAutoDelete(e.target.checked)}
            className="rounded border-light-outline text-light-primary focus:ring-accent w-5 h-5"
          />
        </NeuCard>
      </main>
    </>
  );
}

