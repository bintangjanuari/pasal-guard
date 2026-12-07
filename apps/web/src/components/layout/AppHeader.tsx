'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { BrandMark } from '../ui/BrandMark';

interface AppHeaderProps {
  credits?: number;
  userName?: string;
  userInitials?: string;
  activeContractId?: string;
  onLogout?: () => void;
}

export function AppHeader({
  credits = 0,
  userName = 'Workspace User',
  userInitials = 'PG',
  activeContractId,
  onLogout,
}: AppHeaderProps) {
  const pathname = usePathname();
  const navItems = [
    { href: '/dashboard', label: 'Contracts', match: '/dashboard' },
    {
      href: activeContractId ? `/contracts/${activeContractId}` : '/contracts/compare',
      label: activeContractId ? 'Active Review' : 'Diff Checker',
      match: '/contracts',
    },
    { href: '/templates', label: 'Clause Library', match: '/templates' },
    { href: '/billing', label: 'Billing', match: '/billing' },
    { href: '/settings', label: 'Settings', match: '/settings' },
  ];

  return (
    <header className="sticky top-0 z-[100] bg-light-surface border-b border-light-outline-variant">
      <div className="max-w-7xl mx-auto px-lg py-md flex items-center justify-between gap-lg">
        <div className="flex items-center gap-xl">
          <BrandMark href="/" size="sm" />

          <nav
            aria-label="Workspace Navigation"
            className="hidden md:flex items-center gap-lg"
          >
            {navItems.map((item) => {
              const isActive = pathname.startsWith(item.match);
              return (
                <Link
                  key={item.label}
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
        </div>

        <div className="flex items-center gap-md">
          <Link
            href="/billing"
            className="rounded-full bg-light-surface px-md py-sm neu-inset flex items-center gap-sm hover:opacity-90"
          >
            <span className="w-2 h-2 rounded-full bg-success" aria-hidden="true" />
            <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
              {credits} Credits Left
            </span>
          </Link>

          <div className="hidden sm:flex items-center gap-sm">
            <div className="w-9 h-9 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center font-label text-label-sm text-light-primary">
              {userInitials}
            </div>
            <span className="font-label text-label-md text-light-on-surface">
              {userName}
            </span>
          </div>

          {onLogout ? (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              className="cursor-pointer w-9 h-9 rounded-full bg-light-surface neu-raised-sm flex items-center justify-center text-light-on-surface-variant hover:text-light-primary"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}

