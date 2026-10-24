'use client';

import React, { createContext, useContext, useState, useMemo } from 'react';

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

export type CartViewState = 'cart' | 'checkout' | 'success';

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>) => void;
  updateQuantity: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  cartTotal: number;
  clearCart: () => void;
  viewState: CartViewState;
  setViewState: (state: CartViewState) => void;
  resetCheckout: () => void;
  /** Goes up each time an order is placed, so screens showing orders can reload. */
  ordersVersion: number;
  notifyOrderPlaced: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewState, setViewState] = useState<CartViewState>('cart');
  const [ordersVersion, setOrdersVersion] = useState(0);

  const addItem = (item: Omit<CartItem, 'quantity'>) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { ...item, quantity: 1 }];
    });
    setViewState('cart'); // Ensure it opens to the cart view when adding new items
    setIsDrawerOpen(true);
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

  const clearCart = () => setItems([]);

  const notifyOrderPlaced = () => setOrdersVersion((v) => v + 1);

  const resetCheckout = () => {
    setItems([]);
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
        resetCheckout,
        ordersVersion,
        notifyOrderPlaced,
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
