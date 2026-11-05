'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import { AlertCircle, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/brand/logo';
import { safeReturnPath } from '@/lib/safe-path';
import { useOnline } from '@/lib/device';

function signInErrorMessage(errCode: string | null): string {
  if (!errCode) return '';
  switch (errCode) {
    case 'missing_token':
      return 'Authentication token missing. Please try signing in again.';
    case 'invalid_state':
      return 'Sign-in session expired. Please try again.';
    case 'token_exchange_failed':
      return 'Failed to authenticate with Google. Please try again.';
    case 'handover_failed':
      return "That sign-in didn't start in this browser, or it took too long. Sign in again.";
    default:
      return 'Sign-in failed. Please try again.';
  }
}

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithGoogle, isAuthenticated, user } = useAuth();
  const [loading, setLoading] = useState(false);
  const online = useOnline();
  const [error, setError] = useState(() => signInErrorMessage(searchParams.get('error')));
  const fromParam = searchParams.get('from');
  const [isPurchaseFlow, setIsPurchaseFlow] = useState(
    fromParam === 'purchase' || searchParams.get('order') === 'true'
  );

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const openAfter = localStorage.getItem('mg_open_cart_after_login');
      if (openAfter === 'true' || fromParam === 'purchase') {
        setIsPurchaseFlow(true);
      }
    }
  }, [fromParam]);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(safeReturnPath(searchParams.get('redirectTo'), window.location.origin));
    }
  }, [isAuthenticated, router, searchParams]);

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await loginWithGoogle();
    } catch {
      setError('Failed to initiate sign-in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-6"
    >
      <div className="flex flex-col items-center space-y-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-on-accent">
          <Logo className="h-8 w-[30px]" />
        </div>
        <div className="space-y-2">
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-fg">
            {isPurchaseFlow ? 'Sign-in to complete your purchase' : 'Welcome to Megatron'}
          </h1>
          <p className="text-sm text-fg-2">
            {isPurchaseFlow
              ? 'Sign in or register in seconds to continue with your order.'
              : 'Sign in or register in seconds.'}
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 text-sm text-danger bg-danger-soft rounded-xl px-3.5 py-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {!online && (
        <div role="status" className="flex items-start gap-2.5 text-sm text-fg bg-surface-2 rounded-xl px-3.5 py-3">
          <WifiOff size={18} className="shrink-0 mt-0.5 text-fg-2" />
          <span>You&apos;re offline. Connect to the internet to sign in.</span>
        </div>
      )}

      <div className="space-y-4">
        <Button 
          onClick={handleGoogleSignIn}
          size="lg"
          className="w-full"
          disabled={loading || !online}
        >
          <svg className="!size-5" viewBox="0 0 24 24" aria-hidden>
            <path
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              fill="#4285F4"
            />
            <path
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              fill="#34A853"
            />
            <path
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              fill="#FBBC05"
            />
            <path
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              fill="#EA4335"
            />
          </svg>
          {loading ? 'Connecting to Google...' : 'Continue with Google'}
        </Button>
      </div>

      <div className="text-center mt-6">
        <p className="text-sm text-fg-3">
          Just browsing? <Link href="/catalog" className="inline-flex min-h-9 items-center font-medium text-accent-fg hover:underline touch:min-h-11">View Catalog</Link>
        </p>
      </div>

    </motion.div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="text-fg-3 text-sm text-center">Loading...</div>}>
      <SignInContent />
    </Suspense>
  );
}
