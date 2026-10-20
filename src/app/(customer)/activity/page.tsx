'use client';

import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { Calendar, Clock, Receipt, ArrowRight, QrCode, Loader2 } from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { formatKobo } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useCustomerEventListener } from '@/context/RealtimeContext';

export default function ActivityPage() {
  const [activeTab, setActiveTab] = useState<'visits' | 'purchases'>('visits');
  const [sessions, setSessions] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [sessionsRes, purchasesRes] = await Promise.all([
        fetchApi<{ items: any[] }>('/me/sessions'),
        fetchApi<{ items: any[] }>('/me/purchases'),
      ]);
      setSessions(sessionsRes.items || []);
      setPurchases(purchasesRes.items || []);
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Instant reactive update when staff verifies or rejects payment
  useCustomerEventListener('PURCHASE_VERIFIED', (event) => {
    setPurchases((prev) =>
      prev.map((p) =>
        p.id === event.purchaseId || p.paymentReference === event.paymentReference
          ? { ...p, status: 'VERIFIED' }
          : p
      )
    );
    loadData(true);
  });

  useCustomerEventListener('PURCHASE_REJECTED', (event) => {
    setPurchases((prev) =>
      prev.map((p) =>
        p.id === event.purchaseId || p.paymentReference === event.paymentReference
          ? { ...p, status: 'REJECTED', rejectionReason: event.reason }
          : p
      )
    );
    loadData(true);
  });

  useCustomerEventListener('SESSION_STARTED', () => {
    loadData(true);
  });

  useCustomerEventListener('SESSION_TERMINATED', () => {
    loadData(true);
  });


  const statusColor = (status: string) => {
    switch (status) {
      case 'VERIFIED': return 'text-emerald-500 border-emerald-500/50';
      case 'PENDING_VERIFICATION': return 'text-amber-500 border-amber-500/50';
      case 'REJECTED': return 'text-red-500 border-red-500/50';
      case 'AWAITING_RECEIPT': return 'text-zinc-400 border-zinc-600';
      default: return 'text-zinc-400 border-zinc-600';
    }
  };

  const statusLabel = (status: string) => {
    switch (status) {
      case 'VERIFIED': return 'Verified';
      case 'PENDING_VERIFICATION': return 'Under Review';
      case 'REJECTED': return 'Rejected';
      case 'AWAITING_RECEIPT': return 'Awaiting Receipt';
      case 'CANCELLED': return 'Cancelled';
      default: return status;
    }
  };

  const sessionStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'EXPIRED': return 'bg-zinc-800 text-zinc-400 border-zinc-700';
      case 'TERMINATED': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-zinc-800 text-zinc-400 border-zinc-700';
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 pb-24">
      <h1 className="text-2xl font-bold mb-6 text-zinc-100">Activity</h1>

      <div className="flex space-x-6 border-b border-zinc-800 mb-6">
        <button
          onClick={() => setActiveTab('visits')}
          className={cn(
            'pb-3 text-sm font-medium transition-colors relative',
            activeTab === 'visits' ? 'text-amber-500' : 'text-zinc-400 hover:text-zinc-300'
          )}
        >
          Sessions
          {activeTab === 'visits' && (
            <motion.div
              layoutId="activeTabActivity"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500"
            />
          )}
        </button>
        <button
          onClick={() => setActiveTab('purchases')}
          className={cn(
            'pb-3 text-sm font-medium transition-colors relative',
            activeTab === 'purchases' ? 'text-amber-500' : 'text-zinc-400 hover:text-zinc-300'
          )}
        >
          Purchases
          {activeTab === 'purchases' && (
            <motion.div
              layoutId="activeTabActivity"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500"
            />
          )}
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-zinc-500 animate-spin" />
        </div>
      ) : (
        <>
          {activeTab === 'visits' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {sessions.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-400 font-medium">No sessions yet</p>
                  <p className="text-zinc-600 text-sm mt-1">Your workspace visits will appear here.</p>
                </div>
              ) : (
                <div className="space-y-6 pl-4 border-l-2 border-zinc-800">
                  {sessions.map((session) => (
                    <div key={session.id} className="relative">
                      {/* Timeline dot */}
                      <div className="absolute -left-[21px] top-1.5 w-3 h-3 rounded-full bg-zinc-800 border-2 border-zinc-950 flex items-center justify-center">
                        {session.status === 'ACTIVE' && (
                          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                        )}
                      </div>
                      
                      <Card className="bg-zinc-900 border-zinc-800">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-2">
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-zinc-100 mb-1">{session.plan?.title || 'Workspace Session'}</p>
                              <div className="flex items-center text-sm text-zinc-400">
                                <Calendar className="w-3.5 h-3.5 mr-1.5" />
                                {format(new Date(session.startedAt), 'MMM d, yyyy')}
                              </div>
                            </div>
                            <Badge className={cn('text-xs border', sessionStatusColor(session.status))}>
                              {session.status}
                            </Badge>
                          </div>
                          
                          {session.plan?.durationUnit === 'DAYS' && (
                            <div className="mt-3 pt-3 border-t border-zinc-800">
                              <div className="flex justify-between text-xs text-zinc-500">
                                <span>Days used</span>
                                <span className="text-zinc-300">{session.daysUsed || 0} / {session.plan.durationValue}</span>
                              </div>
                              <div className="w-full bg-zinc-800 rounded-full h-1.5 mt-1.5 overflow-hidden">
                                <div
                                  className="bg-amber-500 h-1.5 rounded-full"
                                  style={{ width: `${Math.min(100, ((session.daysUsed || 0) / session.plan.durationValue) * 100)}%` }}
                                />
                              </div>
                            </div>
                          )}

                          {session.expiresAt && (
                            <div className="flex items-center text-xs text-zinc-500 mt-3 pt-3 border-t border-zinc-800">
                              <Clock className="w-3 h-3 mr-1.5" />
                              <span>{session.status === 'ACTIVE' ? 'Expires' : 'Expired'} {format(new Date(session.expiresAt), 'MMM d, yyyy')}</span>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'purchases' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              {purchases.length === 0 ? (
                <div className="text-center py-12">
                  <Receipt className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                  <p className="text-zinc-400 font-medium">No purchases yet</p>
                  <p className="text-zinc-600 text-sm mt-1">Your purchase history will appear here.</p>
                </div>
              ) : (
                purchases.map((purchase) => (
                  <Card key={purchase.id} className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors">
                    <CardContent className="p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <div className="font-bold text-zinc-100 mb-1">{purchase.plan?.title || 'Plan'}</div>
                          <div className="text-xs text-zinc-400 flex items-center gap-1">
                            <Receipt className="w-3 h-3" />
                            {purchase.paymentInstructions?.paymentReference || purchase.paymentReference || '—'}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-amber-500">{formatKobo(purchase.expectedAmountKobo)}</div>
                          <div className="text-xs text-zinc-500 mt-1">
                            {purchase.createdAt ? format(new Date(purchase.createdAt), 'MMM d, yyyy') : '—'}
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-between items-center mt-3 pt-3 border-t border-zinc-800">
                        <Badge variant="outline" className={cn('text-[10px] border', statusColor(purchase.status))}>
                          {statusLabel(purchase.status)}
                        </Badge>
                        {purchase.voucher?.code && (
                          <div className="flex items-center gap-1.5 text-xs text-amber-500 font-mono">
                            <QrCode className="w-3.5 h-3.5" />
                            {purchase.voucher.code}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </motion.div>
          )}
        </>
      )}
    </div>
  );
}
