'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { getGreeting, formatKobo } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';
import Link from 'next/link';
import { Badge, type BadgeProps } from '@/components/ui/badge';
import { Clock, Zap, Megaphone, Receipt, Plus, ChevronDown } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { fetchApi } from '@/lib/api';
import { whatsappLink } from '@/lib/contact';
import { useCart } from '@/context/CartContext';
import { useNow } from '@/lib/use-now';
import { cn } from '@/lib/utils';
import { ErrorState, Skeleton } from '@/components/ui/state';
import { VipBadge, isVipPlan } from '@/components/ui/vip';
import { PlanIcon, planIconName } from '@/components/ui/plan-icon';
import type { ActiveSessionResponse, ApiPlan, ApiPurchase, BusinessInfo, Page, UsageSession } from '@/types/api';

import { useCustomerEventListener } from '@/context/RealtimeContext';

import { SessionCountdown } from '@/components/dashboard/CountdownConcepts';
import { ActivePassCard } from '@/components/dashboard/ActivePassCard';
import { CustomerReceiptButton } from '@/components/activity/ReceiptModal';

export default function DashboardPage() {
  const router = useRouter();
  const { user } = useAuth();
  const { addItem, ordersVersion, openReceipt, openCart, activeCue, setActiveCue, openCue } = useCart();
  const [activeSession, setActiveSession] = useState<UsageSession | null>(null);
  const [todayCheckIn, setTodayCheckIn] = useState<ActiveSessionResponse['todayCheckIn']>(null);
  const [plans, setPlans] = useState<ApiPlan[]>([]);
  const [purchases, setPurchases] = useState<ApiPurchase[]>([]);
  const [allUserPurchases, setAllUserPurchases] = useState<ApiPurchase[]>([]);
  const [businessInfo, setBusinessInfo] = useState<BusinessInfo | null>(null);
  // Until the first load finishes, sections show skeletons rather than "nothing here" states.
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState({ session: false, purchases: false, plans: false });
  // Re-checks every 30s whether the session countdown has run out.
  const now = useNow(30_000);
  const [purchasesCollapsed, setPurchasesCollapsed] = useState(false);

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

  const getCountdownTarget = () => {
    if (!activeSession) return null;

    const isHourly = activeSession.plan?.durationUnit === 'HOURS';

    if (isHourly) {
      const sessionEnd = activeSession.currentAccessEndsAt || activeSession.expiresAt;
      if (businessInfo?.today?.closesAt && sessionEnd) {
        const sMs = new Date(sessionEnd).getTime();
        const cMs = new Date(businessInfo.today.closesAt).getTime();
        return new Date(Math.min(sMs, cMs)).toISOString();
      }
      return sessionEnd;
    }

    // Daily plan: countdown towards closing time / end of today (not 24 hours)
    if (businessInfo?.today?.closesAt) {
      return businessInfo.today.closesAt;
    }
    if (activeSession.todayClosingAt) {
      return activeSession.todayClosingAt;
    }
    if (activeSession.currentAccessEndsAt) {
      const accessDate = new Date(activeSession.currentAccessEndsAt);
      const today = new Date();
      if (accessDate.toDateString() === today.toDateString()) {
        return activeSession.currentAccessEndsAt;
      }
    }

    const endOfDay = new Date();
    endOfDay.setHours(23, 59, 59, 999);
    return endOfDay.toISOString();
  };
  
  const loadDashboard = (includePlans: boolean) =>
    Promise.allSettled([
      fetchApi<ActiveSessionResponse>('/me/sessions/active'),
      fetchApi<Page<ApiPurchase>>('/me/purchases'),
      fetchApi<BusinessInfo>('/info'),
      includePlans ? fetchApi<Page<ApiPlan>>('/plans') : Promise.resolve(null),
    ]).then(([sessionResult, purchasesResult, infoResult, plansResult]) => {
      let hasActiveSession = false;
      if (sessionResult.status === 'fulfilled') {
        const s = sessionResult.value.session;
        setActiveSession(s);
        setTodayCheckIn(sessionResult.value.todayCheckIn || null);
        if (s && s.status === 'ACTIVE' && s.effectiveStatus !== 'EXPIRED' && s.effectiveStatus !== 'TERMINATED') {
          hasActiveSession = true;
          setActiveCue('workspace');
        }
      } else {
        console.error('Failed to load active session:', sessionResult.reason);
      }

      if (purchasesResult.status === 'fulfilled') {
        // Pull last three purchases made, regardless of status
        const allPurchases = (purchasesResult.value.items || [])
          .slice()
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setPurchases(allPurchases.slice(0, 3));
        setAllUserPurchases(allPurchases);
        if (!hasActiveSession) {
          const hasPending = allPurchases.some((p) => p.status === 'PENDING');
          if (hasPending) {
            setActiveCue('verification');
          }
        }
      } else {
        console.error('Failed to load purchases:', purchasesResult.reason);
      }

      if (infoResult.status === 'fulfilled') {
        setBusinessInfo(infoResult.value);
      }

      if (plansResult.status === 'fulfilled' && plansResult.value) {
        const allPlans = plansResult.value.items || [];
        const basic4h = allPlans.find((p) =>
          p.title?.toLowerCase().includes('basic') && p.title?.includes('4'),
        );
        const vip4h = allPlans.find((p) =>
          p.title?.toLowerCase().includes('vip') && p.title?.includes('4'),
        );
        const suggested = [basic4h, vip4h].filter((p): p is ApiPlan => Boolean(p));
        setPlans(suggested.length > 0 ? suggested : allPlans.slice(0, 2));
      } else if (plansResult.status === 'rejected') {
        console.error('Failed to load plans:', plansResult.reason);
      }

      setFailed((prev) => ({
        session: sessionResult.status === 'rejected',
        purchases: purchasesResult.status === 'rejected',
        plans: includePlans ? plansResult.status === 'rejected' : prev.plans,
      }));
      setLoaded(true);
    });

  const reloadDashboardData = () => loadDashboard(false);
  const retryFailed = () => loadDashboard(failed.plans);

  const getPurchaseBadge = (purchase: ApiPurchase): { label: string; variant: BadgeProps['variant'] } => {
    if (purchase.status === 'VERIFIED') {
      if (purchase.usageSessionId) {
        if (purchase.sessionStatus === 'ACTIVE') {
          return { label: 'Checked In', variant: 'success' };
        }
        return { label: 'Completed', variant: 'secondary' };
      }
      return { label: 'Ready for Check-in', variant: 'default' };
    }
    if (purchase.status === 'PENDING_VERIFICATION') {
      return { label: 'Pending Verification', variant: 'warning' };
    }
    if (purchase.status === 'AWAITING_RECEIPT') {
      return { label: 'Awaiting Receipt', variant: 'secondary' };
    }
    if (purchase.status === 'COMPLETED' || purchase.status === 'USED') {
      return { label: 'Completed', variant: 'secondary' };
    }
    if (purchase.status === 'CANCELLED') {
      return { label: 'Cancelled', variant: 'secondary' };
    }
    if (purchase.status === 'REJECTED') {
      return { label: 'Rejected', variant: 'destructive' };
    }
    return { label: purchase.status || 'Unknown', variant: 'secondary' };
  };

  // New user onboarding check
  useEffect(() => {
    if (user && !user.profileComplete) {
      if (typeof window !== 'undefined') {
        const skipped = sessionStorage.getItem('mg_skipped_onboarding');
        if (!skipped) {
          router.replace('/onboarding');
        }
      }
    }
  }, [user, router]);

  // Continuity: auto-open cart if requested after login
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const shouldOpen = localStorage.getItem('mg_open_cart_after_login');
      if (shouldOpen === 'true') {
        localStorage.removeItem('mg_open_cart_after_login');
        const timer = setTimeout(() => {
          openCart();
        }, 300);
        return () => clearTimeout(timer);
      }
    }
  }, [openCart]);

  useEffect(() => {
    if (user) {
      loadDashboard(true);
    }
  }, [user]);

  // A checkout just finished: show the new order (under review) without a reload.
  useEffect(() => {
    if (ordersVersion > 0) loadDashboard(false);
  }, [ordersVersion]);

  // Instant update when staff verifies payment
  useCustomerEventListener('PURCHASE_VERIFIED', (event) => {
    setPurchases((prev) =>
      prev.map((p) =>
        p.id === event.purchaseId || p.paymentReference === event.paymentReference
          ? { ...p, status: 'VERIFIED' }
          : p,
      ),
    );
    reloadDashboardData();
  });

  // Instant update when payment is rejected
  useCustomerEventListener('PURCHASE_REJECTED', (event) => {
    setPurchases((prev) =>
      prev.filter(
        (p) =>
          p.id !== event.purchaseId && p.paymentReference !== event.paymentReference,
      ),
    );
    reloadDashboardData();
  });

  // Instant update when checked in or session starts
  useCustomerEventListener('SESSION_STARTED', () => {
    reloadDashboardData();
    openCue('workspace');
  });

  // Instant update when session terminates or expires -> trigger review cue
  useCustomerEventListener('SESSION_TERMINATED', () => {
    setActiveSession(null);
    setTodayCheckIn(null);
    reloadDashboardData();
    openCue('review');
  });
  useCustomerEventListener('SESSION_EXPIRED', () => {
    setActiveSession(null);
    setTodayCheckIn(null);
    reloadDashboardData();
    openCue('review');
  });


  // Active pass detection: either from an active usage session (hourly, daily, multi-day) or from a verified purchase
  const activePass = useMemo(() => {
    // 1. From an active usage session in usageSessions
    if (activeSession && activeSession.status === 'ACTIVE') {
      if (
        activeSession.effectiveStatus === 'EXPIRED' ||
        activeSession.effectiveStatus === 'TERMINATED'
      ) {
        return null;
      }
      if (activeSession.expiresAt && new Date(activeSession.expiresAt).getTime() <= now) {
        return null;
      }

      const p = activeSession.plan || activeSession.planSnapshot;
      const isHourly = p?.durationUnit === 'HOURS';
      const durationValue = p?.durationValue || 1;
      const matchingPurchase = allUserPurchases.find(
        (pur) => (pur.usageSessionId && pur.usageSessionId === activeSession.id) || pur.id === activeSession.purchaseId,
      );
      const purchaseId = matchingPurchase?.id || activeSession.purchaseId;

      if (isHourly) {
        const sessionEnd = activeSession.currentAccessEndsAt || activeSession.expiresAt;
        if (sessionEnd && new Date(sessionEnd).getTime() <= now) {
          return null;
        }
        return {
          plan: p,
          planTitle: p?.title || p?.name || 'Basic Hourly',
          totalDays: 1,
          daysUsed: 1,
          daysRemaining: 0,
          durationValue: durationValue,
          durationUnit: 'HOURS',
          expiresAt: activeSession.expiresAt,
          isHourly: true,
          status: 'active' as const,
          purchaseId,
        };
      }

      // Daily or multi-day pass
      const totalDays = activeSession.progress?.daysTotal || durationValue || 1;
      const daysUsed = activeSession.progress?.daysUsed ?? activeSession.daysUsed ?? 1;
      const daysRemaining = activeSession.progress?.daysRemaining ?? Math.max(0, totalDays - daysUsed);

      // If all days have been consumed:
      if (daysRemaining <= 0) {
        const target = getCountdownTarget();
        if (!target || new Date(target).getTime() <= now) {
          return null;
        }
      }

      return {
        plan: p,
        planTitle: p?.title || p?.name || 'Active Pass',
        totalDays: totalDays,
        daysUsed: daysUsed,
        daysRemaining: daysRemaining,
        durationValue: durationValue,
        durationUnit: p?.durationUnit || 'DAYS',
        expiresAt: activeSession.expiresAt,
        isHourly: false,
        status: totalDays > 1 && daysRemaining <= 1 ? ('ending' as const) : ('active' as const),
        purchaseId,
      };
    }

    // 2. From verified purchases waiting for initial check-in (no session created yet)
    const verifiedPass = allUserPurchases.find(
      (p) => p.status === 'VERIFIED' && !p.usageSessionId,
    );
    if (verifiedPass) {
      const p = verifiedPass.plan || verifiedPass.planSnapshot;
      const isHourly = p?.durationUnit === 'HOURS';
      const durationValue = p?.durationValue || 1;

      if (isHourly) {
        return {
          plan: p,
          planTitle: p?.title || p?.name || 'Hourly Pass',
          totalDays: 1,
          daysUsed: 0,
          daysRemaining: 1,
          durationValue: durationValue,
          durationUnit: 'HOURS',
          expiresAt: null,
          isHourly: true,
          status: 'ready' as const,
          purchaseId: verifiedPass.id,
        };
      }

      const totalDays = durationValue || 1;
      return {
        plan: p,
        planTitle: p?.title || p?.name || 'Active Pass',
        totalDays: totalDays,
        daysUsed: 0,
        daysRemaining: totalDays,
        durationValue: durationValue,
        durationUnit: p?.durationUnit || 'DAYS',
        expiresAt: null,
        isHourly: false,
        status: 'ready' as const,
        purchaseId: verifiedPass.id,
      };
    }

    return null;
  }, [activeSession, allUserPurchases, now]);

  // Determine if there is an active session running right now
  const hasActiveSession = (() => {
    if (!activeSession) return false;

    const isHourly = activeSession.plan?.durationUnit === 'HOURS';

    if (isHourly) {
      if (activeSession.effectiveStatus !== 'ACTIVE') return false;
      const target = getCountdownTarget();
      return Boolean(target && new Date(target).getTime() > now);
    }

    // Daily / Multi-day attendance plans:
    // User must be checked in today, and access deadline has not passed
    const isAttendingToday = Boolean(todayCheckIn != null || activeSession.progress?.attendingToday);
    if (!isAttendingToday) return false;
    if (activeSession.effectiveStatus === 'EXPIRED') return false;

    const target = getCountdownTarget();
    return Boolean(target && new Date(target).getTime() > now);
  })();

  if (!user) return null;

  const greeting = getGreeting();

  return (
    <div className="min-h-screen pb-20">
      <div className="max-w-lg mx-auto px-4 py-6">
        {/* Greeting Banner */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">
            {greeting}, <span className="text-accent-fg">{user.name?.split(' ')[0] || 'Member'}</span>
          </h1>
          <p className="text-fg-2 text-sm mt-1">{user.email}</p>
        </motion.div>

        {/* Active Session Countdown or No Active Session */}
        {!loaded ? (
          <div className="mb-6 rounded-2xl border border-line bg-surface p-5 space-y-3" aria-busy="true">
            <span className="sr-only">Loading your session...</span>
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-1.5 w-full bg-surface-2" />
          </div>
        ) : failed.session ? (
          <ErrorState compact title="Couldn't check your session." className="mb-6" onRetry={retryFailed}>
            Your pass may still be active.
          </ErrorState>
        ) : hasActiveSession && activeSession ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <SessionCountdown
              targetTime={getCountdownTarget() ?? null}
              startTime={todayCheckIn?.checkedInAt || activeSession.checkedInAt || activeSession.startedAt || activeSession.createdAt}
              planTitle={activePass?.planTitle || activeSession.plan?.title || activeSession.plan?.name || 'Active Pass'}
              isDaily={activeSession.plan?.durationUnit !== 'HOURS'}
            />
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="mb-6 overflow-hidden relative">
              <CardContent className="p-8 text-center">
                <span className="flex size-12 items-center justify-center rounded-full bg-surface-2 mx-auto mb-4">
                  <Clock className="w-[22px] h-[22px] text-accent-fg" />
                </span>
                <p className="font-display text-base font-semibold text-fg mb-1">No Active Session</p>
                <p className="text-fg-2 text-sm">
                  {activePass
                    ? "Check in at the desk to start today's session."
                    : 'Purchase a plan or scan your voucher at the desk to check in.'}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Active Pass Visual Card OR Plan Suggestions (shown when customer has no active pass) */}
        {activePass ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <ActivePassCard
              planTitle={activePass.planTitle}
              totalDays={activePass.totalDays}
              daysUsed={activePass.daysUsed}
              daysRemaining={activePass.daysRemaining}
              expiresAt={activePass.expiresAt}
              durationUnit={activePass.durationUnit}
              isHourly={activePass.isHourly}
              durationValue={activePass.durationValue}
              status={activePass.status}
              plan={activePass.plan}
              purchaseId={activePass.purchaseId}
              onOpenReceipt={activePass.purchaseId ? () => openReceipt(activePass.purchaseId!) : undefined}
            />
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <h2 className="font-display text-sm font-semibold text-fg mb-3 flex items-center">
              <Zap className="w-4 h-4 mr-2 text-accent-fg" />
              Suggestions
            </h2>
            {!loaded ? (
              <div className="space-y-2.5" aria-busy="true">
                <span className="sr-only">Loading suggestions...</span>
                {[0, 1].map((i) => (
                  <div key={i} className="rounded-2xl border border-line bg-surface p-3 flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <Skeleton className="size-8 rounded-lg shrink-0" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-28" />
                        <Skeleton className="h-3 w-36 bg-surface-2" />
                      </div>
                    </div>
                    <Skeleton className="h-[26px] w-20 rounded-full" />
                  </div>
                ))}
              </div>
            ) : failed.plans ? (
              <ErrorState compact title="Couldn't load suggestions." onRetry={retryFailed} />
            ) : plans.length === 0 ? (
              <p className="text-xs text-fg-3">No suggestions right now.</p>
            ) : (
              <div className="space-y-2.5">
                {plans.map((plan) => {
                  const discountedPrice = plan.priceKobo;
                  const vip = isVipPlan(plan);
                  const add = () =>
                    addItem({
                      id: plan.id,
                      name: plan.title,
                      priceKobo: plan.priceKobo,
                      type: 'plan',
                      premium: vip,
                      icon: planIconName(plan),
                    });
                  return (
                    <Card
                      key={plan.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`Add ${plan.title} to cart`}
                      onClick={add}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          add();
                        }
                      }}
                      className={cn(
                        'hover:border-line-strong hover:bg-surface-2 active:bg-surface-2 transition-colors cursor-pointer p-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg',
                        vip && 'vip-surface',
                      )}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <PlanIcon plan={plan} size="sm" className="self-center shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-fg truncate">
                              {plan.title}
                            </p>
                            {vip && <VipBadge />}
                          </div>
                          <p className="text-xs text-fg-2 mt-0.5 truncate">
                            {plan.durationValue} {plan.durationUnit?.toLowerCase()} · Tap to add to cart
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-mono text-sm font-semibold text-fg inline-flex items-baseline gap-1">
                            <span>₦</span>
                            <span>{(discountedPrice / 100).toLocaleString('en-NG')}</span>
                          </span>
                          <div className="p-1 rounded-md bg-surface-2 group-hover:bg-accent group-hover:text-on-accent text-fg-2 transition-colors">
                            <Plus className="w-3.5 h-3.5" />
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </motion.div>
        )}

        {/* Recent Purchases */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6"
        >
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-semibold text-fg flex items-center">
              <Receipt className="w-4 h-4 mr-2 text-accent-fg" />
              Recent Purchases
            </h2>
            <button
              type="button"
              onClick={() => setPurchasesCollapsed((prev) => !prev)}
              className="p-1 -mr-1 rounded-lg text-fg-3 hover:text-fg hover:bg-surface-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg"
              aria-label={purchasesCollapsed ? 'Expand recent purchases' : 'Collapse recent purchases'}
              aria-expanded={!purchasesCollapsed}
            >
              <ChevronDown
                className={cn(
                  'w-4 h-4 transition-transform duration-200',
                  purchasesCollapsed ? '-rotate-90' : 'rotate-0',
                )}
              />
            </button>
          </div>
          {!purchasesCollapsed && (
            !loaded ? (
              <div className="space-y-2.5" aria-busy="true">
                <span className="sr-only">Loading your purchases...</span>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="rounded-2xl border border-line bg-surface p-3 flex items-center justify-between">
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-44 bg-surface-2" />
                    </div>
                    <Skeleton className="h-[22px] w-24 rounded-full" />
                  </div>
                ))}
              </div>
            ) : failed.purchases ? (
              <ErrorState compact title="Couldn't load your purchases." onRetry={retryFailed} />
            ) : purchases.length > 0 ? (
              <div className="space-y-2.5">
                {purchases.slice(0, 3).map((purchase) => {
                  const badge = getPurchaseBadge(purchase);
                  const isReadyForCheckIn = purchase.status === 'VERIFIED' && !purchase.usageSessionId;
                  const isUsedOrCompleted =
                    purchase.status === 'COMPLETED' ||
                    purchase.status === 'USED' ||
                    Boolean(purchase.usageSessionId) ||
                    purchase.status === 'CANCELLED';
                  const isActionable =
                    isReadyForCheckIn ||
                    purchase.status === 'REJECTED' ||
                    purchase.status === 'AWAITING_RECEIPT';

                  const handleClick = () => {
                    if (isReadyForCheckIn) {
                      openReceipt(purchase.id);
                    } else if (purchase.status === 'REJECTED' || purchase.status === 'AWAITING_RECEIPT') {
                      router.push('/activity');
                    }
                  };

                  return (
                    <div
                      key={purchase.id}
                      onClick={isActionable ? handleClick : undefined}
                      role={isActionable ? 'button' : undefined}
                      tabIndex={isActionable ? 0 : undefined}
                      aria-disabled={isUsedOrCompleted ? true : undefined}
                      aria-label={
                        isReadyForCheckIn
                          ? `View receipt for ${purchase.plan?.title || 'purchase'}`
                          : purchase.plan?.title || 'Purchase'
                      }
                      onKeyDown={
                        isActionable
                          ? (e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                handleClick();
                              }
                            }
                          : undefined
                      }
                      className={cn(
                        'block rounded-2xl select-none',
                        isUsedOrCompleted && 'opacity-80 pointer-events-none cursor-default',
                        isActionable &&
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg cursor-pointer'
                      )}
                    >
                      <Card
                        className={cn(
                          'p-3 transition-colors',
                          isUsedOrCompleted
                            ? 'bg-surface/90 border-line'
                            : 'hover:border-line-strong hover:bg-surface-2 active:bg-surface-2'
                        )}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <PlanIcon
                            plan={purchase.plan ?? {}}
                            size="sm"
                            className={cn('self-start', isUsedOrCompleted && 'opacity-90')}
                          />
                          <div className="min-w-0 flex-1">
                            <p
                              className={cn(
                                'text-sm font-semibold truncate',
                                'text-fg'
                              )}
                            >
                              {purchase.plan?.title || 'Unknown Plan'}
                            </p>
                            <p className="text-xs text-fg-2 mt-0.5 truncate">
                              {formatDateSafe(purchase.createdAt, 'MMM d, yyyy · h:mm a')}
                              {purchase.paymentReference ? ` · Ref: ${purchase.paymentReference}` : ''}
                            </p>
                            {purchase.status === 'REJECTED' && (
                              <>
                                <p className="text-xs text-danger mt-1 line-clamp-1">
                                  {purchase.rejectionReason || 'Verification failed'}
                                </p>
                                <p className="text-xs font-medium text-fg-2 mt-0.5">Tap to see what to do</p>
                              </>
                            )}
                            {purchase.status === 'AWAITING_RECEIPT' && (
                              <p className="text-xs text-fg-2 mt-1">Awaiting bank transfer confirmation.</p>
                            )}
                          </div>
                          <Badge variant={badge.variant} className={cn('shrink-0', isUsedOrCompleted && 'opacity-90')}>
                            {badge.label}
                          </Badge>
                        </div>
                      </Card>
                    </div>
                  );
                })}
              </div>
            ) : (
              <Card className="p-4 text-center">
                <p className="text-xs text-fg-3 font-medium">No recent purchases</p>
              </Card>
            )
          )}
        </motion.div>

        {/* Community Announcement Banner */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="overflow-hidden relative">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-accent"></div>
            <CardContent className="p-4 sm:p-5">
              <div className="flex gap-4">
                <div className="bg-accent-soft p-2.5 rounded-[10px] h-fit shrink-0">
                  <Megaphone className="w-5 h-5 text-accent-fg" />
                </div>
                <div>
                  <h3 className="font-display text-sm font-semibold text-fg mb-1">
                    AI Bootcamp Automation this Saturday!
                  </h3>
                  <p className="text-xs text-fg-2 leading-relaxed mb-3">
                    Join us in the conference hall at 12:00pm on saturday to learn how to Create, Automate, and Build with AI. Free for all.
                  </p>
                  <a
                    href={whatsappLink("Hi I'm interested in Creating, Automating, and Building at the AI Bootcamp.")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="-my-1 inline-flex min-h-9 items-center text-xs font-semibold text-accent-fg hover:underline underline-offset-2 touch:min-h-11"
                  >
                    RSVP Now &rarr;
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}
