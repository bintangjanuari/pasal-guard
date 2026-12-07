'use client';

import { useEffect, useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import type { ClauseFinding, RiskLevel } from '@/lib/types';
import { NeuCard } from '../ui/NeuCard';

interface ClauseHighlightPanelProps {
  extractedRawText: string | null;
  findings: ClauseFinding[];
  activeFindingId: string | null;
  fileUrl?: string | null;
  totalPages?: number;
}

function borderForRisk(risk: RiskLevel): string {
  if (risk === 'HIGH') return 'bg-light-primary-container border-l-4 border-error';
  if (risk === 'MEDIUM') return 'bg-light-surface-container border-l-4 border-warning';
  return 'bg-light-surface-container-low border-l-4 border-success';
}

function labelForRisk(risk: RiskLevel): { text: string; tone: string } {
  if (risk === 'HIGH') return { text: 'FLAGGED HIGH RISK', tone: 'text-light-primary' };
  if (risk === 'MEDIUM') return { text: 'CAUTION', tone: 'text-warning' };
  return { text: 'SAFE', tone: 'text-success' };
}

export function ClauseHighlightPanel({
  extractedRawText,
  findings,
  activeFindingId,
  fileUrl,
  totalPages,
}: ClauseHighlightPanelProps) {
  const itemRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!activeFindingId) return;
    const el = itemRefs.current[activeFindingId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeFindingId]);

  const activeFinding = findings.find((f) => f.id === activeFindingId);

  return (
    <NeuCard
      as="section"
      variant="raised"
      padding="xl"
      className="lg:col-span-7 flex flex-col gap-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-md pb-md border-b border-light-outline-variant">
        <div className="flex items-center gap-md">
          <span className="font-mono text-mono-sm text-light-on-surface-variant">
            DOCUMENT VIEWER · PAGE {activeFinding?.pageNumber ?? 1}
            {totalPages ? ` OF ${totalPages}` : ''}
          </span>
          {fileUrl ? (
            <a
              href={fileUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline"
            >
              <span>Open Original</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : null}
        </div>

        <div className="flex items-center gap-md font-label text-label-sm">
          <span className="inline-flex items-center gap-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-error" aria-hidden="true" />
            High Risk
          </span>
          <span className="inline-flex items-center gap-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-warning" aria-hidden="true" />
            Caution
          </span>
          <span className="inline-flex items-center gap-xs">
            <span className="w-2.5 h-2.5 rounded-full bg-success" aria-hidden="true" />
            Safe
          </span>
        </div>
      </div>

      <NeuCard variant="inset" padding="lg" className="flex flex-col gap-lg max-h-[72vh] overflow-y-auto">
        {findings.length > 0 ? (
          findings.map((finding) => {
            const isActive = finding.id === activeFindingId;
            const meta = labelForRisk(finding.riskLevel);
            return (
              <div
                key={finding.id}
                ref={(node) => {
                  itemRefs.current[finding.id] = node;
                }}
                className={`flex flex-col gap-xs rounded-xs transition-all duration-state-change ${isActive ? 'ring-2 ring-accent p-xs' : ''
                  }`}
              >
                <span className={`font-mono text-mono-sm ${meta.tone}`}>
                  {finding.clauseTitle.toUpperCase()} · {finding.category} ({meta.text})
                </span>
                <p
                  className={`font-body text-body-md text-light-on-surface p-md rounded-xs ${borderForRisk(
                    finding.riskLevel,
                  )}`}
                >
                  {finding.originalText}
                </p>
              </div>
            );
          })
        ) : null}

        {extractedRawText ? (
          <div className="flex flex-col gap-xs pt-md border-t border-light-outline-variant">
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              FULL EXTRACTED CONTRACT TEXT
            </span>
            <pre className="whitespace-pre-wrap font-body text-body-sm text-light-on-surface-variant leading-relaxed">
              {extractedRawText}
            </pre>
          </div>
        ) : (
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Waiting for document extraction...
          </p>
        )}
      </NeuCard>
    </NeuCard>
  );
}

