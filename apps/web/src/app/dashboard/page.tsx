'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Plus } from 'lucide-react';
import {
  ContractDropzone,
  type ContractUploadPayload,
} from '@/components/contracts/ContractDropzone';
import { AppHeader } from '@/components/layout/AppHeader';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { RiskScoreRing } from '@/components/ui/RiskScoreRing';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { api, ApiError } from '@/lib/api';
import type { ContractListItem, FileType } from '@/lib/types';
import { useWorkspaceSession } from '@/lib/use-workspace';

export default function DashboardPage() {
  const router = useRouter();
  const { user, workspace, userInitials, loading, refresh, logout } =
    useWorkspaceSession();
  const [contracts, setContracts] = useState<ContractListItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const loadContracts = useCallback(async (workspaceId: string) => {
    try {
      const list = await api.listContracts(workspaceId);
      setContracts(list);
    } catch {
      // Handled gracefully by empty state if API unreachable
    }
  }, []);

  useEffect(() => {
    if (workspace?.id) {
      loadContracts(workspace.id);
    }
  }, [workspace?.id, loadContracts]);

  const handleUpload = async (payload: ContractUploadPayload) => {
    if (!workspace) return;
    setUploading(true);
    setUploadError(null);
    try {
      const ext = payload.file.name.split('.').pop()?.toLowerCase();
      const fileType: FileType = ext === 'docx' ? 'DOCX' : 'PDF';
      const presigned = await api.getUploadUrl({
        workspaceId: workspace.id,
        fileType,
        fileSizeBytes: payload.file.size,
      });
      await api.uploadFileToPresignedUrl(
        presigned.uploadUrl,
        presigned.contentType,
        payload.file,
      );
      const created = await api.createContract({
        workspaceId: workspace.id,
        title: payload.title,
        counterpartyName: payload.counterpartyName || undefined,
        userRoleContext: payload.userRoleContext,
        fileStorageKey: presigned.fileStorageKey,
        fileType,
      });
      await refresh();
      router.push(`/contracts/${created.contract.id}`);
    } catch (err) {
      setUploadError(
        err instanceof ApiError ? err.message : 'Contract upload failed',
      );
    } finally {
      setUploading(false);
    }
  };

  const scores = contracts
    .map((c) => c.versions[0]?.report?.overallRiskScore)
    .filter((s): s is number => typeof s === 'number');
  const avgScore =
    scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : 0;
  const riskyCount = scores.filter((s) => s < 70).length;

  return (
    <>
      <AppHeader
        credits={workspace?.creditBalance ?? 0}
        userName={user?.fullName ?? 'Loading...'}
        userInitials={userInitials}
        activeContractId={contracts[0]?.id}
        onLogout={logout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-lg py-xl flex flex-col gap-xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-md">
          <div className="flex flex-col gap-xs">
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              {workspace ? `${workspace.name} — Contract Hub` : 'Contract Hub'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Upload an SPK, MOU, or Vendor Agreement to scan for risky clauses and
              track revisions.
            </p>
          </div>
          <NeuButton href="#upload-zone" variant="primary" size="lg" className="self-start">
            <Plus className="w-5 h-5" aria-hidden="true" />
            <span>New Contract Scan</span>
          </NeuButton>
        </div>

        <section
          id="upload-zone"
          className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-stretch"
        >
          <div className="lg:col-span-7">
            <ContractDropzone
              isUploading={uploading}
              error={uploadError}
              onSubmit={handleUpload}
            />
          </div>

          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-lg">
            <NeuCard
              as="article"
              variant="raised"
              padding="lg"
              className="flex items-center justify-between gap-md"
            >
              <div className="flex flex-col gap-xs">
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  AVG. HEALTH SCORE
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface tabular-nums">
                  {avgScore} / 100
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Across {scores.length} reviewed agreements
                </span>
              </div>
              <RiskScoreRing score={avgScore} size="sm" />
            </NeuCard>

            <NeuCard
              as="article"
              variant="raised"
              padding="lg"
              className="flex items-center justify-between gap-md"
            >
              <div className="flex flex-col gap-xs">
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  CONTRACTS NEEDING REVIEW
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary tabular-nums">
                  {riskyCount}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Health score below 70/100
                </span>
              </div>
              <div className="w-14 h-14 rounded-full bg-light-surface neu-inset flex items-center justify-center text-light-primary shrink-0">
                <AlertTriangle className="w-6 h-6" aria-hidden="true" />
              </div>
            </NeuCard>
          </div>
        </section>

        <NeuCard as="section" variant="raised" padding="xl" className="flex flex-col gap-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-md">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Recent Contract Reviews
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              AES-256 ENCRYPTED STORAGE
            </span>
          </div>

          {loading ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Loading workspace contracts...
            </p>
          ) : contracts.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              No contracts uploaded yet. Drop a PDF or DOCX above to run your first scan.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant">
                    <th className="py-md pr-md font-label text-label-sm text-light-on-surface-variant">
                      Document &amp; Counterparty
                    </th>
                    <th className="py-md px-md font-label text-label-sm text-light-on-surface-variant">
                      Role
                    </th>
                    <th className="py-md px-md font-label text-label-sm text-light-on-surface-variant">
                      Health Score
                    </th>
                    <th className="py-md px-md font-label text-label-sm text-light-on-surface-variant">
                      Status
                    </th>
                    <th className="py-md pl-md font-label text-label-sm text-light-on-surface-variant text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {contracts.map((contract) => {
                    const latest = contract.versions[0];
                    const score = latest?.report?.overallRiskScore;
                    const statusTone =
                      latest?.processingStatus === 'FAILED'
                        ? 'danger'
                        : latest?.processingStatus === 'DONE'
                          ? typeof score === 'number' && score >= 75
                            ? 'success'
                            : 'warning'
                          : 'neutral';
                    return (
                      <tr key={contract.id}>
                        <td className="py-md pr-md">
                          <div className="flex flex-col">
                            <span className="font-label text-label-lg text-light-on-surface">
                              {contract.title}
                            </span>
                            <span className="font-body text-body-sm text-light-on-surface-variant">
                              {contract.counterpartyName || 'No counterparty'} · v
                              {latest?.versionNumber ?? 1} ({latest?.fileType ?? 'PDF'})
                            </span>
                          </div>
                        </td>
                        <td className="py-md px-md font-mono text-mono-sm text-light-on-surface-variant">
                          {contract.userRoleContext}
                        </td>
                        <td className="py-md px-md">
                          <span className="font-mono text-mono-md text-light-primary tabular-nums">
                            {typeof score === 'number' ? `${score} / 100` : '—'}
                          </span>
                        </td>
                        <td className="py-md px-md">
                          <StatusBadge
                            label={latest?.processingStatus ?? 'PENDING'}
                            tone={statusTone}
                          />
                        </td>
                        <td className="py-md pl-md text-right">
                          <Link
                            href={`/contracts/${contract.id}`}
                            className="cursor-pointer bg-light-surface text-light-primary rounded-sm px-md py-sm neu-raised-sm font-label text-label-md hover:opacity-80 inline-block"
                          >
                            Open Review
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </NeuCard>
      </main>
    </>
  );
}

