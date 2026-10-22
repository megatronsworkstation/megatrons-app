'use client';

import React, { useState, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Clock, Compass } from 'lucide-react';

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
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0 });
  const [isExpired, setIsExpired] = useState(false);
  const [progressPercent, setProgressPercent] = useState(100); // 100% -> 0%
  const [elapsedPercent, setElapsedPercent] = useState(0);    // 0% -> 100%

  useEffect(() => {
    if (!targetTime) {
      setTimeLeft({ hours: 0, minutes: 0 });
      setIsExpired(true);
      setProgressPercent(0);
      setElapsedPercent(100);
      return;
    }

    const calculate = () => {
      const now = Date.now();
      const end = new Date(targetTime).getTime();
      const diff = end - now;

      // Determine session start time
      let startMs = startTime ? new Date(startTime).getTime() : 0;
      if (!startMs || isNaN(startMs) || startMs >= end) {
        const durationHours = isDaily ? 10 : 4;
        startMs = end - durationHours * 3600 * 1000;
      }

      const totalSpan = Math.max(1000, end - startMs);

      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0 });
        setIsExpired(true);
        setProgressPercent(0);
        setElapsedPercent(100);
      } else {
        setIsExpired(false);
        const totalSec = Math.floor(diff / 1000);
        setTimeLeft({
          hours: Math.floor(totalSec / 3600),
          minutes: Math.floor((totalSec % 3600) / 60),
        });

        const remainingRatio = Math.min(1, Math.max(0, diff / totalSpan));
        setProgressPercent(Math.round(remainingRatio * 100));
        setElapsedPercent(Math.round((1 - remainingRatio) * 100));
      }
    };

    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [targetTime, startTime, isDaily]);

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

  return {
    hours: timeLeft.hours,
    minutes: timeLeft.minutes,
    isExpired,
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
    elapsedPercent,
    endTimeFormatted,
    startTimeFormatted,
  } = useCountdownState({ targetTime, startTime, isDaily });

  return (
    <div className="relative rounded-2xl bg-zinc-900/90 border border-zinc-800 py-3.5 px-4 sm:px-5 shadow-xl backdrop-blur-md">
      {/* Top Header: Plan title & Clear Time Remaining (02h 49m) */}
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400 truncate">
          {planTitle}
        </span>
        <div className="font-mono text-sm sm:text-base font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-lg">
          {formatTimeRemaining(hours, minutes)}{' '}
          <span className="text-[10px] font-sans font-medium text-amber-400/80 uppercase">
            Left
          </span>
        </div>
      </div>

      {/* The Thick Bar Track: solid sculpted bar */}
      <div className="relative mt-2.5 mb-1.5">
        <div className="w-full h-3.5 sm:h-4 bg-zinc-950 rounded-full border border-zinc-800/80 overflow-hidden shadow-inner p-0.5">
          <div
            className="h-full bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 rounded-full transition-all duration-700 relative overflow-hidden"
            style={{ width: `${Math.max(2, Math.min(100, elapsedPercent))}%` }}
          >
            <div className="absolute inset-0 w-full h-full animate-shimmer pointer-events-none bg-[linear-gradient(110deg,transparent_0%,rgba(255,255,255,0.3)_50%,transparent_100%)] bg-[length:200%_100%]" />
          </div>
        </div>

        {/* Start and End landmarks: intuitive start (left) and end (right), no labels */}
        <div className="flex justify-between items-center text-xs font-mono font-medium text-zinc-400 mt-1.5 px-0.5">
          <span className="text-zinc-400">{startTimeFormatted}</span>
          <span className="text-zinc-100 font-bold">{endTimeFormatted}</span>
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
    progressPercent,
    endTimeFormatted,
  } = useCountdownState({ targetTime, startTime, isDaily });

  return (
    <div className="relative rounded-xl bg-zinc-900 border border-zinc-800 overflow-hidden shadow-xl">
      {/* 70:30 divide ratio (7 cols vs 3 cols) */}
      <div className="grid grid-cols-10 divide-x divide-zinc-800">
        {/* Left Side (70%): Plan Title & Time Remaining with 'left' tag */}
        <div className="col-span-7 p-4 sm:p-5 flex flex-col justify-center">
          <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-widest text-zinc-400 uppercase truncate">
            {planTitle}
          </span>
          <div className="flex items-center gap-2 mt-1.5">
            <span className="font-mono text-2xl sm:text-3xl font-black text-white tracking-tight">
              {formatTimeRemaining(hours, minutes)}
            </span>
            <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-amber-400 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded font-mono">
              left
            </span>
          </div>
        </div>

        {/* Right Side (30%): TILL Milestone */}
        <div className="col-span-3 p-4 sm:p-5 flex flex-col justify-center bg-zinc-950/40">
          <span className="text-[10px] sm:text-[11px] font-mono font-bold tracking-widest text-amber-500/90 uppercase flex items-center gap-1">
            <Compass className="w-3 h-3 text-amber-500" />
            TILL
          </span>
          <div className="font-mono text-lg sm:text-2xl font-black text-zinc-100 tracking-tight mt-1.5">
            {endTimeFormatted}
          </div>
        </div>
      </div>

      {/* Bottom Border: Slightly bigger status bar (5px) */}
      <div className="h-[5px] w-full bg-zinc-800/80 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-700"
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
        <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
          Active Session
        </span>
        <div className="flex items-center bg-zinc-900/80 p-0.5 rounded-lg border border-zinc-800/80">
          <button
            type="button"
            onClick={() => handleSelectVariant('dual-stat')}
            className={cn(
              'px-2 py-0.5 text-[10px] font-medium rounded-md transition-colors cursor-pointer',
              variant === 'dual-stat'
                ? 'bg-zinc-800 text-zinc-100 font-semibold shadow-sm'
                : 'text-zinc-500 hover:text-zinc-300'
            )}
          >
            Dual
          </button>
          <button
            type="button"
            onClick={() => handleSelectVariant('departure-track')}
            className={cn(
              'px-2 py-0.5 text-[10px] font-medium rounded-md transition-colors cursor-pointer',
              variant === 'departure-track'
                ? 'bg-zinc-800 text-zinc-100 font-semibold shadow-sm'
                : 'text-zinc-500 hover:text-zinc-300'
            )}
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
