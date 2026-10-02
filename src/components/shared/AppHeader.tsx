'use client';

import { Zap } from 'lucide-react';

interface AppHeaderProps {
  title?: string;
  subtitle?: string;
}

export function AppHeader({ title = "Megatron's", subtitle }: AppHeaderProps) {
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
        <div className="flex items-center gap-1">
          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Online
          </span>
        </div>
      </div>
    </header>
  );
}
