'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'motion/react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useRealtime } from '@/context/RealtimeContext';
import { errorMessage, formatKobo } from '@/lib/helpers';
import { fetchApi, postFormWithProgress, generateIdempotencyKey } from '@/lib/api';
import { useOnline } from '@/lib/device';
// No receipt file needed with automated Nomba bank verification
import { cn } from '@/lib/utils';
import {
  X,
  Plus,
  Minus,
  Copy,
  Check,
  CheckCircle,
  ArrowLeft,
  ShoppingCart,
  Upload,
  Loader2,
  Download,
  ReceiptText,
  User,
  Star,
  Sparkles,
  Plug,
  Coffee,
  ArrowRight,
  MapPin,
  Wifi,
  Receipt,
  HelpCircle,
  Clock,
  ChevronDown,
  Bell,
  MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { ErrorState, ProgressBar, Skeleton } from '@/components/ui/state';
import { VipBadge } from '@/components/ui/vip';
import { PlanIcon, planIconName } from '@/components/ui/plan-icon';
import { receiptNumber } from '@/lib/receipts/format';
import { whatsappLink } from '@/lib/contact';
import type { ApiPlan, ApiPurchase, BusinessInfo, Page, PlanSnapshot } from '@/types/api';

/** An add-on plan from the catalog (monitor, laptop): bought alongside a pass. */
interface AddOn {
  id: string;
  name: string;
  priceKobo: number;
  /** The plan's icon name (see planIconName). */
  icon: string;
}

interface PaymentInstructions {
  bankName: string;
  accountName: string;
  accountNumber: string;
  paymentReference: string;
  amountKobo: number;
  currency?: string;
}

interface PurchaseResult {
  id: string;
  status?: string;
  paymentInstructions: PaymentInstructions;
  plan: PlanSnapshot;
}

/** Square icon button that grows to a 44px target on touch screens. */
const iconButton =
  'flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg active:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:size-11';

const stepperButton =
  'flex size-7 items-center justify-center rounded-md text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg active:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:size-11';

function ReceiptCartView({
  purchaseId,
  footerClassName,
  onGoToGuide,
}: {
  purchaseId: string;
  footerClassName: string;
  onGoToGuide: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [receiptNo, setReceiptNo] = useState<number | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!purchaseId) return;
    let live = true;
    let url: string | null = null;
    fetch(`/api/receipts/${encodeURIComponent(purchaseId)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const noHeader = res.headers.get('X-Receipt-No');
        const no = noHeader ? Number(noHeader) : null;
        const blob = await res.blob();
        if (!live) return;
        const f = new File([blob], `${receiptNumber(no || 1)}.png`, { type: 'image/png' });
        url = URL.createObjectURL(blob);
        setReceiptNo(no);
        setFile(f);
        setPreview(url);
      })
      .catch(() => live && setLoadError(true));

    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [purchaseId]);

  async function copyImage() {
    if (!file) return;
    setError(null);
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      setError("Couldn't copy the image directly to your clipboard. Use Download instead.");
    }
  }

  function download() {
    if (!preview || !file) return;
    const a = document.createElement('a');
    a.href = preview;
    a.download = file.name;
    a.click();
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="overflow-y-auto overscroll-contain flex-1 px-6 py-4 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-fg">Official Receipt</h2>
          <span className="font-mono text-xs font-semibold text-fg-2">
            {receiptNo ? receiptNumber(receiptNo) : 'Megatrons Workstation'}
          </span>
        </div>

        <div className="flex justify-center rounded-2xl border border-line bg-surface-2 p-2 shadow-sm">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={preview}
              alt={receiptNo ? `Receipt ${receiptNumber(receiptNo)}` : 'Receipt preview'}
              className="h-auto w-full max-w-sm rounded-xl shadow-md"
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-20 gap-3 text-fg-3">
              {loadError ? (
                <p className="text-sm text-danger">Couldn&apos;t generate receipt. Please try again.</p>
              ) : (
                <>
                  <Loader2 className="w-6 h-6 animate-spin text-accent-fg" />
                  <p className="text-sm">Generating official receipt…</p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Copy Image and Download Action Buttons */}
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={copyImage}
            disabled={!file}
            className="w-full flex items-center justify-center gap-2 h-9 text-xs"
          >
            <Copy className="w-3.5 h-3.5" />
            {copied ? 'Copied' : 'Copy Image'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={download}
            disabled={!file}
            className="w-full flex items-center justify-center gap-2 h-9 text-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </Button>
        </div>

        {copied && (
          <p role="status" className="rounded-lg bg-accent-soft p-3 text-xs font-medium text-accent-fg flex items-center gap-2 animate-fade-in">
            <Check className="w-4 h-4" /> Receipt image copied to clipboard!
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-xs text-destructive animate-fade-in">
            {error}
          </p>
        )}
      </div>

      <div className={footerClassName}>
        <div className="grid grid-cols-2 gap-3">
          <a
            href={whatsappLink("Hi Megatron's team, I'm checking my receipt.")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 hover:bg-surface-3 active:bg-surface-3 py-2.5 px-3 text-xs font-semibold text-fg transition-colors touch:min-h-11"
          >
            <MessageCircle className="w-4 h-4 text-success" />
            <span>Message Admin</span>
          </a>
          <Button
            variant="default"
            onClick={onGoToGuide}
            className="gap-1.5 text-xs font-semibold touch:min-h-11"
          >
            <span>Workspace Guide</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

function WorkspaceCueView({
  footerClassName,
}: {
  footerClassName: string;
}) {
  const [wifiCopied, setWifiCopied] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [pingSuccess, setPingSuccess] = useState(false);
  const [pingCooldown, setPingCooldown] = useState(0);

  useEffect(() => {
    if (pingCooldown <= 0) return;
    const timer = setInterval(() => {
      setPingCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [pingCooldown]);

  const copyWifiPassword = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await navigator.clipboard.writeText('Abiodun120@');
      setWifiCopied(true);
      setTimeout(() => setWifiCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const handlePingStaff = async () => {
    if (pinging || pingCooldown > 0) return;
    setPinging(true);
    try {
      await fetchApi<{ ok: boolean }>('/me/ping', { method: 'POST' });
      setPingSuccess(true);
      setPingCooldown(30);
      setTimeout(() => setPingSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to ping staff:', err);
    } finally {
      setPinging(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="overflow-y-auto overscroll-contain flex-1 px-6 py-4 space-y-3">
        <h3 className="font-display text-sm font-semibold text-fg leading-snug">
          Your session is active, here is your setup checklist:
        </h3>

        <ul className="space-y-4 pt-1.5">
          {/* Find an empty table */}
          <li className="flex items-start gap-3 text-xs text-fg leading-relaxed">
            <MapPin className="w-4 h-4 text-accent-fg shrink-0 mt-0.5" />
            <span>Find an empty table and settle in (basic hall or VIP hall)</span>
          </li>

          {/* Request power extension or fan */}
          <li className="flex items-start gap-3 text-xs text-fg leading-relaxed">
            <Plug className="w-4 h-4 text-accent-fg shrink-0 mt-0.5" />
            <span>Request a power extension or fan if you need one</span>
          </li>

          {/* Connect to starlink */}
          <li className="flex items-start gap-3 text-xs text-fg leading-relaxed">
            <Wifi className="w-4 h-4 text-accent-fg shrink-0 mt-0.5" />
            <span>
              Connect to our Starlink internet (<strong>Megatron&apos;s Workstation 2</strong>) with password{' '}
              <span className="font-mono font-semibold text-accent-fg">Abiodun120@</span>
              <button
                type="button"
                onClick={copyWifiPassword}
                aria-label="Copy Wi-Fi password"
                title="Copy password"
                className="inline-flex items-center align-middle ml-1.5 p-1 rounded-md text-fg-3 hover:text-fg hover:bg-surface-2 transition-colors cursor-pointer"
              >
                {wifiCopied ? (
                  <Check className="w-3.5 h-3.5 text-success" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
              {wifiCopied && (
                <span className="ml-1 text-[11px] font-medium text-success animate-fade-in">
                  Copied!
                </span>
              )}
            </span>
          </li>

          {/* Plan package */}
          <li className="flex items-start gap-3 text-xs text-fg leading-relaxed">
            <Coffee className="w-4 h-4 text-accent-fg shrink-0 mt-0.5" />
            <span>
              Ask for your plan package (bottled water for basic, coffee and biscuit for VIP treatment)
            </span>
          </li>
        </ul>
      </div>

      <div className={footerClassName}>
        {pingSuccess && (
          <div className="mb-3 rounded-xl bg-success-soft px-3 py-2 text-xs font-medium text-success flex items-center gap-1.5 animate-fade-in">
            <Check className="size-4 shrink-0" />
            <span>Front desk notified! Staff attention has been called.</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <a
            href={whatsappLink("Hi Megatron's team, I'm at the workspace and need assistance.")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 hover:bg-surface-3 active:bg-surface-3 py-2.5 px-3 text-xs font-semibold text-fg transition-colors touch:min-h-11"
          >
            <MessageCircle className="w-4 h-4 text-success" />
            <span>WhatsApp Us</span>
          </a>

          <Button
            type="button"
            variant="default"
            disabled={pinging || pingCooldown > 0}
            onClick={handlePingStaff}
            className="gap-2 text-xs font-semibold touch:min-h-11"
          >
            {pinging ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Calling...</span>
              </>
            ) : pingCooldown > 0 ? (
              <>
                <Check className="w-4 h-4 text-on-accent" />
                <span>Pinged ({pingCooldown}s)</span>
              </>
            ) : (
              <>
                <Bell className="w-4 h-4" />
                <span>Ping Staff</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

function ReviewCueView({
  onClose,
  footerClassName,
}: {
  onClose: () => void;
  footerClassName: string;
}) {
  const router = useRouter();
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const tags = [
    '⚡ High-Speed Wi-Fi',
    '🤫 Quiet & Productive',
    '❄️ Cold A/C',
    '🪑 Comfortable Chairs',
    '☕ Great Coffee/Tea',
    '🤝 Helpful Staff',
  ];

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const ratingLabels = ['', 'Poor', 'Fair', 'Good', 'Very Good', 'Amazing!'];

  const handleSubmit = () => {
    try {
      const stored = localStorage.getItem('mg_reviews');
      const list = stored ? JSON.parse(stored) : [];
      list.push({
        rating,
        tags: selectedTags,
        comment,
        createdAt: new Date().toISOString(),
      });
      localStorage.setItem('mg_reviews', JSON.stringify(list));
    } catch {
      // ignore
    }
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="size-16 rounded-full bg-accent text-on-accent flex items-center justify-center shadow-md">
            <Check className="size-8" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-xl font-bold text-fg">Thank You!</h3>
            <p className="text-xs text-fg-2 max-w-xs leading-relaxed">
              We appreciate your feedback. It helps us keep Megatron&apos;s the best place to work and build.
            </p>
          </div>
        </div>
        <div className={footerClassName}>
          <Button
            variant="default"
            size="lg"
            className="w-full"
            onClick={() => {
              onClose();
              router.push('/plans');
            }}
          >
            Browse Passes
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      <div className="overflow-y-auto overscroll-contain flex-1 px-6 py-5 space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-warning/15 text-warning border border-warning/25 shadow-xs">
            <Star className="size-7 fill-warning" />
          </div>
          <h3 className="font-display text-lg font-bold text-fg">How was your session?</h3>
          <p className="text-xs text-fg-2 max-w-xs mx-auto leading-relaxed">
            Your workspace session has ended. We&apos;d love to know how your visit went!
          </p>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => {
              const active = (hoverRating ?? rating) >= star;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(null)}
                  className="p-1 rounded-lg transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg"
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                >
                  <Star
                    className={cn(
                      'size-8 transition-colors',
                      active ? 'text-warning fill-warning' : 'text-fg-3/40',
                    )}
                  />
                </button>
              );
            })}
          </div>
          <span className="text-xs font-semibold text-fg-2">
            {ratingLabels[hoverRating ?? rating]}
          </span>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-fg-3 uppercase tracking-wider text-center">
            What went well?
          </p>
          <div className="flex flex-wrap gap-2 justify-center">
            {tags.map((tag) => {
              const isSelected = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer',
                    isSelected
                      ? 'bg-accent text-on-accent border-accent shadow-xs'
                      : 'bg-surface-2 text-fg-2 border-line hover:border-line-hover hover:text-fg',
                  )}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="review-comment" className="text-xs font-semibold text-fg-3 uppercase tracking-wider">
            Notes or suggestions (optional)
          </label>
          <textarea
            id="review-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Tell us what you loved or what we can improve..."
            className="w-full rounded-xl border border-line bg-surface p-3 text-xs text-fg placeholder:text-fg-3 focus:border-accent-fg focus:outline-none focus:ring-1 focus:ring-accent-fg resize-none"
          />
        </div>
      </div>

      <div className={footerClassName}>
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="outline"
            size="lg"
            onClick={onClose}
            className="w-full text-xs font-semibold"
          >
            Skip
          </Button>
          <Button
            variant="default"
            size="lg"
            onClick={handleSubmit}
            className="w-full text-xs font-semibold"
          >
            Submit Review
          </Button>
        </div>
      </div>
    </div>
  );
}

function SupportDrawerView({
  onClose,
  footerClassName,
  hideHeader,
}: {
  onClose: () => void;
  footerClassName: string;
  hideHeader?: boolean;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [wifiCopied, setWifiCopied] = useState(false);
  const [pinging, setPinging] = useState(false);
  const [pingSuccess, setPingSuccess] = useState(false);
  const [pingCooldown, setPingCooldown] = useState(0);

  useEffect(() => {
    if (pingCooldown <= 0) return;
    const timer = setInterval(() => {
      setPingCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [pingCooldown]);

  const copyWifiPassword = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText('Abiodun120@');
      setWifiCopied(true);
      setTimeout(() => setWifiCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const handlePingStaff = async () => {
    if (pinging || pingCooldown > 0) return;
    setPinging(true);
    try {
      await fetchApi<{ ok: boolean }>('/me/ping', { method: 'POST' });
      setPingSuccess(true);
      setPingCooldown(30);
      setTimeout(() => setPingSuccess(false), 4000);
    } catch (err) {
      console.error('Failed to ping staff:', err);
    } finally {
      setPinging(false);
    }
  };

  const faqs = [
    {
      id: 'location',
      icon: MapPin,
      question: 'How do I locate the workspace?',
      answer: (
        <div className="space-y-1.5 text-xs text-fg-2 leading-relaxed">
          <p>
            Megatron&apos;s Workstation is conveniently located in Victoria Island, Lagos.
            Look out for the prominent Megatron&apos;s signage at the main gate.
          </p>
          <p className="text-fg-3">
            Secure on-site parking is provided for all members and visitors.
          </p>
        </div>
      ),
    },
    {
      id: 'wifi',
      icon: Wifi,
      question: "What's the Wi-Fi password?",
      answer: (
        <div className="space-y-2.5 text-xs text-fg-2 leading-relaxed">
          <p>High-speed fiber connectivity is available across all workstation zones.</p>
          <div className="rounded-xl border border-line bg-surface-2 p-2.5 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] text-fg-3 font-medium">Network: <span className="font-semibold text-fg">Megatron\'s Workstation 2</span></p>
              <p className="text-[11px] text-fg-3 font-medium mt-0.5">Password: <span className="font-mono font-semibold text-accent-fg">Abiodun120@</span></p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={copyWifiPassword}
              className="gap-1.5 text-xs shrink-0 h-8"
            >
              {wifiCopied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-success" />
                  <span className="text-success font-medium">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </Button>
          </div>
        </div>
      ),
    },
    {
      id: 'receipt',
      icon: Receipt,
      question: 'How do I check-in my receipt?',
      answer: (
        <div className="space-y-1.5 text-xs text-fg-2 leading-relaxed">
          <p>
            When you complete a plan purchase, transfers are verified automatically.
            Once confirmed, your purchase appears with a <span className="font-semibold text-fg">Ready for Check-in</span> badge.
          </p>
          <p>
            Simply present your active pass or the receipt on your phone to staff at the front desk when arriving, and you will be checked in immediately!
          </p>
        </div>
      ),
    },
    {
      id: 'hours',
      icon: Clock,
      question: 'What are your operating hours?',
      answer: (
        <div className="space-y-1.5 text-xs text-fg-2 leading-relaxed">
          <p><span className="font-semibold text-fg">Monday – Friday:</span> 8:00 AM – 8:00 PM</p>
          <p><span className="font-semibold text-fg">Saturday:</span> 9:00 AM – 6:00 PM</p>
          <p className="text-fg-3">Closed on Sundays and designated public holidays.</p>
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {/* Header */}
      {!hideHeader && (
        <div className="px-6 pb-4 flex items-center justify-between border-b border-line shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent-fg">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-semibold text-fg">Support & FAQs</h2>
              <p className="text-xs text-fg-3">Find quick answers or reach the front desk</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className={iconButton}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Accordion FAQ Body */}
      <div className="overflow-y-auto overscroll-contain flex-1 px-6 py-4 space-y-2.5">
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          const Icon = faq.icon;
          return (
            <div
              key={faq.id}
              className="rounded-2xl border border-line bg-surface transition-colors overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="w-full p-3.5 flex items-center justify-between gap-3 text-left hover:bg-surface-2 transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-fg"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex size-7 items-center justify-center rounded-lg bg-surface-2 text-accent-fg shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-fg truncate">
                    {faq.question}
                  </span>
                </div>
                <ChevronDown
                  className={cn(
                    'w-4 h-4 text-fg-3 shrink-0 transition-transform duration-200',
                    isOpen && 'rotate-180 text-fg',
                  )}
                />
              </button>
              {isOpen && (
                <div className="px-3.5 pb-3.5 pt-1 border-t border-line/60 bg-surface-2/40 animate-fade-in">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div className={footerClassName}>
        {pingSuccess && (
          <div className="mb-3 rounded-xl bg-success-soft px-3 py-2 text-xs font-medium text-success flex items-center gap-1.5 animate-fade-in">
            <Check className="size-4 shrink-0" />
            <span>Front desk notified! Staff attention has been called.</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <a
            href={whatsappLink("Hi Megatron's team, I need assistance at the workstation.")}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 hover:bg-surface-3 active:bg-surface-3 py-2.5 px-3 text-xs font-semibold text-fg transition-colors touch:min-h-11"
          >
            <MessageCircle className="w-4 h-4 text-success" />
            <span>WhatsApp Us</span>
          </a>

          <Button
            type="button"
            variant="default"
            disabled={pinging || pingCooldown > 0}
            onClick={handlePingStaff}
            className="gap-2 text-xs font-semibold touch:min-h-11"
          >
            {pinging ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Calling...</span>
              </>
            ) : pingCooldown > 0 ? (
              <>
                <Check className="w-4 h-4 text-on-accent" />
                <span>Pinged ({pingCooldown}s)</span>
              </>
            ) : (
              <>
                <Bell className="w-4 h-4" />
                <span>Ping Staff</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}

function generatePaymentRef(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `MGT-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    }
  } catch {}
  return `MGT-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

export function CartDrawer() {
  const router = useRouter();
  const { user } = useAuth();
  const {
    isDrawerOpen,
    setIsDrawerOpen,
    items,
    updateQuantity,
    cartTotal,
    clearCart,
    addItem,
    viewState,
    setViewState,
    drawerTab,
    setDrawerTab,
    activeCue,
    setActiveCue,
    openCue,
    resetCheckout,
    notifyOrderPlaced,
    activeReceiptPurchaseId,
    setActiveReceiptPurchaseId,
  } = useCart();
  const online = useOnline();

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const { updateProfile } = useAuth();
  const [inlineName, setInlineName] = useState(user?.name || '');
  const [inlinePhone, setInlinePhone] = useState(user?.phone || '');
  const [savingInlineProfile, setSavingInlineProfile] = useState(false);
  const [inlineProfileError, setInlineProfileError] = useState('');

  useEffect(() => {
    if (user?.name) setInlineName(user.name);
    if (user?.phone) setInlinePhone(user.phone);
  }, [user]);

  const [isPreparing, setIsPreparing] = useState(false);
  const [bankDetailsFailed, setBankDetailsFailed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addOns, setAddOns] = useState<AddOn[] | null>(null);
  const [addOnsFailed, setAddOnsFailed] = useState(false);
  const successIconRef = useRef<HTMLDivElement>(null);

  // Checkout state (only saved to DB on Finish)
  const [checkoutReference, setCheckoutReference] = useState('');
  // One key per checkout, so retrying after a dropped connection can't create a second order.
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [purchases, setPurchases] = useState<PurchaseResult[]>([]);
  const [paymentInstructions, setPaymentInstructions] = useState<PaymentInstructions | null>(null);

  // Status view state & real-time verification listening
  const { subscribe } = useRealtime();
  const [isPaymentConfirmed, setIsPaymentConfirmed] = useState(false);
  const [confirmedAt, setConfirmedAt] = useState<Date | null>(null);
  const [confirmedPurchaseId, setConfirmedPurchaseId] = useState<string | null>(null);
  const [orderSubmittedAt, setOrderSubmittedAt] = useState<Date | null>(null);

  const markConfirmed = (purchaseId?: string) => {
    setIsPaymentConfirmed(true);
    setConfirmedAt(new Date());
    if (purchaseId) {
      setConfirmedPurchaseId(purchaseId);
      setActiveReceiptPurchaseId(purchaseId);
    }
    clearCart(); // Empty cart from local storage and state upon confirmation
  };

  // Real-time event listener for automated bank verification
  useEffect(() => {
    if (viewState !== 'success' || isPaymentConfirmed) return;

    const unsub = subscribe('PURCHASE_VERIFIED', (data) => {
      const incomingRef = data.paymentReference;
      const incomingId = data.purchaseId;
      const currentRef = checkoutReference || paymentInstructions?.paymentReference || purchases[0]?.paymentInstructions?.paymentReference;
      const currentId = confirmedPurchaseId || purchases[0]?.id;

      if (!incomingRef && !incomingId) {
        markConfirmed();
      } else if ((incomingRef && incomingRef === currentRef) || (incomingId && incomingId === currentId)) {
        markConfirmed(incomingId);
      }
    });

    return unsub;
  }, [viewState, isPaymentConfirmed, checkoutReference, paymentInstructions, purchases, confirmedPurchaseId, subscribe]);

  // Polling fallback to ensure prompt status update even if websocket drops
  useEffect(() => {
    if (viewState !== 'success' || isPaymentConfirmed) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetchApi<Page<ApiPurchase>>('/me/purchases');
        const currentRef = checkoutReference || paymentInstructions?.paymentReference || purchases[0]?.paymentInstructions?.paymentReference;
        const currentId = confirmedPurchaseId || purchases[0]?.id;

        const match = res.items?.find(
          (p) =>
            (currentId && p.id === currentId) ||
            (currentRef && p.paymentReference === currentRef),
        );

        if (match && (match.status === 'VERIFIED' || match.status === 'ACTIVE' || match.status === 'COMPLETED')) {
          markConfirmed(match.id);
        }
      } catch {
        // Ignore polling errors
      }
    }, 2500);

    return () => clearInterval(interval);
  }, [viewState, isPaymentConfirmed, checkoutReference, paymentInstructions, purchases, confirmedPurchaseId]);

  // Add-ons are plans in the catalog, so they carry real ids and prices and are paid for in the same order.
  const loadAddOns = () =>
    fetchApi<Page<ApiPlan>>('/plans')
      .then((res) => {
        setAddOns(
          (res.items || [])
            .filter((p) => p.type === 'ADDON' || p.title?.toLowerCase().includes('add-on'))
            .map((p) => ({ id: p.id, name: p.title, priceKobo: p.priceKobo, icon: planIconName({ ...p, type: 'ADDON' }) })),
        );
        setAddOnsFailed(false);
      })
      .catch((err) => {
        console.error('Failed to load add-ons', err);
        setAddOnsFailed(true);
      });

  useEffect(() => {
    if (!isDrawerOpen || addOns || addOnsFailed) return;
    loadAddOns();
  }, [isDrawerOpen, addOns, addOnsFailed]);

  const closeDrawer = () => setIsDrawerOpen(false);

  // Step 1: Open checkout payment screen locally WITHOUT saving to backend yet
  const handleProceedToCheckout = async () => {
    setError(null);
    const planItems = items.filter((i) => i.type === 'plan');
    if (!planItems.length) {
      setError('Please add at least one pass to checkout.');
      return;
    }

    // The account to pay into only ever comes from the API (staff set it in Settings). A stale or
    // missing fallback could send customers' money to the wrong place, so without it there's no checkout.
    setIsPreparing(true);
    setBankDetailsFailed(false);
    let destination: BusinessInfo['paymentDestination'] = null;
    try {
      destination = (await fetchApi<BusinessInfo>('/info')).paymentDestination ?? null;
    } catch (err) {
      console.error('Failed to load bank details', err);
    } finally {
      setIsPreparing(false);
    }

    if (!destination?.bankName || !destination.accountName || !destination.accountNumber) {
      setBankDetailsFailed(true);
      return;
    }
    const { bankName, accountName, accountNumber } = destination;

    const ref = generatePaymentRef();
    const idKey = generateIdempotencyKey();
    setCheckoutReference(ref);
    setIdempotencyKey(idKey);
    setPaymentInstructions({
      bankName,
      accountName,
      accountNumber,
      paymentReference: ref,
      amountKobo: cartTotal,
      currency: 'NGN',
    });
    setSelectedFile(null);
    setViewState('checkout');
  };

  // Step 2: Customer clicks to place order and wait for automated Nomba bank verification
  const handleFinishOrder = async () => {
    setIsSubmitting(true);
    setError(null);

    if (!user) {
      if (typeof window !== 'undefined') {
        localStorage.setItem('mg_open_cart_after_login', 'true');
      }
      setIsDrawerOpen(false);
      router.push('/sign-in?from=purchase');
      setIsSubmitting(false);
      return;
    }

    if (!user.name || !user.phone) {
      setError('Please complete your name and phone number before placing your order.');
      setViewState('cart');
      setIsSubmitting(false);
      return;
    }

    const orderItems = items.filter((i) => i.type === 'plan' || i.type === 'misc');
    if (!orderItems.length) {
      if (confirmedPurchaseId || purchases.length > 0) {
        setViewState('success');
        setIsSubmitting(false);
        return;
      }
      setError('Your cart is empty. Please select a pass to continue.');
      setViewState('cart');
      setIsSubmitting(false);
      return;
    }

    const ref = (checkoutReference && checkoutReference.trim()) ? checkoutReference.trim() : generatePaymentRef();
    if (!checkoutReference) {
      setCheckoutReference(ref);
    }
    const key = (idempotencyKey && idempotencyKey.trim()) ? idempotencyKey.trim() : generateIdempotencyKey();
    if (!idempotencyKey) {
      setIdempotencyKey(key);
    }

    try {
      const res = await fetchApi<{
        paymentReference: string;
        totalAmountKobo: number;
        paymentInstructions: PaymentInstructions;
        purchases: PurchaseResult[];
      }>('/purchases/checkout', {
        method: 'POST',
        headers: { 'Idempotency-Key': key },
        body: JSON.stringify({
          items: orderItems.map((i) => ({ planId: i.id, quantity: i.quantity })),
          paymentReference: ref,
        }),
      });

      const newPurchases = res.purchases || [];
      setPurchases(newPurchases);
      const firstPurchaseId = newPurchases[0]?.id || null;
      if (firstPurchaseId) {
        setConfirmedPurchaseId(firstPurchaseId);
        setActiveReceiptPurchaseId(firstPurchaseId);
      }
      setOrderSubmittedAt(new Date());

      const isNowVerified = newPurchases.some(
        (p) => p.status === 'VERIFIED' || p.status === 'ACTIVE' || p.status === 'COMPLETED'
      );
      if (isNowVerified) {
        setIsPaymentConfirmed(true);
        setConfirmedAt(new Date());
        clearCart();
      } else {
        setIsPaymentConfirmed(false);
        setConfirmedAt(null);
      }

      notifyOrderPlaced();
      setViewState('success');
      setDrawerTab('cart');
    } catch (err: unknown) {
      const msg = errorMessage(err, 'Failed to complete order. Please try again.');
      const errCode = (err as { code?: string })?.code;

      // If the backend indicates this payment reference was already recorded
      // (e.g. quick double-tap or retrying after a delayed network roundtrip),
      // the order is already in the database. Transition smoothly to status view!
      if (
        msg.toLowerCase().includes('already belongs to an order') ||
        msg.toLowerCase().includes('already used') ||
        errCode === 'INVALID_STATE'
      ) {
        setOrderSubmittedAt(new Date());
        setViewState('success');
        setDrawerTab('cart');
        notifyOrderPlaced();
        return;
      }

      // Generate a fresh idempotency key so the user can cleanly retry without 400 Idempotency issues
      setIdempotencyKey(generateIdempotencyKey());
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };
  const handleCopy = (field: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const footer = 'p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] border-t border-line bg-surface shrink-0';

  const renderGuideContent = () => {
    return (
      <WorkspaceCueView
        footerClassName={footer}
      />
    );
  };

  function formatStepTime(date?: Date | null) {
    if (!date) return '';
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  }

  const renderCartTabContent = () => {
    // 1. Receipt View on Cart Tab
    if (viewState === 'receipt') {
      const receiptId = activeReceiptPurchaseId || confirmedPurchaseId || purchases[0]?.id;
      return (
        <ReceiptCartView
          purchaseId={receiptId || ''}
          footerClassName={footer}
          onGoToGuide={() => setDrawerTab('guide')}
        />
      );
    }

    // 2. Status View (Verification Process only) on Cart Tab
    if (viewState === 'success') {
      const ref = checkoutReference || paymentInstructions?.paymentReference || purchases[0]?.paymentInstructions?.paymentReference;
      const transferSentTime = formatStepTime(orderSubmittedAt || new Date());
      const verifiedTime = formatStepTime(confirmedAt || new Date());

      const verificationSteps = [
        {
          title: 'Transfer Sent',
          desc: 'Narration reference generated and logged.',
          status: 'complete' as const,
          timestamp: (
            <span className="text-[11px] font-mono text-fg-3">
              {transferSentTime}
            </span>
          ),
        },
        {
          title: 'Automated Bank Verification',
          desc: isPaymentConfirmed
            ? 'Payment confirmed via Nomba webhook.'
            : 'Listening for Nomba transfer credit webhook.',
          status: isPaymentConfirmed ? ('complete' as const) : ('active' as const),
          timestamp: isPaymentConfirmed ? (
            <span className="text-[11px] font-mono text-success font-medium">
              {verifiedTime}
            </span>
          ) : (
            <span className="text-[11px] font-mono text-warning font-medium flex items-center gap-1 justify-end">
              <Loader2 className="size-3 animate-spin" /> Verifying
            </span>
          ),
        },
        {
          title: 'Pass Activated',
          desc: isPaymentConfirmed
            ? 'Pass activated & added to the check-in queue.'
            : 'Pass will activate once payment confirms.',
          status: isPaymentConfirmed ? ('complete' as const) : ('pending' as const),
          timestamp: isPaymentConfirmed ? (
            <span className="text-[11px] font-mono text-success font-medium">
              {verifiedTime}
            </span>
          ) : (
            <span className="text-[11px] text-fg-3 font-mono">Pending</span>
          ),
        },
        {
          title: 'Front Desk Check-in',
          desc: 'Show your screen or receipt upon arrival.',
          status: 'pending' as const,
          timestamp: (
            <span className="text-[11px] text-fg-3 font-mono">
              {isPaymentConfirmed ? 'Ready' : 'Next'}
            </span>
          ),
        },
      ];

      return (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="overflow-y-auto overscroll-contain flex-1 px-6 py-5 space-y-5">
            {/* Verification Process Header & Reference */}
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-fg">Verification Process</h3>
              {ref && (
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs font-bold text-accent-fg">{ref}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Copy reference"
                    className="h-6 w-6 p-0"
                    onClick={() => handleCopy('status-ref', ref)}
                  >
                    {copiedField === 'status-ref' ? (
                      <Check className="!size-3 text-success" />
                    ) : (
                      <Copy className="!size-3 text-fg-3" />
                    )}
                  </Button>
                </div>
              )}
            </div>

            {/* Stepper with Timestamps on the Right */}
            <div className="rounded-xl border border-line bg-surface p-4">
              <div className="space-y-4 relative pl-3 before:absolute before:left-[17px] before:top-2 before:bottom-2 before:w-0.5 before:bg-line">
                {verificationSteps.map((step, idx) => (
                  <div key={idx} className="relative flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <div
                        className={cn(
                          'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-all relative z-10',
                          step.status === 'complete' && 'bg-success text-on-accent ring-4 ring-surface',
                          step.status === 'active' && 'bg-warning text-on-accent animate-pulse ring-4 ring-surface shadow-xs',
                          step.status === 'pending' && 'bg-surface-3 text-fg-3 ring-4 ring-surface border border-line',
                        )}
                      >
                        {step.status === 'complete' ? (
                          <Check className="size-3.5" />
                        ) : step.status === 'active' ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <span>{idx + 1}</span>
                        )}
                      </div>
                      <div className="pt-0.5 min-w-0">
                        <p
                          className={cn(
                            'text-xs font-semibold leading-tight',
                            step.status === 'complete' && 'text-success',
                            step.status === 'active' && 'text-warning font-bold',
                            step.status === 'pending' && 'text-fg-3',
                          )}
                        >
                          {step.title}
                        </p>
                        <p className="text-[11px] text-fg-2 mt-0.5 leading-snug">{step.desc}</p>
                      </div>
                    </div>
                    <div className="pt-1 shrink-0 text-right">
                      {step.timestamp}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Note talking about the whole process */}
            {!isPaymentConfirmed ? (
              <div className="rounded-xl border border-line bg-surface-2 p-3.5 text-xs text-fg-2 leading-relaxed space-y-1">
                <p className="font-semibold text-fg">Automated Transfer Verification</p>
                <p className="text-fg-3 leading-normal">
                  Your payment is being automatically verified with Nomba. Once confirmed, your pass activates immediately. If you experience any delays or get stuck anywhere, please message our admin on WhatsApp.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-success/30 bg-success-soft p-3.5 text-xs text-success leading-relaxed space-y-1 animate-fade-in">
                <p className="font-semibold flex items-center gap-1.5 text-success">
                  <Check className="size-4 shrink-0 text-success" />
                  Payment Confirmed!
                </p>
                <p className="text-fg-2 leading-normal">
                  Your transfer has been verified and your pass is now active. Tap <strong className="text-fg font-semibold">View Receipt</strong> below to view, download, or copy your official receipt.
                </p>
              </div>
            )}
          </div>

          {/* Footer buttons: Back or Message Admin / View Receipt */}
          <div className={footer}>
            {!isPaymentConfirmed ? (
              <div className="flex gap-2.5">
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => {
                    setViewState('checkout');
                    setError(null);
                  }}
                  className="shrink-0"
                >
                  Back
                </Button>
                <a
                  href={whatsappLink(`Hi Megatron's team, I need help with my payment reference ${ref || ''}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl border border-line bg-surface-2 hover:bg-surface-3 active:bg-surface-3 py-3 px-4 text-sm font-semibold text-fg transition-colors touch:min-h-11"
                >
                  <MessageCircle className="w-4 h-4 text-success" />
                  <span>Message Admin</span>
                </a>
              </div>
            ) : (
              <div className="flex gap-2.5">
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => {
                    setViewState('checkout');
                    setError(null);
                  }}
                  className="shrink-0"
                >
                  Back
                </Button>
                <Button
                  size="lg"
                  onClick={() => {
                    clearCart();
                    const targetId = confirmedPurchaseId || purchases[0]?.id;
                    if (targetId) setActiveReceiptPurchaseId(targetId);
                    setViewState('receipt');
                  }}
                  className="flex-1 gap-1.5 font-semibold"
                >
                  <span>View Receipt</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        </div>
      );
    }

    // 3. Checkout Payment View on Cart Tab (Automated verification notice tag removed)
    if (viewState === 'checkout') {
      const pi = paymentInstructions;

      return (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="overflow-y-auto overscroll-contain flex-1 px-6 py-4 space-y-5">
            {/* Order Summary */}
            <section>
              <h3 className="font-display text-sm font-semibold text-fg mb-2.5">Order Summary</h3>
              <Card className="rounded-xl">
                <CardContent className="p-3 space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center gap-3 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
                        <PlanIcon plan={{ icon: item.icon, title: item.name, type: item.type === 'misc' ? 'ADDON' : undefined }} size="xs" />
                        <span className="text-fg-2 truncate">{item.name}</span>
                        <span className="text-xs text-fg-2 bg-surface-3 px-1.5 py-0.5 rounded-md">x{item.quantity}</span>
                      </div>
                      <span className="font-mono text-fg font-medium">{formatKobo(item.priceKobo * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-line flex justify-between items-center">
                    <span className="text-fg-2 font-medium text-xs">Total Amount</span>
                    <span className="font-mono text-lg font-semibold text-fg">{formatKobo(cartTotal)}</span>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Bank Details (Single-line items) */}
            {pi && (
              <section className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-semibold text-fg">Bank Transfer Details</h3>
                  <span className="text-xs text-fg-2">
                    Pay exactly <strong className="font-mono font-bold text-accent-fg">{formatKobo(pi.amountKobo)}</strong>
                  </span>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3.5 space-y-2.5 text-xs">
                  {/* Bank Name */}
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold text-fg-3 uppercase tracking-wider shrink-0">
                      Bank Name
                    </span>
                    <span className="font-medium text-fg text-right truncate">
                      {pi.bankName}
                    </span>
                  </div>

                  <div className="border-t border-line/60" />

                  {/* Account Number */}
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold text-fg-3 uppercase tracking-wider shrink-0">
                      Account Number
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-sm font-bold text-fg">
                        {pi.accountNumber}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={copiedField === 'account' ? 'Account number copied' : 'Copy account number'}
                        className="h-7 w-7 p-0 touch:h-9 touch:w-9"
                        onClick={() => handleCopy('account', pi.accountNumber)}
                      >
                        {copiedField === 'account' ? (
                          <Check className="!size-3 text-success" />
                        ) : (
                          <Copy className="!size-3" />
                        )}
                      </Button>
                    </div>
                  </div>

                  <div className="border-t border-line/60" />

                  {/* Account Name */}
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold text-fg-3 uppercase tracking-wider shrink-0">
                      Account Name
                    </span>
                    <span className="font-medium text-fg text-right truncate">
                      {pi.accountName}
                    </span>
                  </div>

                  <div className="border-t border-line/60" />

                  {/* Payment Reference */}
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold text-fg-3 uppercase tracking-wider shrink-0">
                      Payment Reference
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-bold text-accent-fg">
                        {pi.paymentReference}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={copiedField === 'reference' ? 'Payment reference copied' : 'Copy payment reference'}
                        className="h-7 w-7 p-0 touch:h-9 touch:w-9"
                        onClick={() => handleCopy('reference', pi.paymentReference)}
                      >
                        {copiedField === 'reference' ? (
                          <Check className="!size-3 text-success" />
                        ) : (
                          <Copy className="!size-3" />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-fg-3 leading-snug px-0.5">
                  Use the payment reference above as your transfer narration so your payment can be verified automatically.
                </p>
              </section>
            )}

            {error && (
              <p role="alert" className="text-danger text-sm text-center">{error}</p>
            )}
          </div>

          <div className={footer}>
            {!online && (
              <p className="text-xs text-danger text-center mb-3">You&apos;re offline. Reconnect to finish your order.</p>
            )}
            <div className="flex gap-2.5">
              <Button
                variant="secondary"
                size="lg"
                onClick={() => {
                  setViewState('cart');
                  setSelectedFile(null);
                  setError(null);
                }}
                disabled={isSubmitting}
                className="shrink-0"
              >
                Back
              </Button>
              <Button
                size="lg"
                onClick={handleFinishOrder}
                disabled={isSubmitting || !online}
                className="flex-1"
              >
                {isSubmitting ? (
                  <><Loader2 className="animate-spin" /> Submitting Order...</>
                ) : error ? (
                  'Try Again'
                ) : (
                  "I've Made the Transfer"
                )}
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // 3. Default 'cart' View
    const planItems = items.filter(i => i.type === 'plan');
    const miscItems = items.filter(i => i.type === 'misc');
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center space-y-4 min-h-[40vh]">
            <div className="w-16 h-16 bg-surface-2 rounded-full flex items-center justify-center text-accent-fg">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <div>
              <p className="font-display text-fg font-semibold">Nothing to see here yet</p>
              <p className="text-fg-2 text-sm mt-1">Add a pass or equipment to get started.</p>
            </div>
            <Button
              variant="secondary"
              className="mt-2"
              onClick={closeDrawer}
            >
              Browse Catalog
            </Button>
          </div>
        ) : (
          <>
            <div className="overflow-y-auto overscroll-contain flex-1 px-6 py-4 space-y-6">
              {/* Selected Plans */}
              {planItems.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-[11px] font-semibold text-fg-3 uppercase tracking-[0.06em]">Passes &amp; Plans</h3>
                  <div className="space-y-2.5">
                    {planItems.map(item => (
                      <div
                        key={item.id}
                        className={cn(
                          'flex items-center justify-between gap-3 bg-surface p-3 rounded-xl border border-line',
                          item.premium && 'vip-surface',
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <PlanIcon plan={{ icon: item.icon, title: item.name }} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                              <span className="font-semibold text-fg">{item.name}</span>
                              {item.premium && <VipBadge />}
                            </div>
                            <div className="font-mono text-sm font-semibold text-fg-2">{item.priceKobo === 0 ? 'Custom' : formatKobo(item.priceKobo)}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 bg-surface-2 rounded-lg border border-line p-0.5 shrink-0">
                          <button onClick={() => updateQuantity(item.id, -1)} aria-label="Remove one" className={stepperButton}><Minus className="w-4 h-4" /></button>
                          <span className="w-5 text-center font-mono text-sm font-semibold" aria-live="polite">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, 1)} aria-label="Add one" className={stepperButton}><Plus className="w-4 h-4" /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Extras/Misc as Line Cards */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold text-fg-3 uppercase tracking-[0.06em]">Add-Ons &amp; Equipment</h3>
                {addOnsFailed ? (
                  <ErrorState
                    compact
                    title="Couldn't load add-ons."
                    onRetry={() => {
                      setAddOnsFailed(false);
                    }}
                  />
                ) : addOns === null ? (
                  <div className="space-y-2.5" aria-busy="true">
                    <span className="sr-only">Loading add-ons...</span>
                    {[0, 1].map((i) => (
                      <div key={i} className="bg-surface p-3 rounded-xl border border-line flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1">
                          <Skeleton className="size-9 rounded-lg" />
                          <div className="space-y-1.5 flex-1">
                            <Skeleton className="h-3.5 w-32" />
                            <Skeleton className="h-3 w-16 bg-surface-2" />
                          </div>
                        </div>
                        <Skeleton className="h-8 w-16 rounded-lg bg-surface-2" />
                      </div>
                    ))}
                  </div>
                ) : addOns.length === 0 ? (
                  <p className="text-xs text-fg-3">No add-ons are available right now.</p>
                ) : (
                  <div className="space-y-2.5">
                    {addOns.map((addOn) => {
                      const cartMiscItem = miscItems.find((i) => i.id === addOn.id);
                      const quantity = cartMiscItem ? cartMiscItem.quantity : 0;

                      return (
                        <div
                          key={addOn.id}
                          className="flex items-center justify-between gap-3 bg-surface p-3 rounded-xl border border-line"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <PlanIcon plan={{ icon: addOn.icon, type: 'ADDON' }} />
                            <div className="min-w-0">
                              <div className="font-semibold text-fg text-sm truncate">{addOn.name}</div>
                              <div className="font-mono text-xs font-semibold text-fg-2 mt-0.5">
                                {formatKobo(addOn.priceKobo)}
                              </div>
                            </div>
                          </div>

                          {quantity === 0 ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              className="h-8 px-3 text-xs font-semibold rounded-lg shrink-0 cursor-pointer"
                              onClick={() =>
                                addItem({
                                  id: addOn.id,
                                  name: addOn.name,
                                  priceKobo: addOn.priceKobo,
                                  type: 'misc',
                                  icon: addOn.icon,
                                })
                              }
                            >
                              Add
                            </Button>
                          ) : (
                            <div className="flex items-center gap-1 bg-surface-2 rounded-lg border border-line p-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => updateQuantity(addOn.id, -1)}
                                aria-label="Remove one"
                                className={stepperButton}
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span
                                className="w-5 text-center font-mono text-sm font-semibold"
                                aria-live="polite"
                              >
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(addOn.id, 1)}
                                aria-label="Add one"
                                className={stepperButton}
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Checkout */}
            <div className={footer}>
              <div className="flex justify-between items-center mb-4">
                <span className="text-fg-2">Total</span>
                <span className="font-mono text-2xl font-semibold text-fg">{formatKobo(cartTotal)}</span>
              </div>
              {error && <p role="alert" className="text-danger text-xs mb-3 text-center">{error}</p>}
              {!user ? (
                <Button
                  size="lg"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      localStorage.setItem('mg_open_cart_after_login', 'true');
                    }
                    setIsDrawerOpen(false);
                    router.push('/sign-in?from=purchase');
                  }}
                  disabled={planItems.length === 0}
                  className="w-full"
                >
                  Sign-in to complete your purchase
                </Button>
              ) : !user.profileComplete ? (
                <div className="space-y-3 rounded-2xl border border-line bg-surface-2/60 p-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-fg flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-accent-fg" />
                      <span>Member Details Required</span>
                    </p>
                    <p className="text-[11px] text-fg-3 leading-snug">
                      Please enter your name and phone number to proceed with your order.
                    </p>
                  </div>

                  {inlineProfileError && (
                    <p role="alert" className="text-danger text-[11px] font-medium">
                      {inlineProfileError}
                    </p>
                  )}

                  <div className="space-y-2">
                    <Input
                      type="text"
                      placeholder="Full Name"
                      value={inlineName}
                      onChange={(e) => setInlineName(e.target.value)}
                      className="h-9 text-xs bg-surface border-line"
                    />
                    <Input
                      type="tel"
                      placeholder="Phone Number (e.g. 0801 234 5678)"
                      value={inlinePhone}
                      onChange={(e) => setInlinePhone(e.target.value)}
                      className="h-9 text-xs bg-surface border-line font-mono"
                    />
                  </div>

                  <Button
                    variant="default"
                    size="lg"
                    disabled={savingInlineProfile}
                    onClick={async () => {
                      setInlineProfileError('');
                      const trimmedN = inlineName.trim();
                      const trimmedP = inlinePhone.trim();
                      if (!trimmedN) {
                        setInlineProfileError('Please enter your full name.');
                        return;
                      }
                      if (!trimmedP || trimmedP.length < 9) {
                        setInlineProfileError('Please enter a valid phone number (at least 9 digits).');
                        return;
                      }
                      setSavingInlineProfile(true);
                      try {
                        await updateProfile({ name: trimmedN, phone: trimmedP });
                        handleProceedToCheckout();
                      } catch (e) {
                        setInlineProfileError('Failed to save details. Please try again.');
                      } finally {
                        setSavingInlineProfile(false);
                      }
                    }}
                    className="w-full gap-2 text-xs font-semibold"
                  >
                    {savingInlineProfile ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Saving details...</span>
                      </>
                    ) : (
                      <span>Save Details & Checkout</span>
                    )}
                  </Button>
                </div>
              ) : bankDetailsFailed ? (
                <ErrorState
                  compact
                  title="Couldn't load our bank details."
                  onRetry={handleProceedToCheckout}
                  retrying={isPreparing}
                >
                  Try again.
                </ErrorState>
              ) : (
                <Button
                  size="lg"
                  onClick={handleProceedToCheckout}
                  disabled={isPreparing || planItems.length === 0}
                  className="w-full"
                >
                  {isPreparing ? <><Loader2 className="animate-spin" /> Loading Bank Details...</> : 'Proceed to Checkout'}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  const renderContent = () => {


    const itemCount = items.reduce((s, i) => s + i.quantity, 0);

    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        {/* Top Segmented Tab Switcher */}
        <div className="px-5 pt-3 pb-2.5 border-b border-line flex items-center justify-between gap-2 shrink-0 bg-surface">
          <div className="flex items-center gap-1 bg-surface-2 p-1 rounded-xl border border-line text-xs font-medium">
            <button
              type="button"
              onClick={() => setDrawerTab('cart')}
              className={cn(
                'px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer',
                drawerTab === 'cart'
                  ? 'bg-surface text-fg shadow-xs font-semibold'
                  : 'text-fg-3 hover:text-fg hover:bg-surface/50',
              )}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Cart</span>
              {itemCount > 0 && (
                <span className="min-w-4 h-4 px-1 rounded-full bg-accent text-on-accent text-[10px] font-bold flex items-center justify-center">
                  {itemCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDrawerTab('guide')}
              className={cn(
                'px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 relative cursor-pointer',
                drawerTab === 'guide'
                  ? 'bg-surface text-fg shadow-xs font-semibold'
                  : 'text-fg-3 hover:text-fg hover:bg-surface/50',
              )}
            >
              <Sparkles className="w-3.5 h-3.5 text-accent-fg" />
              <span>Guide</span>
            </button>

            <button
              type="button"
              onClick={() => setDrawerTab('support')}
              className={cn(
                'px-2.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer',
                drawerTab === 'support'
                  ? 'bg-surface text-fg shadow-xs font-semibold'
                  : 'text-fg-3 hover:text-fg hover:bg-surface/50',
              )}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>FAQs</span>
            </button>
          </div>

          <button
            onClick={closeDrawer}
            aria-label="Close drawer"
            className={cn(iconButton, 'size-8 touch:size-10')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Body */}
        {drawerTab === 'guide' && renderGuideContent()}
        {drawerTab === 'support' && (
          <SupportDrawerView
            onClose={closeDrawer}
            footerClassName={footer}
            hideHeader
          />
        )}
        {drawerTab === 'cart' && renderCartTabContent()}
      </div>
    );
  };

  return (
    <ResponsiveSheet
      open={isDrawerOpen}
      onClose={isSubmitting ? () => {} : closeDrawer}
      title="Megatrons Workstation"
      desktop="side"
    >
      {renderContent()}
    </ResponsiveSheet>
  );
}
