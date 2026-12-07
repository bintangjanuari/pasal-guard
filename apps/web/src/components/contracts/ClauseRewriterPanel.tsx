'use client';

import { useState } from 'react';
import type { ClauseFinding } from '@/lib/types';
import { CopyButton } from '../ui/CopyButton';
import { NeuCard } from '../ui/NeuCard';

interface ClauseRewriterPanelProps {
  finding: ClauseFinding | null;
  negotiationDraft?: string | null;
}

export function ClauseRewriterPanel({
  finding,
  negotiationDraft,
}: ClauseRewriterPanelProps) {
  const [tone, setTone] = useState<'moderate' | 'strict'>('moderate');

  if (!finding) {
    return (
      <NeuCard as="article" variant="raised" padding="lg">
        <p className="font-body text-body-sm text-light-on-surface-variant">
          Select a clause finding above to generate moderate or strict counter-wording.
        </p>
      </NeuCard>
    );
  }

  const revisionText =
    tone === 'moderate'
      ? finding.suggestedRevisionModerate
      : finding.suggestedRevisionStrict;

  return (
    <NeuCard as="article" variant="raised" padding="lg" className="flex flex-col gap-md">
      <div className="flex items-center justify-between gap-md">
        <h2 className="font-headline text-headline-sm text-light-on-surface">
          1-Click Clause Rewriter
        </h2>
        <div className="rounded-full bg-light-surface p-1 neu-inset inline-flex items-center gap-xs">
          {(['moderate', 'strict'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTone(mode)}
              className={`cursor-pointer rounded-full px-3 py-1 font-label text-label-sm capitalize ${
                tone === mode
                  ? 'bg-light-primary text-light-on-primary'
                  : 'text-light-on-surface-variant'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      <p className="font-body text-body-sm text-light-on-surface-variant">
        Why it is risky: {finding.riskExplanation}
      </p>

      <NeuCard variant="inset" padding="md">
        <p className="font-body text-body-sm text-light-on-surface">{revisionText}</p>
      </NeuCard>

      <div className="flex items-center justify-between gap-md">
        <CopyButton
          text={revisionText}
          label="Copy Revision Clause"
          copiedLabel="Copied to Clipboard"
          variant="primary"
          className="flex-1"
        />
        <CopyButton
          text={negotiationDraft || revisionText}
          label="Copy Email Draft"
          copiedLabel="Email Copied"
          variant="secondary"
        />
      </div>
    </NeuCard>
  );
}

