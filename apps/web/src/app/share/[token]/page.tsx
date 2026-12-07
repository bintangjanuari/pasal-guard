'use client';

import { useParams } from 'next/navigation';
import { useState } from 'react';
import { BrandMark } from '@/components/ui/BrandMark';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { RiskScoreRing } from '@/components/ui/RiskScoreRing';
import { StatusBadge } from '@/components/ui/StatusBadge';

const SAMPLE_FLAGS = [
  {
    title: 'Clause 4.2 — NET 90 Pay-When-Paid',
    summary:
      'Payment is delayed up to 90 days and contingent on End Client settlement. Proposed fix: NET 14 calendar days from invoice receipt, independent of End Client disbursement.',
  },
  {
    title: 'Clause 7.1 — Premature IP Transfer',
    summary:
      'Source code ownership transfers upon initial upload before final payment. Proposed fix: Transfer IP exclusively upon 100% settlement of project fees.',
  },
];

export default function ExecutiveSharePage() {
  const { token } = useParams<{ token: string }>();
  const [decision, setDecision] = useState<string | null>(null);

  return (
    <>
      <header className="sticky top-0 z-[100] bg-light-surface border-b border-light-outline-variant">
        <div className="max-w-5xl mx-auto px-lg py-md flex flex-wrap items-center justify-between gap-md">
          <BrandMark
            href="/"
            size="sm"
            subtitle="READ-ONLY EXECUTIVE LINK · NO LOGIN REQUIRED"
          />
          <span className="rounded-full bg-light-surface px-md py-sm neu-inset font-mono text-mono-sm text-light-on-surface-variant">
            Brief #{String(token).slice(0, 8)}
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-5xl w-full mx-auto px-lg py-xl flex flex-col gap-xl">
        <NeuCard
          as="section"
          variant="raised"
          padding="xl"
          className="grid grid-cols-1 md:grid-cols-12 gap-xl items-center"
        >
          <div className="md:col-span-8 flex flex-col gap-sm">
            <span className="font-mono text-mono-sm text-light-primary">
              EXECUTIVE APPROVAL SUMMARY
            </span>
            <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              SPK_Website_Redesign_v2.pdf
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Counterparty: <strong className="text-light-on-surface">PT Nusantara Retail</strong>{' '}
              · Position: <strong className="text-light-on-surface">Vendor / Agency</strong>.
              Recommendation: Do not sign until Clause 4.2 and Clause 7.1 are revised.
            </p>
          </div>
          <div className="md:col-span-4 flex justify-center">
            <RiskScoreRing score={62} caption="3 Red Flags" size="lg" />
          </div>
        </NeuCard>

        <section className="flex flex-col gap-md">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Flagged Risks &amp; Proposed Counter-Clauses
          </h2>
          {SAMPLE_FLAGS.map((flag) => (
            <NeuCard
              key={flag.title}
              as="article"
              variant="raised"
              padding="lg"
              className="flex flex-col gap-md"
            >
              <div className="flex items-center justify-between gap-md">
                <span className="font-headline text-headline-sm text-light-on-surface">
                  {flag.title}
                </span>
                <StatusBadge label="High Risk" tone="danger" />
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {flag.summary}
              </p>
            </NeuCard>
          ))}
        </section>

        <NeuCard
          as="section"
          variant="raised"
          padding="xl"
          className="flex flex-col sm:flex-row items-center justify-between gap-md"
        >
          <div className="flex flex-col gap-xs">
            <span className="font-headline text-headline-sm text-light-on-surface">
              Director / Founder Decision
            </span>
            <span
              className={`font-body text-body-sm ${
                decision ? 'text-light-primary font-medium' : 'text-light-on-surface-variant'
              }`}
            >
              {decision
                ? `Status: ${decision}`
                : 'Record your sign-off decision for the project team.'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-md">
            <NeuButton
              variant="primary"
              onClick={() => setDecision('Revision Requested — Team Notified')}
            >
              Request Clause Revision
            </NeuButton>
            <NeuButton
              variant="secondary"
              onClick={() => setDecision('Approved As-Is')}
            >
              Approve to Sign
            </NeuButton>
          </div>
        </NeuCard>
      </main>
    </>
  );
}

