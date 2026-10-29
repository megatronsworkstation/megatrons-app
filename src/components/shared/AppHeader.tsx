'use client';

import React, { useState, useEffect } from 'react';
import { ShoppingCart, WifiOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { Logo } from '@/components/brand/logo';
import { ThemeSwitch } from '@/components/shared/ThemeSwitch';
import { useOnline } from '@/lib/device';
import { cn } from '@/lib/utils';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
  className?: string;
}

export function AppHeader({ title = "Megatron's", subtitle = "Workstation", className }: AppHeaderProps) {
  const { isAuthenticated, user } = useAuth();
  const { items, setIsDrawerOpen } = useCart();
  const online = useOnline();
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollHeight = document.documentElement.scrollHeight;
      const clientHeight = window.innerHeight;

      // Always show near the very top of the page
      if (currentScrollY <= 10) {
        setIsVisible(true);
        lastScrollY = Math.max(0, currentScrollY);
        return;
      }

      // Prevent iOS rubber-banding past the bottom of the document
      if (currentScrollY + clientHeight >= scrollHeight - 10) {
        return;
      }

      const diff = currentScrollY - lastScrollY;

      // Ignore micro-scrolls to prevent jitter
      if (Math.abs(diff) < 6) {
        return;
      }

      if (diff > 0 && currentScrollY > 50) {
        // Scrolling down -> hide
        setIsVisible(false);
      } else if (diff < 0) {
        // Scrolling up -> show
        setIsVisible(true);
      }

      lastScrollY = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-xl pt-[env(safe-area-inset-top)] transition-transform duration-300 ease-in-out focus-within:translate-y-0',
        isVisible ? 'translate-y-0' : '-translate-y-full',
        className,
      )}
    >
      <div className="mx-auto max-w-lg flex items-center justify-between py-3 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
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
        <div className="flex items-center gap-1">
          <ThemeSwitch />

          {isAuthenticated && (
            <button
              onClick={() => setIsDrawerOpen(true)}
              aria-label={itemCount > 0 ? `Open cart, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}` : 'Open cart'}
              className="relative -mr-1 flex h-9 w-9 items-center justify-center rounded-[10px] text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg active:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:h-11 touch:w-11"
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

      {/* Offline: what still works and what doesn't */}
      {!online && (
        <div role="status" className="bg-danger-soft border-t border-line px-4 py-2">
          <div className="mx-auto max-w-lg flex items-start gap-2.5">
            <WifiOff className="w-4 h-4 mt-0.5 shrink-0 text-danger" aria-hidden />
            <p className="text-xs leading-snug text-fg">
              <span className="font-semibold">You&apos;re offline.</span>{' '}
              <span className="text-fg-2">You&apos;re seeing what last loaded. Payments and receipts can&apos;t be sent until you reconnect.</span>
            </p>
          </div>
        </div>
      )}

      {/* Profile Completion Banner */}
      {user && !user.profileComplete && (
        <div className="bg-warning-soft border-t border-line px-4 py-2">
          <div className="mx-auto max-w-lg flex items-center justify-between gap-3">
            <p className="text-xs text-warning">
              Please complete your profile to make purchases.
            </p>
            <a href="/profile" className="-my-2 shrink-0 inline-flex min-h-9 items-center text-xs font-semibold text-fg hover:underline underline-offset-2 touch:min-h-11">
              Complete Now &rarr;
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
