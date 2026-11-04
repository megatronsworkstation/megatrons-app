'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { User, Phone, ArrowRight, Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/brand/logo';
import { useAuth } from '@/context/AuthContext';

export default function OnboardingPage() {
  const router = useRouter();
  const { user, isAuthenticated, isInitializing, updateProfile } = useAuth();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Prefill when user data loads
  useEffect(() => {
    if (user) {
      if (user.name) setName(user.name);
      if (user.phone) setPhone(user.phone);
    }
  }, [user]);

  // Auth gate: redirect if signed out, or if profile is already complete
  useEffect(() => {
    if (!isInitializing) {
      if (!isAuthenticated) {
        router.replace('/sign-in');
      } else if (user?.profileComplete) {
        router.replace('/dashboard');
      }
    }
  }, [isInitializing, isAuthenticated, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }

    if (!trimmedPhone) {
      setError('Please enter your phone number for workspace check-in.');
      return;
    }

    if (trimmedPhone.length < 9) {
      setError('Please enter a valid phone number (at least 9 digits).');
      return;
    }

    setLoading(true);
    try {
      await updateProfile({
        name: trimmedName,
        phone: trimmedPhone,
      });
      // Clear skip flag since profile is completed
      if (typeof window !== 'undefined') {
        sessionStorage.removeItem('mg_skipped_onboarding');
      }
      router.replace('/dashboard');
    } catch (err: unknown) {
      console.error('Failed to complete profile', err);
      setError('Failed to save your details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSkip = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('mg_skipped_onboarding', 'true');
    }
    router.replace('/dashboard');
  };

  if (isInitializing || !user) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="size-6 animate-spin text-accent-fg" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex flex-col items-center space-y-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-on-accent">
          <Logo className="h-8 w-[30px]" />
        </div>
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-fg">
            Complete Your Profile
          </h1>
          <p className="text-sm text-fg-2 leading-relaxed max-w-xs mx-auto">
            Welcome to Megatron&apos;s! Confirm your name and phone number to speed up check-in at the desk.
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 text-xs text-danger bg-danger-soft rounded-xl px-3.5 py-3">
          <AlertCircle size={16} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="name" className="text-xs font-semibold text-fg-2">
            Full Name
          </Label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-fg-3 pointer-events-none" />
            <Input
              id="name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Alex Johnson"
              className="pl-10 h-11 bg-surface-2 border-line text-sm"
              required
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phone" className="text-xs font-semibold text-fg-2">
            Phone Number
          </Label>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-fg-3 pointer-events-none" />
            <Input
              id="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 0801 234 5678"
              className="pl-10 h-11 bg-surface-2 border-line text-sm font-mono"
              required
            />
          </div>
          <p className="text-[11px] text-fg-3">
            Used by front desk staff to verify your pass and access.
          </p>
        </div>

        <div className="pt-2 space-y-3">
          <Button
            type="submit"
            size="lg"
            className="w-full gap-2 font-semibold"
            disabled={loading}
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                <span>Saving details...</span>
              </>
            ) : (
              <>
                <span>Save & Continue</span>
                <ArrowRight className="size-4" />
              </>
            )}
          </Button>

          <button
            type="button"
            onClick={handleSkip}
            className="w-full text-center text-xs font-medium text-fg-3 hover:text-fg py-1.5 transition-colors cursor-pointer"
          >
            Skip for now and continue to dashboard &rarr;
          </button>
        </div>
      </form>
    </motion.div>
  );
}
