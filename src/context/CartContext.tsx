'use client';

import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';

export interface CartItem {
  id: string;
  name: string;
  priceKobo: number;
  quantity: number;
  type: 'plan' | 'misc';
  /** VIP plans get the premium card style in the cart. */
  premium?: boolean;
  /** The plan's icon name (see planIconName). */
  icon?: string;
}

export type CartViewState = 'cart' | 'checkout' | 'success' | 'receipt' | 'support';
export type DrawerTab = 'cart' | 'guide' | 'support';
export type DrawerCue = 'verification' | 'workspace' | 'review' | null;

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>, options?: { openDrawer?: boolean }) => void;
  updateQuantity: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  cartTotal: number;
  clearCart: () => void;
  viewState: CartViewState;
  setViewState: (state: CartViewState) => void;
  drawerTab: DrawerTab;
  setDrawerTab: (tab: DrawerTab) => void;
  activeCue: DrawerCue;
  setActiveCue: (cue: DrawerCue) => void;
  openCue: (cue: DrawerCue) => void;
  resetCheckout: () => void;
  /** Goes up each time an order is placed, so screens showing orders can reload. */
  ordersVersion: number;
  notifyOrderPlaced: () => void;
  activeReceiptPurchaseId: string | null;
  setActiveReceiptPurchaseId: (id: string | null) => void;
  openReceipt: (purchaseId: string) => void;
  openSupport: () => void;
  openCart: () => void;
}

const CART_STORAGE_KEY = 'mg_cart_items';

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [items]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewState, setViewState] = useState<CartViewState>('cart');
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('cart');
  const [activeCue, setActiveCue] = useState<DrawerCue>(null);
  const [ordersVersion, setOrdersVersion] = useState(0);
  const [activeReceiptPurchaseId, setActiveReceiptPurchaseId] = useState<string | null>(null);

  const openSupport = () => {
    setDrawerTab('support');
    setViewState('support');
    setIsDrawerOpen(true);
  };

  const openCart = () => {
    setDrawerTab('cart');
    if (viewState !== 'checkout' && viewState !== 'success' && viewState !== 'receipt') {
      setViewState('cart');
    }
    setIsDrawerOpen(true);
  };

  const openCue = (cue: DrawerCue) => {
    setActiveCue(cue);
    setDrawerTab('guide');
    setIsDrawerOpen(true);
  };

  const openReceipt = (purchaseId: string) => {
    setActiveReceiptPurchaseId(purchaseId);
    setDrawerTab('cart');
    setViewState('receipt');
    setIsDrawerOpen(true);
  };

  const addItem = (item: Omit<CartItem, 'quantity'>, options?: { openDrawer?: boolean }) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    setDrawerTab('cart');
    setViewState('cart'); // Ensure it opens to the cart view when adding new items
    if (options?.openDrawer !== false) {
      setIsDrawerOpen(true);
    }
  };

  const updateQuantity = (id: string, delta: number) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQuantity = Math.max(0, item.quantity + delta);
          return { ...item, quantity: newQuantity };
        }
        return item;
      }).filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearCart = () => {
    setItems([]);
    if (typeof window !== 'undefined') {
      localStorage.removeItem(CART_STORAGE_KEY);
    }
  };

  const notifyOrderPlaced = () => setOrdersVersion((v) => v + 1);

  const resetCheckout = () => {
    setItems([]);
    setActiveReceiptPurchaseId(null);
    setViewState('cart');
    setIsDrawerOpen(false);
  };

  const cartTotal = useMemo(() => {
    return items.reduce((total, item) => total + item.priceKobo * item.quantity, 0);
  }, [items]);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQuantity,
        removeItem,
        isDrawerOpen,
        setIsDrawerOpen,
        cartTotal,
        clearCart,
        viewState,
        setViewState,
        drawerTab,
        setDrawerTab,
        activeCue,
        setActiveCue,
        openCue,
        resetCheckout,
        ordersVersion,
        notifyOrderPlaced,
        activeReceiptPurchaseId,
        setActiveReceiptPurchaseId,
        openReceipt,
        openSupport,
        openCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used within CartProvider');
  return context;
};
