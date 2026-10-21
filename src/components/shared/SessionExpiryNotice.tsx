'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { fetchApi } from '@/lib/api';

interface ActiveSessionResponse {
  session: { expiresAt: string | null } | null;
}

function ExpiryPrompt({ expiresAt }: { expiresAt: string }) {
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [dismissedReminder, setDismissedReminder] = useState<'soon' | 'expired' | null>(null);

  useEffect(() => {
    const endTime = new Date(expiresAt).getTime();
    const updateRemainingTime = () => setRemainingMs(Math.max(0, endTime - Date.now()));

    updateRemainingTime();
    const interval = setInterval(updateRemainingTime, 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const reminder = remainingMs !== null && remainingMs <= 15 * 60 * 1000
    ? remainingMs === 0 ? 'expired' : 'soon'
    : null;

  if (!reminder || dismissedReminder === reminder) return null;

  const remainingSeconds = Math.ceil((remainingMs ?? 0) / 1000);
  const remainingMinutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const timeLabel = remainingMinutes > 0
    ? `${remainingMinutes}m ${seconds}s`
    : `${seconds}s`;

  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      className="fixed left-4 right-4 top-20 z-40 mx-auto max-w-xl rounded-xl border border-brand/50 bg-zinc-900 p-4 shadow-xl shadow-black/30"
    >
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-white">
            {reminder === 'expired' ? 'Your session has ended.' : `Your session ends in ${timeLabel}.`}
          </p>
          <p className="mt-1 text-xs text-white/70">Would you like to extend your time?</p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            href="/catalog"
            className="rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-brand-foreground hover:bg-brand-hover"
          >
            Browse plans
          </Link>
          <button
            type="button"
            aria-label="Dismiss session reminder"
            onClick={() => setDismissedReminder(reminder)}
            className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}

export function SessionExpiryNotice() {
  const pathname = usePathname();
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;

    async function loadActiveSession() {
      try {
        const response = await fetchApi<ActiveSessionResponse>('/me/sessions/active');
        if (isCurrent && response.session?.expiresAt) {
          setExpiresAt(response.session.expiresAt);
        }
      } catch (error) {
        if (isCurrent) console.error('Failed to load session expiry for reminder.', error);
      }
    }

    loadActiveSession();
    return () => {
      isCurrent = false;
    };
  }, [pathname]);

  return (
    <AnimatePresence>
      {expiresAt && <ExpiryPrompt key={expiresAt} expiresAt={expiresAt} />}
    </AnimatePresence>
  );
}
