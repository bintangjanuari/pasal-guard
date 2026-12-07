'use client';

import { useEffect, useState } from 'react';
import { AppHeader } from '@/components/layout/AppHeader';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { api, ApiError } from '@/lib/api';
import type { CreditPack, CreditTransaction } from '@/lib/types';
import { useWorkspaceSession } from '@/lib/use-workspace';

const FALLBACK_PACKS: CreditPack[] = [
  { id: 'STARTER_10', credits: 10, amountIdr: 99_000, label: 'Starter 10 Credits' },
  { id: 'PRO_50', credits: 50, amountIdr: 399_000, label: 'Pro 50 Credits' },
  { id: 'AGENCY_200', credits: 200, amountIdr: 1_299_000, label: 'Agency 200 Credits' },
];

export default function BillingPage() {
  const { user, workspace, userInitials, logout } = useWorkspaceSession();
  const [packs, setPacks] = useState<CreditPack[]>(FALLBACK_PACKS);
  const [selectedPack, setSelectedPack] = useState<CreditPack['id']>('STARTER_10');
  const [provider, setProvider] = useState<'MIDTRANS' | 'XENDIT'>('MIDTRANS');
  const [transactions, setTransactions] = useState<CreditTransaction[]>([]);
  const [balance, setBalance] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    api.listPacks().then(setPacks).catch(() => {});
  }, []);

  useEffect(() => {
    if (!workspace?.id) return;
    setBalance(workspace.creditBalance);
    api
      .getCredits(workspace.id)
      .then((res) => {
        setBalance(res.creditBalance);
        setTransactions(res.transactions);
      })
      .catch(() => {});
  }, [workspace?.id, workspace?.creditBalance]);

  const activePack = packs.find((p) => p.id === selectedPack) ?? packs[0];

  const handleCheckout = async () => {
    if (!workspace) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await api.createTopup({
        workspaceId: workspace.id,
        packId: selectedPack,
        provider,
      });
      if (res.paymentUrl) {
        window.open(res.paymentUrl, '_blank', 'noopener,noreferrer');
      }
      setMessage(`Order ${res.externalOrderId} created.`);
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : 'Unable to start checkout');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <AppHeader
        credits={balance}
        userName={user?.fullName ?? 'Workspace'}
        userInitials={userInitials}
        onLogout={logout}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-lg py-xl flex flex-col gap-xl">
        <div className="flex flex-col gap-xs">
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Billing &amp; Credit Top-Up
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Top up contract scan credits via QRIS or Virtual Account and inspect your
            workspace credit ledger.
          </p>
        </div>

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-start">
          <NeuCard variant="raised" padding="xl" className="lg:col-span-7 flex flex-col gap-lg">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Purchase Credit Pack
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
              {packs.map((pack) => {
                const active = pack.id === selectedPack;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => setSelectedPack(pack.id)}
                    className={`cursor-pointer rounded-sm p-md bg-light-surface text-left flex flex-col gap-xs ${
                      active
                        ? 'neu-inset border-2 border-accent'
                        : 'neu-raised-sm hover:opacity-90'
                    }`}
                  >
                    <span
                      className={`font-mono text-mono-sm ${
                        active ? 'text-light-primary' : 'text-light-on-surface-variant'
                      }`}
                    >
                      {pack.credits} CREDITS
                    </span>
                    <span className="font-headline text-headline-sm text-light-on-surface tabular-nums">
                      Rp {pack.amountIdr.toLocaleString('id-ID')}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col gap-sm">
              <span className="font-label text-label-md text-light-on-surface">
                Payment Gateway (Indonesia)
              </span>
              <div className="grid grid-cols-2 gap-md">
                {(['MIDTRANS', 'XENDIT'] as const).map((gw) => (
                  <label
                    key={gw}
                    className={`cursor-pointer rounded-sm p-md bg-light-surface flex items-center gap-sm ${
                      provider === gw
                        ? 'neu-inset border border-accent'
                        : 'neu-raised-sm'
                    }`}
                  >
                    <input
                      type="radio"
                      name="provider"
                      checked={provider === gw}
                      onChange={() => setProvider(gw)}
                      className="text-light-primary focus:ring-accent"
                    />
                    <span className="font-label text-label-md text-light-on-surface">
                      {gw === 'MIDTRANS' ? 'Midtrans (QRIS / VA)' : 'Xendit Invoice'}
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {message ? (
              <p className="font-body text-body-sm text-light-primary">{message}</p>
            ) : null}

            <div className="flex items-center justify-between pt-md border-t border-light-outline-variant">
              <div className="flex flex-col">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Total Due
                </span>
                <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  Rp {activePack.amountIdr.toLocaleString('id-ID')}
                </span>
              </div>
              <NeuButton
                variant="primary"
                size="lg"
                disabled={submitting}
                onClick={handleCheckout}
              >
                {submitting ? 'Creating Order...' : 'Proceed to Payment'}
              </NeuButton>
            </div>
          </NeuCard>

          <NeuCard
            as="aside"
            variant="raised"
            padding="xl"
            className="lg:col-span-5 flex flex-col gap-md"
          >
            <span className="font-mono text-mono-sm text-light-primary">
              ACTIVE WORKSPACE PLAN
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              {workspace?.name ?? 'Workspace'}
            </h2>
            <NeuCard variant="inset" padding="md" className="flex items-center justify-between">
              <span className="font-body text-body-md text-light-on-surface-variant">
                Available Balance
              </span>
              <span className="font-mono text-mono-md text-light-primary tabular-nums">
                {balance} Credits
              </span>
            </NeuCard>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Plan Tier: {workspace?.planTier ?? 'FREE'} · Role:{' '}
              {workspace?.role ?? 'OWNER'}
            </p>
          </NeuCard>
        </section>

        <NeuCard as="section" variant="raised" padding="xl" className="flex flex-col gap-lg">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Credit Usage &amp; Top-Up Ledger
          </h2>
          {transactions.length === 0 ? (
            <p className="font-body text-body-sm text-light-on-surface-variant">
              No transactions recorded yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant">
                    <th className="py-md pr-md font-label text-label-sm text-light-on-surface-variant">
                      Date
                    </th>
                    <th className="py-md px-md font-label text-label-sm text-light-on-surface-variant">
                      Reference
                    </th>
                    <th className="py-md px-md font-label text-label-sm text-light-on-surface-variant">
                      Type
                    </th>
                    <th className="py-md pl-md font-label text-label-sm text-light-on-surface-variant text-right">
                      Credits
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {transactions.map((tx) => (
                    <tr key={tx.id}>
                      <td className="py-md pr-md font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        {new Date(tx.createdAt).toLocaleDateString('en-GB', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-md px-md font-mono text-mono-sm text-light-on-surface">
                        {tx.referenceId || '—'}
                      </td>
                      <td className="py-md px-md font-mono text-mono-sm text-light-on-surface-variant">
                        {tx.type}
                      </td>
                      <td
                        className={`py-md pl-md text-right font-mono text-mono-sm tabular-nums ${
                          tx.amount > 0 ? 'text-success' : 'text-light-primary'
                        }`}
                      >
                        {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </NeuCard>
      </main>
    </>
  );
}

