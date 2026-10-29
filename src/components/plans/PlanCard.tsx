'use client';

import { motion, AnimatePresence } from 'motion/react';
import { Check, ChevronDown, Crown } from 'lucide-react';
import { formatKobo, perkLabels } from '@/lib/helpers';
import { whatsappLink } from '@/lib/contact';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/state';
import { VipBadge, isVipPlan } from '@/components/ui/vip';
import { PlanIcon, planIconName, type PlanIconSource } from '@/components/ui/plan-icon';
import type { Plan, PlanType } from '@/types';
import type { ApiPlan } from '@/types/api';

export const CUSTOM_PACKAGE_ID = 'extra_custom';

export const PLAN_TYPES: { id: PlanType; label: string }[] = [
  { id: 'basic', label: 'Basic' },
  { id: 'vip', label: 'VIP' },
  { id: 'extras', label: 'Extras' },
];

/** Catalog plans grouped into the Basic / VIP / Extras tabs, plus the Custom Package. Add-ons live in the cart. */
export function toCatalogPlans(items: ApiPlan[], describe: (p: ApiPlan) => string): Plan[] {
  const plans: Plan[] = items
    .filter((p) => !p.title.toLowerCase().includes('add-on'))
    .map((p) => {
      let type: PlanType = 'basic';
      const lowerTitle = p.title.toLowerCase();

      if (isVipPlan(p)) {
        type = 'vip';
      } else if (lowerTitle.includes('custom') || lowerTitle.includes('hall') || lowerTitle.includes('capacity')) {
        type = 'extras';
      }

      return {
        id: p.id,
        name: p.title,
        description: describe(p),
        priceKobo: p.priceKobo,
        type,
        perks: perkLabels(p.perks),
        durationLabel: p.accessSummary,
        icon: p.icon,
        apiType: p.type,
        durationUnit: p.durationUnit,
        durationValue: p.durationValue,
      };
    });

  // Add the custom package explicitly since it can't be in the DB (price = 0)
  plans.push({
    id: CUSTOM_PACKAGE_ID,
    name: 'Custom Package',
    type: 'extras',
    priceKobo: 0,
    description: 'Reach out to us directly to create a customized plan tailored perfectly to your specific requirements.',
    perks: ['Dedicated Account Manager', 'Customized Layout', 'Flexible Scheduling', 'Volume Discounts'],
    durationLabel: 'Custom',
    icon: 'briefcase',
  });
  return plans;
}

export function planIconSource(plan: Plan): PlanIconSource {
  return { icon: plan.icon, type: plan.apiType, title: plan.name, durationUnit: plan.durationUnit, durationValue: plan.durationValue };
}

/** The cart line for a catalog plan: its id, price, VIP look and icon. */
export function cartLineFor(plan: Plan) {
  return {
    id: plan.id,
    name: plan.name,
    priceKobo: plan.priceKobo,
    type: 'plan' as const,
    premium: plan.type === 'vip',
    icon: planIconName(planIconSource(plan)),
  };
}

/** The custom package has no price or plan id: it is arranged with the team directly. */
export function contactAboutCustomPackage() {
  window.open(whatsappLink("Hi, I'd like to arrange a Custom Package at Megatron's Workstation."), '_blank', 'noopener,noreferrer');
}

/** Formats the duration string as "Duration: 4 hours", "Duration: 1 day", etc. */
export function formatPlanDurationText(plan: Plan): string {
  if (plan.id === CUSTOM_PACKAGE_ID || plan.durationLabel?.toLowerCase() === 'custom') {
    return 'Duration: Custom';
  }
  if (plan.durationValue && plan.durationUnit) {
    const isPlural = plan.durationValue !== 1;
    let unit = plan.durationUnit.toLowerCase().replace(/s$/, '');
    if (unit === 'hour') unit = isPlural ? 'hours' : 'hour';
    else if (unit === 'day') unit = isPlural ? 'days' : 'day';
    else if (unit === 'week') unit = isPlural ? 'weeks' : 'week';
    else if (unit === 'month') unit = isPlural ? 'months' : 'month';
    else unit = isPlural ? `${unit}s` : unit;
    return `Duration: ${plan.durationValue} ${unit}`;
  }
  if (plan.durationLabel) {
    if (plan.durationLabel.toLowerCase().startsWith('duration:')) {
      return plan.durationLabel;
    }
    return `Duration: ${plan.durationLabel}`;
  }
  return '';
}

/** Returns only the duration value (e.g. "4 hours", "1 day", "Custom"). */
export function getPlanDurationValue(plan: Plan): string {
  if (plan.id === CUSTOM_PACKAGE_ID || plan.durationLabel?.toLowerCase() === 'custom') {
    return 'Custom';
  }
  if (plan.durationValue && plan.durationUnit) {
    const isPlural = plan.durationValue !== 1;
    let unit = plan.durationUnit.toLowerCase().replace(/s$/, '');
    if (unit === 'hour') unit = isPlural ? 'hours' : 'hour';
    else if (unit === 'day') unit = isPlural ? 'days' : 'day';
    else if (unit === 'week') unit = isPlural ? 'weeks' : 'week';
    else if (unit === 'month') unit = isPlural ? 'months' : 'month';
    else unit = isPlural ? `${unit}s` : unit;
    return `${plan.durationValue} ${unit}`;
  }
  if (plan.durationLabel) {
    return plan.durationLabel.replace(/^duration:\s*/i, '');
  }
  return '';
}

/** Formats the price text to be placed inside the purchase button. */
export function planPriceLabel(plan: Plan): string {
  if (plan.priceKobo === 0 || plan.id === CUSTOM_PACKAGE_ID) {
    return 'Custom';
  }
  return `₦ ${(plan.priceKobo / 100).toLocaleString('en-NG')}`;
}

export function PlanTypeToggle({ value, onChange }: { value: PlanType; onChange: (type: PlanType) => void }) {
  return (
    <div className="bg-surface border border-line p-1 rounded-xl flex mb-6" role="group" aria-label="Plan type">
      {PLAN_TYPES.map((type) => (
        <button
          key={type.id}
          type="button"
          aria-pressed={value === type.id}
          onClick={() => onChange(type.id)}
          className={cn(
            'flex-1 inline-flex items-center justify-center gap-1.5 min-h-9 py-2 text-sm rounded-[9px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:min-h-11',
            value === type.id
              ? 'bg-accent text-on-accent font-semibold'
              : 'text-fg-2 hover:text-fg hover:bg-surface-2 active:bg-surface-3'
          )}
        >
          {type.id === 'vip' && <Crown className="w-3.5 h-3.5" aria-hidden />}
          {type.label}
        </button>
      ))}
    </div>
  );
}

export function PlanCard({
  plan,
  index,
  expanded,
  onToggle,
  action,
}: {
  plan: Plan;
  index: number;
  expanded: boolean;
  onToggle: () => void;
  /** The purchase/price button. */
  action: React.ReactNode;
}) {
  const vip = plan.type === 'vip';
  const detailsId = `plan-details-${plan.id}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className={cn('bg-surface border border-line rounded-2xl overflow-hidden', vip && 'vip-surface shadow-lg')}
    >
      {/* Pill Header (always visible) */}
      <div
        role="button"
        tabIndex={0}
        aria-expanded={expanded}
        aria-controls={detailsId}
        className="p-4 cursor-pointer flex flex-col gap-2.5 transition-colors hover:bg-surface-2/60 active:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-fg"
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        {/* Row 1: icon, plan title, and chevron bar on one row */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <PlanIcon plan={planIconSource(plan)} className="shrink-0" />
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
              <h3 className="font-display font-semibold text-fg truncate">{plan.name}</h3>
              {vip && <VipBadge />}
            </div>
          </div>
          <ChevronDown
            className={cn(
              'w-5 h-5 shrink-0 text-fg-3 transition-transform duration-200',
              expanded && 'rotate-180',
            )}
          />
        </div>

        {/* Row 2: duration and purchase button on the same line */}
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm text-fg-3">
            Duration: <span className="font-semibold text-fg">{getPlanDurationValue(plan)}</span>
          </p>
          {action}
        </div>
      </div>

      {/* Expandable Details */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            id={detailsId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-line overflow-hidden"
          >
            <div className="p-4 bg-surface-2">
              {plan.description && (
                <p className="text-sm text-fg-2 mb-4 leading-relaxed">
                  {plan.description}
                </p>
              )}
              <h4 className="text-[11px] font-semibold text-fg-3 uppercase tracking-[0.06em] mb-3">Included Perks</h4>
              <ul className="space-y-2">
                {perkLabels(plan.perks).map((feature, i) => (
                  <li key={i} className="flex items-start text-sm text-fg-2">
                    <Check className={cn('w-4 h-4 mr-2.5 shrink-0 mt-0.5', vip ? 'text-vip-gold' : 'text-accent-fg')} />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export function PlanListSkeleton() {
  return (
    <div className="grid gap-3" aria-busy="true">
      <span className="sr-only">Loading plans...</span>
      {[0, 1, 2].map((i) => (
        <div key={i} className="rounded-2xl border border-line bg-surface p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-lg" />
              <Skeleton className="h-4 w-28" />
            </div>
            <Skeleton className="size-5 rounded" />
          </div>
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="h-8 w-20 rounded-[10px]" />
          </div>
        </div>
      ))}
    </div>
  );
}
