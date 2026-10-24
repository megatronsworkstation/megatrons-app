'use client';

import { ShoppingCart } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { Logo } from '@/components/brand/logo';
import { ThemeSwitch } from '@/components/shared/ThemeSwitch';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
}

export function AppHeader({ title = "Megatron's", subtitle }: AppHeaderProps) {
  const { isAuthenticated, user } = useAuth();
  const { items, setIsDrawerOpen } = useCart();

  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-xl">
      <div className="mx-auto max-w-lg flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-9 h-9 rounded-[10px] bg-accent text-on-accent">
            <Logo className="h-5 w-[18px]" />
          </div>
          <div>
            <h1 className="font-display text-[15px] font-semibold text-fg leading-tight">{title}</h1>
            {subtitle && (
              <p className="text-xs text-fg-3 leading-tight">{subtitle}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-success bg-success-soft px-2 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            Online
          </span>

          <ThemeSwitch />

          {isAuthenticated && (
            <button
              onClick={() => setIsDrawerOpen(true)}
              aria-label="Open cart"
              className="relative p-2 -mr-2 text-fg-2 hover:text-fg transition-colors rounded-[10px] hover:bg-surface-2"
            >
              <ShoppingCart className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute top-0 right-0 min-w-4 h-4 px-1 bg-accent text-on-accent text-[10px] font-bold rounded-full flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Profile Completion Banner */}
      {user && !user.profileComplete && (
        <div className="bg-warning-soft border-t border-line px-4 py-2">
          <div className="mx-auto max-w-lg flex items-center justify-between gap-3">
            <p className="text-xs text-warning">
              Please complete your profile to make purchases.
            </p>
            <a href="/profile" className="shrink-0 text-xs font-semibold text-fg hover:underline underline-offset-2">
              Complete Now &rarr;
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
