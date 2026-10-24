'use client';

import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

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
    <div className="fixed top-[max(1rem,env(safe-area-inset-top))] inset-x-0 sm:inset-x-auto sm:right-4 z-[110] flex flex-col gap-2 max-w-sm mx-auto sm:mx-0 px-4 sm:px-0 pointer-events-none" role="status" aria-live="polite">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border border-line-strong bg-surface text-fg shadow-xl',
              toast.type === 'success' && 'border-l-4 border-l-success',
              toast.type === 'warning' && 'border-l-4 border-l-warning',
              toast.type === 'error' && 'border-l-4 border-l-danger',
              toast.type === 'info' && 'border-l-4 border-l-info',
            )}
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-success" />}
              {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-warning" />}
              {toast.type === 'error' && <XCircle className="w-5 h-5 text-danger" />}
              {toast.type === 'info' && <Info className="w-5 h-5 text-info" />}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-fg leading-tight">
                  {toast.title}
                </p>
                <span className="shrink-0 text-[10px] text-fg-3">Just now</span>
              </div>
              <p className="text-[13px] text-fg-2 mt-1 leading-snug">
                {toast.message}
              </p>
              {toast.actionLabel && toast.onAction && (
                <button
                  onClick={toast.onAction}
                  className="mt-2 text-xs font-semibold text-accent-fg hover:underline underline-offset-2"
                >
                  {toast.actionLabel}
                </button>
              )}
            </div>

            <button
              onClick={() => onDismiss(toast.id)}
              className="-m-1 flex size-7 shrink-0 items-center justify-center rounded-md text-fg-3 transition-colors hover:bg-surface-2 hover:text-fg active:bg-surface-3 touch:size-11 touch:-m-2.5"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
