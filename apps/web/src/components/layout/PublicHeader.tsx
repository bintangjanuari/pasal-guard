import Link from 'next/link';
import { BrandMark } from '../ui/BrandMark';
import { NeuButton } from '../ui/NeuButton';

interface PublicHeaderProps {
  activeNav?: 'pricing' | 'legal' | 'none';
  minimal?: boolean;
}

const NAV_ITEMS = [
  { href: '/#simulator', label: 'Simulator', key: 'simulator' },
  { href: '/#workflow', label: 'How It Works', key: 'workflow' },
  { href: '/#features', label: 'Features', key: 'features' },
  { href: '/pricing', label: 'Pricing', key: 'pricing' },
  { href: '/terms', label: 'Legal', key: 'legal' },
] as const;

export function PublicHeader({
  activeNav = 'none',
  minimal = false,
}: PublicHeaderProps) {
  return (
    <header className="sticky top-0 z-[100] bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-lg py-md flex items-center justify-between gap-lg">
        <BrandMark href="/" />

        {!minimal ? (
          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-xl"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = item.key === activeNav;
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`cursor-pointer font-label text-label-md transition-colors duration-state-change ${
                    isActive
                      ? 'text-light-primary border-b-2 border-accent pb-xs'
                      : 'text-light-on-surface-variant hover:text-light-primary'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        ) : null}

        <div className="flex items-center gap-md">
          {!minimal ? (
            <Link
              href="/login"
              className="hidden sm:inline-flex cursor-pointer font-label text-label-md text-light-on-surface hover:text-light-primary transition-colors duration-state-change px-md py-sm"
            >
              Sign In
            </Link>
          ) : null}
          <NeuButton href="/dashboard" size="sm" className="shrink-0 md:px-lg">
            Scan Free
          </NeuButton>
        </div>
      </div>
    </header>
  );
}

