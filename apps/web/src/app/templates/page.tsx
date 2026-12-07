'use client';

import { AppHeader } from '@/components/layout/AppHeader';
import { CopyButton } from '@/components/ui/CopyButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { useWorkspaceSession } from '@/lib/use-workspace';

const SAFE_CLAUSES = [
  {
    category: 'PAYMENT_TERMS',
    title: 'NET 14 Milestone Payment (No Pay-When-Paid)',
    text: '"First Party shall settle each milestone invoice within fourteen (14) calendar days of invoice receipt, independent of third-party End Client disbursement."',
  },
  {
    category: 'REVISION_LIMITS',
    title: '2-Round Major Revision Cap',
    text: '"Project scope includes up to two (2) consolidated rounds of revisions per milestone. Additional change requests shall be billed separately via written Change Order."',
  },
  {
    category: 'IP_RIGHTS',
    title: 'IP Transfer Upon Full Settlement',
    text: '"Full Intellectual Property ownership of final deliverables transfers to First Party exclusively upon receipt of 100% of total agreed project fees."',
  },
  {
    category: 'TERMINATION',
    title: 'Kill Fee & Completed Work Compensation',
    text: '"In the event of termination without cause by First Party, Second Party shall be compensated in full for all completed milestones plus 25% of remaining work in progress."',
  },
];

export default function TemplatesPage() {
  const { user, workspace, userInitials, logout } = useWorkspaceSession();

  return (
    <>
      <AppHeader
        credits={workspace?.creditBalance ?? 0}
        userName={user?.fullName ?? 'Workspace'}
        userInitials={userInitials}
        onLogout={logout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-lg py-xl flex flex-col gap-xl">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Indonesian Safe Clause Library
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Standard, negotiation-ready clauses aligned with Indonesian commercial
            practice. Copy directly into your SPK or email counter-offer.
          </p>
        </div>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-xl items-stretch">
          {SAFE_CLAUSES.map((clause) => (
            <NeuCard
              key={clause.category}
              as="article"
              variant="raised"
              padding="xl"
              className="flex flex-col justify-between gap-md h-full"
            >
              <div className="flex flex-col gap-sm">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-mono-sm text-light-primary">
                    {clause.category}
                  </span>
                  <StatusBadge label="Standard Safe" tone="success" />
                </div>
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  {clause.title}
                </h2>
                <NeuCard variant="inset" padding="md">
                  <p className="font-body text-body-sm text-light-on-surface">
                    {clause.text}
                  </p>
                </NeuCard>
              </div>
              <div className="flex justify-end">
                <CopyButton text={clause.text} label="Copy Clause" />
              </div>
            </NeuCard>
          ))}
        </section>
      </main>
    </>
  );
}

