'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Mail, ArrowRight, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';

export default function SignInPage() {
  const router = useRouter();
  const { requestOtp, loginWithOtp, isAuthenticated } = useAuth();
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await requestOtp(email);
      setStep('otp');
    } catch (err: any) {
      setError(err.message || 'Failed to request OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await loginWithOtp(email, otp);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Invalid OTP');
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
          <h1 className="text-2xl font-bold tracking-tight text-zinc-50">Welcome Back</h1>
          <p className="text-sm text-zinc-400">
            {step === 'email' ? 'Enter your email to sign in' : 'Enter the code sent to your email'}
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {step === 'email' ? (
          <motion.form 
            key="email-form"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            onSubmit={handleRequestOtp} 
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="email" className="text-zinc-200">Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="m@example.com" 
                  required 
                  className="pl-9 bg-zinc-900 border-zinc-800 text-zinc-100 placeholder:text-zinc-500"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
            
            {error && <p className="text-red-500 text-xs">{error}</p>}
            
            <Button 
              type="submit" 
              className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-medium"
              disabled={loading}
            >
              {loading ? 'Sending code...' : 'Continue with Email'}
              {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
            </Button>
          </motion.form>
        ) : (
          <motion.form 
            key="otp-form"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            onSubmit={handleVerifyOtp} 
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="otp" className="text-zinc-200">One-Time Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                <Input 
                  id="otp" 
                  type="text" 
                  placeholder="123456" 
                  required 
                  className="pl-9 bg-zinc-900 border-zinc-800 text-zinc-100 placeholder:text-zinc-500 text-center tracking-widest text-lg"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                />
              </div>
            </div>
            
            {error && <p className="text-red-500 text-xs">{error}</p>}
            
            <Button 
              type="submit" 
              className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-medium"
              disabled={loading}
            >
              {loading ? 'Verifying...' : 'Sign In'}
            </Button>
            
            <button 
              type="button"
              onClick={() => setStep('email')}
              className="w-full text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Change Email
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="flex flex-col space-y-4 text-center text-sm pt-4 border-t border-zinc-800">
        <Link href="/sign-up" className="text-zinc-400 hover:text-amber-500 transition-colors">
          Don&apos;t have an account? Sign up
        </Link>
        <Link href="/catalog" className="text-zinc-400 hover:text-amber-500 transition-colors">
          Browse Plans
        </Link>
      </div>
    </motion.div>
  );
}
