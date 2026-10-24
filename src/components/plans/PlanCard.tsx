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
  /** The Book / Get Started button. */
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
        className="p-4 cursor-pointer flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between transition-colors hover:bg-surface-2/60 active:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-fg"
        onClick={onToggle}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        <div className="flex-1 flex items-center gap-3">
          <PlanIcon plan={planIconSource(plan)} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                <h3 className="font-display font-semibold text-fg">{plan.name}</h3>
                {vip && <VipBadge />}
              </div>
              <ChevronDown className={`w-5 h-5 shrink-0 text-fg-3 transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </div>
            {plan.description && <p className="mt-0.5 text-xs text-fg-2 line-clamp-1">{plan.description}</p>}
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-4 mt-2 sm:mt-0">
          <div className="text-left sm:text-right">
            <div className="font-mono font-semibold text-fg">{plan.priceKobo === 0 ? 'Custom' : formatKobo(plan.priceKobo)}</div>
            <div className="text-xs text-fg-3">{plan.durationLabel}</div>
          </div>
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
        <div key={i} className="rounded-2xl border border-line bg-surface p-4 space-y-4">
          <Skeleton className="h-4 w-32" />
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-3 w-24 bg-surface-2" />
            </div>
            <Skeleton className="h-9 w-20 rounded-[10px]" />
          </div>
        </div>
      ))}
    </div>
  );
}
