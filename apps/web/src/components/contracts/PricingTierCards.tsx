import { Check } from 'lucide-react';
import { NeuButton } from '../ui/NeuButton';
import { NeuCard } from '../ui/NeuCard';
import { StatusBadge } from '../ui/StatusBadge';

export interface PricingTier {
  tag: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  ctaLabel: string;
  ctaHref: string;
  highlighted?: boolean;
  badge?: string;
}

const DEFAULT_TIERS: PricingTier[] = [
  {
    tag: 'FREEMIUM',
    price: 'Rp 0',
    period: '/ month',
    description: '2 free document scans every month for solo freelancers.',
    features: [
      '2 credits renewed monthly',
      'Contract Health Score (0–100)',
      'PDF & DOCX up to 15 MB',
    ],
    ctaLabel: 'Claim Free Credits',
    ctaHref: '/register',
  },
  {
    tag: 'TOP-UP CREDIT PACK',
    price: 'Rp 99k',
    period: '/ 10 credits',
    description: 'One-time top-up via QRIS or Virtual Account. Credits never expire.',
    features: [
      '10 full contract analyses + OCR',
      'Moderate & Strict 1-Click Rewriter',
      'v1 vs v2 Diff Checker + PDF Export',
    ],
    ctaLabel: 'Top Up 10 Credits',
    ctaHref: '/billing',
    highlighted: true,
    badge: 'Best Value',
  },
  {
    tag: 'AGENCY & SME',
    price: 'Rp 399k',
    period: '/ 50 credits',
    description: 'Shared workspace for software houses, creative agencies, and SMEs.',
    features: [
      '50 contract credits + team sharing',
      'Role-based seats (Owner, Admin, Member)',
      '30-day auto-delete & private storage',
    ],
    ctaLabel: 'Top Up Agency Pack',
    ctaHref: '/billing',
  },
];

export function PricingTierCards({ tiers = DEFAULT_TIERS }: { tiers?: PricingTier[] }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-xl items-stretch">
      {tiers.map((tier) => (
        <NeuCard
          key={tier.tag}
          as="article"
          variant="raised"
          padding="xl"
          highlighted={tier.highlighted}
          className="flex flex-col justify-between gap-lg h-full"
        >
          <div className="flex flex-col gap-md">
            <div className="flex items-center justify-between gap-sm">
              <span
                className={`font-mono text-mono-sm ${
                  tier.highlighted ? 'text-light-primary' : 'text-light-on-surface-variant'
                }`}
              >
                {tier.tag}
              </span>
              {tier.badge ? (
                <StatusBadge label={tier.badge} tone="solid-danger" />
              ) : null}
            </div>

            <div className="flex items-center gap-xs">
              <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface tabular-nums">
                {tier.price}
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {tier.period}
              </span>
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant">
              {tier.description}
            </p>

            <ul className="flex flex-col gap-sm pt-md border-t border-light-outline-variant">
              {tier.features.map((feat) => (
                <li
                  key={feat}
                  className="flex items-center gap-sm font-body text-body-sm text-light-on-surface"
                >
                  <Check className="w-4 h-4 text-success shrink-0" aria-hidden="true" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>

          <NeuButton
            href={tier.ctaHref}
            variant={tier.highlighted ? 'primary' : 'secondary'}
            size="lg"
            className="w-full"
          >
            {tier.ctaLabel}
          </NeuButton>
        </NeuCard>
      ))}
    </div>
  );
}

