import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { NeuCard } from '@/components/ui/NeuCard';

export default function TermsPage() {
  return (
    <>
      <PublicHeader activeNav="legal" minimal />

      <main className="flex-1 max-w-4xl w-full mx-auto px-lg py-2xl flex flex-col gap-xl">
        <div className="flex flex-col gap-xs">
          <span className="font-mono text-mono-sm text-light-primary">
            LEGAL · UPDATED DECEMBER 2026
          </span>
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
            Terms &amp; Conditions
          </h1>
        </div>

        <NeuCard as="article" variant="raised" padding="xl" className="flex flex-col gap-lg">
          <div className="rounded-sm bg-light-primary-container p-md border-l-4 border-error">
            <p className="font-label text-label-lg text-light-on-primary-container">
              Important Disclaimer: AI Pre-Review Assistant Only
            </p>
            <p className="font-body text-body-sm text-light-on-primary-container mt-xs">
              PasalGuard provides automated contract risk scoring and commercial clause
              suggestions for preliminary review. PasalGuard is not a law firm, and its
              outputs do not constitute formal legal advice or replace consultation with
              a licensed Indonesian advocate (Advokat).
            </p>
          </div>

          <section className="flex flex-col gap-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              1. Scope of Service
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              By uploading SPK, MOU, NDA, or vendor agreements to PasalGuard, you confirm
              that you have the legal right to review those documents. Analysis scores are
              probabilistic indicators based on Indonesian commercial norms.
            </p>
          </section>

          <section className="flex flex-col gap-xs">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              2. Credits &amp; Refunds
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Each completed document scan deducts one (1) credit from your workspace
              balance. Failed extractions due to corrupted files or system errors are
              automatically refunded to your credit ledger.
            </p>
          </section>
        </NeuCard>
      </main>

      <PublicFooter variant="compact" activeLegal="terms" />
    </>
  );
}

