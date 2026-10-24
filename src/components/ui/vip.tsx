import { Crown } from 'lucide-react';
import { cn } from '@/lib/utils';

/** VIP plans by type, or by title for older data and plan snapshots. */
export function isVipPlan(plan: { type?: string; title?: string; name?: string }): boolean {
  return plan.type === 'VIP' || /\bvip\b/i.test(plan.title ?? plan.name ?? '');
}

/** The gold crown chip shown on VIP plans. Pair with the `vip-surface` card style. */
export function VipBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[22px] shrink-0 items-center gap-1 rounded-full border border-vip-gold/40 bg-vip-gold/15 px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-vip-gold',
        className,
      )}
    >
      <Crown className="size-3" aria-hidden />
      VIP
    </span>
  );
}
