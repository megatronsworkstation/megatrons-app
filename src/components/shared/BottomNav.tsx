'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, BookOpen, Activity, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

import { useAuth } from '@/context/AuthContext';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/catalog', label: 'Plans', icon: BookOpen },
  { href: '/activity', label: 'Activity', icon: Activity },
  { href: '/profile', label: 'Profile', icon: User },
];

export function BottomNav() {
  const pathname = usePathname();
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) return null;

  return (
    <nav
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-4 pt-6 pb-[max(14px,env(safe-area-inset-bottom))]"
      style={{ background: 'linear-gradient(to top, var(--bg) 55%, transparent)' }}
    >
      <div className="pointer-events-auto mx-auto max-w-lg">
        <div className="flex h-16 items-center rounded-full border border-line-strong bg-surface-2/95 p-1.5 shadow-xl backdrop-blur-xl">
          {NAV_ITEMS.map((item) => {
            const isActive =
              pathname === item.href || pathname?.startsWith(item.href + '/');
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'relative flex h-[52px] flex-1 flex-col items-center justify-center gap-[3px] rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg',
                  isActive ? 'text-accent-fg' : 'text-fg-3 hover:bg-surface-3/60 hover:text-fg active:bg-surface-3'
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-accent-soft rounded-full"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}
                <Icon className="h-[22px] w-[22px] relative z-10" />
                <span className={cn('text-[10px] relative z-10', isActive ? 'font-semibold' : 'font-medium')}>
                  {item.label}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
