'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from './api';
import {
  clearSession,
  getAuthToken,
  getInitials,
  getSavedWorkspaceId,
  setSavedWorkspaceId,
} from './session';
import type { UserProfile, WorkspaceSummary } from './types';

export function useWorkspaceSession() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [workspace, setWorkspace] = useState<WorkspaceSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      router.replace('/login');
      return;
    }
    try {
      const profile = await api.me();
      setUser(profile);
      const savedId = getSavedWorkspaceId();
      const matched =
        profile.memberships.find((m) => m.workspace.id === savedId) ??
        profile.memberships[0];
      if (matched) {
        setSavedWorkspaceId(matched.workspace.id);
        setWorkspace({ ...matched.workspace, role: matched.role });
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearSession();
        router.replace('/login');
      }
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = () => {
    clearSession();
    router.push('/login');
  };

  return {
    user,
    workspace,
    userInitials: user ? getInitials(user.fullName) : 'PG',
    loading,
    refresh,
    logout,
  };
}

