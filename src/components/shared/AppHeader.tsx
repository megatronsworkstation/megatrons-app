'use client';

import { Zap, ShoppingCart } from 'lucide-react';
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
  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/50 bg-zinc-950/80 backdrop-blur-xl">
      <div className="mx-auto max-w-lg flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-amber-500/15">
            <Zap className="h-4 w-4 text-amber-500" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-zinc-100 leading-tight">{title}</h1>
            {subtitle && (
              <p className="text-[10px] text-zinc-500 leading-tight">{subtitle}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Online
          </span>
          
          {isAuthenticated && (
            <button 
              onClick={() => setIsDrawerOpen(true)}
              className="relative p-2 -mr-2 text-zinc-400 hover:text-amber-500 transition-colors rounded-full hover:bg-zinc-900"
            >
              <ShoppingCart className="w-5 h-5" />
              {itemCount > 0 && (
                <span className="absolute top-0 right-0 w-4 h-4 bg-amber-500 text-zinc-950 text-[9px] font-bold rounded-full flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
      
      {/* Profile Completion Banner */}
      {user && !user.profileComplete && (
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 flex items-center justify-between">
          <p className="text-xs text-amber-500">
            Please complete your profile to make purchases.
          </p>
          <a href="/profile" className="text-xs font-semibold text-amber-400 hover:text-amber-300">
            Complete Now &rarr;
          </a>
        </div>
      )}
    </header>
  );
}
