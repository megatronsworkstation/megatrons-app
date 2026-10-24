import {
  Armchair,
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck,
  CalendarDays,
  CalendarHeart,
  CalendarRange,
  Clock,
  Coffee,
  Crown,
  DoorOpen,
  Gem,
  Headphones,
  Hourglass,
  KeyRound,
  Laptop,
  Leaf,
  Lock,
  Mic,
  Monitor,
  Moon,
  Presentation,
  Rocket,
  Sparkles,
  Star,
  Sun,
  Sunrise,
  Sunset,
  Timer,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { isVipPlan } from '@/components/ui/vip';

/**
 * The icons the API can give a plan (`plan.icon`, also on purchase and session snapshots).
 * A static map keeps the bundle to these 32 icons rather than all of lucide.
 */
const PLAN_ICONS: Record<string, LucideIcon> = {
  clock: Clock,
  timer: Timer,
  hourglass: Hourglass,
  sun: Sun,
  sunrise: Sunrise,
  sunset: Sunset,
  moon: Moon,
  calendar: Calendar,
  'calendar-days': CalendarDays,
  'calendar-range': CalendarRange,
  'calendar-check': CalendarCheck,
  'calendar-heart': CalendarHeart,
  crown: Crown,
  gem: Gem,
  star: Star,
  sparkles: Sparkles,
  rocket: Rocket,
  briefcase: Briefcase,
  laptop: Laptop,
  monitor: Monitor,
  coffee: Coffee,
  users: Users,
  presentation: Presentation,
  'door-open': DoorOpen,
  armchair: Armchair,
  lock: Lock,
  'key-round': KeyRound,
  zap: Zap,
  leaf: Leaf,
  'building-2': Building2,
  mic: Mic,
  headphones: Headphones,
};

/** What we know about a plan, from the catalog, a cart line or a purchase/session snapshot. */
export interface PlanIconSource {
  icon?: string | null;
  type?: string;
  title?: string;
  name?: string;
  durationUnit?: string;
  durationValue?: number;
}

/**
 * The plan's own icon name when the API sent one we know, else one picked by kind. Legacy names such as
 * "calendar-week", "calendar-month" or "plus" aren't in the set, so they get the kind's icon.
 */
export function planIconName(plan: PlanIconSource): string {
  if (plan.icon && PLAN_ICONS[plan.icon]) return plan.icon;
  const title = (plan.title ?? plan.name ?? '').toLowerCase();
  if (plan.type === 'ADDON' || title.includes('add-on')) return 'lock';
  if (plan.type === 'CONFERENCE' || title.includes('hall') || title.includes('capacity')) return 'presentation';
  if (isVipPlan(plan)) return 'crown';
  if (plan.durationUnit === 'HOURS') return 'clock';
  if (plan.durationUnit === 'DAYS' && (plan.durationValue ?? 1) > 1) return 'calendar-days';
  return 'sun';
}

/**
 * A plan's icon in a small tile. VIP plans keep their premium look: a deep green tile with a gold
 * edge and a gold icon, wherever it appears.
 */
export function PlanIcon({
  plan,
  size = 'md',
  className,
}: {
  plan: PlanIconSource;
  size?: 'xs' | 'sm' | 'md';
  className?: string;
}) {
  const Icon = PLAN_ICONS[planIconName(plan)];
  const vip = isVipPlan(plan);
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-[10px]',
        size === 'xs' ? 'size-6 rounded-md' : size === 'sm' ? 'size-8' : 'size-10',
        vip ? 'vip-surface border' : 'bg-accent-soft text-accent-fg',
        className,
      )}
    >
      <Icon className={cn(size === 'xs' ? 'size-3.5' : size === 'sm' ? 'size-4' : 'size-5', vip && 'text-vip-gold')} />
    </span>
  );
}
