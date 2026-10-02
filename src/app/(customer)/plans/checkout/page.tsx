"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { MOCK_PLANS, BANK_DETAILS } from "@/lib/mock-data";
import { formatKobo, applyDiscount } from "@/lib/helpers";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Upload, Copy, Check, CreditCard, Target, ArrowLeft, CheckCircle } from "lucide-react";

function CheckoutContent() {
  const searchParams = useSearchParams();
  const planId = searchParams.get("planId");
  
  // Fallback to first plan if not found (or handle error state gracefully)
  const plan = MOCK_PLANS.find(p => p.id === planId) || MOCK_PLANS[0];

  const [copied, setCopied] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(BANK_DETAILS.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setFileName(e.target.files[0].name);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate submission process
    setIsSubmitted(true);
  };

  // Success State
  if (isSubmitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center justify-center py-16 text-center"
      >
        <div className="w-20 h-20 bg-amber-500/20 text-amber-500 rounded-full flex items-center justify-center mb-6">
          <CheckCircle className="w-10 h-10" />
        </div>
        <h2 className="text-2xl font-bold text-zinc-100 mb-3">Payment Submitted!</h2>
        <p className="text-zinc-400 mb-8 max-w-sm leading-relaxed">
          Your payment proof is under review. Your pass will be activated automatically upon verification at the reception when you arrive.
        </p>
        <Link href="/dashboard" className="w-full">
          <Button className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold py-6 text-lg">
            Go to Dashboard
          </Button>
        </Link>
      </motion.div>
    );
  }

  // Discount logic
  const discountedPrice = applyDiscount(plan.priceKobo, 30);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="pb-24 space-y-6"
    >
      {/* Header */}
      <div className="flex items-center gap-4 mb-2">
        <Link href="/plans">
          <div className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-full hover:bg-zinc-800 transition-colors">
            <ArrowLeft className="w-5 h-5 text-zinc-400" />
          </div>
        </Link>
        <h1 className="text-2xl font-bold text-zinc-100">Checkout</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Plan Summary Card */}
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2 text-zinc-100">
              <CreditCard className="w-5 h-5 text-amber-500" />
              Order Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between items-center text-sm">
              <span className="text-zinc-300 font-medium">{plan.name}</span>
              <span className="text-zinc-500 line-through">{formatKobo(plan.priceKobo)}</span>
            </div>
            <div className="flex justify-between items-center text-sm text-green-500">
              <span>Member Discount (30%)</span>
              <span>- {formatKobo(plan.priceKobo - discountedPrice)}</span>
            </div>
            <div className="h-px w-full bg-zinc-800 my-3" />
            <div className="flex justify-between items-center">
              <span className="font-semibold text-zinc-200">Total</span>
              <span className="text-2xl font-bold text-amber-500">{formatKobo(discountedPrice)}</span>
            </div>
          </CardContent>
        </Card>

        {/* Bank Details Card */}
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg text-zinc-100">Bank Transfer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-zinc-950 p-5 rounded-lg border border-zinc-800 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Bank Name</span>
                <span className="text-sm font-medium text-zinc-200">{BANK_DETAILS.bankName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Account Number</span>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-mono font-bold text-amber-500">{BANK_DETAILS.accountNumber}</span>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="p-1.5 hover:bg-zinc-800 rounded-md transition-colors"
                  >
                    {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4 text-zinc-400" />}
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-zinc-500 uppercase tracking-wider font-semibold">Account Name</span>
                <span className="text-sm font-medium text-zinc-200">{BANK_DETAILS.accountName}</span>
              </div>
            </div>
            <p className="text-xs text-zinc-500 text-center">
              Please transfer the exact amount and upload your receipt below.
            </p>
          </CardContent>
        </Card>

        {/* Goal Input Card */}
        <Card className="border-zinc-800 bg-zinc-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center gap-2 text-zinc-100">
              <Target className="w-5 h-5 text-amber-500" />
              Your Goal
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-3">
              <Label htmlFor="goal" className="text-zinc-300">What project are you tackling during this plan?</Label>
              <Textarea
                id="goal"
                placeholder="E.g., Finishing my portfolio website..."
                className="bg-zinc-950 border-zinc-800 focus-visible:ring-amber-500 text-zinc-200 min-h-[100px] resize-none"
                required
              />
            </div>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="optIn"
                className="w-4 h-4 rounded border-zinc-700 bg-zinc-950 text-amber-500 focus:ring-amber-500"
              />
              <Label htmlFor="optIn" className="text-sm text-zinc-400 font-normal cursor-pointer">
                Follow up with me on my progress
              </Label>
            </div>
          </CardContent>
        </Card>

        {/* Receipt Upload Card */}
        <Card className="border-zinc-800 bg-zinc-900">
          <CardContent className="pt-6">
            <div className="relative">
              <input
                type="file"
                id="receipt"
                accept="image/*,.pdf"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                onChange={handleFileChange}
                required
              />
              <div className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center transition-colors ${fileName ? 'border-amber-500 bg-amber-500/5' : 'border-zinc-700 bg-zinc-950/50 hover:border-zinc-500'}`}>
                {fileName ? (
                  <>
                    <CheckCircle className="w-8 h-8 text-amber-500 mb-3" />
                    <p className="text-sm font-medium text-amber-500 text-center break-all">{fileName}</p>
                    <p className="text-xs text-zinc-500 mt-2">Click to change file</p>
                  </>
                ) : (
                  <>
                    <Upload className="w-8 h-8 text-zinc-400 mb-3" />
                    <p className="text-sm font-medium text-zinc-300">Upload payment receipt</p>
                    <p className="text-xs text-zinc-500 mt-2">PNG, JPG, or PDF (max 5MB)</p>
                  </>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Button type="submit" className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold py-6 text-lg shadow-lg shadow-amber-500/20">
          Submit Payment Proof
        </Button>
      </form>
    </motion.div>
  );
}

export default function CheckoutPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <Suspense 
        fallback={
          <div className="flex justify-center py-24">
            <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        }
      >
        <CheckoutContent />
      </Suspense>
    </div>
  );
}
