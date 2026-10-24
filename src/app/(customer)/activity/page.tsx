'use client';

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { format } from 'date-fns';
import { Calendar, Clock, Loader2 } from 'lucide-react';
import { ApiError, fetchApi } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PlanSnapshot {
  title: string;
  durationValue: number;
  durationUnit: string;
}

interface UsageSession {
  id: string;
  status: 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
  effectiveStatus: 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
  plan: PlanSnapshot;
  startedAt: string;
  expiresAt: string | null;
  terminatedAt: string | null;
  progress: {
    daysUsed: number | null;
    daysTotal: number | null;
  };
}

interface HistoryPage<T> {
  items: T[];
  nextCursor: string | null;
}

interface ActiveSessionResponse {
  session: UsageSession | null;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Please try again.';
}

function getSessionHistoryErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 501) {
    return "Past session history isn't available yet.";
  }
  return `Couldn't load session history: ${getErrorMessage(error)}`;
}

export default function ActivityPage() {
  const [sessions, setSessions] = useState<UsageSession[]>([]);
  const [sessionsCursor, setSessionsCursor] = useState<string | null>(null);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [loadingMoreSessions, setLoadingMoreSessions] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadSessions() {
      const [activeResult, historyResult] = await Promise.allSettled([
        fetchApi<ActiveSessionResponse>('/me/sessions/active'),
        fetchApi<HistoryPage<UsageSession>>('/me/sessions?limit=20&order=desc'),
      ]);

      if (cancelled) return;

      const activeSession = activeResult.status === 'fulfilled' ? activeResult.value.session : null;
      const pastSessions = historyResult.status === 'fulfilled' ? historyResult.value.items : [];
      setSessions(
        [...(activeSession ? [activeSession] : []), ...pastSessions]
          .filter((session, index, items) => items.findIndex((item) => item.id === session.id) === index)
          .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()),
      );

      if (historyResult.status === 'fulfilled') {
        setSessionsCursor(historyResult.value.nextCursor);
      }

      const errors = [];
      if (activeResult.status === 'rejected') {
        errors.push(`Couldn't load current session: ${getErrorMessage(activeResult.reason)}`);
      }
      if (historyResult.status === 'rejected') {
        errors.push(getSessionHistoryErrorMessage(historyResult.reason));
      }
      setSessionsError(errors.length ? errors.join(' ') : null);
      setSessionsLoading(false);
    }

    loadSessions();

    return () => {
      cancelled = true;
    };
  }, []);

  const loadMoreSessions = async () => {
    if (!sessionsCursor || loadingMoreSessions) return;
    setLoadingMoreSessions(true);
    setSessionsError(null);
    try {
      const query = new URLSearchParams({ limit: '20', order: 'desc', cursor: sessionsCursor });
      const response = await fetchApi<HistoryPage<UsageSession>>(`/me/sessions?${query}`);
      setSessions((current) =>
        [...current, ...response.items]
          .filter((session, index, items) => items.findIndex((item) => item.id === session.id) === index)
          .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()),
      );
      setSessionsCursor(response.nextCursor);
    } catch (error) {
      setSessionsError(getSessionHistoryErrorMessage(error));
    } finally {
      setLoadingMoreSessions(false);
    }
  };

  const sessionStatusColor = (status: UsageSession['effectiveStatus']) => {
    switch (status) {
      case 'ACTIVE': return 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20';
      case 'TERMINATED': return 'bg-red-500/10 text-red-500 border-red-500/20';
      default: return 'bg-zinc-800 text-zinc-400 border-zinc-700';
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-6 pb-24">
      <h1 className="text-2xl font-bold mb-6 text-zinc-100">Session History</h1>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-4"
      >
        {sessionsLoading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-6 h-6 text-zinc-500 animate-spin" aria-label="Loading sessions" />
          </div>
        ) : (
          <>
            {sessionsError && <p role="alert" className="text-sm text-red-400">{sessionsError}</p>}
            {sessions.length === 0 ? (
              <div className="text-center py-12">
                <Clock className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
                <p className="text-zinc-400 font-medium">No sessions yet</p>
                <p className="text-zinc-600 text-sm mt-1">Your active and past workspace sessions will appear here.</p>
              </div>
            ) : (
              <div className="space-y-6 pl-4 border-l-2 border-zinc-800">
                {sessions.map((session) => {
                  const status = session.effectiveStatus || session.status;
                  const daysUsed = session.progress.daysUsed ?? 0;
                  const daysTotal = session.progress.daysTotal ?? session.plan.durationValue;
                  const progress = daysTotal > 0 ? Math.min(100, (daysUsed / daysTotal) * 100) : 0;

                  return (
                    <div key={session.id} className="relative">
                      <div className="absolute -left-[21px] top-1.5 w-3 h-3 rounded-full bg-zinc-800 border-2 border-zinc-950 flex items-center justify-center">
                        {status === 'ACTIVE' && (
                          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                        )}
                      </div>

                      <Card className="bg-zinc-900 border-zinc-800">
                        <CardContent className="p-4">
                          <div className="flex items-start justify-between mb-2 gap-3">
                            <div className="flex-1">
                              <p className="text-sm font-semibold text-zinc-100 mb-1">{session.plan.title}</p>
                              <div className="flex items-center text-sm text-zinc-400">
                                <Calendar className="w-3.5 h-3.5 mr-1.5" />
                                Started {format(new Date(session.startedAt), 'MMM d, yyyy')}
                              </div>
                            </div>
                            <Badge className={cn('text-xs border', sessionStatusColor(status))}>
                              {status}
                            </Badge>
                          </div>

                          {session.plan.durationUnit === 'DAYS' && (
                            <div className="mt-3 pt-3 border-t border-zinc-800">
                              <div className="flex justify-between text-xs text-zinc-500">
                                <span>Days used</span>
                                <span className="text-zinc-300">{daysUsed} / {daysTotal}</span>
                              </div>
                              <div className="w-full bg-zinc-800 rounded-full h-1.5 mt-1.5 overflow-hidden">
                                <div className="bg-brand h-1.5 rounded-full" style={{ width: `${progress}%` }} />
                              </div>
                            </div>
                          )}

                          {(session.expiresAt || session.terminatedAt) && (
                            <div className="flex items-center text-xs text-zinc-500 mt-3 pt-3 border-t border-zinc-800">
                              <Clock className="w-3 h-3 mr-1.5" />
                              <span>
                                {session.terminatedAt
                                  ? `Ended ${format(new Date(session.terminatedAt), 'MMM d, yyyy')}`
                                  : `${status === 'ACTIVE' ? 'Expires' : 'Expired'} ${format(new Date(session.expiresAt!), 'MMM d, yyyy')}`}
                              </span>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  );
                })}
              </div>
            )}
            {sessionsCursor && (
              <Button
                type="button"
                variant="outline"
                onClick={loadMoreSessions}
                disabled={loadingMoreSessions}
                className="w-full border-zinc-700 text-zinc-300 hover:bg-zinc-800"
              >
                {loadingMoreSessions && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Show more sessions
              </Button>
            )}
          </>
        )}
      </motion.div>
    </div>
  );
}
