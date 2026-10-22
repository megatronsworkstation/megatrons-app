'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronDown } from 'lucide-react';

export interface ActivePassCardProps {
  planTitle: string;
  totalDays: number;
  daysUsed: number;
  daysRemaining: number;
  expiresAt?: string | null;
  durationUnit?: string;
  isHourly?: boolean;
  durationValue?: number;
}

export const ActivePassCard = ({
  planTitle = 'Active Pass',
  totalDays = 1,
  daysUsed = 0,
  daysRemaining = 1,
  expiresAt,
  durationUnit = 'DAYS',
  isHourly = false,
  durationValue,
}: ActivePassCardProps) => {
  const [isExpanded, setIsExpanded] = useState(false);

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

  // Note
  let note = 'Timing is attendance based';
  if (isHourlyPlan) {
    note = 'Timing is session based';
  } else if (totalDays <= 1) {
    note = 'Access until closing time';
  }

  // Ring text & percentage
  let ringText = `${daysUsed}/${totalDays}`;
  let progressPercent = totalDays > 0 ? Math.min(100, Math.max(0, (daysUsed / totalDays) * 100)) : 0;
  if (isHourlyPlan) {
    const val = durationValue || 1;
    ringText = `${val}h`;
    progressPercent = 100;
  } else if (totalDays <= 1) {
    ringText = '1/1';
    progressPercent = 100;
  }

  const radius = 26;
  const circumference = 2 * Math.PI * radius; // ~163.36
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <div className="mb-6">
      {/* Label outside the card */}
      <div className="flex items-center justify-between mb-2 px-1">
        <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Active Pass
        </span>
        <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-[10px] font-medium py-0 px-2">
          Active
        </Badge>
      </div>

      {/* Main Card */}
      <Card className="bg-zinc-900 border-zinc-800 overflow-hidden relative shadow-lg transition-all hover:border-zinc-700/80">
        <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />

        {/* Card Header & Main Line */}
        <div
          onClick={() => isMultiDay && setIsExpanded(!isExpanded)}
          className={cn(
            'p-4 sm:p-5 flex items-center justify-between gap-3 select-none',
            isMultiDay && 'cursor-pointer'
          )}
        >
          {/* Left: Title, days remaining, subtle note */}
          <div className="flex-1 min-w-0 pr-2">
            {/* Title first */}
            <h3 className="text-lg sm:text-xl font-bold text-zinc-100 truncate">
              {planTitle}
            </h3>

            {/* Below it: duration/remaining */}
            <p className="text-sm font-semibold text-amber-400 mt-0.5">
              {subtitle}
            </p>

            {/* Below it again: subtle note */}
            <p className="text-[11px] text-zinc-500 mt-1">
              {note}
            </p>
          </div>

          {/* Right: Circular Progress Ring (bigger: 64px) with chevron arrow directly BELOW it */}
          <div className="flex flex-col items-center justify-center gap-1 shrink-0">
            {/* Bigger Circular Ring */}
            <div className="relative w-16 h-16 flex items-center justify-center">
              <svg className="w-16 h-16 transform -rotate-90">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  className="text-zinc-800"
                  strokeWidth="4"
                  stroke="currentColor"
                  fill="transparent"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  className="text-amber-500 transition-all duration-700"
                  strokeWidth="4"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="transparent"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-mono text-xs sm:text-sm font-black text-zinc-100">
                  {ringText}
                </span>
              </div>
            </div>

            {/* Subtle down arrow to expand the accordion directly below the ring (only for multi-day plans) */}
            {isMultiDay && (
              <div
                className={cn(
                  'text-zinc-500 transition-transform duration-300',
                  isExpanded && 'rotate-180'
                )}
              >
                <ChevronDown className="w-4 h-4 text-zinc-400" />
              </div>
            )}
          </div>
        </div>

        {/* Expanded Accordion: Row of 7 neat pills or 6x5 grid of compact squares (only for multi-day plans) */}
        {isMultiDay && isExpanded && (
          <div className="px-4 sm:px-5 pt-2 pb-3.5 border-t border-zinc-800/80 bg-zinc-950/40 animate-in fade-in-50 duration-200">
            {/* Mode 1: Row of 7 neat pills (smaller, number only) for weekly plans */}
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
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 shadow-sm'
                          : 'bg-zinc-950/60 border-zinc-800/80 text-zinc-600'
                      )}
                    >
                      {dayNum}
                    </div>
                  );
                })}
              </div>
            ) : (
              /* Mode 2: 6x5 grid of compact squares (smaller, number only) for monthly/30-day plans */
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
                          ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 font-bold shadow-sm'
                          : 'bg-zinc-950/60 border-zinc-800/70 text-zinc-600 font-medium'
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
