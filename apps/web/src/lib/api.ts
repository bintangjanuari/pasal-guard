import { getAuthToken } from './session';
import type {
  ContractDetail,
  ContractListItem,
  ContractVersion,
  CreditPack,
  CreditTransaction,
  DiffResponse,
  FileType,
  UserProfile,
  UserRoleContext,
  WorkspaceSummary,
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    const message =
      (errBody as { message?: string | string[] }).message ??
      `Request failed (${res.status})`;
    throw new ApiError(res.status, Array.isArray(message) ? message.join(', ') : message);
  }
  return (await res.json()) as T;
}

export const api = {
  register(body: { email: string; password: string; fullName: string }) {
    return request<{ accessToken: string; workspace: WorkspaceSummary }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  login(body: { email: string; password: string }) {
    return request<{ accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  me() {
    return request<UserProfile>('/auth/me');
  },

  listContracts(workspaceId: string) {
    return request<ContractListItem[]>(`/contracts?workspaceId=${encodeURIComponent(workspaceId)}`);
  },

  getContract(id: string) {
    return request<ContractDetail>(`/contracts/${id}`);
  },

  getUploadUrl(body: { workspaceId: string; fileType: FileType; fileSizeBytes: number }) {
    return request<{
      uploadUrl: string;
      fileStorageKey: string;
      contentType: string;
    }>('/contracts/upload-url', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async uploadFileToPresignedUrl(uploadUrl: string, contentType: string, file: File) {
    const res = await fetch(uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType },
      body: file,
    });
    if (!res.ok) {
      throw new ApiError(res.status, `Storage upload failed (${res.status})`);
    }
  },

  createContract(body: {
    workspaceId: string;
    title: string;
    counterpartyName?: string;
    userRoleContext: UserRoleContext;
    fileStorageKey: string;
    fileType: FileType;
  }) {
    return request<{ contract: { id: string }; version: ContractVersion }>('/contracts', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  addVersion(contractId: string, body: { fileStorageKey: string; fileType: FileType }) {
    return request<ContractVersion>(`/contracts/${contractId}/versions`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  getVersionStatus(contractId: string, versionId: string) {
    return request<{
      id: string;
      versionNumber: number;
      processingStatus: ContractVersion['processingStatus'];
      errorMessage: string | null;
    }>(`/contracts/${contractId}/versions/${versionId}/status`);
  },

  getVersionFileUrl(contractId: string, versionId: string) {
    return request<{ url: string; fileType: FileType; expiresInSeconds: number }>(
      `/contracts/${contractId}/versions/${versionId}/file-url`,
    );
  },

  getDiff(contractId: string, from: number, to: number) {
    return request<DiffResponse>(`/contracts/${contractId}/diff?from=${from}&to=${to}`);
  },

  async downloadExport(contractId: string, versionId: string, format: 'pdf' | 'docx') {
    const token = getAuthToken();
    const res = await fetch(
      `${API_BASE}/contracts/${contractId}/versions/${versionId}/export?format=${format}`,
      { headers: token ? { Authorization: `Bearer ${token}` } : undefined },
    );
    if (!res.ok) {
      throw new ApiError(res.status, `Export failed (${res.status})`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pasal-guard-report.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  },

  listPacks() {
    return request<CreditPack[]>('/billing/packs');
  },

  getCredits(workspaceId: string) {
    return request<{
      workspaceId: string;
      planTier: string;
      creditBalance: number;
      transactions: CreditTransaction[];
    }>(`/workspaces/${workspaceId}/credits`);
  },

  createTopup(body: {
    workspaceId: string;
    packId: CreditPack['id'];
    provider: 'MIDTRANS' | 'XENDIT';
  }) {
    return request<{ paymentUrl?: string; externalOrderId: string }>('/billing/topup', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  addMember(workspaceId: string, body: { email: string; role: 'ADMIN' | 'MEMBER' }) {
    return request(`/workspaces/${workspaceId}/members`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
};

