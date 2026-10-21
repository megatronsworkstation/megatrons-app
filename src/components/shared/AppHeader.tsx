'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
}

export function AppHeader({ title = "Megatron's", subtitle }: AppHeaderProps) {
  const { isAuthenticated, user } = useAuth();
  const { items, setIsDrawerOpen } = useCart();

  const itemCount = items.reduce((total, item) => total + item.quantity, 0);

  // Keep this container width in sync with your page content wrapper
  const container = 'mx-auto w-full max-w-lg md:max-w-3xl lg:max-w-6xl px-4 sm:px-6';

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/50 bg-zinc-950/80 backdrop-blur-xl">
      <div className={`${container} flex items-center justify-between gap-3 py-3 md:py-4`}>
        {/* Brand */}
        <Link
          href="/"
          aria-label="Megatron's Workstation home"
          className="flex min-w-0 items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand md:gap-3"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand/15 md:h-10 md:w-10">
            <Image
              src="/images/megatron-icon.png"
              alt=""
              width={20}
              height={20}
              className="object-contain md:h-6 md:w-6"
            />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-bold leading-tight text-zinc-100 md:text-base">
              {title}
            </h1>
            {subtitle && (
              <p className="truncate text-[10px] leading-tight text-zinc-500 md:text-xs">
                {subtitle}
              </p>
            )}
          </div>
        </Link>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-400 md:text-xs">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
            Online
          </span>

          {isAuthenticated && (
            <button
              onClick={() => setIsDrawerOpen(true)}
              aria-label={`Open cart${itemCount > 0 ? `, ${itemCount} items` : ''}`}
              className="relative flex h-10 w-10 items-center justify-center rounded-full text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-brand md:h-11 md:w-11"
            >
              <ShoppingCart className="h-5 w-5 md:h-6 md:w-6" />
              {itemCount > 0 && (
                <span className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-brand-foreground">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Profile Completion Banner */}
      {user && !user.profileComplete && (
        <div className="border-t border-brand/20 bg-brand/10">
          <div className={`${container} flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2`}>
            <p className="text-xs text-brand md:text-sm">
              Please complete your profile to make purchases.
            </p>
            <Link
              href="/profile"
              className="text-xs font-semibold text-brand hover:text-brand/80 md:text-sm"
            >
              Complete Now &rarr;
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}