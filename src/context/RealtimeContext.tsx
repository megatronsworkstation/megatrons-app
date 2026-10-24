'use client';

import React, { createContext, useContext, useEffect, useEffectEvent, useRef, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { RealtimeToastContainer, type ToastMessage } from '@/components/ui/realtime-toast';
import { closeRealtime, getRealtimeClient, getRealtimeToken, isSupabaseConfigured } from '@/lib/supabase';
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type { RealtimeEvent } from '@/types/api';

type EventCallback = (event: RealtimeEvent) => void;

interface RealtimeContextType {
  isConnected: boolean;
  showToast: (toast: Omit<ToastMessage, 'id'>) => void;
  subscribe: (eventType: string, callback: EventCallback) => () => void;
}

const RealtimeContext = createContext<RealtimeContextType | undefined>(undefined);

export function RealtimeProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const listenersRef = useRef<Map<string, Set<EventCallback>>>(new Map());

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: ToastMessage = { ...toast, id };
    setToasts((prev) => [...prev.slice(-3), newToast]); // Keep at most 4 toasts visible

    // Auto dismiss after 5 seconds
    setTimeout(() => {
      dismissToast(id);
    }, 5000);
  }, [dismissToast]);

  const subscribe = useCallback((eventType: string, callback: EventCallback) => {
    if (!listenersRef.current.has(eventType)) {
      listenersRef.current.set(eventType, new Set());
    }
    listenersRef.current.get(eventType)!.add(callback);

    return () => {
      const set = listenersRef.current.get(eventType);
      if (set) {
        set.delete(callback);
        if (set.size === 0) listenersRef.current.delete(eventType);
      }
    };
  }, []);

  const userId = user?.id;

  // Signed out (or a different account next): drop the channel, the socket and the token.
  useEffect(() => {
    if (!userId) closeRealtime();
  }, [userId]);

  useEffect(() => {
    if (!userId || !isSupabaseConfigured) return;

    const handleIncomingEvent = (type: string, data: RealtimeEvent) => {
      // 1. Automated notifications
      if (type === 'PURCHASE_VERIFIED') {
        showToast({
          type: 'success',
          title: 'Payment Approved! 🎉',
          message: `Your payment for ${data.planTitle || 'your pass'} has been verified. You are ready to check in!`,
        });
      } else if (type === 'PURCHASE_REJECTED') {
        showToast({
          type: 'error',
          title: 'Payment Rejected',
          message: `Reason: ${data.reason || 'Verification failed'}. Please check your activity tab to re-upload.`,
        });
      } else if (type === 'SESSION_STARTED' || type === 'CHECK_IN_RECORDED') {
        showToast({
          type: 'info',
          title: 'Checked In! 👋',
          message: `Welcome to Megatron's Workstation. Your active pass countdown has begun!`,
        });
      } else if (type === 'SESSION_TERMINATED') {
        showToast({
          type: 'warning',
          title: 'Session Checked Out',
          message: `Your workspace session has ended. Thank you for working with us!`,
        });
      }

      // 2. Dispatch to subscribed listeners
      const listeners = listenersRef.current.get(type);
      if (listeners) {
        listeners.forEach((fn) => {
          try { fn(data); } catch (e) { console.error('Realtime listener error:', e); }
        });
      }

      const wildcards = listenersRef.current.get('*');
      if (wildcards) {
        wildcards.forEach((fn) => {
          try { fn({ type, ...data }); } catch (e) { console.error('Realtime wildcard error:', e); }
        });
      }
    };

    const eventTypes = [
      'PURCHASE_VERIFIED',
      'PURCHASE_REJECTED',
      'SESSION_STARTED',
      'CHECK_IN_RECORDED',
      'SESSION_TERMINATED',
      'SESSION_EXPIRED',
    ];

    // Connect directly to Supabase Realtime WebSocket cluster (Zero load / timeout on Vercel).
    // The channel is private: it needs this customer's token from the API. Without one (the API isn't
    // set up for it, signed out, offline) there's no subscription and screens refresh as they load.
    const channelTopic = `customer:${userId}`;
    let supabase: SupabaseClient | null = null;
    let channel: RealtimeChannel | null = null;
    let cancelled = false;

    getRealtimeToken().then((token) => {
      if (cancelled) return;
      if (!token) {
        console.warn('[CustomerRealtime] No Realtime token from the API; live updates are off.');
        return;
      }
      supabase = getRealtimeClient();
      channel = supabase.channel(channelTopic, {
        config: { private: true, broadcast: { ack: false } },
      });

      eventTypes.forEach((type) => {
        channel!.on('broadcast', { event: type }, ({ payload }) => {
          console.log(`[CustomerRealtime] ⚡ Event received [${type}]:`, payload);
          handleIncomingEvent(type, payload);
        });
      });

      channel.subscribe((status, err) => {
        console.log(`[CustomerRealtime] 📡 Channel "${channelTopic}" status:`, status, err || '');
        if (status === 'SUBSCRIBED') {
          setIsConnected(true);
        } else if (status === 'CLOSED' || status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setIsConnected(false);
        }
      });
    });

    return () => {
      cancelled = true;
      // The client this channel was made on (sign-out may already have replaced it).
      if (supabase && channel) supabase.removeChannel(channel);
      setIsConnected(false);
    };
  }, [userId, showToast]);

  return (
    <RealtimeContext.Provider value={{ isConnected: isConnected && !!user && isSupabaseConfigured, showToast, subscribe }}>
      {children}
      <RealtimeToastContainer toasts={toasts} onDismiss={dismissToast} />
    </RealtimeContext.Provider>
  );
}

export function useRealtime() {
  const ctx = useContext(RealtimeContext);
  if (!ctx) {
    throw new Error('useRealtime must be used within a RealtimeProvider');
  }
  return ctx;
}

/**
 * Convenient React hook to listen for specific real-time customer events.
 * Automatically handles component mounting and unmounting subscriptions.
 */
export function useCustomerEventListener(eventType: string, callback: EventCallback) {
  const { subscribe } = useRealtime();
  const onEvent = useEffectEvent(callback);

  useEffect(() => {
    const unsub = subscribe(eventType, (data) => {
      onEvent(data);
    });
    return unsub;
  }, [eventType, subscribe]);
}
