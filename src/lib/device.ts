'use client';

import { useSyncExternalStore } from 'react';

export type Shell = 'desktop' | 'tablet' | 'phone';

function subscribeTo(query: string) {
  return (onChange: () => void) => {
    const mql = window.matchMedia(query);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  };
}

export function useMediaQuery(query: string, serverValue = false): boolean {
  return useSyncExternalStore(
    subscribeTo(query),
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

/**
 * Which overlay style to use. Decided by input type as well as width, so a touch tablet gets
 * sheets rather than a squeezed desktop dialog. Server render assumes desktop.
 */
export function useShell(): Shell {
  const phone = useMediaQuery('(max-width: 767px)');
  const touch = useMediaQuery('(pointer: coarse)');
  const narrow = useMediaQuery('(max-width: 1023px)');
  if (phone) return 'phone';
  if (touch || narrow) return 'tablet';
  return 'desktop';
}

function subscribeOnline(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/** Whether the browser thinks it has a connection. Server render assumes online. */
export function useOnline(): boolean {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine, () => true);
}
