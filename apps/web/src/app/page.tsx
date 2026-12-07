import Link from 'next/link';
import {
  ArrowLeftRight,
  ChevronRight,
  ClipboardCheck,
  Columns2,
  Copy,
  Lock,
  Upload,
  UploadCloud,
} from 'lucide-react';
import { PricingTierCards } from '@/components/contracts/PricingTierCards';
import { RedFlagSimulator } from '@/components/contracts/RedFlagSimulator';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { NeuButton } from '@/components/ui/NeuButton';
import { NeuCard } from '@/components/ui/NeuCard';
import { RiskScoreRing } from '@/components/ui/RiskScoreRing';
import { StatusBadge } from '@/components/ui/StatusBadge';

const WORKFLOW_NODES = [
  {
    code: 'NODE_01',
    title: 'Upload & Set Role',
    description:
      'Drop any PDF or DOCX (up to 15 MB, including OCR scans) and select whether you are the Vendor or Client.',
    Icon: UploadCloud,
  },
  {
    code: 'NODE_02',
    title: 'AI Clause & Risk Scan',
    description:
      'Our legal-context engine scores the agreement (0–100) and highlights risky clauses directly inside the document.',
    Icon: ClipboardCheck,
  },
  {
    code: 'NODE_03',
    title: 'Rewrite & Compare v2',
    description:
      'Copy Moderate or Strict counter-clauses, export a PDF summary, and run diff checks when the client sends v2.',
    Icon: ArrowLeftRight,
  },
];

const TESTIMONIALS = [
  {
    quote:
      '"Caught a hidden pay-when-paid clause in a corporate SPK that would have delayed our Rp 180M milestone by four months. The moderate rewrite was accepted on the first email."',
    initials: 'DW',
    name: 'Dimas Wijaya',
    role: 'Founder, Karsa Digital Jakarta',
  },
  {
    quote:
      '"As a solo UI/UX consultant, hiring a lawyer for every Rp 25M project wasn\'t realistic. PasalGuard flags IP transfer traps in 30 seconds."',
    initials: 'NP',
    name: 'Nadia Putri',
    role: 'Independent Product Designer',
  },
  {
    quote:
      '"The v1 vs v2 diff viewer saved our procurement team hours. A vendor quietly removed the warranty cap in the second PDF, and it lit up immediately."',
    initials: 'AR',
    name: 'Arief Rahman',
    role: 'Operations Lead, Mitra Logistik',
  },
];

const FAQS = [
  {
    q: 'Does PasalGuard replace a licensed Indonesian lawyer?',
    a: 'No. PasalGuard is an AI pre-review assistant designed to highlight commercial red flags and suggest standard negotiation wording. For high-stakes disputes or litigation, always consult a licensed advocate.',
    open: true,
  },
  {
    q: 'Are our confidential client contracts used to train AI models?',
    a: 'Never. All uploaded PDF and DOCX files are encrypted with AES-256 at rest, processed via Zero Data Retention LLM endpoints, and can be set to auto-delete after 30 days.',
  },
  {
    q: 'Can it read scanned PDF contracts?',
    a: 'Yes. Our worker pipeline automatically falls back to high-accuracy OCR when a PDF is a scanned image rather than selectable text.',
  },
];

const SPOKES = [
  { pos: 'top-6 left-6', dot: 'bg-error', label: 'NET 90 Pay' },
  { pos: 'top-6 right-6', dot: 'bg-error', label: 'IP Before Pay' },
  { pos: 'bottom-6 left-6', dot: 'bg-warning', label: 'Uncapped Fine' },
  { pos: 'bottom-6 right-6', dot: 'bg-success', label: '1-Click Rewrite' },
];

export default function LandingPage() {
  return (
    <>
      <PublicHeader />

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="schematic-grid py-3xl">
          <div className="max-w-7xl mx-auto px-lg grid grid-cols-1 lg:grid-cols-12 gap-2xl items-center">
            <div className="lg:col-span-6 flex flex-col gap-lg">
              <div className="inline-flex items-center gap-sm self-start rounded-full bg-light-surface px-md py-sm neu-raised-sm">
                <span className="w-2.5 h-2.5 rounded-full bg-accent" aria-hidden="true" />
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  INDONESIAN CONTRACT &amp; SPK INTELLIGENCE
                </span>
              </div>

              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface text-balance">
                Spot Hidden Contract Traps Before You Sign
              </h1>

              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                Upload any SPK, MOU, NDA, or vendor agreement. PasalGuard flags risky
                payment terms, premature IP transfers, and uncapped penalties in 30
                seconds—with 1-click negotiation rewrites.
              </p>

              <div className="flex flex-wrap items-center gap-md">
                <NeuButton href="/dashboard" variant="primary" size="lg">
                  <Upload className="w-5 h-5" aria-hidden="true" />
                  <span>Analyze Your Contract</span>
                </NeuButton>
                <NeuButton href="#simulator" variant="secondary" size="lg">
                  Try Interactive Demo
                </NeuButton>
              </div>

              <div className="grid grid-cols-3 gap-md pt-md">
                {[
                  ['20–45s', 'Full AI scan'],
                  ['AES-256', 'Zero AI training'],
                  ['3 Free', 'Starter credits'],
                ].map(([stat, label]) => (
                  <div key={stat} className="flex flex-col gap-xs">
                    <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
                      {stat}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Hub-and-Spoke Schematic Diagram */}
            <div className="lg:col-span-6 flex items-center justify-center">
              <div className="relative w-full max-w-lg rounded-lg bg-light-surface p-xl neu-raised">
                <svg
                  viewBox="0 0 420 340"
                  className="w-full h-auto"
                  role="img"
                  aria-label="Neumorphic hub and spoke contract risk schematic diagram"
                >
                  <defs>
                    <linearGradient id="flowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#EB5757" stopOpacity="0.25" />
                      <stop offset="50%" stopColor="#EB5757" stopOpacity="1" />
                      <stop offset="100%" stopColor="#EB5757" stopOpacity="0.25" />
                    </linearGradient>
                  </defs>
                  <path d="M 210 170 L 75 70" stroke="url(#flowGrad)" strokeWidth="2" strokeDasharray="6 6" fill="none" />
                  <path d="M 210 170 L 345 70" stroke="url(#flowGrad)" strokeWidth="2" strokeDasharray="6 6" fill="none" />
                  <path d="M 210 170 L 75 270" stroke="url(#flowGrad)" strokeWidth="2" strokeDasharray="6 6" fill="none" />
                  <path d="M 210 170 L 345 270" stroke="url(#flowGrad)" strokeWidth="2" strokeDasharray="6 6" fill="none" />
                  <circle cx="210" cy="170" r="98" stroke="#D1D9E6" strokeWidth="1.5" strokeDasharray="4 4" fill="none" />
                </svg>

                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <RiskScoreRing score={62} caption="3 Red Flags" size="lg" />
                </div>

                {SPOKES.map((spoke) => (
                  <div
                    key={spoke.label}
                    className={`absolute ${spoke.pos} rounded bg-light-surface px-md py-sm neu-raised-sm flex items-center gap-sm`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-full ${spoke.dot}`} aria-hidden="true" />
                    <span className="font-mono text-mono-sm text-light-on-surface">
                      {spoke.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Red-Flag Simulator */}
        <section id="simulator" className="py-3xl">
          <div className="max-w-7xl mx-auto px-lg flex flex-col gap-xl">
            <div className="flex flex-col gap-sm max-w-2xl">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                Interactive Red-Flag Contract Simulation
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Select a common clause from an Indonesian vendor SPK to inspect how
                PasalGuard scores risk and drafts a protective counter-clause.
              </p>
            </div>
            <RedFlagSimulator />
          </div>
        </section>

        {/* 3-Step Workflow */}
        <section id="workflow" className="py-3xl">
          <div className="max-w-7xl mx-auto px-lg flex flex-col gap-xl">
            <div className="flex flex-col gap-sm max-w-2xl">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                Three-Step Schematic Review Workflow
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                From raw PDF or scanned DOCX to negotiation-ready redlines in under a minute.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-xl items-stretch">
              {WORKFLOW_NODES.map(({ code, title, description, Icon }) => (
                <NeuCard key={code} as="article" variant="raised" padding="lg" className="flex flex-col gap-md h-full">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-full bg-light-surface neu-inset flex items-center justify-center text-light-primary">
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <span className="font-mono text-mono-sm text-light-primary">{code}</span>
                  </div>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">{title}</h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {description}
                  </p>
                </NeuCard>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-3xl">
          <div className="max-w-7xl mx-auto px-lg flex flex-col gap-xl">
            <div className="flex flex-col gap-sm max-w-2xl">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                Engineered for Indonesian Business Contracts
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Purpose-built tools that protect your cash flow, intellectual property, and delivery scope.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-xl items-stretch">
              <NeuCard
                as="article"
                variant="raised"
                padding="xl"
                className="lg:col-span-7 flex flex-col justify-between gap-lg"
              >
                <div className="flex items-start justify-between gap-md">
                  <div className="w-14 h-14 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-primary shrink-0">
                    <Columns2 className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <StatusBadge label="Core Workspace" tone="danger" />
                </div>
                <div className="flex flex-col gap-sm">
                  <h3 className="font-headline text-headline-md text-light-on-surface">
                    Split-Screen Contract Reviewer
                  </h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    Click any flagged risk card on the right to jump straight to the exact
                    highlighted paragraph in the viewer on the left. Switch between
                    Moderate and Strict rewrites in one click.
                  </p>
                </div>
                <div className="pt-sm">
                  <Link
                    href="/dashboard"
                    className="cursor-pointer font-label text-label-lg text-light-primary hover:underline inline-flex items-center gap-xs"
                  >
                    <span>Open Live Reviewer</span>
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </NeuCard>

              <div className="lg:col-span-5 flex flex-col gap-xl">
                <NeuCard as="article" variant="raised" padding="lg" className="flex flex-col gap-md flex-1">
                  <div className="w-12 h-12 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-primary">
                    <Copy className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">
                    Version Diff Checker (v1 vs v2)
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Spot silent edits before signing. Compare client-returned revisions
                    word-for-word to catch altered payment or termination terms.
                  </p>
                </NeuCard>

                <NeuCard as="article" variant="raised" padding="lg" className="flex flex-col gap-md flex-1">
                  <div className="w-12 h-12 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-primary">
                    <Lock className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <h3 className="font-headline text-headline-sm text-light-on-surface">
                    Zero Data Retention Encryption
                  </h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Files are encrypted at rest in private storage, never used to train
                    public AI models, and can be purged after review.
                  </p>
                </NeuCard>
              </div>
            </div>
          </div>
        </section>

        {/* Testimonials */}
        <section className="py-3xl">
          <div className="max-w-7xl mx-auto px-lg flex flex-col gap-xl">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface max-w-2xl">
              Trusted by Indonesian Agencies &amp; Consultants
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-xl items-stretch">
              {TESTIMONIALS.map((item) => (
                <NeuCard
                  key={item.name}
                  as="article"
                  variant="raised"
                  padding="lg"
                  className="flex flex-col justify-between gap-lg h-full"
                >
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {item.quote}
                  </p>
                  <div className="flex items-center gap-md pt-md border-t border-light-outline-variant">
                    <div className="w-10 h-10 rounded-full bg-light-surface neu-inset flex items-center justify-center font-label text-label-md text-light-primary">
                      {item.initials}
                    </div>
                    <div className="flex flex-col">
                      <span className="font-label text-label-md text-light-on-surface">
                        {item.name}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant">
                        {item.role}
                      </span>
                    </div>
                  </div>
                </NeuCard>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-3xl">
          <div className="max-w-7xl mx-auto px-lg flex flex-col gap-xl">
            <div className="flex flex-col gap-sm max-w-2xl">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                Simple Credit &amp; Team Pricing
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Start free with starter credits, top up on demand via QRIS or Virtual
                Account, or scale with your agency.
              </p>
            </div>
            <PricingTierCards />
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="py-3xl">
          <div className="max-w-4xl mx-auto px-lg flex flex-col gap-xl">
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-center">
              Frequently Asked Questions
            </h2>
            <div className="flex flex-col gap-md">
              {FAQS.map((faq) => (
                <details
                  key={faq.q}
                  className="rounded bg-light-surface p-lg neu-raised cursor-pointer"
                  open={faq.open}
                >
                  <summary className="font-headline text-headline-sm text-light-on-surface list-none flex items-center justify-between gap-md">
                    <span>{faq.q}</span>
                    <span className="font-mono text-mono-md text-light-primary">+</span>
                  </summary>
                  <p className="font-body text-body-md text-light-on-surface-variant pt-md">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="py-3xl">
          <div className="max-w-5xl mx-auto px-lg">
            <div className="rounded-lg bg-light-surface p-xl md:p-2xl neu-raised text-center flex flex-col items-center gap-lg">
              <span className="font-mono text-mono-sm text-light-primary">
                READY IN 30 SECONDS
              </span>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface text-balance max-w-2xl">
                Review Your Next SPK Before Signing on the Dotted Line
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant max-w-xl">
                Claim starter credits right on sign-up. No credit card required.
              </p>
              <NeuButton href="/register" variant="primary" size="lg">
                Upload Your First Contract
              </NeuButton>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter variant="full" />
    </>
  );
}

