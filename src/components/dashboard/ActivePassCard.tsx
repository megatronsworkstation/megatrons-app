'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ReceiptText, Clock, Hourglass, ArrowRightLeft } from 'lucide-react';
import { PlanIcon, type PlanIconSource } from '@/components/ui/plan-icon';
import { useNow } from '@/lib/use-now';
import { format } from 'date-fns';

export interface ActivePassCardProps {
  planTitle: string;
  totalDays: number;
  daysUsed: number;
  daysRemaining: number;
  expiresAt?: string | null;
  durationUnit?: string;
  isHourly?: boolean;
  durationValue?: number;
  /** active: in use; ready: verified but not checked in yet; ending: one day or less left. */
  status?: 'active' | 'ready' | 'ending';
  /** The plan (or its snapshot), for its icon. */
  plan?: PlanIconSource;
  purchaseId?: string;
  onOpenReceipt?: () => void;
  /** Active countdown target timestamp */
  targetTime?: string | null;
  /** Session start timestamp */
  startTime?: string | null;
  /** Whether the session countdown is actively ticking */
  hasActiveSession?: boolean;
}

const STATUS_BADGE = {
  active: { label: 'Active', variant: 'success' },
  ready: { label: 'Not started', variant: 'default' },
  ending: { label: 'Ending soon', variant: 'warning' },
} as const;

const formatTwoDigits = (n: number) => Math.max(0, n).toString().padStart(2, '0');

const formatTimeRemaining = (hours: number, minutes: number) => {
  return `${formatTwoDigits(hours)}h ${formatTwoDigits(minutes)}m`;
};

export const ActivePassCard = ({
  planTitle = 'Active Plan',
  totalDays = 1,
  daysUsed = 0,
  daysRemaining = 1,
  expiresAt,
  durationUnit = 'DAYS',
  isHourly = false,
  durationValue,
  status = 'active',
  plan,
  purchaseId,
  onOpenReceipt,
  targetTime,
  startTime,
  hasActiveSession = false,
}: ActivePassCardProps) => {
  const [showTimeLeft, setShowTimeLeft] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const now = useNow(1000);

  const isHourlyPlan = isHourly || durationUnit === 'HOURS';
  const isMultiDay = !isHourlyPlan && totalDays > 1;
  const isWeekly = isMultiDay && totalDays <= 7;

  // Subtitle
  let subtitle = `${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} remaining`;
  if (isHourlyPlan) {
    const val = durationValue || totalDays || 1;
    subtitle = `${val} ${val === 1 ? 'hour' : 'hours'} access`;
  } else if (totalDays <= 1) {
    subtitle = '1 day access';
  }

  // Countdown calculations
  let hours = 0;
  let minutes = 0;
  let isEndingSoon = false;
  let endTimeFormatted = '—';
  let timeLeftFormatted = '—';
  let elapsedPercent = 0;

  if (hasActiveSession && targetTime) {
    const endMs = new Date(targetTime).getTime();
    const diff = endMs - now;

    if (diff > 0) {
      const totalSec = Math.floor(diff / 1000);
      hours = Math.floor(totalSec / 3600);
      minutes = Math.floor((totalSec % 3600) / 60);
      timeLeftFormatted = formatTimeRemaining(hours, minutes);
      isEndingSoon = hours === 0 && minutes < 30;

      let startMs = startTime ? new Date(startTime).getTime() : 0;
      if (!startMs || isNaN(startMs) || startMs >= endMs) {
        const durationHours = isHourlyPlan ? (durationValue || 4) : 10;
        startMs = endMs - durationHours * 3600 * 1000;
      }
      const totalSpan = Math.max(1000, endMs - startMs);
      const remainingRatio = Math.min(1, Math.max(0, diff / totalSpan));
      elapsedPercent = Math.min(100, Math.max(0, Math.round((1 - remainingRatio) * 100)));
    } else {
      timeLeftFormatted = '00h 00m';
      elapsedPercent = 100;
    }

    try {
      const d = new Date(targetTime);
      if (!isNaN(d.getTime())) {
        endTimeFormatted = format(d, 'h:mm a');
      }
    } catch {}
  } else {
    // Session not currently ticking (e.g. ready for check-in)
    endTimeFormatted = isHourlyPlan ? `${durationValue || 1}h` : 'Ready';
    timeLeftFormatted = isHourlyPlan ? `${durationValue || 1}h 00m` : `${daysRemaining}d`;
    elapsedPercent = 0;
  }

  // Multi-day attendance progress percentage
  const multiDayPercent = totalDays > 0 ? Math.min(100, Math.max(0, (daysUsed / totalDays) * 100)) : 0;
  const barPercent = hasActiveSession ? Math.max(2, elapsedPercent) : isMultiDay ? multiDayPercent : 0;

  const effectiveStatus: 'active' | 'ready' | 'ending' =
    (hasActiveSession && isEndingSoon) || status === 'ending' ? 'ending' : status;

  return (
    <div className="mb-6">
      {/* Top Header: View Receipt on Far Left, Status Badge on Far Right */}
      <div className="flex items-center justify-between mb-2 px-1">
        <div>
          {onOpenReceipt ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenReceipt();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-accent-fg bg-surface border border-line hover:bg-surface-2 active:bg-surface-3 transition-colors cursor-pointer shadow-2xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:min-h-9"
              aria-label="View Receipt"
            >
              <ReceiptText className="w-3.5 h-3.5 text-accent-fg" />
              <span>View Receipt</span>
            </button>
          ) : (
            <div />
          )}
        </div>

        <Badge variant={STATUS_BADGE[effectiveStatus].variant}>
          {STATUS_BADGE[effectiveStatus].label}
        </Badge>
      </div>

      {/* Main Card in Dual Track Format */}
      <Card
        className={cn(
          'overflow-hidden relative border border-line bg-surface transition-shadow shadow-xs',
          isMultiDay && 'cursor-pointer hover:border-line-hover'
        )}
        onClick={() => {
          if (isMultiDay) {
            setIsExpanded((prev) => !prev);
          }
        }}
      >
        <div className="grid grid-cols-10 divide-x divide-line select-none">
          {/* Left Track (65-70%): Plan Icon, Title, Duration Subtitle */}
          <div className="col-span-6 sm:col-span-7 p-3.5 sm:p-4 flex items-center gap-3 min-w-0">
            <PlanIcon plan={{ title: planTitle, durationUnit, durationValue, ...plan }} />
            <div className="flex-1 min-w-0 pr-1">
              <h3 className="font-display text-base sm:text-lg font-semibold text-fg truncate">
                {planTitle}
              </h3>
              <p className="text-xs sm:text-sm font-semibold text-accent-fg mt-0.5 truncate">
                {subtitle}
              </p>
            </div>

            {isMultiDay && (
              <div
                className="flex items-center justify-center text-fg-3 hover:text-fg transition-transform duration-300 ml-auto shrink-0"
                aria-label={isExpanded ? 'Collapse breakdown' : 'Expand breakdown'}
              >
                <ChevronDown className={cn('w-4 h-4 transition-transform duration-300', isExpanded && 'rotate-180')} />
              </div>
            )}
          </div>

          {/* Right Track (30-35%): Interactive Session Ending / Time Left */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (hasActiveSession) {
                setShowTimeLeft((prev) => !prev);
              }
            }}
            className={cn(
              'col-span-4 sm:col-span-3 px-3 py-3.5 sm:p-4 flex flex-col justify-center bg-surface-2 transition-colors relative',
              hasActiveSession ? 'cursor-pointer hover:bg-surface-3 active:bg-surface-3' : ''
            )}
            title={hasActiveSession ? (showTimeLeft ? 'Click to show end time' : 'Click to show time left') : undefined}
          >
            {hasActiveSession ? (
              <>
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10px] sm:text-[11px] font-mono font-semibold tracking-wider uppercase truncate flex items-center gap-1 text-accent-fg">
                    {showTimeLeft ? (
                      <>
                        <Hourglass className="w-3 h-3 text-accent-fg" />
                        <span>TIME LEFT</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-3 h-3 text-accent-fg" />
                        <span>ENDS AT</span>
                      </>
                    )}
                  </span>
                  <ArrowRightLeft className="w-2.5 h-2.5 text-fg-3/60 shrink-0" />
                </div>

                <div className="font-mono text-sm sm:text-xl font-bold text-fg tracking-tight whitespace-nowrap mt-1">
                  {showTimeLeft ? timeLeftFormatted : endTimeFormatted}
                </div>
              </>
            ) : (
              <>
                <span className="text-[10px] sm:text-[11px] font-mono font-semibold tracking-wider text-fg-3 uppercase flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  STATUS
                </span>
                <div className="font-mono text-xs sm:text-base font-semibold text-fg tracking-tight whitespace-nowrap mt-1">
                  {status === 'ready' ? 'Ready' : 'Not Started'}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom Progress Bar: left to right fill */}
        <div className="h-[5px] w-full bg-surface-3 overflow-hidden">
          <div
            className={cn(
              'h-full transition-all duration-700',
              effectiveStatus === 'ending' ? 'bg-warning' : 'bg-accent'
            )}
            style={{ width: `${Math.min(100, Math.max(0, barPercent))}%` }}
          />
        </div>

        {/* Expanded Accordion: Row of 7 pills or monthly grid for subscriptions */}
        {isMultiDay && isExpanded && (
          <div
            className="px-4 py-3.5 border-t border-line bg-surface-2 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold text-fg-3 uppercase tracking-wider">
                Subscription Progress
              </span>
              <span className="font-mono text-xs font-semibold text-fg">
                {daysUsed} / {totalDays} days used
              </span>
            </div>

            {isWeekly ? (
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2 my-1">
                {Array.from({ length: totalDays || 7 }, (_, i) => {
                  const dayNum = i + 1;
                  const isUsed = dayNum <= daysUsed;
                  return (
                    <div
                      key={dayNum}
                      className={cn(
                        'h-7 sm:h-8 rounded-md border flex items-center justify-center font-mono text-xs font-bold transition-all',
                        isUsed
                          ? 'bg-accent border-transparent text-on-accent'
                          : 'bg-surface border-line text-fg-3'
                      )}
                    >
                      {dayNum}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2 my-1">
                {Array.from({ length: totalDays || 30 }, (_, i) => {
                  const dayNum = i + 1;
                  const isUsed = dayNum <= daysUsed;
                  return (
                    <div
                      key={dayNum}
                      className={cn(
                        'h-6 sm:h-7 rounded border flex items-center justify-center font-mono text-[11px] sm:text-xs transition-all',
                        isUsed
                          ? 'bg-accent border-transparent text-on-accent font-bold'
                          : 'bg-surface border-line text-fg-3 font-medium'
                      )}
                    >
                      {dayNum}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
};
