'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ChevronDown, ReceiptText } from 'lucide-react';
import { PlanIcon, type PlanIconSource } from '@/components/ui/plan-icon';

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
}

const STATUS_BADGE = {
  active: { label: 'Active', variant: 'success' },
  ready: { label: 'Not started', variant: 'default' },
  ending: { label: 'Ending soon', variant: 'warning' },
} as const;

export const ActivePassCard = ({
  planTitle = 'Active Pass',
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
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-fg-3">
            Active Pass
          </span>
          {onOpenReceipt && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenReceipt();
              }}
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-accent-fg bg-surface-2 hover:bg-surface-3 border border-line transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg"
              aria-label="View Receipt"
            >
              <ReceiptText className="w-3 h-3" />
              <span>View Receipt</span>
            </button>
          )}
        </div>
        <Badge variant={STATUS_BADGE[status].variant}>
          {STATUS_BADGE[status].label}
        </Badge>
      </div>

      {/* Main Card */}
      <Card className="overflow-hidden relative">

        {/* Card Header & Main Line */}
        <div className="p-4 sm:p-5 flex items-center justify-between gap-3 select-none">
          {/* Left: icon, then title, days remaining, subtle note */}
          <PlanIcon plan={{ title: planTitle, durationUnit, durationValue, ...plan }} />
          <div className="flex-1 min-w-0 pr-2">
            {/* Title first */}
            <h3 className="font-display text-lg sm:text-xl font-semibold text-fg truncate">
              {planTitle}
            </h3>

            {/* Below it: duration/remaining */}
            <p className="text-sm font-semibold text-accent-fg mt-0.5">
              {subtitle}
            </p>

            {/* Below it again: subtle note */}
            <p className="text-[11px] text-fg-3 mt-1">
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
                  className="text-surface-3"
                  strokeWidth="4"
                  stroke="currentColor"
                  fill="transparent"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  className="text-accent-fg transition-all duration-700"
                  strokeWidth="4"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="transparent"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="font-mono text-xs sm:text-sm font-semibold text-fg">
                  {ringText}
                </span>
              </div>
            </div>

            {/* Subtle down arrow to expand the accordion directly below the ring (only for multi-day plans) */}
            {isMultiDay && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsExpanded(!isExpanded);
                }}
                className={cn(
                  'text-fg-3 transition-transform duration-300 p-0.5 hover:text-fg cursor-pointer',
                  isExpanded && 'rotate-180'
                )}
                aria-label={isExpanded ? 'Collapse days' : 'Expand days'}
              >
                <ChevronDown className="w-4 h-4 text-fg-2" />
              </button>
            )}
          </div>
        </div>

        {/* Expanded Accordion: Row of 7 neat pills or 6x5 grid of compact squares (only for multi-day plans) */}
        {isMultiDay && isExpanded && (
          <div className="px-4 sm:px-5 pt-2 pb-3.5 border-t border-line bg-surface-2 animate-fade-in">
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
