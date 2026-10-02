'use client';

import { useState } from 'react';
import { motion } from 'motion/react';
import { format, differenceInMinutes } from 'date-fns';
import { Calendar, Clock, Receipt, ArrowRight } from 'lucide-react';
import { MOCK_SESSION_LOGS, MOCK_TRANSACTIONS, MOCK_PLANS } from '@/lib/mock-data';
import { formatKobo } from '@/lib/helpers';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export default function ActivityPage() {
  const [activeTab, setActiveTab] = useState<'visits' | 'receipts'>('visits');

  const getDuration = (checkIn: string, checkOut?: string) => {
    if (!checkOut) return 'Ongoing';
    const mins = differenceInMinutes(new Date(checkOut), new Date(checkIn));
    const hours = Math.floor(mins / 60);
    const remainingMins = mins % 60;
    if (hours === 0) return `${remainingMins}m`;
    return `${hours}h ${remainingMins}m`;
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
          Visits
          {activeTab === 'visits' && (
            <motion.div
              layoutId="activeTabActivity"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500"
            />
          )}
        </button>
        <button
          onClick={() => setActiveTab('receipts')}
          className={cn(
            'pb-3 text-sm font-medium transition-colors relative',
            activeTab === 'receipts' ? 'text-amber-500' : 'text-zinc-400 hover:text-zinc-300'
          )}
        >
          Receipts
          {activeTab === 'receipts' && (
            <motion.div
              layoutId="activeTabActivity"
              className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500"
            />
          )}
        </button>
      </div>

      {activeTab === 'visits' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6 pl-4 border-l-2 border-zinc-800"
        >
          {MOCK_SESSION_LOGS.map((log) => (
            <div key={log.id} className="relative">
              {/* Timeline dot */}
              <div className="absolute -left-[21px] top-1.5 w-3 h-3 rounded-full bg-zinc-800 border-2 border-zinc-950 flex items-center justify-center">
                {!log.checkOutTime && (
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                )}
              </div>
              
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center text-sm text-zinc-400">
                      <Calendar className="w-4 h-4 mr-2" />
                      {format(new Date(log.checkInTime), 'MMM d, yyyy')}
                    </div>
                    {!log.checkOutTime ? (
                      <Badge className="bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20">
                        Ongoing
                      </Badge>
                    ) : (
                      <span className="text-xs font-medium text-zinc-500">
                        {getDuration(log.checkInTime, log.checkOutTime)}
                      </span>
                    )}
                  </div>
                  
                  <div className="flex items-center text-sm font-medium text-zinc-200">
                    <Clock className="w-4 h-4 mr-2 text-zinc-500" />
                    {format(new Date(log.checkInTime), 'h:mm a')}
                    <ArrowRight className="w-4 h-4 mx-2 text-zinc-600" />
                    {log.checkOutTime ? format(new Date(log.checkOutTime), 'h:mm a') : 'Now'}
                  </div>
                </CardContent>
              </Card>
            </div>
          ))}
        </motion.div>
      )}

      {activeTab === 'receipts' && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          {MOCK_TRANSACTIONS.map((tx) => {
            const plan = MOCK_PLANS.find(p => p.id === tx.planId);
            return (
              <Card key={tx.id} className="bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors">
                <CardContent className="p-4">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <div className="font-bold text-zinc-100 mb-1">{plan?.name || 'Plan'}</div>
                      <div className="text-xs text-zinc-400 flex items-center">
                        <Receipt className="w-3 h-3 mr-1" />
                        {tx.reference}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-amber-500">{formatKobo(tx.amountKobo)}</div>
                      <div className="text-xs text-zinc-500 mt-1">
                        {format(new Date(tx.createdAt), 'MMM d, yyyy')}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-between items-center mt-4">
                    <Badge variant="outline" className="text-zinc-400 border-zinc-700 uppercase text-[10px]">
                      {tx.paymentMethod}
                    </Badge>
                    <Badge
                      className={cn(
                        "bg-transparent border",
                        tx.status === 'successful' 
                          ? 'border-green-500/50 text-green-500' 
                          : 'border-amber-500/50 text-amber-500'
                      )}
                    >
                      {tx.status}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </motion.div>
      )}
    </div>
  );
}
