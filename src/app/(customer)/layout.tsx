'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AppHeader } from '@/components/shared/AppHeader';
import { BottomNav } from '@/components/shared/BottomNav';
import { ErrorState } from '@/components/ui/state';

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isInitializing, authError, refreshUser } = useAuth();
  const router = useRouter();
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    // Only a real "signed out" sends people to sign-in; a dropped connection gets a retry instead.
    if (!isInitializing && !isAuthenticated && !authError) {
      router.replace('/sign-in');
    }
  }, [isInitializing, isAuthenticated, authError, router]);

  if (!isInitializing && !isAuthenticated && authError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-4">
        <ErrorState
          title="Couldn't reach Megatron"
          retrying={retrying}
          onRetry={() => {
            setRetrying(true);
            refreshUser().finally(() => setRetrying(false));
          }}
        >
          Check your connection and try again. You&apos;re still signed in.
        </ErrorState>
      </div>
    );
  }

  if (isInitializing || !isAuthenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent-fg border-t-transparent" />
          <p className="text-xs text-fg-3 font-medium">Verifying access...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen">
      <AppHeader title="Megatron's" subtitle="Workstation" />
      <main className="flex-1 pb-20">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
