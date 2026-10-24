'use client';

import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { errorMessage, formatKobo } from '@/lib/helpers';
import { fetchApi, postFormWithProgress } from '@/lib/api';
import { useOnline } from '@/lib/device';
import { asReceiptFile, formatFileSize, RECEIPT_ACCEPT, RECEIPT_LIMITS, receiptFileError } from '@/lib/receipts';
import { cn } from '@/lib/utils';
import { X, Plus, Minus, Copy, Check, CheckCircle, ArrowLeft, ShoppingCart, Upload, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { ErrorState, ProgressBar, Skeleton } from '@/components/ui/state';
import { VipBadge } from '@/components/ui/vip';
import { PlanIcon, planIconName } from '@/components/ui/plan-icon';
import type { ApiPlan, BusinessInfo, Page, PlanSnapshot } from '@/types/api';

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
  paymentInstructions: PaymentInstructions;
  plan: PlanSnapshot;
}

/** Square icon button that grows to a 44px target on touch screens. */
const iconButton =
  'flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg active:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:size-11';

const stepperButton =
  'flex size-7 items-center justify-center rounded-md text-fg-2 transition-colors hover:bg-surface-3 hover:text-fg active:bg-surface-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg touch:size-11';

/** A short burst from the success tick, in Megatron's colours. Skipped when the device asks for reduced motion. */
function celebrate(from: HTMLElement | null) {
  const rect = from?.getBoundingClientRect();
  const origin = rect
    ? { x: (rect.left + rect.width / 2) / window.innerWidth, y: (rect.top + rect.height / 2) / window.innerHeight }
    : { x: 0.5, y: 0.4 };
  return import('canvas-confetti').then(({ default: confetti }) => {
    const base = { origin, zIndex: 200, disableForReducedMotion: true, colors: ['#aaff7e', '#1f7a35', '#f3ffeb', '#f5c56b'], scalar: 0.9 };
    confetti({ ...base, particleCount: 70, spread: 70, startVelocity: 36, ticks: 160 });
    setTimeout(() => confetti({ ...base, particleCount: 40, spread: 110, startVelocity: 24, ticks: 140 }), 220);
  });
}

export function CartDrawer() {
  const { user } = useAuth();
  const {
    isDrawerOpen,
    setIsDrawerOpen,
    items,
    updateQuantity,
    cartTotal,
    addItem,
    viewState,
    setViewState,
    resetCheckout,
    notifyOrderPlaced,
  } = useCart();
  const online = useOnline();

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [bankDetailsFailed, setBankDetailsFailed] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [checkingFile, setCheckingFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addOns, setAddOns] = useState<AddOn[] | null>(null);
  const [addOnsFailed, setAddOnsFailed] = useState(false);
  const successIconRef = useRef<HTMLDivElement>(null);
  const isSubmitting = uploadProgress !== null;

  // Checkout state (only saved to DB on Finish)
  const [checkoutReference, setCheckoutReference] = useState('');
  // One key per checkout, so retrying after a dropped connection can't create a second order.
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [purchases, setPurchases] = useState<PurchaseResult[]>([]);
  const [paymentInstructions, setPaymentInstructions] = useState<PaymentInstructions | null>(null);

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

  // A purchase is done: a short celebration from the success tick.
  useEffect(() => {
    if (!isDrawerOpen || viewState !== 'success') return;
    celebrate(successIconRef.current).catch(() => {});
  }, [isDrawerOpen, viewState]);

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

    const ref = `MGT-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    setCheckoutReference(ref);
    setIdempotencyKey(crypto.randomUUID());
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

  // Step 2: Customer selects receipt file (does not submit yet)
  const handleFileChosen = async (file: File) => {
    setCheckingFile(true);
    setError(null);
    const problem = await receiptFileError(file);
    setCheckingFile(false);
    setError(problem);
    setSelectedFile(problem ? null : file);
  };

  // Step 3: Customer clicks "Finish Order" to atomically create purchases and upload receipt
  const handleFinishOrder = async () => {
    if (!selectedFile) {
      setError('Please upload your bank receipt to complete your purchase.');
      return;
    }

    setUploadProgress(0);
    setError(null);
    try {
      // Passes and add-ons are all plans: every item in the cart is part of the order.
      const orderItems = items.filter((i) => i.type === 'plan' || i.type === 'misc');
      const formData = new FormData();
      formData.append('receipt', asReceiptFile(selectedFile));
      formData.append(
        'items',
        JSON.stringify(orderItems.map((i) => ({ planId: i.id, quantity: i.quantity }))),
      );
      formData.append('paymentReference', checkoutReference);

      const res = await postFormWithProgress<{
        paymentReference: string;
        totalAmountKobo: number;
        paymentInstructions: PaymentInstructions;
        purchases: PurchaseResult[];
      }>('/purchases/checkout', formData, setUploadProgress, { 'Idempotency-Key': idempotencyKey });

      setPurchases(res.purchases || []);
      setViewState('success');
      notifyOrderPlaced();
    } catch (err) {
      setError(errorMessage(err, 'Failed to complete order. Please try again.'));
    } finally {
      setUploadProgress(null);
    }
  };

  const handleCopy = (field: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const chooseReceipt = () => document.getElementById('order-receipt-input')?.click();
  const footer = 'p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] border-t border-line bg-surface shrink-0';

  const renderContent = () => {
        if (viewState === 'success') {
      return (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="px-6 py-8 flex flex-col items-center text-center pb-6 shrink-0">
            <motion.div
              ref={successIconRef}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="w-16 h-16 bg-accent rounded-full flex items-center justify-center mb-4"
            >
              <CheckCircle className="w-8 h-8 text-on-accent" />
            </motion.div>
            <h1 className="font-display text-xl font-semibold text-fg mb-2">Receipt Submitted!</h1>
            <p className="text-fg-2 text-sm max-w-sm">
              Your receipt is under review. Your purchase will be ready for check-in once payment is verified.
            </p>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-6 pb-6 space-y-3">
             {purchases.map((p) => (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={p.id}
                  className="bg-surface-2 border border-line p-4 rounded-xl flex items-center justify-between"
                >
                   <div className="flex items-center gap-4">
                      <PlanIcon plan={p.plan ?? {}} />
                      <div className="text-left">
                         <div className="font-semibold text-fg text-sm line-clamp-1">{p.plan?.title || 'Workspace Pass'}</div>
                         <div className="text-xs text-warning mt-0.5">Pending Verification</div>
                      </div>
                   </div>
                </motion.div>
             ))}
          </div>

          <div className={footer}>
            <Button
              variant="secondary"
              size="lg"
              className="w-full"
              onClick={() => {
                resetCheckout();
                setIsDrawerOpen(false);
                setPurchases([]);
                setSelectedFile(null);
                setPaymentInstructions(null);
                setCheckoutReference('');
              }}
            >
              Done
            </Button>
          </div>
        </div>
      );
    }

    // Checkout view: show bank details and receipt upload
    if (viewState === 'checkout') {
      const pi = paymentInstructions;

      return (
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="px-6 pb-4 flex items-center gap-3 border-b border-line shrink-0">
            <button
              onClick={() => {
                setViewState('cart');
                setSelectedFile(null);
                setError(null);
              }}
              disabled={isSubmitting}
              aria-label="Back to cart"
              className={cn(iconButton, '-ml-1 disabled:opacity-45')}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="font-display text-xl font-semibold text-fg">Payment</h2>
          </div>

          <div className="overflow-y-auto overscroll-contain flex-1 px-6 py-4 space-y-6">
            {/* Order Summary */}
            <section>
              <h3 className="font-display text-sm font-semibold text-fg mb-3">Order Summary</h3>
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

            {/* Bank Details */}
            {pi && (
              <section>
                <h3 className="font-display text-sm font-semibold text-fg mb-3">Bank Transfer Details</h3>
                <Card className="rounded-xl bg-accent-soft border-transparent">
                  <CardHeader className="pb-3 px-4 pt-4">
                    <CardTitle className="text-sm text-fg">
                      Transfer exactly <span className="font-mono text-accent-fg">{formatKobo(pi.amountKobo)}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 px-4 pb-4">
                    <div className="bg-surface p-3 rounded-lg border border-line space-y-3">
                      <div>
                        <div className="text-[11px] text-fg-3 uppercase tracking-[0.06em] mb-0.5">Bank Name</div>
                        <div className="text-sm font-medium text-fg">{pi.bankName}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-fg-3 uppercase tracking-[0.06em] mb-0.5">Account Number</div>
                        <div className="flex items-center justify-between">
                          <div className="font-mono text-lg font-semibold text-fg">{pi.accountNumber}</div>
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label={copiedField === 'account' ? 'Account number copied' : 'Copy account number'}
                            className="h-8 w-8 px-0 touch:h-11 touch:w-11"
                            onClick={() => handleCopy('account', pi.accountNumber)}
                          >
                            {copiedField === 'account' ? <Check className="!size-3.5 text-success" /> : <Copy className="!size-3.5" />}
                          </Button>
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-fg-3 uppercase tracking-[0.06em] mb-0.5">Account Name</div>
                        <div className="text-sm font-medium text-fg">{pi.accountName}</div>
                      </div>
                      <div>
                        <div className="text-[11px] text-fg-3 uppercase tracking-[0.06em] mb-0.5">Payment Reference</div>
                        <div className="flex items-center justify-between">
                          <div className="font-mono text-sm font-semibold text-fg">{pi.paymentReference}</div>
                          <Button
                            size="sm"
                            variant="outline"
                            aria-label={copiedField === 'reference' ? 'Payment reference copied' : 'Copy payment reference'}
                            className="h-8 w-8 px-0 touch:h-11 touch:w-11"
                            onClick={() => handleCopy('reference', pi.paymentReference)}
                          >
                            {copiedField === 'reference' ? <Check className="!size-3.5 text-success" /> : <Copy className="!size-3.5" />}
                          </Button>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-fg-2">Use the payment reference above as your transfer narration so we can identify your payment.</p>
                  </CardContent>
                </Card>
              </section>
            )}

            {/* Single Consolidated Receipt Upload */}
            <section>
              <h3 className="font-display text-sm font-semibold text-fg mb-1">Upload Receipt</h3>
              <p className="text-xs text-fg-2 mb-3">After making the transfer, upload your bank receipt to complete your purchase.</p>

              <input
                id="order-receipt-input"
                type="file"
                accept={RECEIPT_ACCEPT}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileChosen(file);
                  e.target.value = '';
                }}
              />

              {selectedFile ? (
                <div className="bg-surface border border-line rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-success-soft flex items-center justify-center text-success shrink-0">
                        <CheckCircle className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-fg truncate">{selectedFile.name}</p>
                        <p className="text-xs text-fg-3">
                          {formatFileSize(selectedFile.size)} &bull; {isSubmitting ? 'Uploading' : error ? 'Not sent yet' : 'Ready to submit'}
                        </p>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-xs px-2.5 shrink-0 ml-2"
                      onClick={chooseReceipt}
                      disabled={isSubmitting}
                    >
                      Change
                    </Button>
                  </div>
                  {isSubmitting && <ProgressBar value={uploadProgress} label={uploadProgress >= 1 ? 'Creating your order...' : 'Uploading receipt'} />}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={chooseReceipt}
                  disabled={checkingFile}
                  className="w-full border border-dashed border-line-strong hover:border-accent-fg/60 hover:bg-surface-3/50 active:bg-surface-3 bg-surface-2 rounded-xl p-6 text-center cursor-pointer transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-fg"
                >
                  <div className="w-12 h-12 rounded-full bg-surface border border-line flex items-center justify-center mx-auto mb-3 text-fg-2 group-hover:text-accent-fg transition-colors">
                    {checkingFile ? <Loader2 className="w-5 h-5 animate-spin" /> : <Upload className="w-5 h-5" />}
                  </div>
                  <p className="text-sm font-medium text-fg">
                    {checkingFile ? 'Checking File...' : 'Upload Bank Transfer Receipt'}
                  </p>
                  <p className="text-xs text-fg-3 mt-1">
                    Click to browse {RECEIPT_LIMITS}
                  </p>
                </button>
              )}
            </section>

            {error && (
              <p role="alert" className="text-danger text-sm text-center">{selectedFile ? `Upload failed: ${error}` : error}</p>
            )}
          </div>

          <div className={footer}>
            {!online && (
              <p className="text-xs text-danger text-center mb-3">You&apos;re offline. Reconnect to finish your order.</p>
            )}
            <Button
              size="lg"
              onClick={handleFinishOrder}
              disabled={!selectedFile || isSubmitting || !online}
              className="w-full"
            >
              {isSubmitting ? (
                <><Loader2 className="animate-spin" /> Submitting Order...</>
              ) : selectedFile ? (
                error ? 'Try Again' : 'Finish Order'
              ) : (
                'Upload Receipt to Finish'
              )}
            </Button>
          </div>
        </div>
      );
    }

    // Default 'cart' view
    const planItems = items.filter(i => i.type === 'plan');
    const miscItems = items.filter(i => i.type === 'misc');
    return (
      <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="px-6 pb-4 flex justify-between items-center border-b border-line shrink-0">
          <h2 className="font-display text-xl font-semibold text-fg">Your Cart</h2>
          <button onClick={closeDrawer} aria-label="Close cart" className={cn(iconButton, '-mr-1')}>
            <X className="w-4 h-4" />
          </button>
        </div>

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
                      <div className="flex items-center gap-1 bg-surface-2 rounded-lg border border-line p-0.5">
                        <button onClick={() => updateQuantity(item.id, -1)} aria-label={`Remove one ${item.name}`} className={stepperButton}><Minus className="w-4 h-4" /></button>
                        <span className="w-5 text-center font-mono text-sm font-semibold" aria-live="polite">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)} aria-label={`Add one ${item.name}`} className={stepperButton}><Plus className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Extras/Misc */}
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
                  <div className="grid grid-cols-2 gap-3" aria-busy="true">
                    <span className="sr-only">Loading add-ons...</span>
                    {[0, 1].map((i) => (
                      <div key={i} className="bg-surface p-3 rounded-xl border border-line space-y-3">
                        <div className="flex items-start gap-2">
                          <Skeleton className="size-9 rounded-lg" />
                          <div className="space-y-2 flex-1">
                            <Skeleton className="h-3.5 w-full" />
                            <Skeleton className="h-3 w-12 bg-surface-2" />
                          </div>
                        </div>
                        <Skeleton className="h-9 w-full rounded-[10px] bg-surface-2" />
                      </div>
                    ))}
                  </div>
                ) : addOns.length === 0 ? (
                  <p className="text-xs text-fg-3">No add-ons are available right now.</p>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {addOns.map(addOn => (
                      <div key={addOn.id} className="bg-surface p-3 rounded-xl border border-line flex flex-col justify-between gap-3">
                        <div className="flex items-start gap-2">
                          <PlanIcon plan={{ icon: addOn.icon, type: 'ADDON' }} size="sm" />
                          <div>
                            <div className="text-sm font-semibold text-fg leading-tight">{addOn.name}</div>
                            <div className="font-mono text-xs text-fg-2 font-semibold mt-1">{formatKobo(addOn.priceKobo)}</div>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="w-full text-xs"
                          onClick={() => addItem({ id: addOn.id, name: addOn.name, priceKobo: addOn.priceKobo, type: 'misc', icon: addOn.icon })}
                        >
                          Add to Cart
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Show added misc items */}
                {miscItems.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {miscItems.map(item => (
                      <div key={item.id} className="flex items-center justify-between gap-3 bg-surface p-2.5 rounded-lg border border-line">
                        <div className="flex items-center gap-2 min-w-0">
                          <PlanIcon plan={{ icon: item.icon, title: item.name, type: 'ADDON' }} size="xs" />
                          <span className="text-sm text-fg-2 truncate">{item.name}</span>
                        </div>
                        <div className="flex items-center gap-2">
                           <div className="font-mono text-fg text-sm font-semibold">{formatKobo(item.priceKobo * item.quantity)}</div>
                           <div className="flex items-center gap-0.5 bg-surface-2 rounded-md border border-line p-0.5">
                             <button onClick={() => updateQuantity(item.id, -1)} aria-label={`Remove one ${item.name}`} className={stepperButton}><Minus className="w-3 h-3" /></button>
                             <span className="w-4 text-center font-mono text-xs font-semibold" aria-live="polite">{item.quantity}</span>
                             <button onClick={() => updateQuantity(item.id, 1)} aria-label={`Add one ${item.name}`} className={stepperButton}><Plus className="w-3 h-3" /></button>
                           </div>
                        </div>
                      </div>
                    ))}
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
              {!user?.profileComplete ? (
                <div className="space-y-3">
                  <p className="text-xs text-warning text-center">Please complete your profile to checkout.</p>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() => { setIsDrawerOpen(false); window.location.href = '/profile'; }}
                    className="w-full"
                  >
                    Complete Profile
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

  return (
    <ResponsiveSheet
      open={isDrawerOpen}
      // Closing mid-upload would hide the result of the order, so the sheet stays until it finishes.
      onClose={isSubmitting ? () => {} : closeDrawer}
      title={viewState === 'checkout' ? 'Payment' : viewState === 'success' ? 'Order submitted' : 'Your cart'}
      desktop="side"
    >
      {renderContent()}
    </ResponsiveSheet>
  );
}
