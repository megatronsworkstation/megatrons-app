import type { LucideIcon } from 'lucide-react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

/** Loading placeholder in the shape of what is coming. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn('block animate-pulse rounded-md bg-surface-3', className)} />;
}

/** Something that loaded fine but has nothing in it yet. */
export function EmptyState({
  icon: Icon,
  title,
  children,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-col items-center gap-2.5 px-6 py-10 text-center', className)}>
      <span className="flex size-12 items-center justify-center rounded-full bg-surface-2">
        <Icon className="size-[22px] text-accent-fg" aria-hidden />
      </span>
      <p className="font-display text-base font-semibold text-fg">{title}</p>
      {children ? <p className="max-w-xs text-sm leading-relaxed text-fg-2">{children}</p> : null}
      {action}
    </div>
  );
}

/** A fetch that failed: what failed, why it might have, and a way to try again. */
export function ErrorState({
  title,
  children,
  onRetry,
  retrying,
  compact,
  className,
}: {
  title: string;
  children?: React.ReactNode;
  onRetry?: () => void;
  retrying?: boolean;
  compact?: boolean;
  className?: string;
}) {
  if (compact) {
    return (
      <div role="alert" className={cn('flex items-center gap-3 rounded-xl bg-danger-soft p-3', className)}>
        <WifiOff className="size-4 shrink-0 text-danger" aria-hidden />
        <p className="min-w-0 flex-1 text-[13px] leading-snug text-fg">
          <span className="font-semibold">{title}</span>
          {children ? <span className="text-fg-2"> {children}</span> : null}
        </p>
        {onRetry ? (
          <Button size="sm" variant="secondary" onClick={onRetry} disabled={retrying} className="shrink-0">
            <RefreshCw className={cn(retrying && 'animate-spin')} /> Retry
          </Button>
        ) : null}
      </div>
    );
  }
  return (
    <div role="alert" className={cn('flex flex-col items-center gap-2.5 px-6 py-10 text-center', className)}>
      <span className="flex size-12 items-center justify-center rounded-full bg-danger-soft">
        <WifiOff className="size-[22px] text-danger" aria-hidden />
      </span>
      <p className="font-display text-base font-semibold text-fg">{title}</p>
      {children ? <p className="max-w-xs text-sm leading-relaxed text-fg-2">{children}</p> : null}
      {onRetry ? (
        <Button variant="secondary" onClick={onRetry} disabled={retrying} className="mt-1">
          <RefreshCw className={cn(retrying && 'animate-spin')} /> {retrying ? 'Retrying...' : 'Try Again'}
        </Button>
      ) : null}
    </div>
  );
}

/** Upload progress, 0 to 1. */
export function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between text-xs text-fg-2">
        <span>{label}</span>
        <span className="font-mono">{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface-3"
      >
        <div className="h-full rounded-full bg-accent-fg transition-[width] duration-200" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
