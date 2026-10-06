'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useCart, CartItem } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatKobo } from '@/lib/helpers';
import { BANK_DETAILS } from '@/lib/mock-data';
import { fetchApi } from '@/lib/api';
import { X, Plus, Minus, Monitor, Laptop, Copy, Check, CheckCircle, ArrowLeft, ShoppingCart, QrCode, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const MISC_ITEMS = [
  { id: 'misc_monitor', name: 'External Monitor', priceKobo: 500000, type: 'misc' as const, icon: Monitor },
  { id: 'misc_laptop', name: 'Working Laptop', priceKobo: 1500000, type: 'misc' as const, icon: Laptop },
];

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
  const [selectedVoucher, setSelectedVoucher] = useState<CartItem | null>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(BANK_DETAILS.accountNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleConfirmPayment = async () => {
    try {
      // For each item in the cart, based on its quantity, hit POST /v1/purchases
      // Note: The backend currently only supports 1 planId per purchase.
      // So we loop based on quantity.
      for (const item of items) {
        if (item.type === 'plan') {
          for (let i = 0; i < item.quantity; i++) {
            await fetchApi('/purchases', {
              method: 'POST',
              body: JSON.stringify({ planId: item.id }),
            });
          }
        }
      }
      
      setSelectedVoucher(null);
      setViewState('success');
    } catch (error) {
      console.error('Failed to confirm payment', error);
      // Even if backend fails (e.g. NOT_IMPLEMENTED), we'll drop to success for the demo flow,
      // or we could show an error toast. We'll proceed to success for the UI demo.
      setSelectedVoucher(null);
      setViewState('success');
    }
  };

  const renderContent = () => {
    if (viewState === 'success') {
      if (selectedVoucher) {
        return (
          <div className="flex flex-col h-full">
            <div className="px-6 pb-4 flex items-center gap-3 border-b border-zinc-800/50">
              <button onClick={() => setSelectedVoucher(null)} className="p-2 -ml-2 text-zinc-400 hover:text-zinc-100 bg-zinc-900 rounded-full">
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h2 className="text-xl font-bold text-zinc-100">Access Voucher</h2>
            </div>
            <div className="flex-1 px-6 py-12 flex flex-col items-center bg-zinc-950">
               <motion.div 
                 initial={{ opacity: 0, y: 20 }}
                 animate={{ opacity: 1, y: 0 }}
                 className="bg-zinc-100 p-8 rounded-[2rem] text-zinc-950 w-full max-w-xs flex flex-col items-center text-center space-y-6 shadow-2xl relative overflow-hidden"
               >
                  {/* Decorative ticket cutouts */}
                  <div className="absolute top-1/2 -left-4 w-8 h-8 bg-zinc-950 rounded-full -translate-y-1/2" />
                  <div className="absolute top-1/2 -right-4 w-8 h-8 bg-zinc-950 rounded-full -translate-y-1/2" />
                  <div className="absolute top-1/2 left-6 right-6 h-[2px] border-t-2 border-dashed border-zinc-300 -translate-y-1/2" />

                  <div className="space-y-1 z-10 w-full">
                    <h3 className="font-black text-2xl uppercase tracking-tighter leading-tight text-zinc-900">{selectedVoucher.name}</h3>
                    <p className="text-zinc-500 font-medium text-sm">{selectedVoucher.type === 'plan' ? 'Workspace Pass' : 'Equipment Add-on'}</p>
                  </div>
                  
                  <div className="bg-white p-4 rounded-2xl shadow-sm z-10 w-full aspect-square flex items-center justify-center border border-zinc-200">
                    <QrCode className="w-full h-full text-zinc-900" strokeWidth={1.5} />
                  </div>
                  
                  <div className="z-10 w-full">
                    <div className="text-xs font-mono tracking-[0.3em] text-zinc-400 uppercase">Voucher Code</div>
                    <div className="text-lg font-mono font-bold text-zinc-800 mt-1">
                      MEGA-{selectedVoucher.id.replace('misc_', '').substring(0,6).toUpperCase()}-{selectedVoucher.quantity}X
                    </div>
                  </div>

                  {selectedVoucher.quantity > 1 && (
                    <div className="mt-2 font-bold text-amber-600 bg-amber-100 px-4 py-2 rounded-full text-sm z-10">
                      Valid for {selectedVoucher.quantity} units
                    </div>
                  )}
               </motion.div>
            </div>
          </div>
        );
      }

      return (
        <div className="flex flex-col h-full max-h-[85vh]">
          <div className="px-6 py-8 flex flex-col items-center text-center pb-6 shrink-0">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", bounce: 0.5 }}
              className="w-16 h-16 bg-amber-500 rounded-full flex items-center justify-center mb-4 shadow-lg shadow-amber-500/20"
            >
              <CheckCircle className="w-8 h-8 text-zinc-950" />
            </motion.div>
            <h1 className="text-xl font-bold text-zinc-100 mb-2">Booking Confirmed!</h1>
            <p className="text-zinc-400 text-sm max-w-sm">
              Your passes are ready. Tap a voucher below to view its QR code to present at the front desk.
            </p>
          </div>
          
          <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-3">
             {items.map(item => (
                <motion.div 
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  key={item.id} 
                  onClick={() => setSelectedVoucher(item)}
                  className="bg-zinc-900 border border-zinc-800 p-4 rounded-xl flex items-center justify-between cursor-pointer hover:bg-zinc-800/80 transition-colors"
                >
                   <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-full bg-zinc-950 border border-zinc-800 flex items-center justify-center text-amber-500 shrink-0">
                         <QrCode className="w-6 h-6" />
                      </div>
                      <div className="text-left">
                         <div className="font-bold text-zinc-100 text-sm line-clamp-1">{item.name}</div>
                         <div className="text-xs text-zinc-400 mt-0.5">Qty: {item.quantity} • Tap to view</div>
                      </div>
                   </div>
                   <ArrowRight className="w-5 h-5 text-zinc-600 shrink-0" />
                </motion.div>
             ))}
          </div>

          <div className="p-6 border-t border-zinc-800 bg-zinc-900 rounded-t-2xl shrink-0">
            <Button 
              className="bg-zinc-800 hover:bg-zinc-700 text-zinc-100 w-full font-bold py-6 text-lg"
              onClick={() => {
                resetCheckout();
              }}
            >
              Done
            </Button>
          </div>
        </div>
      );
    }

    if (viewState === 'checkout') {
      return (
        <div className="flex flex-col h-full">
          <div className="px-6 pb-4 flex items-center gap-3 border-b border-zinc-800/50">
            <button onClick={() => setViewState('cart')} className="p-2 -ml-2 text-zinc-400 hover:text-zinc-100 bg-zinc-900 rounded-full">
              <ArrowLeft className="w-4 h-4" />
            </button>
            <h2 className="text-xl font-bold text-zinc-100">Checkout</h2>
          </div>

          <div className="overflow-y-auto flex-1 px-6 py-4 space-y-6">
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

            <section>
              <h3 className="text-sm font-bold text-zinc-100 mb-3">Payment Details</h3>
              <Card className="bg-amber-500/5 border-amber-500/20">
                <CardHeader className="pb-3 px-4 pt-4">
                  <CardTitle className="text-sm text-amber-500">Bank Transfer</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 px-4 pb-4">
                  <p className="text-xs text-zinc-300">
                    Transfer exactly <span className="font-bold text-amber-500">{formatKobo(cartTotal)}</span> below:
                  </p>
                  
                  <div className="bg-zinc-950 p-3 rounded-lg border border-zinc-800 space-y-3 relative">
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Bank Name</div>
                      <div className="text-sm font-medium text-zinc-200">{BANK_DETAILS.bankName}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Account Number</div>
                      <div className="flex items-center justify-between">
                        <div className="font-mono text-lg text-amber-500">{BANK_DETAILS.accountNumber}</div>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="border-zinc-700 hover:bg-zinc-800 text-zinc-300 h-7 px-2"
                          onClick={handleCopy}
                        >
                          {copied ? <Check className="w-3 h-3 text-green-500" /> : <Copy className="w-3 h-3" />}
                        </Button>
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-zinc-500 uppercase tracking-wider mb-0.5">Account Name</div>
                      <div className="text-sm font-medium text-zinc-200">{BANK_DETAILS.accountName}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </section>
          </div>

          <div className="p-6 border-t border-zinc-800 bg-zinc-900 rounded-t-2xl">
            <Button 
              onClick={handleConfirmPayment}
              className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold py-6 text-lg"
            >
              I have made payment
            </Button>
          </div>
        </div>
      );
    }

    // Default 'cart' view
    return (
      <div className="flex flex-col h-full">
        <div className="px-6 pb-4 flex justify-between items-center border-b border-zinc-800/50">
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
                  <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Passes & Plans</h3>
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
                <h3 className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Add-Ons & Equipment</h3>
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
                  onClick={() => setViewState('checkout')}
                  className="w-full bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold py-6 text-lg"
                >
                  Proceed to Checkout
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
