'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export interface ToastMessage {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function RealtimeToastContainer({ toasts, onDismiss }: ToastProps) {
  return (
    <div
      className="fixed top-[max(1rem,env(safe-area-inset-top))] inset-x-0 sm:inset-x-auto sm:right-4 z-[110] flex flex-col gap-2.5 max-w-sm mx-auto sm:mx-0 px-4 sm:px-0 pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const badgeVariant =
            toast.type === 'success'
              ? 'success'
              : toast.type === 'warning'
                ? 'warning'
                : toast.type === 'error'
                  ? 'destructive'
                  : 'info';

          const badgeLabel =
            toast.type === 'success'
              ? 'Verified'
              : toast.type === 'warning'
                ? 'Alert'
                : toast.type === 'error'
                  ? 'Failed'
                  : 'Update';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto rounded-2xl border border-line bg-surface p-3 text-fg shadow-xl transition-colors hover:border-line-strong hover:bg-surface-2 group"
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  aria-hidden
                  className={cn(
                    'inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] self-start mt-0.5',
                    toast.type === 'success' && 'bg-success-soft text-success',
                    toast.type === 'warning' && 'bg-warning-soft text-warning',
                    toast.type === 'error' && 'bg-danger-soft text-danger',
                    toast.type === 'info' && 'bg-accent-soft text-accent-fg',
                  )}
                >
                  {toast.type === 'success' && <CheckCircle2 className="size-4" />}
                  {toast.type === 'warning' && <AlertTriangle className="size-4" />}
                  {toast.type === 'error' && <XCircle className="size-4" />}
                  {toast.type === 'info' && <Info className="size-4" />}
                </span>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-fg truncate">
                    {toast.title}
                  </p>
                  <p className="text-xs text-fg-2 mt-0.5 line-clamp-2 leading-relaxed">
                    {toast.message}
                  </p>
                  {toast.actionLabel && toast.onAction && (
                    <button
                      onClick={toast.onAction}
                      className="mt-1 text-xs font-semibold text-accent-fg hover:underline underline-offset-2"
                    >
                      {toast.actionLabel}
                    </button>
                  )}
                </div>

                <div className="shrink-0 flex items-center gap-1.5 self-start mt-0.5">
                  <Badge variant={badgeVariant} className="text-[11px] h-5 px-2 font-medium">
                    {badgeLabel}
                  </Badge>
                  <button
                    onClick={() => onDismiss(toast.id)}
                    className="flex size-5 items-center justify-center rounded-md text-fg-3 transition-colors hover:bg-surface-3 hover:text-fg"
                    aria-label="Dismiss notification"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
