'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { getGreeting, formatKobo } from '@/lib/helpers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Zap, Megaphone, Receipt } from 'lucide-react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { fetchApi } from '@/lib/api';

import { useCustomerEventListener } from '@/context/RealtimeContext';

// Countdown Timer component

const SessionCountdown = ({ expiresAt }: { expiresAt: string | null }) => {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });
  
  useEffect(() => {
    if (!expiresAt) return;
    const endTime = new Date(expiresAt);
    
    const interval = setInterval(() => {
      const now = new Date();
      const difference = endTime.getTime() - now.getTime();
      
      if (difference <= 0) {
        clearInterval(interval);
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
      } else {
        setTimeLeft({
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      }
    }, 1000);
    
    return () => clearInterval(interval);
  }, [expiresAt]);

  if (!expiresAt) return null;

  const totalMinutes = timeLeft.hours * 60 + timeLeft.minutes;
  
  let colorClass = 'text-emerald-500';
  let pulseClass = '';
  
  if (totalMinutes < 15) {
    colorClass = 'text-red-500';
    pulseClass = 'animate-pulse';
  } else if (totalMinutes < 60) {
    colorClass = 'text-amber-500';
  }

  const formatNumber = (num: number) => num.toString().padStart(2, '0');

  return (
    <Card className="bg-zinc-900 border-zinc-800 mb-6">
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-full bg-zinc-800/50", colorClass)}>
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-400 font-medium">Session Ends In</p>
            <p className={cn("text-xl font-bold tracking-tight", colorClass, pulseClass)}>
              {formatNumber(timeLeft.hours)}:{formatNumber(timeLeft.minutes)}:{formatNumber(timeLeft.seconds)}
            </p>
          </div>
        </div>
        <Badge variant="outline" className="border-zinc-700 bg-zinc-800 text-zinc-300">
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
  
  const reloadDashboardData = async () => {
    try {
      const [sessionRes, purchasesRes] = await Promise.all([
        fetchApi<any>('/me/sessions/active'),
        fetchApi<{ items: any[] }>('/me/purchases'),
      ]);
      setActiveSession(sessionRes.session);
      setPurchases(
        purchasesRes.items.filter(
          (p: any) => p.status === 'VERIFIED' || p.status === 'PENDING_VERIFICATION',
        ),
      );
    } catch (err) {
      console.error(err);
    }
  };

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
    reloadDashboardData();
  });


  if (!user) return null;

  const greeting = getGreeting();
  
  // Real calculations for the pass card
  const plan = activeSession?.plan || activeSession?.planSnapshot;
  const totalDays = plan?.durationValue || activeSession?.progress?.daysTotal || 0;
  const daysUsed = activeSession?.progress?.daysUsed || activeSession?.daysUsed || 0;
  const daysRemaining = activeSession?.progress?.daysRemaining ?? Math.max(0, totalDays - daysUsed);
  const progressPercentage = totalDays > 0 ? (daysUsed / totalDays) * 100 : 0;
  const planType = plan?.durationUnit === 'HOURS' ? 'Hourly' : 'Daily';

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

        {activeSession ? (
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
              <Card className="bg-zinc-900 border-zinc-800 mb-6 overflow-hidden relative">
                <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
                
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-xs font-medium text-amber-500 mb-1 uppercase tracking-wider">Active Pass</p>
                      <CardTitle className="text-xl text-zinc-100">{plan?.title || plan?.name || 'Active Pass'}</CardTitle>
                    </div>
                    <Badge className="bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 border-emerald-500/20">
                      Active
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mt-4">
                    {plan?.durationUnit === 'DAYS' && (
                      <>
                        <div className="flex justify-between text-sm mb-2">
                          <span className="text-zinc-400">Balance</span>
                          <span className="font-medium text-zinc-200">{daysRemaining} of {totalDays} days remaining</span>
                        </div>
                        {/* Progress Bar */}
                        <div className="w-full bg-zinc-800 rounded-full h-2.5 mb-4 overflow-hidden">
                          <div 
                            className="bg-amber-500 h-2.5 rounded-full" 
                            style={{ width: `${progressPercentage}%` }}
                          ></div>
                        </div>
                      </>
                    )}
                    
                    <div className="flex items-center text-xs text-zinc-500 mt-4 pt-4 border-t border-zinc-800/50">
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
             <Card className="bg-zinc-900 border-zinc-800 mb-6 overflow-hidden relative">
                <CardContent className="p-8 text-center">
                  <Clock className="w-10 h-10 text-zinc-500 mx-auto mb-4" />
                  <p className="text-zinc-300 font-medium mb-1">No Active Session</p>
                  <p className="text-zinc-500 text-sm">Purchase a plan or scan your voucher at the desk to check in.</p>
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
            <h2 className="text-sm font-semibold text-zinc-100 mb-3 flex items-center">
              <Receipt className="w-4 h-4 mr-2 text-amber-500" />
              Recent Purchases
            </h2>
            <div className="space-y-3">
              {purchases.map(purchase => (
                <div key={purchase.id}>
                  <Card className="bg-zinc-900 border-zinc-800 hover:border-amber-500/50 transition-colors cursor-pointer mb-3">
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-semibold text-zinc-100 mb-1">{purchase.plan?.title || 'Unknown Plan'}</p>
                        
                      </div>
                      <Badge className="bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 border-amber-500/20">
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
          <h2 className="text-sm font-semibold text-zinc-100 mb-2 flex items-center">
            <Zap className="w-4 h-4 mr-2 text-amber-500" />
            Suggestions
          </h2>
          <p className="text-xs text-zinc-400 mb-4">
            Based on your activity recently, these are the plans we suggest for you.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {plans.map(plan => {
              const discountedPrice = plan.priceKobo;
              return (
                <Card key={plan.id} className="bg-zinc-900 border-zinc-800 flex flex-col justify-between">
                  <CardContent className="p-4">
                    <p className="text-sm font-semibold text-zinc-100 mb-1">{plan.title}</p>
                    <p className="text-xs text-zinc-400 mb-3">{plan.durationValue} {plan.durationUnit}</p>
                    <p className="text-lg font-bold text-amber-500">{formatKobo(discountedPrice)}</p>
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
          <Card className="bg-zinc-900 border-amber-500/20 overflow-hidden relative">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500"></div>
            <CardContent className="p-4 sm:p-5">
              <div className="flex gap-4">
                <div className="bg-amber-500/10 p-2.5 rounded-lg h-fit">
                  <Megaphone className="w-5 h-5 text-amber-500" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-zinc-100 mb-1">Founder&apos;s Mixer this Friday!</h3>
                  <p className="text-xs text-zinc-400 leading-relaxed mb-3">
                    Join us in the lounge at 6PM for drinks, networking, and a special talk by local entrepreneurs. Free for all active members.
                  </p>
                  <button className="text-xs font-medium text-amber-500 hover:text-amber-400 transition-colors">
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
