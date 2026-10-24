'use client';

import { useEffect, useEffectEvent, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useShell } from '@/lib/device';
import { cn } from '@/lib/utils';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';

interface ResponsiveSheetProps {
  open: boolean;
  onClose: () => void;
  /** Read by screen readers; the content shows its own heading. */
  title: string;
  /** On desktop: a side sheet from the right, or a centred dialog. Phones and tablets always get a bottom sheet. */
  desktop?: 'side' | 'center';
  children: React.ReactNode;
  className?: string;
}

/**
 * A bottom sheet on phones and tablets; a side sheet or a centred dialog on desktop
 * (the staff app's ResponsiveDialog pattern). It closes with Escape, the close button, the handle
 * or a tap outside. There is no swipe to dismiss.
 */
export function ResponsiveSheet({ open, onClose, title, desktop = 'center', children, className }: ResponsiveSheetProps) {
  const shell = useShell();
  const mode = shell === 'desktop' ? desktop : 'sheet';
  const panelRef = useRef<HTMLDivElement>(null);
  const close = useEffectEvent(onClose);

  // Escape closes, Tab stays inside, the page behind doesn't scroll, and focus returns afterwards.
  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const panel = panelRef.current;
    panel?.focus();
    const { overflow } = document.documentElement.style;
    document.documentElement.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.documentElement.style.overflow = overflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  const motionProps =
    mode === 'side'
      ? { initial: { x: '100%' }, animate: { x: 0 }, exit: { x: '100%' } }
      : mode === 'center'
        ? { initial: { opacity: 0, y: 8, scale: 0.98 }, animate: { opacity: 1, y: 0, scale: 1 }, exit: { opacity: 0, y: 6, scale: 0.98 } }
        : { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' } };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            aria-hidden
            className="absolute inset-0 bg-overlay backdrop-blur-sm"
          />
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={title}
            tabIndex={-1}
            {...motionProps}
            transition={mode === 'center' ? { duration: 0.18, ease: [0.2, 0.9, 0.3, 1] } : { type: 'spring', damping: 30, stiffness: 300 }}
            className={cn(
              'absolute flex flex-col bg-surface text-fg shadow-2xl outline-none',
              mode === 'sheet' &&
                'inset-x-0 bottom-0 mx-auto max-h-[90dvh] max-w-xl rounded-t-3xl border-t border-line-strong',
              mode === 'side' && 'inset-y-0 right-0 w-[440px] max-w-full border-l border-line-strong',
              mode === 'center' &&
                'left-1/2 top-[8vh] max-h-[84vh] w-[520px] max-w-[calc(100vw-48px)] -translate-x-1/2 rounded-[20px] border border-line-strong',
              className,
            )}
          >
            {mode === 'sheet' && (
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${title}`}
                className="flex w-full shrink-0 justify-center pt-3 pb-2 touch:pt-4 touch:pb-3 focus-visible:outline-none"
              >
                <span className="h-1.5 w-12 rounded-full bg-surface-3" />
              </button>
            )}
            <div className={cn('flex min-h-0 flex-1 flex-col', mode !== 'sheet' && 'pt-5')}>{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
