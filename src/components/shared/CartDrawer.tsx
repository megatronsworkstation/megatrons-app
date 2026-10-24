'use client';

import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { errorMessage, formatKobo } from '@/lib/helpers';
import { fetchApi } from '@/lib/api';
import { formatFileSize, RECEIPT_ACCEPT, receiptFileError } from '@/lib/receipts';
import { X, Plus, Minus, Monitor, Laptop, Package, Copy, Check, CheckCircle, ArrowLeft, ShoppingCart, QrCode, Upload, Loader2, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ApiPlan, Page } from '@/types/api';

const ADDON_ICONS: Record<string, LucideIcon> = { monitor: Monitor, laptop: Laptop };

/** An add-on plan from the catalog (monitor, laptop): bought alongside a pass. */
interface AddOn {
  id: string;
  name: string;
  priceKobo: number;
  icon: LucideIcon;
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
  plan: { title: string };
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
    resetCheckout
  } = useCart();

  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [addOns, setAddOns] = useState<AddOn[] | null>(null);

  // Checkout state (only saved to DB on Finish)
  const [checkoutReference, setCheckoutReference] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [purchases, setPurchases] = useState<PurchaseResult[]>([]);
  const [paymentInstructions, setPaymentInstructions] = useState<PaymentInstructions | null>(null);

  // Add-ons are plans in the catalog, so they carry real ids and prices and are paid for in the same order.
  useEffect(() => {
    if (!isDrawerOpen || addOns) return;
    fetchApi<Page<ApiPlan>>('/plans')
      .then((res) =>
        setAddOns(
          (res.items || [])
            .filter((p) => p.type === 'ADDON' || p.title?.toLowerCase().includes('add-on'))
            .map((p) => ({ id: p.id, name: p.title, priceKobo: p.priceKobo, icon: ADDON_ICONS[p.icon ?? ''] ?? Package })),
        ),
      )
      .catch((err) => console.error('Failed to load add-ons', err));
  }, [isDrawerOpen, addOns]);

  // Step 1: Open checkout payment screen locally WITHOUT saving to backend yet
  const handleProceedToCheckout = async () => {
    setError(null);
    const planItems = items.filter((i) => i.type === 'plan');
    if (!planItems.length) {
      setError('Please add at least one pass to checkout.');
      return;
    }

    const ref = `MGT-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    setCheckoutReference(ref);

    let bankName = process.env.NEXT_PUBLIC_BANK_NAME || 'Bank Transfer';
    let accountName = process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME || 'Megatron Workstation';
    let accountNumber = process.env.NEXT_PUBLIC_BANK_ACCOUNT_NUMBER || '';

    try {
      const res = await fetch('/api/v1/info');
      if (res.ok) {
        const info = await res.json();
        if (info.paymentDestination) {
          bankName = info.paymentDestination.bankName || bankName;
          accountName = info.paymentDestination.accountName || accountName;
          accountNumber = info.paymentDestination.accountNumber || accountNumber;
        }
      }
    } catch {
      // fallback to env defaults
    }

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
  const handleFileChosen = (file: File) => {
    const problem = receiptFileError(file);
    setError(problem);
    setSelectedFile(problem ? null : file);
  };

  // Step 3: Customer clicks "Finish Order" to atomically create purchases and upload receipt
  const handleFinishOrder = async () => {
    if (!selectedFile) {
      setError('Please upload your bank receipt to complete your purchase.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      // Passes and add-ons are all plans: every item in the cart is part of the order.
      const orderItems = items.filter((i) => i.type === 'plan' || i.type === 'misc');
      const formData = new FormData();
      formData.append('receipt', selectedFile);
      formData.append(
        'items',
        JSON.stringify(orderItems.map((i) => ({ planId: i.id, quantity: i.quantity }))),
      );
      formData.append('paymentReference', checkoutReference);

      const res = await fetchApi<{
        paymentReference: string;
        totalAmountKobo: number;
        paymentInstructions: PaymentInstructions;
        purchases: PurchaseResult[];
      }>('/purchases/checkout', {
        method: 'POST',
        headers: {
          'Idempotency-Key': crypto.randomUUID(),
        },
        body: formData,
      });

      setPurchases(res.purchases || []);
      setViewState('success');
    } catch (err) {
      setError(errorMessage(err, 'Failed to complete order. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = (field: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const renderContent = () => {
        if (viewState === 'success') {
      return (
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="px-6 py-8 flex flex-col items-center text-center pb-6 shrink-0">
            <motion.div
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

          <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-3">
             {purchases.map((p) => (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={p.id}
                  className="bg-surface-2 border border-line p-4 rounded-xl flex items-center justify-between"
                >
                   <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-surface border border-line flex items-center justify-center text-accent-fg shrink-0">
                         <QrCode className="w-6 h-6" />
                      </div>
                      <div className="text-left">
                         <div className="font-semibold text-fg text-sm line-clamp-1">{p.plan?.title || 'Workspace Pass'}</div>
                         <div className="text-xs text-warning mt-0.5">Pending Verification</div>
                      </div>
                   </div>
                </motion.div>
             ))}
          </div>

          <div className="p-6 border-t border-line bg-surface shrink-0">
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
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="px-6 pb-4 flex items-center gap-3 border-b border-line shrink-0">
            <button
              onClick={() => {
                setViewState('cart');
                setSelectedFile(null);
                setError(null);
              }}
              aria-label="Back to cart"
              className="p-2 -ml-2 text-fg-2 hover:text-fg bg-surface-2 hover:bg-surface-3 rounded-full transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="font-display text-xl font-semibold text-fg">Payment</h2>
          </div>

          <div className="overflow-y-auto flex-1 px-6 py-4 space-y-6">
            {/* Order Summary */}
            <section>
              <h3 className="font-display text-sm font-semibold text-fg mb-3">Order Summary</h3>
              <Card className="rounded-xl">
                <CardContent className="p-3 space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center gap-3 text-sm">
                      <div className="flex items-center gap-2 min-w-0">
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
                            aria-label="Copy account number"
                            className="h-7 px-2"
                            onClick={() => handleCopy('account', pi.accountNumber)}
                          >
                            {copiedField === 'account' ? <Check className="!size-3 text-success" /> : <Copy className="!size-3" />}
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
                            aria-label="Copy payment reference"
                            className="h-7 px-2"
                            onClick={() => handleCopy('reference', pi.paymentReference)}
                          >
                            {copiedField === 'reference' ? <Check className="!size-3 text-success" /> : <Copy className="!size-3" />}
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
                <div className="bg-surface border border-line rounded-xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-success-soft flex items-center justify-center text-success shrink-0">
                      <CheckCircle className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-fg truncate">{selectedFile.name}</p>
                      <p className="text-xs text-fg-3">{formatFileSize(selectedFile.size)} &bull; Ready to submit</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs h-8 px-2.5 shrink-0 ml-2"
                    onClick={() => document.getElementById('order-receipt-input')?.click()}
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => document.getElementById('order-receipt-input')?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      document.getElementById('order-receipt-input')?.click();
                    }
                  }}
                  className="border border-dashed border-line-strong hover:border-accent-fg/60 bg-surface-2 rounded-xl p-6 text-center cursor-pointer transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <div className="w-12 h-12 rounded-full bg-surface border border-line flex items-center justify-center mx-auto mb-3 text-fg-2 group-hover:text-accent-fg transition-colors">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-fg">
                    Upload Bank Transfer Receipt
                  </p>
                  <p className="text-xs text-fg-3 mt-1">
                    Click to browse PNG, JPG, or PDF (up to 4 MB)
                  </p>
                </div>
              )}
            </section>

            {error && (
              <p className="text-danger text-sm text-center">{error}</p>
            )}
          </div>

          <div className="p-6 border-t border-line bg-surface">
            <Button
              size="lg"
              onClick={handleFinishOrder}
              disabled={!selectedFile || isSubmitting}
              className="w-full"
            >
              {isSubmitting ? (
                <><Loader2 className="animate-spin" /> Submitting Order...</>
              ) : (
                selectedFile ? 'Finish Order' : 'Upload Receipt to Finish'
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
      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="px-6 pb-4 flex justify-between items-center border-b border-line shrink-0">
          <h2 className="font-display text-xl font-semibold text-fg">Your Cart</h2>
          <button onClick={() => setIsDrawerOpen(false)} aria-label="Close cart" className="p-2 -mr-2 text-fg-2 hover:text-fg bg-surface-2 hover:bg-surface-3 rounded-full transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 min-h-[40vh]">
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
              onClick={() => setIsDrawerOpen(false)}
            >
              Browse Catalog
            </Button>
          </div>
        ) : (
          <>
            <div className="overflow-y-auto flex-1 px-6 py-4 space-y-6">
              {/* Selected Plans */}
              {planItems.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-[11px] font-semibold text-fg-3 uppercase tracking-[0.06em]">Passes &amp; Plans</h3>
                  {planItems.map(item => (
                    <div key={item.id} className="flex items-center justify-between gap-3 bg-surface p-3 rounded-xl border border-line">
                      <div className="min-w-0">
                        <div className="font-semibold text-fg">{item.name}</div>
                        <div className="font-mono text-sm font-semibold text-fg-2">{item.priceKobo === 0 ? 'Custom' : formatKobo(item.priceKobo)}</div>
                      </div>
                      <div className="flex items-center gap-3 bg-surface-2 rounded-lg border border-line p-1">
                        <button onClick={() => updateQuantity(item.id, -1)} aria-label={`Remove one ${item.name}`} className="p-1 hover:text-fg text-fg-2"><Minus className="w-4 h-4" /></button>
                        <span className="w-4 text-center font-mono text-sm font-semibold">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)} aria-label={`Add one ${item.name}`} className="p-1 hover:text-fg text-fg-2"><Plus className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Extras/Misc */}
              <div className="space-y-3">
                <h3 className="text-[11px] font-semibold text-fg-3 uppercase tracking-[0.06em]">Add-Ons &amp; Equipment</h3>
                {addOns === null ? (
                  <div className="flex justify-center py-3">
                    <Loader2 className="w-5 h-5 text-fg-3 animate-spin" />
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    {addOns.map(addOn => (
                      <div key={addOn.id} className="bg-surface p-3 rounded-xl border border-line flex flex-col justify-between gap-3">
                        <div className="flex items-start gap-2">
                          <div className="p-2 bg-accent-soft rounded-lg text-accent-fg">
                            <addOn.icon className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-sm font-semibold text-fg leading-tight">{addOn.name}</div>
                            <div className="font-mono text-xs text-fg-2 font-semibold mt-1">{formatKobo(addOn.priceKobo)}</div>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="secondary"
                          className="w-full text-xs"
                          onClick={() => addItem({ id: addOn.id, name: addOn.name, priceKobo: addOn.priceKobo, type: 'misc' })}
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
                        <div className="text-sm text-fg-2 min-w-0 truncate">{item.name}</div>
                        <div className="flex items-center gap-2">
                           <div className="font-mono text-fg text-sm font-semibold">{formatKobo(item.priceKobo * item.quantity)}</div>
                           <div className="flex items-center gap-2 bg-surface-2 rounded-md border border-line px-1 py-0.5">
                             <button onClick={() => updateQuantity(item.id, -1)} aria-label={`Remove one ${item.name}`} className="p-0.5 hover:text-fg text-fg-2"><Minus className="w-3 h-3" /></button>
                             <span className="w-3 text-center font-mono text-xs font-semibold">{item.quantity}</span>
                             <button onClick={() => updateQuantity(item.id, 1)} aria-label={`Add one ${item.name}`} className="p-0.5 hover:text-fg text-fg-2"><Plus className="w-3 h-3" /></button>
                           </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Checkout */}
            <div className="p-6 border-t border-line bg-surface">
              <div className="flex justify-between items-center mb-4">
                <span className="text-fg-2">Total</span>
                <span className="font-mono text-2xl font-semibold text-fg">{formatKobo(cartTotal)}</span>
              </div>
              {error && <p className="text-danger text-xs mb-3 text-center">{error}</p>}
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
              ) : (
                <Button
                  size="lg"
                  onClick={handleProceedToCheckout}
                  disabled={isSubmitting || planItems.length === 0}
                  className="w-full"
                >
                  {isSubmitting ? <><Loader2 className="animate-spin" /> Processing...</> : 'Proceed to Checkout'}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsDrawerOpen(false)}
            className="fixed inset-0 bg-overlay backdrop-blur-sm z-[100]"
          />

          {/* Drawer */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-x-0 bottom-0 z-[101] bg-surface border-t border-line-strong rounded-t-3xl max-h-[90vh] flex flex-col mx-auto max-w-lg shadow-2xl"
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2 w-full cursor-pointer" onClick={() => setIsDrawerOpen(false)}>
              <div className="w-12 h-1.5 bg-surface-3 rounded-full" />
            </div>

            {renderContent()}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
