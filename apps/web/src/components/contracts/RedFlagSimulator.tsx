'use client';

import { useState } from 'react';
import { CopyButton } from '../ui/CopyButton';
import { NeuCard } from '../ui/NeuCard';
import { StatusBadge } from '../ui/StatusBadge';

const SIM_CLAUSES = [
  {
    key: 'payment',
    tabTitle: 'Clause 4.2 — Pay-When-Paid (NET 90)',
    tabSubtitle: 'Payment contingent on end-client settlement',
    shortBadge: 'High',
    tone: 'danger' as const,
    badge: 'High Risk',
    meta: 'CATEGORY: PAYMENT_TERMS',
    impact: 'SCORE IMPACT: -22 PTS',
    original:
      '"Second Party invoices shall be settled within ninety (90) calendar days after First Party receives full payment from the End Client."',
    explanation:
      "Pay-when-paid shifts the End Client's credit default risk onto you. If the client delays or cancels, you have no enforceable payment deadline under Indonesian civil commercial practice.",
    rewrite:
      '"First Party shall settle each approved invoice within fourteen (14) calendar days of receipt, independent of disbursement from any third-party End Client."',
  },
  {
    key: 'ip',
    tabTitle: 'Clause 7.1 — Premature IP Transfer',
    tabSubtitle: 'Source code ownership transfers upon draft delivery',
    shortBadge: 'High',
    tone: 'danger' as const,
    badge: 'High Risk',
    meta: 'CATEGORY: IP_RIGHTS',
    impact: 'SCORE IMPACT: -25 PTS',
    original:
      '"All source code, design files, and deliverables created during the project become exclusive property of First Party upon initial file upload."',
    explanation:
      'Transferring Intellectual Property before full payment leaves you with zero leverage if the client disputes the final milestone invoice.',
    rewrite:
      '"Full Intellectual Property ownership of final deliverables transfers to First Party exclusively upon receipt of 100% of agreed project fees."',
  },
  {
    key: 'penalty',
    tabTitle: 'Clause 9.4 — Uncapped Delay Penalty',
    tabSubtitle: '1% daily fine with no maximum cap',
    shortBadge: 'Caution',
    tone: 'warning' as const,
    badge: 'Caution',
    meta: 'CATEGORY: LIABILITY',
    impact: 'SCORE IMPACT: -12 PTS',
    original:
      '"Delays in delivery shall incur a penalty of 1% of total contract value per calendar day without limitation."',
    explanation:
      'An uncapped daily penalty can quickly exceed your entire profit margin—or even the total contract value—due to minor schedule slips.',
    rewrite:
      '"Delays attributable solely to Second Party shall incur a penalty of 0.1% per working day, capped at a maximum of 5% of the delayed milestone value."',
  },
];

export function RedFlagSimulator() {
  const [selectedKey, setSelectedKey] = useState(SIM_CLAUSES[0].key);
  const current = SIM_CLAUSES.find((c) => c.key === selectedKey) ?? SIM_CLAUSES[0];

  return (
    <NeuCard
      variant="raised"
      padding="xl"
      className="grid grid-cols-1 lg:grid-cols-12 gap-xl"
    >
      <div className="lg:col-span-5 flex flex-col gap-md">
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          SELECT CLAUSE TO INSPECT
        </span>
        {SIM_CLAUSES.map((clause) => {
          const active = clause.key === selectedKey;
          return (
            <button
              key={clause.key}
              type="button"
              onClick={() => setSelectedKey(clause.key)}
              className={`cursor-pointer text-left rounded p-md bg-light-surface flex items-start justify-between gap-md transition-all duration-state-change ${
                active
                  ? 'neu-inset border-2 border-accent'
                  : 'neu-raised-sm hover:opacity-90'
              }`}
            >
              <div className="flex flex-col gap-xs">
                <span className="font-label text-label-lg text-light-on-surface">
                  {clause.tabTitle}
                </span>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {clause.tabSubtitle}
                </span>
              </div>
              <StatusBadge label={clause.shortBadge} tone={clause.tone} />
            </button>
          );
        })}
      </div>

      <div className="lg:col-span-7 flex flex-col gap-lg">
        <div className="flex flex-wrap items-center justify-between gap-md pb-md border-b border-light-outline-variant">
          <div className="flex items-center gap-md">
            <StatusBadge label={current.badge} tone={current.tone} />
            <span className="font-mono text-mono-sm text-light-on-surface-variant">
              {current.meta}
            </span>
          </div>
          <span className="font-mono text-mono-sm text-light-primary tabular-nums">
            {current.impact}
          </span>
        </div>

        <div className="flex flex-col gap-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            ORIGINAL CONTRACT TEXT
          </span>
          <NeuCard variant="inset" padding="md">
            <p className="font-body text-body-sm text-light-on-surface">
              {current.original}
            </p>
          </NeuCard>
        </div>

        <div className="flex flex-col gap-xs">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            WHY THIS IS RISKY FOR YOUR AGENCY
          </span>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {current.explanation}
          </p>
        </div>

        <div className="flex flex-col gap-xs">
          <div className="flex items-center justify-between gap-md">
            <span className="font-label text-label-sm text-success">
              1-CLICK PROTECTIVE REWRITE
            </span>
            <CopyButton text={current.rewrite} label="Copy Clause" variant="subtle" />
          </div>
          <div className="rounded-sm bg-light-surface p-md neu-raised-sm border border-success">
            <p className="font-body text-body-sm text-light-on-surface">
              {current.rewrite}
            </p>
          </div>
        </div>
      </div>
    </NeuCard>
  );
}

