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
  Loader2,
  CalendarCheck,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useCustomerEventListener } from '@/context/RealtimeContext';

function isMultiDayPass(session: any): boolean {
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
  session: any;
  formatDateSafe: (dateStr: string | null | undefined, fmt: string) => string;
}) {
  const isMulti = isMultiDayPass(session);

  // Daily or Hourly pass:
  // "Daily or hourly passes should just show the plan title, the date and time of usage, and on the far right a single pill tag saying used."
  if (!isMulti) {
    const isLive = session.status === 'ACTIVE';
    return (
      <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-700/80 transition-colors">
        <CardContent className="p-3 sm:p-3.5 flex items-center justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-zinc-100 truncate">
              {session.plan?.title || session.plan?.name || 'Workspace Session'}
            </p>
            <div className="flex items-center text-xs text-zinc-400 mt-0.5">
              <CalendarIcon className="w-3.5 h-3.5 mr-1.5 text-zinc-500 shrink-0" />
              <span className="truncate">{formatDateSafe(session.startedAt, 'MMM d, yyyy · h:mm a')}</span>
            </div>
          </div>
          <Badge
            className={cn(
              'text-xs border font-medium shrink-0',
              isLive
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-zinc-800 text-zinc-400 border-zinc-700'
            )}
          >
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
  const progressPercent = totalDays > 0 ? Math.min(100, Math.max(0, (daysUsed / totalDays) * 100)) : 0;

  const radius = 18;
  const circumference = 2 * Math.PI * radius; // ~113.1
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <Card className="bg-zinc-900 border-zinc-800 hover:border-zinc-700/80 transition-colors">
      <CardContent className="p-3.5 sm:p-4 flex items-center justify-between gap-3">
        {/* Left: Title & days remaining */}
        <div className="flex-1 min-w-0">
          <p className="text-sm sm:text-base font-bold text-zinc-100 truncate">
            {plan?.title || plan?.name || 'Multi-Day Pass'}
          </p>
          <p className="text-xs sm:text-sm font-semibold text-amber-400 mt-0.5">
            {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'} remaining
          </p>
          <div className="flex items-center text-[11px] text-zinc-500 mt-0.5">
            <CalendarIcon className="w-3 h-3 mr-1 text-zinc-500 shrink-0" />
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
                className="text-zinc-800"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="transparent"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                className="text-amber-500"
                strokeWidth="3.5"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                stroke="currentColor"
                fill="transparent"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="font-mono text-[10px] font-extrabold text-zinc-100">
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
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Calendar states
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [hoveredDateKey, setHoveredDateKey] = useState<string | null>(null);

  const loadSessions = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetchApi<{ items: any[] }>('/me/sessions');
      const loaded = res.items || [];
      setSessions(loaded);

      // Default select the latest session date if nothing is selected yet
      if (loaded.length > 0) {
        const latestDate = getSessionDateStr(loaded[0]);
        if (latestDate) {
          setSelectedDateKey((prev) => prev || latestDate);
        }
      }
    } catch (err) {
      console.error('Failed to load sessions:', err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  useCustomerEventListener('SESSION_STARTED', () => {
    loadSessions(true);
  });

  useCustomerEventListener('SESSION_TERMINATED', () => {
    loadSessions(true);
  });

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

  const getSessionDateStr = (session: any): string => {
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

  // Group sessions by 'YYYY-MM-DD'
  const sessionsByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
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
        className: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      };
    }
    return {
      label: 'USED',
      className: 'bg-zinc-800 text-zinc-400 border-zinc-700',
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

  return (
    <div className="max-w-lg mx-auto px-4 py-6 pb-24">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-zinc-100">Activity</h1>
          <p className="text-xs text-zinc-400 mt-1">Review your workspace visits and active passes.</p>
        </div>

        {/* View Switcher Pills */}
        <div className="flex items-center bg-zinc-900 border border-zinc-800 rounded-lg p-1">
          <button
            onClick={() => setLayoutMode('list')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
              layoutMode === 'list'
                ? 'bg-amber-500 text-zinc-950 shadow'
                : 'text-zinc-400 hover:text-zinc-200'
            )}
            title="List View"
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
          <button
            onClick={() => setLayoutMode('calendar')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all',
              layoutMode === 'calendar'
                ? 'bg-amber-500 text-zinc-950 shadow'
                : 'text-zinc-400 hover:text-zinc-200'
            )}
            title="Calendar View"
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Calendar</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-6 h-6 text-zinc-500 animate-spin" />
        </div>
      ) : sessions.length === 0 ? (
        <div className="text-center py-12">
          <Clock className="w-10 h-10 text-zinc-600 mx-auto mb-3" />
          <p className="text-zinc-400 font-medium">No sessions yet</p>
          <p className="text-zinc-600 text-sm mt-1">Your workspace visits will appear here once you check in.</p>
        </div>
      ) : (
        <>
          {/* LIST VIEW */}
          {layoutMode === 'list' && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-3 pl-4 border-l-2 border-zinc-800"
            >
              {sessions.map((session) => (
                <div key={session.id} className="relative">
                  {/* Timeline dot */}
                  <div className="absolute -left-[21px] top-4 w-3 h-3 rounded-full bg-zinc-800 border-2 border-zinc-950 flex items-center justify-center">
                    {session.status === 'ACTIVE' && (
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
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
              <Card className="bg-zinc-900 border-zinc-800 overflow-hidden">
                <CardContent className="p-4">
                  {/* Calendar Month Header */}
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-bold text-zinc-100">
                        {format(currentMonth, 'MMMM yyyy')}
                      </h2>
                      <button
                        onClick={goToToday}
                        className="text-[11px] px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 hover:text-zinc-200 border border-zinc-700 transition-colors"
                      >
                        Today
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={prevMonth}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
                        aria-label="Previous Month"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        onClick={nextMonth}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
                        aria-label="Next Month"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Weekday headers */}
                  <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d} className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wider py-1">
                        {d}
                      </div>
                    ))}
                  </div>

                  {/* Day cells */}
                  <div className="grid grid-cols-7 gap-1.5">
                    {/* Empty cells before month start */}
                    {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                      <div key={`empty-${i}`} className="h-10 rounded-lg bg-zinc-950/30 border border-transparent" />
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
                            onMouseEnter={() => setHoveredDateKey(dateKey)}
                            onMouseLeave={() => setHoveredDateKey(null)}
                            className={cn(
                              'w-full h-10 rounded-lg text-xs font-medium flex flex-col items-center justify-center relative transition-all',
                              // Base styling
                              hasSessions
                                ? 'border-2 border-amber-500 bg-amber-500/10 text-amber-300 font-bold shadow-sm shadow-amber-500/10 hover:bg-amber-500/20'
                                : 'border border-zinc-800/60 bg-zinc-950/40 text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200',
                              // Selection state
                              isSelected && 'ring-2 ring-amber-400 border-amber-400 bg-amber-500/30 text-zinc-100 font-extrabold',
                              // Today highlight
                              isToday && !isSelected && 'underline decoration-amber-500 decoration-2'
                            )}
                          >
                            <span>{dayNum}</span>
                            {hasSessions && (
                              <span
                                className={cn(
                                  'w-1.5 h-1.5 rounded-full mt-0.5',
                                  hasActive ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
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
                                className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 pointer-events-none w-48 bg-zinc-900 border border-zinc-700 p-2.5 rounded-lg shadow-xl text-left"
                              >
                                <p className="text-[11px] font-semibold text-zinc-200 truncate">
                                  {daySessions[0]?.plan?.title || 'Workspace Session'}
                                </p>
                                <p className="text-[10px] text-zinc-400 mt-0.5">
                                  Status: <span className={daySessions[0]?.status === 'ACTIVE' ? 'text-emerald-400' : 'text-zinc-300 font-mono'}>
                                    {getSessionBadge(daySessions[0]?.status).label}
                                  </span>
                                </p>
                                {daySessions.length > 1 && (
                                  <p className="text-[9px] text-amber-500 mt-1">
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
                  <h3 className="text-sm font-semibold text-zinc-200 flex items-center gap-2">
                    <CalendarCheck className="w-4 h-4 text-amber-500" />
                    <span>
                      {selectedDateKey
                        ? formatDateSafe(selectedDateKey, 'EEEE, MMMM d, yyyy')
                        : 'Select a Date'}
                    </span>
                  </h3>
                  {selectedSessions.length > 0 && (
                    <Badge className="bg-zinc-800 text-zinc-300 border-zinc-700">
                      {selectedSessions.length} {selectedSessions.length === 1 ? 'Session' : 'Sessions'}
                    </Badge>
                  )}
                </div>

                {selectedSessions.length === 0 ? (
                  <Card className="bg-zinc-900/60 border-zinc-800/80">
                    <CardContent className="p-6 text-center text-zinc-500 text-xs">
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
