import Link from 'next/link';
import { BrandMark } from '../ui/BrandMark';

interface PublicFooterProps {
  variant?: 'full' | 'compact';
  activeLegal?: 'privacy' | 'terms';
}

export function PublicFooter({
  variant = 'compact',
  activeLegal,
}: PublicFooterProps) {
  if (variant === 'compact') {
    return (
      <footer className="bg-light-surface border-t border-light-outline-variant py-xl">
        <div className="max-w-7xl mx-auto px-lg flex flex-col sm:flex-row items-center justify-between gap-md">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Copyright 2026 PasalGuard Indonesia. All rights reserved.
          </span>
          <div className="flex items-center gap-lg font-body text-body-sm text-light-on-surface-variant">
            <Link
              href="/privacy"
              className={
                activeLegal === 'privacy'
                  ? 'text-light-primary'
                  : 'hover:text-light-primary'
              }
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className={
                activeLegal === 'terms'
                  ? 'text-light-primary'
                  : 'hover:text-light-primary'
              }
            >
              Terms of Use
            </Link>
            <a
              href="mailto:support@pasalguard.id"
              className="hover:text-light-primary"
            >
              support@pasalguard.id
            </a>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-light-surface border-t border-light-outline-variant py-2xl">
      <div className="max-w-7xl mx-auto px-lg grid grid-cols-1 md:grid-cols-12 gap-xl">
        <div className="md:col-span-4 flex flex-col gap-md">
          <BrandMark href="/" size="sm" />
          <p className="font-body text-body-sm text-light-on-surface-variant">
            AI Contract &amp; SPK Reviewer for Indonesian agencies, software
            houses, SMEs, and freelancers.
          </p>
        </div>

        <div className="md:col-span-2 flex flex-col gap-sm">
          <span className="font-label text-label-md text-light-on-surface">
            Product
          </span>
          <Link
            href="/#simulator"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            Red-Flag Simulator
          </Link>
          <Link
            href="/pricing"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            Pricing &amp; Credits
          </Link>
          <Link
            href="/dashboard"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            Dashboard
          </Link>
          <Link
            href="/templates"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            Safe Clause Library
          </Link>
        </div>

        <div className="md:col-span-3 flex flex-col gap-sm">
          <span className="font-label text-label-md text-light-on-surface">
            Solutions
          </span>
          <Link
            href="/#features"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            SPK Reviewer for Agencies
          </Link>
          <Link
            href="/#features"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            Freelance NDA &amp; IP Guard
          </Link>
          <Link
            href="/contracts/compare"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            Vendor Diff Checker
          </Link>
        </div>

        <div className="md:col-span-3 flex flex-col gap-sm">
          <span className="font-label text-label-md text-light-on-surface">
            Legal &amp; Contact
          </span>
          <Link
            href="/privacy"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            Privacy Policy &amp; AES-256
          </Link>
          <Link
            href="/terms"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            Terms of Use (AI Disclaimer)
          </Link>
          <a
            href="mailto:support@pasalguard.id"
            className="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary"
          >
            support@pasalguard.id
          </a>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-lg pt-xl mt-xl border-t border-light-outline-variant flex flex-col sm:flex-row items-center justify-between gap-md">
        <span className="font-body text-body-sm text-light-on-surface-variant">
          Copyright 2026 PasalGuard Indonesia. All rights reserved.
        </span>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          AI Pre-Review Assistant · Not Legal Counsel
        </span>
      </div>
    </footer>
  );
}

