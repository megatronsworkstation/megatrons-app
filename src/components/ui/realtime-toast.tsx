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
    <div className="fixed top-4 inset-x-0 sm:inset-x-auto sm:right-4 z-50 flex flex-col gap-2 max-w-sm mx-auto sm:mx-0 px-4 sm:px-0 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={cn(
              'pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-2xl backdrop-blur-md',
              toast.type === 'success' && 'bg-zinc-900/95 border-emerald-500/40 text-zinc-100',
              toast.type === 'warning' && 'bg-zinc-900/95 border-amber-500/40 text-zinc-100',
              toast.type === 'error' && 'bg-zinc-900/95 border-red-500/40 text-zinc-100',
              toast.type === 'info' && 'bg-zinc-900/95 border-sky-500/40 text-zinc-100',
            )}
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
              {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400" />}
              {toast.type === 'error' && <XCircle className="w-5 h-5 text-red-400" />}
              {toast.type === 'info' && <Info className="w-5 h-5 text-sky-400" />}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-zinc-100 leading-tight">
                  {toast.title}
                </p>
                <span className="text-[10px] text-zinc-500 font-mono">Just now</span>
              </div>
              <p className="text-xs text-zinc-400 mt-1 leading-snug">
                {toast.message}
              </p>
              {toast.actionLabel && toast.onAction && (
                <button
                  onClick={toast.onAction}
                  className="mt-2 text-xs font-medium text-amber-400 hover:text-amber-300 underline underline-offset-2"
                >
                  {toast.actionLabel}
                </button>
              )}
            </div>

            <button
              onClick={() => onDismiss(toast.id)}
              className="text-zinc-500 hover:text-zinc-300 transition-colors p-0.5 rounded-md hover:bg-zinc-800"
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
