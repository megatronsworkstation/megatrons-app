'use client';

import { AppHeader } from "@/components/shared/AppHeader";
import { BottomNav } from "@/components/shared/BottomNav";
import { useAuth } from "@/context/AuthContext";
import { cn } from "@/lib/utils";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex flex-col min-h-screen bg-bg text-fg pb-20">
      {isAuthenticated && <AppHeader />}
      <main className={cn('flex-1', !isAuthenticated && 'pt-[env(safe-area-inset-top)]')}>
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
