'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import { ChevronLeft, Upload } from 'lucide-react';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { api, ApiError } from '@/lib/api';
import type { ContractDetail, ContractListItem, DiffResponse, FileType } from '@/lib/types';
import { useWorkspaceSession } from '@/lib/use-workspace';

function CompareContent() {
  const searchParams = useSearchParams();
  const initialContractId = searchParams.get('contractId') ?? '';
  const { workspace, loading: authLoading } = useWorkspaceSession();

  const [contracts, setContracts] = useState<ContractListItem[]>([]);
  const [selectedId, setSelectedId] = useState(initialContractId);
  const [detail, setDetail] = useState<ContractDetail | null>(null);
  const [fromVer, setFromVer] = useState<number>(1);
  const [toVer, setToVer] = useState<number>(2);
  const [diff, setDiff] = useState<DiffResponse | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && workspace?.id) {
      api.listContracts(workspace.id).then((list) => {
        setContracts(list);
        if (!selectedId && list[0]) {
          setSelectedId(list[0].id);
        }
      });
    }
  }, [authLoading, workspace?.id, selectedId]);

  const loadDetail = useCallback(async (contractId: string) => {
    if (!contractId) return;
    setError(null);
    setDiff(null);
    try {
      const data = await api.getContract(contractId);
      setDetail(data);
      if (data.versions.length >= 2) {
        const prev = data.versions[data.versions.length - 2].versionNumber;
        const latest = data.versions[data.versions.length - 1].versionNumber;
        setFromVer(prev);
        setToVer(latest);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load contract');
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      loadDetail(selectedId);
    }
  }, [selectedId, loadDetail]);

  useEffect(() => {
    if (!selectedId || !detail || detail.versions.length < 2 || fromVer === toVer) {
      return;
    }
    api
      .getDiff(selectedId, fromVer, toVer)
      .then((res) => {
        setDiff(res);
        setError(null);
      })
      .catch((err) => {
        setDiff(null);
        setError(err instanceof ApiError ? err.message : 'Unable to compare versions');
      });
  }, [selectedId, detail, fromVer, toVer]);

  const handleUploadNewVersion = async (file: File | undefined) => {
    if (!file || !workspace || !selectedId) return;
    setUploading(true);
    setError(null);
    try {
      const ext = file.name.split('.').pop()?.toLowerCase();
      const fileType: FileType = ext === 'docx' ? 'DOCX' : 'PDF';
      const presigned = await api.getUploadUrl({
        workspaceId: workspace.id,
        fileType,
        fileSizeBytes: file.size,
      });
      await api.uploadFileToPresignedUrl(
        presigned.uploadUrl,
        presigned.contentType,
        file,
      );
      const ver = await api.addVersion(selectedId, {
        fileStorageKey: presigned.fileStorageKey,
        fileType,
      });
      for (let i = 0; i < 40; i++) {
        const s = await api.getVersionStatus(selectedId, ver.id);
        if (s.processingStatus === 'DONE' || s.processingStatus === 'FAILED') break;
        await new Promise((r) => setTimeout(r, 2000));
      }
      await loadDetail(selectedId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-[100] bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-lg py-md flex flex-wrap items-center justify-between gap-md">
          <div className="flex items-center gap-md">
            <Link
              href={selectedId ? `/contracts/${selectedId}` : '/dashboard'}
              aria-label="Back"
              className="cursor-pointer w-10 h-10 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-on-surface hover:text-light-primary"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </Link>
            <div className="flex flex-col">
              <h1 className="font-headline text-headline-sm text-light-on-surface">
                Version Diff Checker{detail ? `: ${detail.title}` : ''}
              </h1>
              <span className="font-mono text-mono-sm text-light-on-surface-variant">
                COMPARING DRAFT v{fromVer} vs DRAFT v{toVer}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-md">
            {diff ? (
              <StatusBadge
                label={`${diff.diff.stats.addedChars} chars added · ${diff.diff.stats.removedChars} removed`}
                tone="danger"
              />
            ) : null}
            <label className="cursor-pointer bg-light-surface text-light-on-surface rounded px-md py-sm neu-raised-sm font-label text-label-md inline-flex items-center gap-xs hover:text-light-primary">
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>{uploading ? 'Uploading v2...' : 'Upload Revision'}</span>
              <input
                type="file"
                accept=".pdf,.docx"
                disabled={uploading || !selectedId}
                className="hidden"
                onChange={(e) => handleUploadNewVersion(e.target.files?.[0])}
              />
            </label>
            {selectedId ? (
              <NeuButton href={`/contracts/${selectedId}`} variant="primary" size="sm">
                Review Risks
              </NeuButton>
            ) : null}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-lg py-xl flex flex-col gap-xl">
        <NeuCard variant="raised" padding="lg" className="flex flex-wrap items-center gap-md">
          <label className="flex items-center gap-sm font-label text-label-sm">
            <span>Contract:</span>
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="bg-light-surface text-light-on-surface rounded-sm border-0 px-md py-sm neu-inset"
            >
              {contracts.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </label>

          {detail && detail.versions.length >= 2 ? (
            <>
              <label className="flex items-center gap-sm font-label text-label-sm">
                <span>From:</span>
                <select
                  value={fromVer}
                  onChange={(e) => setFromVer(Number(e.target.value))}
                  className="bg-light-surface text-light-on-surface rounded-sm border-0 px-md py-sm neu-inset"
                >
                  {detail.versions.map((v) => (
                    <option key={v.id} value={v.versionNumber}>
                      v{v.versionNumber}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-sm font-label text-label-sm">
                <span>To:</span>
                <select
                  value={toVer}
                  onChange={(e) => setToVer(Number(e.target.value))}
                  className="bg-light-surface text-light-on-surface rounded-sm border-0 px-md py-sm neu-inset"
                >
                  {detail.versions.map((v) => (
                    <option key={v.id} value={v.versionNumber}>
                      v{v.versionNumber}
                    </option>
                  ))}
                </select>
              </label>
            </>
          ) : null}
        </NeuCard>

        {diff ? (
          <>
            <section className="grid grid-cols-1 md:grid-cols-3 gap-lg">
              <NeuCard variant="raised" padding="lg" className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Characters Added
                </span>
                <span className="font-mono text-mono-md text-success tabular-nums">
                  +{diff.diff.stats.addedChars}
                </span>
              </NeuCard>
              <NeuCard variant="raised" padding="lg" className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Characters Removed
                </span>
                <span className="font-mono text-mono-md text-light-primary tabular-nums">
                  -{diff.diff.stats.removedChars}
                </span>
              </NeuCard>
              <NeuCard variant="raised" padding="lg" className="flex items-center justify-between">
                <span className="font-label text-label-md text-light-on-surface-variant">
                  Unchanged
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {diff.diff.stats.unchangedChars}
                </span>
              </NeuCard>
            </section>

            <NeuCard as="section" variant="raised" padding="xl" className="flex flex-col gap-lg">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-xl pb-md border-b border-light-outline-variant">
                <span className="font-headline text-headline-sm text-light-on-surface">
                  Draft v{fromVer} (Original)
                </span>
                <span className="font-headline text-headline-sm text-light-primary">
                  Draft v{toVer} (Revised)
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-xl">
                <NeuCard variant="inset" padding="md" className="max-h-[65vh] overflow-y-auto">
                  <p className="whitespace-pre-wrap font-body text-body-sm text-light-on-surface leading-relaxed">
                    {diff.diff.segments
                      .filter((s) => s.type !== 'INSERT')
                      .map((seg, i) =>
                        seg.type === 'DELETE' ? (
                          <del
                            key={i}
                            className="bg-light-primary-container text-light-on-primary-container px-1"
                          >
                            {seg.text}
                          </del>
                        ) : (
                          <span key={i}>{seg.text}</span>
                        ),
                      )}
                  </p>
                </NeuCard>

                <NeuCard
                  variant="inset"
                  padding="md"
                  className="border-l-4 border-error max-h-[65vh] overflow-y-auto"
                >
                  <p className="whitespace-pre-wrap font-body text-body-sm text-light-on-surface leading-relaxed">
                    {diff.diff.segments
                      .filter((s) => s.type !== 'DELETE')
                      .map((seg, i) =>
                        seg.type === 'INSERT' ? (
                          <ins
                            key={i}
                            className="bg-light-primary-container text-light-on-primary-container px-1 no-underline font-medium"
                          >
                            {seg.text}
                          </ins>
                        ) : (
                          <span key={i}>{seg.text}</span>
                        ),
                      )}
                  </p>
                </NeuCard>
              </div>
            </NeuCard>
          </>
        ) : (
          <NeuCard variant="raised" padding="xl">
            <p className="font-body text-body-md text-light-on-surface-variant">
              {error ||
                'Select a contract with at least two completed versions (or upload a v2 revision above) to inspect word-level changes.'}
            </p>
          </NeuCard>
        )}
      </main>
    </>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="p-xl font-body text-body-md">Loading diff checker...</div>}>
      <CompareContent />
    </Suspense>
  );
}

