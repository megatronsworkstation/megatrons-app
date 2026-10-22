'use client';

import { useEffect, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'motion/react';
import { Zap, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';

function SignInContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithGoogle, isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isAuthenticated) {
      const redirectTo = searchParams.get('redirectTo');
      const safePath =
        redirectTo && redirectTo.startsWith('/') && !redirectTo.startsWith('//')
          ? redirectTo
          : '/dashboard';
      router.replace(safePath);
    }
  }, [isAuthenticated, router, searchParams]);

  useEffect(() => {
    const errCode = searchParams.get('error');
    if (errCode) {
      switch (errCode) {
        case 'missing_token':
          setError('Authentication token missing. Please try signing in again.');
          break;
        case 'invalid_state':
          setError('Sign-in session expired. Please try again.');
          break;
        case 'token_exchange_failed':
          setError('Failed to authenticate with Google. Please try again.');
          break;
        default:
          setError('Sign-in failed. Please try again.');
      }
    }
  }, [searchParams]);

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
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10">
          <Zap className="h-6 w-6 text-amber-500" />
        </div>
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-zinc-50">Welcome to Megatron</h1>
          <p className="text-sm text-zinc-400">
            Sign in or register in seconds.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3.5 py-3">
          <AlertCircle size={18} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="space-y-4">
        <Button 
          onClick={handleGoogleSignIn}
          className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-medium h-12"
          disabled={loading}
        >
          <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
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
        <p className="text-sm text-zinc-500">
          Just browsing? <Link href="/catalog" className="text-amber-500 hover:underline">View Catalog</Link>
        </p>
      </div>

    </motion.div>
  );
}

export default function SignInPage() {
  return (
    <Suspense fallback={<div className="text-zinc-500 text-sm text-center">Loading...</div>}>
      <SignInContent />
    </Suspense>
  );
}
