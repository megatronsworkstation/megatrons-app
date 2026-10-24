'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Compass } from 'lucide-react';
import { useNow } from '@/lib/use-now';
import { Badge } from '@/components/ui/badge';

export type TimerVariant = 'departure-track' | 'dual-stat';

interface CountdownDataProps {
  targetTime: string | null;
  startTime?: string | null;
  planTitle?: string;
  isDaily?: boolean;
}

export interface CountdownProps extends CountdownDataProps {
  initialVariant?: TimerVariant;
  onVariantChange?: (variant: TimerVariant) => void;
}

// -------------------------------------------------------------
// Helper: format two-digit numbers and time strings
// -------------------------------------------------------------
const formatTwoDigits = (n: number) => Math.max(0, n).toString().padStart(2, '0');

const formatTimeRemaining = (hours: number, minutes: number) => {
  return `${formatTwoDigits(hours)}h ${formatTwoDigits(minutes)}m`;
};

// -------------------------------------------------------------
// Hook: unified countdown calculation
// -------------------------------------------------------------
function useCountdownState({
  targetTime,
  startTime,
  isDaily = false,
}: {
  targetTime: string | null;
  startTime?: string | null;
  isDaily?: boolean;
}) {
  const now = useNow(1000);

  let timeLeft = { hours: 0, minutes: 0 };
  let isExpired = true;
  let progressPercent = 0; // 100% -> 0%
  let elapsedPercent = 100; // 0% -> 100%

  if (targetTime) {
    const end = new Date(targetTime).getTime();
    const diff = end - now;

    // Determine session start time
    let startMs = startTime ? new Date(startTime).getTime() : 0;
    if (!startMs || isNaN(startMs) || startMs >= end) {
      const durationHours = isDaily ? 10 : 4;
      startMs = end - durationHours * 3600 * 1000;
    }

    const totalSpan = Math.max(1000, end - startMs);

    if (diff > 0) {
      isExpired = false;
      const totalSec = Math.floor(diff / 1000);
      timeLeft = {
        hours: Math.floor(totalSec / 3600),
        minutes: Math.floor((totalSec % 3600) / 60),
      };

      const remainingRatio = Math.min(1, Math.max(0, diff / totalSpan));
      progressPercent = Math.round(remainingRatio * 100);
      elapsedPercent = Math.round((1 - remainingRatio) * 100);
    }
  }

  // Formatted endpoints
  let endTimeFormatted = '—';
  if (targetTime) {
    try {
      const d = new Date(targetTime);
      if (!isNaN(d.getTime())) {
        endTimeFormatted = format(d, 'h:mm a');
      }
    } catch {
      // ignore
    }
  }

  let startTimeFormatted = '—';
  if (startTime) {
    try {
      const d = new Date(startTime);
      if (!isNaN(d.getTime())) {
        startTimeFormatted = format(d, 'h:mm a');
      }
    } catch {
      // ignore
    }
  }

  // The last 30 minutes are "ending soon", like the staff app's closing-soon banner.
  const phase: 'active' | 'ending' | 'ended' = isExpired ? 'ended' : timeLeft.hours * 60 + timeLeft.minutes < 30 ? 'ending' : 'active';

  return {
    hours: timeLeft.hours,
    minutes: timeLeft.minutes,
    isExpired,
    phase,
    progressPercent,
    elapsedPercent,
    endTimeFormatted,
    startTimeFormatted,
  };
}

// =============================================================
// VARIANT 1: The "Departure Track" (Default & Minimalist)
// =============================================================
export const DepartureTrackTimer = ({
  targetTime,
  startTime,
  planTitle = 'Active Pass',
  isDaily = false,
}: CountdownDataProps) => {
  const {
    hours,
    minutes,
    phase,
    elapsedPercent,
    endTimeFormatted,
    startTimeFormatted,
  } = useCountdownState({ targetTime, startTime, isDaily });

  return (
    <div className="relative rounded-2xl bg-surface border border-line py-3.5 px-4 sm:px-5">
      {/* Top Header: Plan title & Clear Time Remaining (02h 49m) */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-[0.06em] text-fg-2 truncate">
          {planTitle}
        </span>
        <div
          className={cn(
            'font-mono text-sm sm:text-base font-semibold px-2.5 py-0.5 rounded-lg',
            phase === 'active' && 'text-accent-fg bg-accent-soft',
            phase === 'ending' && 'text-warning bg-warning-soft',
            phase === 'ended' && 'text-fg-2 bg-surface-3',
          )}
        >
          {formatTimeRemaining(hours, minutes)}{' '}
          <span className="text-[10px] font-sans font-medium uppercase">
            {phase === 'ended' ? 'Ended' : 'Left'}
          </span>
        </div>
      </div>

      {/* The Thick Bar Track: solid sculpted bar */}
      <div className="relative mt-2.5 mb-1.5">
        <div className="w-full h-3.5 sm:h-4 bg-surface-3 rounded-full overflow-hidden p-0.5">
          <div
            className={cn('h-full rounded-full transition-all duration-700 relative overflow-hidden', phase === 'ending' ? 'bg-warning' : 'bg-accent')}
            style={{ width: `${Math.max(2, Math.min(100, elapsedPercent))}%` }}
          >
            <div className="absolute inset-0 w-full h-full animate-shimmer motion-reduce:hidden pointer-events-none bg-[linear-gradient(110deg,transparent_0%,rgba(255,255,255,0.3)_50%,transparent_100%)] bg-[length:200%_100%]" />
          </div>
        </div>

        {/* Start and End landmarks: intuitive start (left) and end (right), no labels */}
        <div className="flex justify-between items-center text-xs font-mono font-medium text-fg-2 mt-1.5 px-0.5">
          <span className="text-fg-2">{startTimeFormatted}</span>
          <span className="text-fg font-bold">{endTimeFormatted}</span>
        </div>
      </div>
    </div>
  );
};

// =============================================================
// VARIANT 2: The "Dual-Stat Bar" (70:30 Divide & Tech-Forward - Default)
// =============================================================
export const DualStatTimer = ({
  targetTime,
  startTime,
  planTitle = 'Active Pass',
  isDaily = false,
}: CountdownDataProps) => {
  const {
    hours,
    minutes,
    phase,
    progressPercent,
    endTimeFormatted,
  } = useCountdownState({ targetTime, startTime, isDaily });

  return (
    <div className="relative rounded-2xl bg-surface border border-line overflow-hidden">
      {/* 70:30 divide ratio (7 cols vs 3 cols) */}
      <div className="grid grid-cols-10 divide-x divide-line">
        {/* Left Side (70%): Plan Title & Time Remaining with 'left' tag */}
        <div className="col-span-7 p-4 sm:p-5 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-mono font-semibold tracking-widest text-fg-2 uppercase truncate">
            {planTitle}
          </span>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="font-mono text-2xl sm:text-3xl font-semibold text-fg tracking-tight">
              {formatTimeRemaining(hours, minutes)}
            </span>
            <span
              className={cn(
                'text-[10px] sm:text-xs font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded font-mono',
                phase === 'active' && 'text-accent-fg bg-accent-soft',
                phase === 'ending' && 'text-warning bg-warning-soft',
                phase === 'ended' && 'text-fg-2 bg-surface-3',
              )}
            >
              {phase === 'ended' ? 'ended' : 'left'}
            </span>
          </div>
        </div>

        {/* Right Side (30%): TILL Milestone */}
        <div className="col-span-3 px-3 py-4 sm:p-5 flex flex-col justify-center bg-surface-2">
          <span className="text-[10px] sm:text-[11px] font-mono font-semibold tracking-widest text-accent-fg uppercase flex items-center gap-1">
            <Compass className="w-3 h-3 text-accent-fg" />
            TILL
          </span>
          <div className="font-mono text-base sm:text-2xl font-semibold text-fg tracking-tight whitespace-nowrap mt-1.5">
            {endTimeFormatted}
          </div>
        </div>
      </div>

      {/* Bottom Border: Slightly bigger status bar (5px) */}
      <div className="h-[5px] w-full bg-surface-3 overflow-hidden">
        <div
          className={cn('h-full transition-all duration-700', phase === 'ending' ? 'bg-warning' : 'bg-accent')}
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </div>
  );
};

// =============================================================
// MAIN WRAPPER WITH INCONSPICUOUS TOGGLE
// =============================================================
export const SessionCountdown = ({
  targetTime,
  startTime,
  planTitle = 'Active Pass',
  isDaily = false,
  initialVariant = 'dual-stat',
  onVariantChange,
}: CountdownProps) => {
  const [variant, setVariant] = useState<TimerVariant>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('megatron_timer_variant') as TimerVariant | null;
      if (saved && (saved === 'departure-track' || saved === 'dual-stat')) {
        return saved;
      }
    }
    return initialVariant;
  });

  const { phase } = useCountdownState({ targetTime, startTime, isDaily });

  const handleSelectVariant = (v: TimerVariant) => {
    setVariant(v);
    if (typeof window !== 'undefined') {
      localStorage.setItem('megatron_timer_variant', v);
    }
    onVariantChange?.(v);
  };

  return (
    <div className="mb-6 space-y-2">
      {/* Inconspicuous, minimal toggle aligned right above the card */}
      <div className="flex items-center justify-between px-1 text-xs">
        <span className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-fg-3 uppercase tracking-[0.06em]">
            Active Session
          </span>
          {phase === 'ending' && <Badge variant="warning">Ending soon</Badge>}
          {phase === 'ended' && <Badge variant="secondary">Ended</Badge>}
        </span>
        <div className="flex items-center bg-surface p-0.5 rounded-lg border border-line">
          <button
            type="button"
            onClick={() => handleSelectVariant('dual-stat')}
            className={cn(
              'px-2 py-0.5 text-[10px] font-medium rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:min-h-11 touch:px-3.5 touch:text-xs',
              variant === 'dual-stat'
                ? 'bg-surface-3 text-fg font-semibold shadow-sm'
                : 'text-fg-3 hover:text-fg active:bg-surface-2'
            )}
            aria-pressed={variant === 'dual-stat'}
          >
            Dual
          </button>
          <button
            type="button"
            onClick={() => handleSelectVariant('departure-track')}
            className={cn(
              'px-2 py-0.5 text-[10px] font-medium rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:min-h-11 touch:px-3.5 touch:text-xs',
              variant === 'departure-track'
                ? 'bg-surface-3 text-fg font-semibold shadow-sm'
                : 'text-fg-3 hover:text-fg active:bg-surface-2'
            )}
            aria-pressed={variant === 'departure-track'}
          >
            Track
          </button>
        </div>
      </div>

      {/* Render the Active Selected Variant */}
      <div>
        {variant === 'dual-stat' ? (
          <DualStatTimer
            targetTime={targetTime}
            startTime={startTime}
            planTitle={planTitle}
            isDaily={isDaily}
          />
        ) : (
          <DepartureTrackTimer
            targetTime={targetTime}
            startTime={startTime}
            planTitle={planTitle}
            isDaily={isDaily}
          />
        )}
      </div>
    </div>
  );
};
