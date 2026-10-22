'use client';

import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCart, CartItem } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatKobo } from '@/lib/helpers';
import { fetchApi } from '@/lib/api';
import { X, Plus, Minus, Monitor, Laptop, Copy, Check, CheckCircle, ArrowLeft, ShoppingCart, QrCode, ArrowRight, Upload, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const MISC_ITEMS = [
  { id: 'misc_monitor', name: 'External Monitor', priceKobo: 500000, type: 'misc' as const, icon: Monitor },
  { id: 'misc_laptop', name: 'Working Laptop', priceKobo: 1500000, type: 'misc' as const, icon: Laptop },
];

interface PurchaseResult {
  id: string;
  paymentInstructions: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    paymentReference: string;
    amountKobo: number;
  };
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
  
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Checkout state (only saved to DB on Finish)
  const [checkoutReference, setCheckoutReference] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [purchases, setPurchases] = useState<PurchaseResult[]>([]);
  const [paymentInstructions, setPaymentInstructions] = useState<any>(null);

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
    setSelectedFile(file);
    setError(null);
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
      const planItems = items.filter((i) => i.type === 'plan');
      const formData = new FormData();
      formData.append('receipt', selectedFile);
      formData.append(
        'items',
        JSON.stringify(planItems.map((i) => ({ planId: i.id, quantity: i.quantity }))),
      );
      formData.append('paymentReference', checkoutReference);

      const res = await fetchApi<{
        paymentReference: string;
        totalAmountKobo: number;
        paymentInstructions: any;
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
    } catch (err: any) {
      setError(err.message || 'Failed to complete order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
              className="w-16 h-16 bg-amber-500 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-amber-500/20"
            >
              <CheckCircle className="w-8 h-8 text-zinc-950" />
            </motion.div>
            <h1 className="text-xl font-bold text-zinc-100 mb-2">Receipt Submitted!</h1>
            <p className="text-zinc-400 text-sm max-w-sm">
              Your receipt is under review. Your purchase will be ready for check-in once payment is verified.
            </p>
          </div>
          
          <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-3">
             {purchases.map((p) => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={p.id} 
                  className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center justify-between"
                >
                   <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center text-amber-500 shrink-0">
                         <QrCode className="w-6 h-6" />
                      </div>
                      <div className="text-left">
                         <div className="font-bold text-zinc-100 text-sm line-clamp-1">{p.plan?.title || 'Workspace Pass'}</div>
                         <div className="text-xs text-zinc-500 mt-0.5">Pending Verification</div>
                      </div>
                   </div>
                </motion.div>
             ))}
          </div>

          <div className="p-6 border-t border-zinc-800 bg-zinc-900 rounded-t-2xl shrink-0">
            <Button 
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-100 w-full font-bold py-6 text-lg"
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
          <div className="px-6 pb-4 flex items-center gap-3 border-b border-zinc-800/50 shrink-0">
            <button 
              onClick={() => { 
                setViewState('cart'); 
                setSelectedFile(null); 
              }} 
              className="p-2 -ml-2 text-zinc-400 hover:text-zinc-100 bg-zinc-900 rounded-full"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="text-xl font-bold text-zinc-100">Payment</h2>
          </div>

          <div className="overflow-y-auto flex-1 px-6 py-4 space-y-6">
            {/* Order Summary */}
            <section>
              <h3 className="text-sm font-bold text-zinc-100 mb-3">Order Summary</h3>
              <Card className="bg-zinc-900 border-zinc-800">
                <CardContent className="p-3 space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between items-center text-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-zinc-300">{item.name}</span>
                        <span className="text-xs text-zinc-500 bg-zinc-800 px-1.5 py-0.5 rounded-md">x{item.quantity}</span>
                      </div>
                      <span className="text-zinc-100 font-medium">{formatKobo(item.priceKobo * item.quantity)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-zinc-800 flex justify-between items-center">
                    <span className="text-zinc-400 font-medium text-xs">Total Amount</span>
                    <span className="text-lg font-bold text-amber-500">{formatKobo(cartTotal)}</span>
                  </div>
                </CardContent>
              </Card>
            </section>

            {/* Bank Details */}
            {pi && (
              <section>
                <h3 className="text-sm font-bold text-zinc-100 mb-3">Bank Transfer Details</h3>
                <Card className="bg-amber-500/5 border-amber-500/20">
                  <CardHeader className="pb-3 px-4 pt-4">
                    <CardTitle className="text-sm text-amber-500">Transfer exactly {formatKobo(pi.amountKobo)}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3 px-4 pb-4">
                    <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 space-y-3">
                      <div>
                        <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Bank Name</div>
                        <div className="text-sm font-medium text-zinc-200">{pi.bankName}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Account Number</div>
                        <div className="flex items-center justify-between">
                          <div className="font-mono text-lg text-amber-500">{pi.accountNumber}</div>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="border-zinc-700 hover:bg-zinc-800 text-zinc-300 h-7 px-2"
                            onClick={() => handleCopy(pi.accountNumber)}
                          >
                            {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                          </Button>
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Account Name</div>
                        <div className="text-sm font-medium text-zinc-200">{pi.accountName}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Payment Reference</div>
                        <div className="flex items-center justify-between">
                          <div className="font-mono text-sm text-amber-500">{pi.paymentReference}</div>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="border-zinc-700 hover:bg-zinc-800 text-zinc-300 h-7 px-2"
                            onClick={() => handleCopy(pi.paymentReference)}
                          >
                            <Copy className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                    <p className="text-xs text-zinc-500">Use the payment reference above as your transfer narration so we can identify your payment.</p>
                  </CardContent>
                </Card>
              </section>
            )}

            {/* Single Consolidated Receipt Upload */}
            <section>
              <h3 className="text-sm font-bold text-zinc-100 mb-1">Upload Receipt</h3>
              <p className="text-xs text-zinc-500 mb-3">After making the transfer, upload your bank receipt to complete your purchase.</p>
              
              <input
                id="order-receipt-input"
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleFileChosen(file);
                  e.target.value = '';
                }}
              />

              {selectedFile ? (
                <div className="bg-zinc-900 border border-emerald-500/30 rounded-xl p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                      <CheckCircle className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-200 truncate">{selectedFile.name}</p>
                      <p className="text-xs text-zinc-500">{(selectedFile.size / 1024).toFixed(1)} KB &bull; Ready to submit</p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-xs text-zinc-400 hover:text-zinc-200 h-8 px-2.5 shrink-0 ml-2"
                    onClick={() => document.getElementById('order-receipt-input')?.click()}
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <div
                  onClick={() => document.getElementById('order-receipt-input')?.click()}
                  className="border border-dashed border-zinc-700 hover:border-amber-500/60 bg-zinc-900/60 hover:bg-zinc-900 rounded-xl p-6 text-center cursor-pointer transition-all group"
                >
                  <div className="w-12 h-12 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center mx-auto mb-3 text-zinc-400 group-hover:text-amber-500 group-hover:border-amber-500/30 transition-colors">
                    <Upload className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-medium text-zinc-200 group-hover:text-amber-400 transition-colors">
                    Upload Bank Transfer Receipt
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Click to browse PNG, JPG, or PDF
                  </p>
                </div>
              )}
            </section>

            {error && (
              <p className="text-red-400 text-sm text-center">{error}</p>
            )}
          </div>

          <div className="p-6 border-t border-zinc-800 bg-zinc-900 rounded-t-2xl">
            <Button 
              onClick={handleFinishOrder}
              disabled={!selectedFile || isSubmitting}
              className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold py-6 text-lg disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Submitting Order...</>
              ) : (
                selectedFile ? 'Finish Order' : 'Upload Receipt to Finish'
              )}
            </Button>
          </div>
        </div>
      );
    }

    // Default 'cart' view
    return (
      <div className="flex flex-col flex-1 overflow-hidden">
        <div className="px-6 pb-4 flex justify-between items-center border-b border-zinc-800/50 shrink-0">
          <h2 className="text-xl font-bold text-zinc-100">Your Cart</h2>
          <button onClick={() => setIsDrawerOpen(false)} className="p-2 -mr-2 text-zinc-400 hover:text-zinc-100 bg-zinc-900 rounded-full">
            <X className="w-4 h-4" />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4 min-h-[40vh]">
            <div className="w-16 h-16 bg-zinc-900 rounded-full flex items-center justify-center text-zinc-700">
              <ShoppingCart className="w-8 h-8" />
            </div>
            <div>
              <p className="text-zinc-300 font-medium">Nothing to see here yet</p>
              <p className="text-zinc-500 text-sm mt-1">Add a pass or equipment to get started.</p>
            </div>
            <Button 
              variant="outline" 
              className="mt-2 border-zinc-800 text-zinc-300"
              onClick={() => setIsDrawerOpen(false)}
            >
              Browse Catalog
            </Button>
          </div>
        ) : (
          <>
            <div className="overflow-y-auto flex-1 px-6 py-4 space-y-6">
              {/* Selected Plans */}
              {items.filter(i => i.type === 'plan').length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Passes &amp; Plans</h3>
                  {items.filter(i => i.type === 'plan').map(item => (
                    <div key={item.id} className="flex items-center justify-between bg-zinc-900 p-3 rounded-xl border border-zinc-800">
                      <div>
                        <div className="font-semibold text-zinc-200">{item.name}</div>
                        <div className="text-amber-500 font-bold">{item.priceKobo === 0 ? 'Custom' : formatKobo(item.priceKobo)}</div>
                      </div>
                      <div className="flex items-center gap-3 bg-zinc-950 rounded-lg border border-zinc-800 p-1">
                        <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:text-amber-500 text-zinc-400"><Minus className="w-4 h-4" /></button>
                        <span className="w-4 text-center text-sm font-bold">{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:text-amber-500 text-zinc-400"><Plus className="w-4 h-4" /></button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Extras/Misc */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Add-Ons &amp; Equipment</h3>
                <div className="grid grid-cols-2 gap-3">
                  {MISC_ITEMS.map(misc => (
                    <div key={misc.id} className="bg-zinc-900 p-3 rounded-xl border border-zinc-800 flex flex-col justify-between gap-3">
                      <div className="flex items-start gap-2">
                        <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
                          <misc.icon className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-zinc-200 leading-tight">{misc.name}</div>
                          <div className="text-xs text-amber-500 font-bold mt-1">{formatKobo(misc.priceKobo)}</div>
                        </div>
                      </div>
                      <Button 
                        size="sm" 
                        variant="secondary" 
                        className="w-full text-xs bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border border-zinc-700"
                        onClick={() => addItem({ id: misc.id, name: misc.name, priceKobo: misc.priceKobo, type: 'misc' })}
                      >
                        Add to Cart
                      </Button>
                    </div>
                  ))}
                </div>

                {/* Show added misc items */}
                {items.filter(i => i.type === 'misc').length > 0 && (
                  <div className="mt-4 space-y-2">
                    {items.filter(i => i.type === 'misc').map(item => (
                      <div key={item.id} className="flex items-center justify-between bg-zinc-900 p-2.5 rounded-lg border border-zinc-800">
                        <div className="text-sm text-zinc-300">{item.name}</div>
                        <div className="flex items-center gap-2">
                           <div className="text-amber-500 text-sm font-bold">{formatKobo(item.priceKobo * item.quantity)}</div>
                           <div className="flex items-center gap-2 bg-zinc-950 rounded-md border border-zinc-800 px-1 py-0.5">
                             <button onClick={() => updateQuantity(item.id, -1)} className="p-0.5 hover:text-amber-500 text-zinc-400"><Minus className="w-3 h-3" /></button>
                             <span className="w-3 text-center text-xs font-bold">{item.quantity}</span>
                             <button onClick={() => updateQuantity(item.id, 1)} className="p-0.5 hover:text-amber-500 text-zinc-400"><Plus className="w-3 h-3" /></button>
                           </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Checkout */}
            <div className="p-6 border-t border-zinc-800 bg-zinc-900 rounded-t-2xl">
              <div className="flex justify-between items-center mb-4">
                <span className="text-zinc-400">Total</span>
                <span className="text-2xl font-bold text-amber-500">{formatKobo(cartTotal)}</span>
              </div>
              {error && <p className="text-red-400 text-xs mb-3 text-center">{error}</p>}
              {!user?.profileComplete ? (
                <div className="space-y-3">
                  <p className="text-xs text-amber-500 text-center">Please complete your profile to checkout.</p>
                  <Button 
                    onClick={() => { setIsDrawerOpen(false); window.location.href = '/profile'; }}
                    className="w-full bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-bold py-6 text-lg border border-amber-500/20"
                  >
                    Complete Profile
                  </Button>
                </div>
              ) : (
                <Button 
                  onClick={handleProceedToCheckout}
                  disabled={isSubmitting || items.filter(i => i.type === 'plan').length === 0}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold py-6 text-lg disabled:opacity-50"
                >
                  {isSubmitting ? <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Processing...</> : 'Proceed to Checkout'}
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
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100]"
          />
          
          {/* Drawer */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed inset-x-0 bottom-0 z-[101] bg-zinc-950 border-t border-zinc-800 rounded-t-3xl max-h-[90vh] flex flex-col mx-auto max-w-lg shadow-2xl"
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2 w-full cursor-pointer" onClick={() => setIsDrawerOpen(false)}>
              <div className="w-12 h-1.5 bg-zinc-800 rounded-full" />
            </div>
            
            {renderContent()}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
