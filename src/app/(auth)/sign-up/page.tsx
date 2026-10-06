'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Mail, ArrowRight, User, Phone, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/context/AuthContext';

export default function SignUpPage() {
  const router = useRouter();
  const { requestOtp, loginWithOtp, updateProfile, isAuthenticated } = useAuth();
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  
  const [step, setStep] = useState<'details' | 'otp'>('details');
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

  const handleVerifyOtpAndComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await loginWithOtp(email, otp);
      // Now authenticated, let's update profile with name and phone
      await updateProfile({ fullName: name, phone });
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Failed to verify OTP or complete profile');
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
          <h1 className="text-2xl font-bold tracking-tight text-zinc-50">Join the Hub</h1>
          <p className="text-sm text-zinc-400">
            {step === 'details' ? 'Create an account to manage your workspace' : 'Enter the code sent to your email'}
          </p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {step === 'details' ? (
          <motion.form 
            key="details-form"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            onSubmit={handleRequestOtp} 
            className="space-y-4"
          >
            <div className="space-y-2">
              <Label htmlFor="name" className="text-zinc-200">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                <Input 
                  id="name" 
                  type="text" 
                  placeholder="John Doe" 
                  required 
                  className="pl-9 bg-zinc-900 border-zinc-800 text-zinc-100 placeholder:text-zinc-500"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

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

            <div className="space-y-2">
              <Label htmlFor="phone" className="text-zinc-200">Phone</Label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 h-4 w-4 text-zinc-500" />
                <Input 
                  id="phone" 
                  type="tel" 
                  placeholder="(555) 000-0000" 
                  required 
                  className="pl-9 bg-zinc-900 border-zinc-800 text-zinc-100 placeholder:text-zinc-500"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>
            
            {error && <p className="text-red-500 text-xs">{error}</p>}
            
            <Button 
              type="submit" 
              className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-medium mt-6"
              disabled={loading}
            >
              {loading ? 'Sending code...' : 'Continue'}
              {!loading && <ArrowRight className="ml-2 h-4 w-4" />}
            </Button>
          </motion.form>
        ) : (
          <motion.form 
            key="otp-form"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 10 }}
            onSubmit={handleVerifyOtpAndComplete} 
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
              {loading ? 'Creating account...' : 'Complete Sign Up'}
            </Button>
            
            <button 
              type="button"
              onClick={() => setStep('details')}
              className="w-full text-xs text-zinc-500 hover:text-zinc-300 transition-colors"
            >
              Go Back
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      <div className="flex flex-col space-y-4 text-center text-sm pt-4 border-t border-zinc-800">
        <Link href="/sign-in" className="text-zinc-400 hover:text-amber-500 transition-colors">
          Already have an account? Sign in
        </Link>
      </div>
    </motion.div>
  );
}
