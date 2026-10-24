'use client';

import { Leaf, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useTheme, type ThemeChoice } from '@/lib/theme';
import { cn } from '@/lib/utils';

const THEMES: { id: Exclude<ThemeChoice, 'device'>; label: string; icon: LucideIcon }[] = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'brand', label: 'Brand', icon: Leaf },
];

/** Light, Dark or Brand (Megatron green) for this device: one button that moves to the next theme. */
export function ThemeSwitch({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const current = THEMES.find((t) => t.id === theme) ?? THEMES[0];
  const next = THEMES[(THEMES.indexOf(current) + 1) % THEMES.length];
  const Icon = current.icon;

  return (
    <button
      type="button"
      onClick={() => setTheme(next.id)}
      aria-label={`Theme: ${current.label}. Switch to ${next.label}`}
      title={`Theme: ${current.label}`}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-[10px] text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg active:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:h-11 touch:w-11',
        className,
      )}
    >
      <Icon className="h-[18px] w-[18px]" aria-hidden />
    </button>
  );
}
