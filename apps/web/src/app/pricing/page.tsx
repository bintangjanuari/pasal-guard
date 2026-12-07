import { PricingTierCards } from '@/components/contracts/PricingTierCards';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';

export default function PricingPage() {
  return (
    <>
      <PublicHeader activeNav="pricing" />

      <main className="flex-1 max-w-7xl w-full mx-auto px-lg py-2xl flex flex-col gap-2xl">
        <section className="text-center max-w-2xl mx-auto flex flex-col gap-md items-center">
          <span className="font-mono text-mono-sm text-light-primary">
            TRANSPARENT CREDIT &amp; TEAM PLANS
          </span>
          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
            Pay Per Contract or Scale With Your Agency
          </h1>
          <p className="font-body text-body-lg text-light-on-surface-variant">
            1 Credit = 1 full AI contract analysis (including OCR for scanned PDFs and
            1-click rewrites).
          </p>
        </section>

        <PricingTierCards />

        <NeuCard
          as="section"
          variant="raised"
          padding="xl"
          className="flex flex-col md:flex-row items-center justify-between gap-lg"
        >
          <div className="flex flex-col gap-xs">
            <span className="font-mono text-mono-sm text-light-primary">
              PAY-AS-YOU-GO TOP-UP
            </span>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Need credits via QRIS or Virtual Account right now?
            </h2>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Top up instantly in your workspace billing dashboard via Midtrans or Xendit.
            </p>
          </div>
          <NeuButton href="/billing" variant="subtle" size="lg" className="shrink-0">
            Open Billing Top-Up
          </NeuButton>
        </NeuCard>
      </main>

      <PublicFooter variant="compact" />
    </>
  );
}

