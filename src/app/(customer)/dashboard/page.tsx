'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getGreeting, formatKobo } from '@/lib/helpers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Megaphone, Receipt } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { fetchApi } from '@/lib/api';
import Image from 'next/image';
import { LoadingLogo } from '@/components/shared/LoadingLogo';

// Countdown Timer component
const SessionCountdown = ({ expiresAt }: { expiresAt: string | null }) => {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  
  useEffect(() => {
    if (!expiresAt) return;
    const endTime = new Date(expiresAt);

    const updateRemainingTime = () => {
      setRemainingMs(Math.max(0, endTime.getTime() - Date.now()));
    };
    updateRemainingTime();
    const interval = setInterval(updateRemainingTime, 1000);

    return () => clearInterval(interval);
  }, [expiresAt]);

  if (!expiresAt) return null;

  const totalMinutes = remainingMs === null ? Infinity : remainingMs / 60000;
  const hours = remainingMs === null ? 0 : Math.floor(remainingMs / 3600000) % 24;
  const minutes = remainingMs === null ? 0 : Math.floor(remainingMs / 60000) % 60;
  const seconds = remainingMs === null ? 0 : Math.floor(remainingMs / 1000) % 60;
  
  let timerColor = '#52d06d';
  
  if (totalMinutes < 15) {
    timerColor = '#ef4444';
  } else if (totalMinutes < 60) {
    timerColor = '#f59e0b';
  }

  const formatNumber = (num: number) => num.toString().padStart(2, '0');

  return (
    <Card className="bg-brand/20 border-[3px] border-brand mb-6">
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <motion.div
            className="p-2 rounded-full"
            animate={{ color: timerColor, backgroundColor: `${timerColor}1A` }}
            transition={{ duration: 0.6, ease: "easeInOut" }}
          >
            <Clock className="w-5 h-5" />
          </motion.div>
          <div>
            <p className="text-xs text-white/70 font-medium">Session Ends In</p>
            <motion.p
              className="text-xl font-bold tracking-tight"
              animate={{ color: timerColor }}
              transition={{ duration: 0.6, ease: "easeInOut" }}
            >
              {formatNumber(hours)}:{formatNumber(minutes)}:{formatNumber(seconds)}
            </motion.p>
          </div>
        </div>
        <Badge variant="outline" className="border-white/20 bg-white/10 text-white">
          Checked In
        </Badge>
      </CardContent>
    </Card>
  );
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [activeSession, setActiveSession] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  
  useEffect(() => {
    async function loadData() {
      try {
        const sessionRes = await fetchApi<any>('/me/sessions/active');
        setActiveSession(sessionRes.session);
        
        const plansRes = await fetchApi<{ items: any[] }>('/plans');
        setPlans(plansRes.items.slice(0, 2));

        const purchasesRes = await fetchApi<{ items: any[] }>('/me/purchases');
        setPurchases(purchasesRes.items.filter((p: any) => p.status === "VERIFIED" || p.status === "PENDING_VERIFICATION"));
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoadingDashboard(false);
      }
    }
    if (user) {
      loadData();
    }
  }, [user]);

  if (!user) return null;

  const greeting = getGreeting();
  
  // Real calculations for the pass card
  const plan = activeSession?.plan || activeSession?.planSnapshot;
  const totalDays = plan?.durationValue || activeSession?.progress?.daysTotal || 0;
  const daysUsed = activeSession?.progress?.daysUsed || activeSession?.daysUsed || 0;
  const daysRemaining = activeSession?.progress?.daysRemaining ?? Math.max(0, totalDays - daysUsed);
  const progressPercentage = totalDays > 0 ? (daysUsed / totalDays) * 100 : 0;
  return (
    <div className="min-h-screen bg-surface-deep pb-20">
      <div className="max-w-lg mx-auto px-4 py-6">
        {/* Greeting Banner */}
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="text-2xl font-bold text-white">
            {greeting}, <span className="text-brand">{user.name?.split(' ')[0] || 'Member'}</span>
          </h1>
          <p className="text-white/70 text-sm mt-1">{user.email}</p>
        </motion.div>

        {isLoadingDashboard ? (
          <div
            aria-label="Loading your workspace"
            aria-busy="true"
            className="space-y-4"
          >
            <div role="status" className="flex items-center gap-2 text-sm text-zinc-400">
              <LoadingLogo />
              <span>Loading your workspace...</span>
            </div>
            <Card aria-hidden="true" className="mb-6 border-brand/30 bg-brand/10">
              <CardContent className="animate-pulse space-y-4 p-5">
                <div className="h-4 w-1/3 rounded bg-zinc-800" />
                <div className="h-6 w-2/3 rounded bg-zinc-800" />
                <div className="h-4 w-1/2 rounded bg-zinc-800" />
              </CardContent>
            </Card>
          </div>
        ) : activeSession ? (
          <>
            {/* Countdown Timer */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <SessionCountdown expiresAt={activeSession.expiresAt} />
            </motion.div>

            {/* Active Pass Visual Card */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <Card className="bg-brand/20 border-[3px] border-brand mb-6 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-brand/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
                
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-medium text-brand mb-1 uppercase tracking-wider">Active Pass</p>
                      <CardTitle className="text-xl text-white">{plan?.title || plan?.name || 'Active Pass'}</CardTitle>
                    </div>
                    <Badge className="bg-brand/10 text-brand hover:bg-brand/20 border-brand/20">
                      Active
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mt-4">
                    {plan?.durationUnit === 'DAYS' && (
                      <>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-white/70">Balance</span>
                          <span className="font-medium text-white">{daysRemaining} of {totalDays} days remaining</span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full bg-white/10 rounded-full h-2.5 mb-4 overflow-hidden">
                          <div 
                            className="bg-brand h-2.5 rounded-full"
                            style={{ width: `${progressPercentage}%` }}
                          ></div>
                        </div>
                      </>
                    )}
                    
                    <div className="flex items-center text-xs text-white/60 mt-4 pt-4 border-t border-white/10">
                      <Calendar className="w-3.5 h-3.5 mr-1.5" />
                      <span>Expires {activeSession.expiresAt ? format(new Date(activeSession.expiresAt), 'MMM d, yyyy, h:mm a') : 'Never'}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
             <Card className="bg-brand/20 border-[3px] border-brand mb-6 overflow-hidden relative">
                <CardContent className="p-8 text-center">
                  <Clock className="w-10 h-10 text-white/60 mx-auto mb-4" />
                  <p className="text-white font-medium mb-1">No Active Session</p>
                  <p className="text-white/60 text-sm">Purchase a plan or scan your voucher at the desk to check in.</p>
                </CardContent>
             </Card>
          </motion.div>
        )}

        {/* Vouchers */}
        {purchases.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="mb-6"
          >
            <h2 className="text-sm font-semibold text-white mb-3 flex items-center">
              <Receipt className="w-4 h-4 mr-2 text-brand" />
              Recent Purchases
            </h2>
            <div className="space-y-3">
              {purchases.map(purchase => (
                <div key={purchase.id}>
                  <Card className="bg-brand/20 border-[3px] border-brand hover:bg-brand/30 transition-colors cursor-pointer mb-3">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-white mb-1">{purchase.plan?.title || 'Unknown Plan'}</p>
                        
                      </div>
                      <Badge className="bg-brand/10 text-brand hover:bg-brand/20 border-brand/20">
                        {purchase.status === "VERIFIED" ? "Ready for Check-in" : "Pending Verification"}
                      </Badge>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Suggestions */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-6"
        >
          <h2 className="text-sm font-semibold text-white mb-2 flex items-center">
             <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-deep/15 md:h-10 md:w-10">
            <Image
              src="/images/megatron-icon.png"
              alt="Megatron logo"
              width={20}
              height={20}
              className="object-contain md:h-6 md:w-6"
            />
          </div>
            Suggestions
          </h2>
          <p className="text-xs text-white/70 mb-4">
            Based on your activity recently, these are the plans we suggest for you.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {isLoadingDashboard
              ? Array.from({ length: 2 }, (_, index) => (
                <Card key={index} aria-hidden="true" className="border-brand/30 bg-brand/10">
                  <CardContent className="animate-pulse space-y-3 p-4">
                    <div className="h-4 w-3/4 rounded bg-zinc-800" />
                    <div className="h-3 w-1/2 rounded bg-zinc-800" />
                    <div className="h-5 w-2/3 rounded bg-zinc-800" />
                  </CardContent>
                </Card>
              ))
              : plans.map(plan => {
              const discountedPrice = plan.priceKobo;
              return (
                <Card key={plan.id} className="bg-brand/20 border-[3px] border-brand flex flex-col justify-between">
                  <CardContent className="p-4">
                    <p className="text-sm font-semibold text-white mb-1">{plan.title}</p>
                    <p className="text-xs text-white/70 mb-3">{plan.durationValue} {plan.durationUnit}</p>
                    <p className="text-lg font-bold text-brand">{formatKobo(discountedPrice)}</p>
                  </CardContent>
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
          <Card className="bg-brand/20 border-[3px] border-brand overflow-hidden relative">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-brand"></div>
            <CardContent className="p-4 sm:p-5">
              <div className="flex gap-4">
                <div className="bg-brand/10 p-2.5 rounded-lg h-fit">
                  <Megaphone className="w-5 h-5 text-brand" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-white mb-1">Founder&apos;s Mixer this Friday!</h3>
                  <p className="text-xs text-white/70 leading-relaxed mb-3">
                    Join us in the lounge at 6PM for drinks, networking, and a special talk by local entrepreneurs. Free for all active members.
                  </p>
                  <button className="text-xs font-medium text-brand hover:text-brand/80 transition-colors">
                    RSVP Now &rarr;
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}