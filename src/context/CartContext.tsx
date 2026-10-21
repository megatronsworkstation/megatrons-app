'use client';

import React, { createContext, useContext, useState, useMemo, useEffect } from 'react';

export interface CartItem {
  id: string;
  name: string;
  priceKobo: number;
  quantity: number;
  type: 'plan' | 'misc';
}

export type CartViewState = 'cart' | 'checkout' | 'success';

interface CartContextType {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>, openDrawer?: boolean) => void;
  updateQuantity: (id: string, delta: number) => void;
  removeItem: (id: string) => void;
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;
  cartTotal: number;
  clearCart: () => void;
  viewState: CartViewState;
  setViewState: (state: CartViewState) => void;
  resetCheckout: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);
const CART_STORAGE_KEY = 'megatrons-cart';

function isCartItem(item: unknown): item is CartItem {
  if (!item || typeof item !== 'object') return false;

  const cartItem = item as Record<string, unknown>;
  return (
    typeof cartItem.id === 'string' &&
    typeof cartItem.name === 'string' &&
    typeof cartItem.priceKobo === 'number' &&
    Number.isFinite(cartItem.priceKobo) &&
    Number.isInteger(cartItem.quantity) &&
    Number(cartItem.quantity) > 0 &&
    (cartItem.type === 'plan' || cartItem.type === 'misc')
  );
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];

    try {
      const storedCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (!storedCart) return [];

      const parsed: unknown = JSON.parse(storedCart);
      if (Array.isArray(parsed) && parsed.every(isCartItem)) return parsed;

      console.error('Saved cart data is invalid; clearing saved cart.');
      window.localStorage.removeItem(CART_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to restore saved cart.', error);
    }

    return [];
  });
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [viewState, setViewState] = useState<CartViewState>('cart');

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error('Failed to save cart.', error);
    }
  }, [items]);

  const addItem = (item: Omit<CartItem, 'quantity'>, openDrawer = true) => {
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
    setIsDrawerOpen(openDrawer);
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
