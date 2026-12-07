'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, Download } from 'lucide-react';
import { ClauseHighlightPanel } from '@/components/contracts/ClauseHighlightPanel';
import { ClauseRewriterPanel } from '@/components/contracts/ClauseRewriterPanel';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { RiskScoreRing } from '@/components/ui/RiskScoreRing';
import { riskLabel, riskTone, StatusBadge } from '@/components/ui/StatusBadge';
import { api, ApiError } from '@/lib/api';
import type { ContractDetail } from '@/lib/types';
import { useWorkspaceSession } from '@/lib/use-workspace';

export default function ContractReviewerPage() {
  const { id } = useParams<{ id: string }>();
  const { loading: authLoading } = useWorkspaceSession();
  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [selectedVersionNum, setSelectedVersionNum] = useState<number | null>(null);
  const [activeFindingId, setActiveFindingId] = useState<string | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadContract = useCallback(async () => {
    try {
      const data = await api.getContract(id);
      setContract(data);
      const latest = data.versions[data.versions.length - 1];
      setSelectedVersionNum((prev) => prev ?? latest?.versionNumber ?? null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load contract');
    }
  }, [id]);

  useEffect(() => {
    if (!authLoading) {
      loadContract();
    }
  }, [authLoading, loadContract]);

  const activeVersion =
    contract?.versions.find((v) => v.versionNumber === selectedVersionNum) ??
    contract?.versions[contract.versions.length - 1];

  useEffect(() => {
    if (
      !activeVersion ||
      (activeVersion.processingStatus !== 'PENDING' &&
        activeVersion.processingStatus !== 'PROCESSING')
    ) {
      return;
    }
    const timer = setInterval(async () => {
      try {
        const s = await api.getVersionStatus(id, activeVersion.id);
        if (s.processingStatus === 'DONE' || s.processingStatus === 'FAILED') {
          clearInterval(timer);
          await loadContract();
        }
      } catch {
        // Ignore transient poll errors
      }
    }, 2500);
    return () => clearInterval(timer);
  }, [id, activeVersion, loadContract]);

  useEffect(() => {
    if (!activeVersion?.report?.findings?.length) return;
    setActiveFindingId((prev) => prev ?? activeVersion.report!.findings[0].id);
  }, [activeVersion?.id, activeVersion?.report]);

  useEffect(() => {
    if (!activeVersion?.id) return;
    api
      .getVersionFileUrl(id, activeVersion.id)
      .then((res) => setFileUrl(res.url))
      .catch(() => setFileUrl(null));
  }, [id, activeVersion?.id]);

  const report = activeVersion?.report ?? null;
  const findings = report?.findings ?? [];
  const activeFinding = findings.find((f) => f.id === activeFindingId) ?? null;

  return (
    <>
      <header className="sticky top-0 z-[100] bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-lg py-md flex flex-wrap items-center justify-between gap-md">
          <div className="flex items-center gap-md">
            <Link
              href="/dashboard"
              aria-label="Back to Dashboard"
              className="cursor-pointer w-10 h-10 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-on-surface hover:text-light-primary"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </Link>
            <div className="flex flex-col">
              <div className="flex items-center gap-sm">
                <h1 className="font-headline text-headline-sm text-light-on-surface">
                  {contract?.title ?? 'Loading Contract...'}
                </h1>
                {activeVersion ? (
                  <StatusBadge
                    label={`v${activeVersion.versionNumber}`}
                    tone="danger"
                    mono
                  />
                ) : null}
              </div>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {contract?.counterpartyName || 'Counterparty'} · Role:{' '}
                {contract?.userRoleContext ?? 'VENDOR'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-md">
            <NeuButton
              href={`/contracts/compare?contractId=${id}`}
              variant="secondary"
              size="sm"
            >
              Compare Versions
            </NeuButton>
            {activeVersion && report ? (
              <NeuButton
                variant="primary"
                size="sm"
                onClick={() => api.downloadExport(id, activeVersion.id, 'pdf')}
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>Export PDF Report</span>
              </NeuButton>
            ) : null}
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-lg py-xl grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
        {error ? (
          <NeuCard variant="raised" padding="xl" className="lg:col-span-12">
            <p className="font-body text-body-md text-light-primary">{error}</p>
          </NeuCard>
        ) : activeVersion?.processingStatus === 'PENDING' ||
          activeVersion?.processingStatus === 'PROCESSING' ? (
          <NeuCard variant="raised" padding="xl" className="lg:col-span-12 flex flex-col gap-sm">
            <span className="font-mono text-mono-sm text-light-primary">
              STATUS: {activeVersion.processingStatus}
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Analyzing Contract Clauses...
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Extracting text and running Indonesian business law risk evaluation.
              This usually takes 20–45 seconds.
            </p>
          </NeuCard>
        ) : activeVersion?.processingStatus === 'FAILED' ? (
          <NeuCard variant="raised" padding="xl" className="lg:col-span-12 flex flex-col gap-sm">
            <span className="font-mono text-mono-sm text-light-primary">
              ANALYSIS FAILED · 1 CREDIT REFUNDED
            </span>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {activeVersion.errorMessage || 'Unable to process this document.'}
            </p>
          </NeuCard>
        ) : (
          <>
            <ClauseHighlightPanel
              extractedRawText={activeVersion?.extractedRawText ?? null}
              findings={findings}
              activeFindingId={activeFindingId}
              fileUrl={fileUrl}
            />

            <aside
              aria-label="AI Risk Analysis and Rewriter"
              className="lg:col-span-5 flex flex-col gap-lg"
            >
              <NeuCard
                as="article"
                variant="raised"
                padding="lg"
                className="flex items-center justify-between gap-md"
              >
                <div className="flex flex-col gap-xs">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    CONTRACT HEALTH SCORE
                  </span>
                  <div className="flex items-baseline gap-sm">
                    <span className="font-headline text-headline-lg text-light-primary tabular-nums">
                      {report?.overallRiskScore ?? 0}
                    </span>
                    <span className="font-body text-body-md text-light-on-surface-variant">
                      / 100
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {report?.executiveSummary ?? 'No summary available.'}
                  </p>
                </div>
                <RiskScoreRing
                  score={report?.overallRiskScore ?? 0}
                  caption={
                    (report?.overallRiskScore ?? 0) >= 75 ? 'Safe' : 'Risky'
                  }
                />
              </NeuCard>

              {report?.missingClauses && report.missingClauses.length > 0 ? (
                <NeuCard as="article" variant="raised" padding="lg" className="flex flex-col gap-sm">
                  <span className="font-mono text-mono-sm text-light-primary">
                    MISSING PROTECTIVE CLAUSES
                  </span>
                  <ul className="flex flex-col gap-xs font-body text-body-sm text-light-on-surface-variant">
                    {report.missingClauses.map((clause) => (
                      <li key={clause}>• {clause}</li>
                    ))}
                  </ul>
                </NeuCard>
              ) : null}

              <NeuCard as="article" variant="raised" padding="lg" className="flex flex-col gap-md">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-headline-sm text-light-on-surface">
                    Detected Red Flags
                  </h2>
                  <StatusBadge label={String(findings.length)} tone="solid-danger" />
                </div>

                <div className="flex flex-col gap-sm">
                  {findings.map((finding) => {
                    const active = finding.id === activeFindingId;
                    return (
                      <button
                        key={finding.id}
                        type="button"
                        onClick={() => setActiveFindingId(finding.id)}
                        className={`cursor-pointer text-left rounded-sm p-md bg-light-surface flex items-center justify-between gap-md ${active
                            ? 'neu-inset border-2 border-accent'
                            : 'neu-raised-sm hover:opacity-90'
                          }`}
                      >
                        <div className="flex flex-col">
                          <span className="font-label text-label-md text-light-on-surface">
                            {finding.clauseTitle}
                          </span>
                          <span className="font-body text-body-sm text-light-on-surface-variant">
                            {finding.category} · Page {finding.pageNumber}
                          </span>
                        </div>
                        <StatusBadge
                          label={riskLabel(finding.riskLevel)}
                          tone={riskTone(finding.riskLevel)}
                        />
                      </button>
                    );
                  })}
                </div>
              </NeuCard>

              <ClauseRewriterPanel
                finding={activeFinding}
                negotiationDraft={report?.negotiationDraft}
              />
            </aside>
          </>
        )}
      </main>
    </>
  );
}

