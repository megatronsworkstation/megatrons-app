'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getGreeting, formatKobo } from '@/lib/helpers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Zap, Megaphone, Receipt, Plus } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { fetchApi } from '@/lib/api';
import { useCart } from '@/context/CartContext';

import { useCustomerEventListener } from '@/context/RealtimeContext';

import { SessionCountdown } from '@/components/dashboard/CountdownConcepts';
import { ActivePassCard } from '@/components/dashboard/ActivePassCard';

export default function DashboardPage() {
  const { user } = useAuth();
  const { addItem } = useCart();
  const [activeSession, setActiveSession] = useState<any>(null);
  const [todayCheckIn, setTodayCheckIn] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [allUserPurchases, setAllUserPurchases] = useState<any[]>([]);
  const [businessInfo, setBusinessInfo] = useState<any>(null);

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
  
  const reloadDashboardData = async () => {
    try {
      const [sessionResult, purchasesResult, infoResult] = await Promise.allSettled([
        fetchApi<any>('/me/sessions/active'),
        fetchApi<{ items: any[] }>('/me/purchases'),
        fetchApi<any>('/info'),
      ]);
      if (sessionResult.status === 'fulfilled') {
        setActiveSession(sessionResult.value.session);
        setTodayCheckIn(sessionResult.value.todayCheckIn || null);
      }
      if (purchasesResult.status === 'fulfilled') {
        // Simply pull the last three purchases made, regardless of status
        const allPurchases = (purchasesResult.value.items || [])
          .slice()
          .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        setPurchases(allPurchases.slice(0, 3));
        setAllUserPurchases(allPurchases);
      }
      if (infoResult.status === 'fulfilled') {
        setBusinessInfo(infoResult.value);
      }
    } catch (err) {
      console.error('reloadDashboardData error:', err);
    }
  };

  const getPurchaseBadge = (purchase: any) => {
    if (purchase.status === 'VERIFIED') {
      if (purchase.usageSessionId) {
        if (purchase.sessionStatus === 'ACTIVE') {
          return {
            label: 'Checked In',
            className: 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border-emerald-500/20',
          };
        }
        return {
          label: 'Completed',
          className: 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border-zinc-700',
        };
      }
      return {
        label: 'Ready for Check-in',
        className: 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 border-amber-500/20',
      };
    }
    if (purchase.status === 'PENDING_VERIFICATION') {
      return {
        label: 'Pending Verification',
        className: 'bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border-amber-500/20',
      };
    }
    if (purchase.status === 'AWAITING_RECEIPT') {
      return {
        label: 'Awaiting Receipt',
        className: 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border-zinc-700',
      };
    }
    if (purchase.status === 'COMPLETED' || purchase.status === 'USED') {
      return {
        label: 'Completed',
        className: 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border-zinc-700',
      };
    }
    if (purchase.status === 'CANCELLED') {
      return {
        label: 'Cancelled',
        className: 'bg-zinc-800 text-zinc-500 border-zinc-700',
      };
    }
    if (purchase.status === 'REJECTED') {
      return {
        label: 'Rejected',
        className: 'bg-red-500/10 text-red-500 hover:bg-red-500/20 border-red-500/20',
      };
    }
    return {
      label: purchase.status || 'Unknown',
      className: 'bg-zinc-800 text-zinc-400 border-zinc-700',
    };
  };

  useEffect(() => {
    async function loadData() {
      try {
        const [sessionResult, plansResult, purchasesResult, infoResult] = await Promise.allSettled([
          fetchApi<any>('/me/sessions/active'),
          fetchApi<{ items: any[] }>('/plans'),
          fetchApi<{ items: any[] }>('/me/purchases'),
          fetchApi<any>('/info'),
        ]);

        if (sessionResult.status === 'fulfilled') {
          setActiveSession(sessionResult.value.session);
          setTodayCheckIn(sessionResult.value.todayCheckIn || null);
        } else {
          console.error('Failed to load active session:', sessionResult.reason);
        }

        if (plansResult.status === 'fulfilled') {
          const allPlans = plansResult.value.items || [];
          const basic4h = allPlans.find((p: any) =>
            p.title?.toLowerCase().includes('basic') && p.title?.includes('4'),
          );
          const vip4h = allPlans.find((p: any) =>
            p.title?.toLowerCase().includes('vip') && p.title?.includes('4'),
          );
          const suggested = [basic4h, vip4h].filter(Boolean);
          setPlans(suggested.length > 0 ? suggested : allPlans.slice(0, 2));
        } else {
          console.error('Failed to load plans:', plansResult.reason);
        }

        if (purchasesResult.status === 'fulfilled') {
          // Pull last three purchases made, regardless of status
          const allPurchases = (purchasesResult.value.items || [])
            .slice()
            .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
          setPurchases(allPurchases.slice(0, 3));
          setAllUserPurchases(allPurchases);
        } else {
          console.error('Failed to load purchases:', purchasesResult.reason);
        }

        if (infoResult.status === 'fulfilled') {
          setBusinessInfo(infoResult.value);
        }
      } catch (err) {
        console.error('Dashboard loadData error:', err);
      }
    }
    if (user) {
      loadData();
    }
  }, [user]);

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
  });

  // Instant update when session terminates
  useCustomerEventListener('SESSION_TERMINATED', () => {
    setActiveSession(null);
    setTodayCheckIn(null);
    reloadDashboardData();
  });


  if (!user) return null;

  const greeting = getGreeting();
  
  // Active pass detection: either from an active usage session (hourly, daily, multi-day) or from a verified purchase
  const activePass = useMemo(() => {
    // 1. From an active usage session in usageSessions
    if (activeSession && activeSession.status === 'ACTIVE') {
      const p = activeSession.plan || activeSession.planSnapshot;
      const isHourly = p?.durationUnit === 'HOURS';
      const durationValue = p?.durationValue || 1;

      if (isHourly) {
        return {
          planTitle: p?.title || p?.name || 'Basic Hourly',
          totalDays: 1,
          daysUsed: 1,
          daysRemaining: 0,
          durationValue: durationValue,
          durationUnit: 'HOURS',
          expiresAt: activeSession.expiresAt,
          isHourly: true,
        };
      }

      // Daily or multi-day pass
      const totalDays = activeSession.progress?.daysTotal || durationValue || 1;
      const daysUsed = activeSession.progress?.daysUsed ?? activeSession.daysUsed ?? 1;
      const daysRemaining = activeSession.progress?.daysRemaining ?? Math.max(0, totalDays - daysUsed);

      return {
        planTitle: p?.title || p?.name || 'Active Pass',
        totalDays: totalDays,
        daysUsed: daysUsed,
        daysRemaining: daysRemaining,
        durationValue: durationValue,
        durationUnit: p?.durationUnit || 'DAYS',
        expiresAt: activeSession.expiresAt,
        isHourly: false,
      };
    }

    // 2. From verified purchases (e.g. purchased pass waiting for check-in)
    const verifiedPass = allUserPurchases.find(
      (p: any) =>
        p.status === 'VERIFIED' &&
        (!p.usageSessionId || p.sessionStatus === 'ACTIVE'),
    );
    if (verifiedPass) {
      const p = verifiedPass.plan || verifiedPass.planSnapshot;
      const isHourly = p?.durationUnit === 'HOURS';
      const durationValue = p?.durationValue || 1;

      if (isHourly) {
        return {
          planTitle: p?.title || p?.name || 'Hourly Pass',
          totalDays: 1,
          daysUsed: 0,
          daysRemaining: 1,
          durationValue: durationValue,
          durationUnit: 'HOURS',
          expiresAt: null,
          isHourly: true,
        };
      }

      const totalDays = durationValue || 1;
      return {
        planTitle: p?.title || p?.name || 'Active Pass',
        totalDays: totalDays,
        daysUsed: 0,
        daysRemaining: totalDays,
        durationValue: durationValue,
        durationUnit: p?.durationUnit || 'DAYS',
        expiresAt: null,
        isHourly: false,
      };
    }

    return null;
  }, [activeSession, allUserPurchases]);

  // Determine if there is an active session running right now
  const hasActiveSession = useMemo(() => {
    if (!activeSession) return false;

    const isHourly = activeSession.plan?.durationUnit === 'HOURS';

    if (isHourly) {
      if (activeSession.effectiveStatus !== 'ACTIVE') return false;
      const target = getCountdownTarget();
      return Boolean(target && new Date(target).getTime() > Date.now());
    }

    // Daily / Multi-day attendance plans:
    // User must be checked in today, and access deadline has not passed
    const isAttendingToday = Boolean(todayCheckIn != null || activeSession.progress?.attendingToday);
    if (!isAttendingToday) return false;
    if (activeSession.effectiveStatus === 'EXPIRED') return false;

    const target = getCountdownTarget();
    return Boolean(target && new Date(target).getTime() > Date.now());
  }, [activeSession, todayCheckIn, businessInfo]);

  return (
    <div className="min-h-screen bg-zinc-950 pb-20">
      <div className="max-w-lg mx-auto px-4 py-6">
        {/* Greeting Banner */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="text-2xl font-bold text-zinc-100">
            {greeting}, <span className="text-amber-500">{user.name?.split(' ')[0] || 'Member'}</span>
          </h1>
          <p className="text-zinc-400 text-sm mt-1">{user.email}</p>
        </motion.div>

        {/* Active Session Countdown or No Active Session */}
        {hasActiveSession ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <SessionCountdown
              targetTime={getCountdownTarget()}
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
            <Card className="bg-zinc-900 border-zinc-800 mb-6 overflow-hidden relative">
              <CardContent className="p-8 text-center">
                <Clock className="w-10 h-10 text-zinc-500 mx-auto mb-4" />
                <p className="text-zinc-300 font-medium mb-1">No Active Session</p>
                <p className="text-zinc-500 text-sm">
                  {activePass
                    ? "Check in at the desk to start today's session."
                    : 'Purchase a plan or scan your voucher at the desk to check in.'}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Active Pass Visual Card with Accordion (Displayed when there is an active pass, even with no active session) */}
        {activePass && (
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
            />
          </motion.div>
        )}

        {/* Recent Purchases */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-6"
        >
          <h2 className="text-sm font-semibold text-zinc-100 mb-3 flex items-center">
            <Receipt className="w-4 h-4 mr-2 text-amber-500" />
            Recent Purchases
          </h2>
          {purchases.length > 0 ? (
            <div className="space-y-2.5">
              {purchases.slice(0, 3).map((purchase) => {
                const badge = getPurchaseBadge(purchase);
                return (
                  <Link key={purchase.id} href="/activity" className="block">
                    <Card className="bg-zinc-900 border-zinc-800 hover:border-amber-500/50 transition-colors cursor-pointer p-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-zinc-100 truncate">
                            {purchase.plan?.title || 'Unknown Plan'}
                          </p>
                          <p className="text-xs text-zinc-400 mt-0.5 truncate">
                            {formatDateSafe(purchase.createdAt, 'MMM d, yyyy · h:mm a')}
                            {purchase.paymentReference ? ` · Ref: ${purchase.paymentReference}` : ''}
                          </p>
                        </div>
                        <Badge className={cn('shrink-0 text-[11px] py-0.5 px-2 font-medium', badge.className)}>
                          {badge.label}
                        </Badge>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          ) : (
            <Card className="bg-zinc-900 border-zinc-800 p-4 text-center">
              <p className="text-xs text-zinc-500 font-medium">No recent purchases</p>
            </Card>
          )}
        </motion.div>

        {/* Suggestions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6"
        >
          <h2 className="text-sm font-semibold text-zinc-100 mb-2 flex items-center">
            <Zap className="w-4 h-4 mr-2 text-amber-500" />
            Suggestions
          </h2>
          <p className="text-xs text-zinc-400 mb-3">
            Based on your activity recently, these are the plans we suggest for you.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {plans.map((plan) => {
              const discountedPrice = plan.priceKobo;
              return (
                <Card
                  key={plan.id}
                  onClick={() =>
                    addItem({
                      id: plan.id,
                      name: plan.title,
                      priceKobo: plan.priceKobo,
                      type: 'plan',
                    })
                  }
                  className="bg-zinc-900 border-zinc-800 hover:border-amber-500/50 transition-all cursor-pointer flex flex-col justify-between group p-3.5"
                >
                  <div>
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <p className="text-sm font-semibold text-zinc-100 group-hover:text-amber-400 transition-colors">
                        {plan.title}
                      </p>
                      <div className="p-1 rounded bg-zinc-800 group-hover:bg-amber-500/20 text-zinc-400 group-hover:text-amber-400 transition-colors shrink-0">
                        <Plus className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <p className="text-xs text-zinc-400 mb-2">
                      {plan.durationValue} {plan.durationUnit?.toLowerCase()}
                    </p>
                  </div>
                  <div>
                    <p className="text-base font-bold text-amber-500">{formatKobo(discountedPrice)}</p>
                    <p className="text-[10px] text-zinc-500 mt-0.5 group-hover:text-amber-400/80 transition-colors">
                      Tap to add to cart
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </motion.div>

        {/* Community Announcement Banner */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="bg-zinc-900 border-amber-500/20 overflow-hidden relative">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500"></div>
            <CardContent className="p-4 sm:p-5">
              <div className="flex gap-4">
                <div className="bg-amber-500/10 p-2.5 rounded-lg h-fit shrink-0">
                  <Megaphone className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100 mb-1">
                    AI Bootcamp Automation this Saturday!
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-3">
                    Join us in the conference hall at 12:00pm on saturday to learn how to Create, Automate, and Build with AI. Free for all.
                  </p>
                  <a
                    href={`https://wa.me/2349161086158?text=${encodeURIComponent(
                      "Hi I'm interested in Creating, Automating, and Building at the AI Bootcamp."
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center text-xs font-semibold text-amber-500 hover:text-amber-400 transition-colors"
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
