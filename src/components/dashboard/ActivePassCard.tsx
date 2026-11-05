'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ReceiptText } from 'lucide-react';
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
  let endTimeFormatted = '00:00';
  let timeLeftFormatted = '00:00';
  let elapsedPercent = 0;
  let isSessionActiveAndTicking = false;

  if (hasActiveSession && targetTime) {
    const endMs = new Date(targetTime).getTime();
    const diff = endMs - now;

    if (diff > 0) {
      isSessionActiveAndTicking = true;
      const totalSec = Math.floor(diff / 1000);
      hours = Math.floor(totalSec / 3600);
      minutes = Math.floor((totalSec % 3600) / 60);
      timeLeftFormatted = `${formatTwoDigits(hours)}:${formatTwoDigits(minutes)}`;
      isEndingSoon = hours === 0 && minutes < 30;

      let startMs = startTime ? new Date(startTime).getTime() : 0;
      if (!startMs || isNaN(startMs) || startMs >= endMs) {
        const durationHours = isHourlyPlan ? (durationValue || 4) : 10;
        startMs = endMs - durationHours * 3600 * 1000;
      }
      const totalSpan = Math.max(1000, endMs - startMs);
      const remainingRatio = Math.min(1, Math.max(0, diff / totalSpan));
      elapsedPercent = Math.min(100, Math.max(0, Math.round((1 - remainingRatio) * 100)));

      try {
        const d = new Date(targetTime);
        if (!isNaN(d.getTime())) {
          endTimeFormatted = format(d, 'h:mm a');
        }
      } catch {}
    } else {
      timeLeftFormatted = '00:00';
      endTimeFormatted = '00:00';
      elapsedPercent = 100;
    }
  }

  const displayTime = isSessionActiveAndTicking
    ? (showTimeLeft ? timeLeftFormatted : endTimeFormatted)
    : '00:00';

  // Multi-day attendance progress percentage
  const multiDayPercent = totalDays > 0 ? Math.min(100, Math.max(0, (daysUsed / totalDays) * 100)) : 0;
  const barPercent = isSessionActiveAndTicking ? Math.max(2, elapsedPercent) : isMultiDay ? multiDayPercent : 0;

  const effectiveStatus: 'active' | 'ready' | 'ending' =
    (isSessionActiveAndTicking && isEndingSoon) || status === 'ending' ? 'ending' : status;

  return (
    <div className="mb-6">
      {/* Top Header: View Receipt on Far Left (toned down highlight button), Status Badge on Far Right */}
      <div className="flex items-center justify-between mb-2 px-1">
        <div>
          {onOpenReceipt ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenReceipt();
              }}
              className="inline-flex h-[22px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11px] font-semibold bg-accent-soft text-accent-fg border border-accent/20 hover:bg-accent/25 active:scale-95 transition-all shadow-2xs cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent-fg"
              aria-label="View Receipt"
            >
              <ReceiptText className="w-3 h-3 text-accent-fg" />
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

      {/* Main Card: Exact 70% to 30% Dual Track Split */}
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
          {/* Left Track (70% share / 7 of 10 cols): Plan Icon, Title, Duration Subtitle */}
          <div className="col-span-7 p-3.5 sm:p-4 flex items-center gap-3 min-w-0">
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
                className="flex items-center justify-center text-fg-3 hover:text-fg transition-transform duration-300 ml-auto shrink-0 pr-1"
                aria-label={isExpanded ? 'Collapse breakdown' : 'Expand breakdown'}
              >
                <ChevronDown className={cn('w-4 h-4 transition-transform duration-300', isExpanded && 'rotate-180')} />
              </div>
            )}
          </div>

          {/* Right Track (30% share / 3 of 10 cols): Pure Big Display (No tags) */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (isSessionActiveAndTicking) {
                setShowTimeLeft((prev) => !prev);
              }
            }}
            className={cn(
              'col-span-3 p-3 flex items-center justify-center bg-surface-2 transition-colors relative text-center',
              isSessionActiveAndTicking ? 'cursor-pointer hover:bg-surface-3 active:bg-surface-3' : ''
            )}
            title={isSessionActiveAndTicking ? (showTimeLeft ? 'Click to show end time' : 'Click to show time left') : undefined}
          >
            <span className="font-mono text-base sm:text-2xl font-bold text-fg tracking-tight truncate leading-none">
              {displayTime}
            </span>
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

        {/* Expanded Accordion: Just the grid with highlighted squares (no extra text) */}
        {isMultiDay && isExpanded && (
          <div
            className="p-3 sm:p-4 border-t border-line bg-surface-2 animate-fade-in"
            onClick={(e) => e.stopPropagation()}
          >
            {isWeekly ? (
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {Array.from({ length: totalDays || 7 }, (_, i) => {
                  const dayNum = i + 1;
                  const isUsed = dayNum <= daysUsed;
                  return (
                    <div
                      key={dayNum}
                      className={cn(
                        'h-8 sm:h-9 rounded-lg border flex items-center justify-center font-mono text-xs font-bold transition-all',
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
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
                {Array.from({ length: totalDays || 30 }, (_, i) => {
                  const dayNum = i + 1;
                  const isUsed = dayNum <= daysUsed;
                  return (
                    <div
                      key={dayNum}
                      className={cn(
                        'h-7 sm:h-8 rounded-md border flex items-center justify-center font-mono text-[11px] sm:text-xs transition-all',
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
