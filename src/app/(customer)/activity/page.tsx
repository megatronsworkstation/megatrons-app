'use client';

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import {
  Calendar as CalendarIcon,
  Clock,
  List,
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useCustomerEventListener } from '@/context/RealtimeContext';
import { useCart } from '@/context/CartContext';
import { receiptOrders } from '@/components/activity/ReceiptUploadCard';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/state';
import { PlanIcon } from '@/components/ui/plan-icon';
import type { ApiPurchase, Page, UsageSession } from '@/types/api';

const formatDateSafe = (dateStr: string | null | undefined, fmt: string) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return '—';
    return format(d, fmt);
  } catch {
    return '—';
  }
};

const getSessionDateStr = (session: UsageSession): string => {
  if (session.startBusinessDate) return session.startBusinessDate;
  if (session.startedAt) {
    try {
      return format(new Date(session.startedAt), 'yyyy-MM-dd');
    } catch {
      return '';
    }
  }
  return '';
};

function isMultiDayPass(session: UsageSession): boolean {
  const plan = session.plan || session.planSnapshot;
  const durationUnit = plan?.durationUnit;
  const durationValue = plan?.durationValue ?? session.progress?.daysTotal ?? 1;
  const title = (plan?.title || plan?.name || '').toLowerCase();

  if (durationUnit === 'HOURS') return false;
  if (durationUnit === 'DAYS' && durationValue > 1) return true;
  if (
    title.includes('week') ||
    title.includes('month') ||
    title.includes('30-day') ||
    title.includes('7-day')
  ) {
    return true;
  }
  return false;
}

function ActivitySessionCard({
  session,
  formatDateSafe,
}: {
  session: UsageSession;
  formatDateSafe: (dateStr: string | null | undefined, fmt: string) => string;
}) {
  const isMulti = isMultiDayPass(session);

  // Daily or Hourly pass:
  // "Daily or hourly passes should just show the plan title, the date and time of usage, and on the far right a single pill tag saying used."
  if (!isMulti) {
    const isLive =
      session.status === 'ACTIVE' &&
      session.effectiveStatus !== 'EXPIRED' &&
      session.effectiveStatus !== 'TERMINATED' &&
      (!session.expiresAt || session.effectiveStatus === 'ACTIVE');
    return (
      <Card className="hover:border-line-strong transition-colors">
        <CardContent className="p-3 sm:p-3.5 flex items-center justify-between gap-3">
          <PlanIcon plan={session.plan || session.planSnapshot || {}} size="sm" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-fg truncate">
              {session.plan?.title || session.plan?.name || 'Workspace Session'}
            </p>
            <div className="flex items-center text-xs text-fg-2 mt-0.5">
              <CalendarIcon className="w-3.5 h-3.5 mr-1.5 text-fg-3 shrink-0" />
              <span className="truncate">{formatDateSafe(session.startedAt, 'MMM d, yyyy · h:mm a')}</span>
            </div>
          </div>
          <Badge variant={isLive ? 'success' : 'secondary'}>
            {isLive ? 'ACTIVE' : 'USED'}
          </Badge>
        </CardContent>
      </Card>
    );
  }

  // Weekly and Monthly Subscriptions:
  // "For weekly and monthly subscriptions, it should basically be the current structure of our weekly pass, but without the accordion elements. This means you should remove the note under neat that says timing is attendance based, and the button to expand the accordion."
  const plan = session.plan || session.planSnapshot;
  const daysUsed = session.progress?.daysUsed ?? session.daysUsed ?? 0;
  const totalDays = plan?.durationValue ?? session.progress?.daysTotal ?? 7;
  const daysRemaining = session.progress?.daysRemaining ?? Math.max(0, totalDays - daysUsed);
  const isCompleted =
    session.status === 'EXPIRED' ||
    session.status === 'TERMINATED' ||
    session.effectiveStatus === 'EXPIRED' ||
    session.effectiveStatus === 'TERMINATED' ||
    daysRemaining <= 0;
  const progressPercent = totalDays > 0 ? Math.min(100, Math.max(0, (daysUsed / totalDays) * 100)) : 0;

  const radius = 18;
  const circumference = 2 * Math.PI * radius; // ~113.1
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <Card className="hover:border-line-strong transition-colors">
      <CardContent className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
        <PlanIcon plan={plan || {}} size="sm" />
        {/* Left: Title & days remaining */}
        <div className="flex-1 min-w-0">
          <p className="text-sm sm:text-base font-semibold text-fg truncate">
            {plan?.title || plan?.name || 'Multi-Day Pass'}
          </p>
          {isCompleted ? (
            <p className="text-xs sm:text-sm font-medium text-fg-3 mt-0.5">
              {session.status === 'TERMINATED' ? 'Terminated' : 'Completed'}
            </p>
          ) : (
            <p className="text-xs sm:text-sm font-semibold text-accent-fg mt-0.5">
              {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'} remaining
            </p>
          )}
          <div className="flex items-center text-[11px] text-fg-3 mt-0.5">
            <CalendarIcon className="w-3 h-3 mr-1 text-fg-3 shrink-0" />
            <span>{formatDateSafe(session.startedAt, 'MMM d, yyyy · h:mm a')}</span>
          </div>
        </div>

        {/* Right: Circular Progress Ring (e.g. 11/30 or 3/7) */}
        <div className="shrink-0 flex items-center">
          <div className="relative w-12 h-12 flex items-center justify-center">
            <svg className="w-12 h-12 transform -rotate-90">
              <circle
                cx="24"
                cy="24"
                r={radius}
                className="text-surface-3"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="transparent"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                className={isCompleted ? 'text-line-strong' : 'text-accent-fg'}
                strokeWidth="3.5"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                stroke="currentColor"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono text-[10px] font-semibold text-fg">
                {daysUsed}/{totalDays}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function ActivityPage() {
  const [layoutMode, setLayoutMode] = useState<'list' | 'calendar'>('list');
  const [sessions, setSessions] = useState<UsageSession[]>([]);
  const [purchases, setPurchases] = useState<ApiPurchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [sessionsFailed, setSessionsFailed] = useState(false);
  const [purchasesFailed, setPurchasesFailed] = useState(false);
  const { ordersVersion } = useCart();

  // Calendar states
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [hoveredDateKey, setHoveredDateKey] = useState<string | null>(null);

  // The first load shows the spinner (loading starts true); realtime reloads update in place.
  const loadSessions = () =>
    fetchApi<Page<UsageSession>>('/me/sessions')
      .then((res) => {
        const loaded = res.items || [];
        setSessions(loaded);
        setSessionsFailed(false);

        // Default select the latest session date if nothing is selected yet
        if (loaded.length > 0) {
          const latestDate = getSessionDateStr(loaded[0]);
          if (latestDate) {
            setSelectedDateKey((prev) => prev || latestDate);
          }
        }
      })
      .catch((err) => {
        console.error('Failed to load sessions:', err);
        setSessionsFailed(true);
      })
      .finally(() => setLoading(false));

  // Purchases are only needed for orders whose receipt the customer can act on.
  const loadPurchases = () =>
    fetchApi<Page<ApiPurchase>>('/me/purchases')
      .then((res) => {
        setPurchases(res.items || []);
        setPurchasesFailed(false);
      })
      .catch((err) => {
        console.error('Failed to load purchases:', err);
        setPurchasesFailed(true);
      });

  useEffect(() => {
    loadSessions();
    loadPurchases();
  }, []);

  // A checkout just finished: show the new order (under review) without a reload.
  useEffect(() => {
    if (ordersVersion > 0) loadPurchases();
  }, [ordersVersion]);

  useCustomerEventListener('PURCHASE_REJECTED', () => {
    loadPurchases();
  });

  useCustomerEventListener('PURCHASE_VERIFIED', () => {
    loadPurchases();
  });

  useCustomerEventListener('SESSION_STARTED', () => {
    loadSessions();
  });

  useCustomerEventListener('CHECK_IN_RECORDED', () => {
    loadSessions();
  });

  useCustomerEventListener('SESSION_TERMINATED', () => {
    loadSessions();
  });

  useCustomerEventListener('SESSION_EXPIRED', () => {
    loadSessions();
  });

  // Group sessions by 'YYYY-MM-DD'
  const sessionsByDate = useMemo(() => {
    const map: Record<string, UsageSession[]> = {};
    for (const session of sessions) {
      const d = getSessionDateStr(session);
      if (d) {
        if (!map[d]) map[d] = [];
        map[d].push(session);
      }
    }
    return map;
  }, [sessions]);

  // Marked as USED instead of TERMINATED per user preference
  const getSessionBadge = (status: string) => {
    if (status === 'ACTIVE') {
      return {
        label: 'ACTIVE',
        className: 'bg-success-soft text-success border-success/30',
      };
    }
    return {
      label: 'USED',
      className: 'bg-surface-3 text-fg-2 border-line-strong',
    };
  };

  // Calendar calculations
  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfWeek = new Date(year, month, 1).getDay(); // 0 is Sunday
  const todayKey = format(new Date(), 'yyyy-MM-dd');

  const prevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const nextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const goToToday = () => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDateKey(todayKey);
  };

  const selectedSessions = selectedDateKey ? sessionsByDate[selectedDateKey] || [] : [];
  const orders = useMemo(() => receiptOrders(purchases), [purchases]);
  const ordersPendingVerification = orders.filter(
    (o) => o.status === 'PENDING_VERIFICATION' || o.status === 'AWAITING_RECEIPT',
  );

  return (
    <div className="max-w-lg mx-auto px-4 py-6 pb-24">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">Activity</h1>
          <p className="text-xs text-fg-2 mt-1">Review your workspace visits and active passes.</p>
        </div>

        {/* View Switcher Pills */}
        <div className="flex items-center bg-surface border border-line rounded-xl p-1">
          <button
            onClick={() => setLayoutMode('list')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:min-h-11',
              layoutMode === 'list'
                ? 'bg-accent text-on-accent font-semibold'
                : 'text-fg-2 hover:text-fg hover:bg-surface-2 active:bg-surface-3'
            )}
            aria-pressed={layoutMode === 'list'}
            title="List View"
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
          <button
            onClick={() => setLayoutMode('calendar')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-[9px] text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:min-h-11',
              layoutMode === 'calendar'
                ? 'bg-accent text-on-accent font-semibold'
                : 'text-fg-2 hover:text-fg hover:bg-surface-2 active:bg-surface-3'
            )}
            aria-pressed={layoutMode === 'calendar'}
            title="Calendar View"
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Calendar</span>
          </button>
        </div>
      </div>

      {purchasesFailed && (
        <ErrorState compact title="Couldn't check your payments." className="mb-6" onRetry={loadPurchases}>
          Pending orders won&apos;t show until this loads.
        </ErrorState>
      )}

      {ordersPendingVerification.length > 0 && (
        <section className="mb-6 space-y-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-warning" />
            <h2 className="font-display text-sm font-semibold text-fg">Verifying Payments</h2>
          </div>
          <p className="text-xs text-fg-2">We are confirming your bank transfer with Nomba. Your pass will be ready for check-in once verified.</p>
          <div className="space-y-2">
            {ordersPendingVerification.map((order) => (
              <Card key={order.key} className="rounded-xl p-3 bg-surface border border-line">
                <div className="flex justify-between items-center">
                  <div className="space-y-0.5">
                    <div className="font-medium text-sm text-fg">{order.titles.join(' + ')}</div>
                    <div className="font-mono text-xs text-fg-3">Ref: {order.paymentReference}</div>
                  </div>
                  <Badge variant="warning">Verifying</Badge>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {loading ? (
        <div className="space-y-3 pl-4 border-l-2 border-line" aria-busy="true">
          <span className="sr-only">Loading your visits...</span>
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-line bg-surface p-3.5 flex items-center justify-between">
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-40 bg-surface-2" />
              </div>
              <Skeleton className="h-[22px] w-14 rounded-full" />
            </div>
          ))}
        </div>
      ) : sessionsFailed ? (
        <ErrorState
          title="Couldn't load your visits"
          onRetry={() => {
            setLoading(true);
            loadSessions();
          }}
        >
          Check your connection and try again.
        </ErrorState>
      ) : sessions.length === 0 ? (
        <EmptyState icon={Clock} title="No sessions yet">
          Your workspace visits will appear here once you check in.
        </EmptyState>
      ) : (
        <>
          {/* LIST VIEW */}
          {layoutMode === 'list' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3 pl-4 border-l-2 border-line"
            >
              {sessions.map((session) => (
                <div key={session.id} className="relative">
                  {/* Timeline dot */}
                  <div className="absolute -left-[21px] top-4 w-3 h-3 rounded-full bg-surface-3 border-2 border-bg flex items-center justify-center">
                    {session.status === 'ACTIVE' && (
                      <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                    )}
                  </div>

                  <ActivitySessionCard session={session} formatDateSafe={formatDateSafe} />
                </div>
              ))}
            </motion.div>
          )}

          {/* CALENDAR VIEW */}
          {layoutMode === 'calendar' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-5"
            >
              <Card className="overflow-hidden">
                <CardContent className="p-4">
                  {/* Calendar Month Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-base font-semibold text-fg">
                        {format(currentMonth, 'MMMM yyyy')}
                      </h2>
                      <button
                        onClick={goToToday}
                        className="text-[11px] px-2 py-0.5 rounded-md bg-surface-2 text-fg-2 hover:text-fg hover:bg-surface-3 active:bg-surface-3 border border-line transition-colors touch:min-h-11 touch:px-3"
                      >
                        Today
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={prevMonth}
                        className="flex size-8 items-center justify-center rounded-md text-fg-2 hover:text-fg hover:bg-surface-2 active:bg-surface-3 transition-colors touch:size-11"
                        aria-label="Previous Month"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={nextMonth}
                        className="flex size-8 items-center justify-center rounded-md text-fg-2 hover:text-fg hover:bg-surface-2 active:bg-surface-3 transition-colors touch:size-11"
                        aria-label="Next Month"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Weekday headers */}
                  <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d} className="text-[11px] font-semibold text-fg-3 uppercase tracking-wider py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  {/* Day cells */}
                  <div className="grid grid-cols-7 gap-1.5">
                    {/* Empty cells before month start */}
                    {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                      <div key={`empty-${i}`} className="h-10 rounded-lg touch:h-11" />
                    ))}

                    {/* Day number buttons */}
                    {Array.from({ length: daysInMonth }).map((_, i) => {
                      const dayNum = i + 1;
                      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                      const daySessions = sessionsByDate[dateKey] || [];
                      const hasSessions = daySessions.length > 0;
                      const hasActive = daySessions.some((s) => s.status === 'ACTIVE');
                      const isSelected = selectedDateKey === dateKey;
                      const isToday = dateKey === todayKey;
                      const isHovered = hoveredDateKey === dateKey;

                      return (
                        <div key={dateKey} className="relative">
                          <button
                            onClick={() => setSelectedDateKey(dateKey)}
                            aria-pressed={isSelected}
                            aria-label={`${format(new Date(year, month, dayNum), 'EEEE, MMMM d')}${hasSessions ? `, ${daySessions.length} ${daySessions.length === 1 ? 'session' : 'sessions'}` : ''}`}
                            onMouseEnter={() => setHoveredDateKey(dateKey)}
                            onMouseLeave={() => setHoveredDateKey(null)}
                            className={cn(
                              'w-full h-10 rounded-lg text-xs font-medium flex flex-col items-center justify-center relative transition-all touch:h-11 active:scale-95',
                              // Base styling
                              hasSessions
                                ? 'border border-accent-fg/40 bg-accent-soft text-accent-fg font-bold hover:border-accent-fg'
                                : 'border border-line bg-surface-2 text-fg-2 hover:bg-surface-3 hover:text-fg',
                              // Selection state
                              isSelected && 'border-transparent bg-accent text-on-accent font-bold hover:bg-accent',
                              // Today highlight
                              isToday && !isSelected && 'underline decoration-accent-fg decoration-2'
                            )}
                          >
                            <span>{dayNum}</span>
                            {hasSessions && (
                              <span
                                className={cn(
                                  'w-1.5 h-1.5 rounded-full mt-0.5',
                                  hasActive ? 'bg-success animate-pulse' : isSelected ? 'bg-on-accent' : 'bg-accent-fg'
                                )}
                              />
                            )}
                          </button>

                          {/* Hover Tooltip / Preview */}
                          <AnimatePresence>
                            {isHovered && hasSessions && (
                              <motion.div
                                initial={{ opacity: 0, y: 5 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 5 }}
                                transition={{ duration: 0.15 }}
                                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 pointer-events-none w-48 bg-surface border border-line-strong p-2.5 rounded-lg shadow-xl text-left"
                              >
                                <p className="text-[11px] font-semibold text-fg truncate">
                                  {daySessions[0]?.plan?.title || 'Workspace Session'}
                                </p>
                                <p className="text-[10px] text-fg-2 mt-0.5">
                                  Status: <span className={daySessions[0]?.status === 'ACTIVE' ? 'text-success' : 'text-fg-2 font-mono'}>
                                    {getSessionBadge(daySessions[0]?.status).label}
                                  </span>
                                </p>
                                {daySessions.length > 1 && (
                                  <p className="text-[10px] text-accent-fg mt-1">
                                    +{daySessions.length - 1} more on this day
                                  </p>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              {/* DETAILS UNDER CALENDAR */}
              <div className="pt-2">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-sm font-semibold text-fg flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-accent-fg" />
                    <span>
                      {selectedDateKey
                        ? formatDateSafe(`${selectedDateKey}T00:00:00`, 'EEEE, MMMM d, yyyy')
                        : 'Select a Date'}
                    </span>
                  </h3>
                  {selectedSessions.length > 0 && (
                    <Badge variant="secondary">
                      {selectedSessions.length} {selectedSessions.length === 1 ? 'Session' : 'Sessions'}
                    </Badge>
                  )}
                </div>

                {selectedSessions.length === 0 ? (
                  <Card>
                    <CardContent className="p-6 text-center text-fg-3 text-xs">
                      No workspace visits recorded for this day. Click on an outlined date to view session details.
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-2.5">
                    {selectedSessions.map((session) => (
                      <ActivitySessionCard
                        key={session.id}
                        session={session}
                        formatDateSafe={formatDateSafe}
                      />
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
