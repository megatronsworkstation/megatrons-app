import { createClient, SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(url?: string): string {
  if (!url) return 'https://placeholder-project.supabase.co';
  // Strip trailing /rest/v1 or /rest/v1/ or any trailing slashes so WebSocket endpoint is correct
  return url.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/+$/, '');
}

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const rawAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  rawUrl &&
  rawAnonKey &&
  !rawUrl.includes('placeholder-project.supabase.co')
);

const cleanUrl = normalizeSupabaseUrl(rawUrl);

/*
 * Live updates use private channels: the API broadcasts on `customer:<user id>` with RLS, so only a
 * token issued to that customer can read it. The token comes from the API (GET /v1/realtime/token,
 * one hour) and is reused until a minute before it expires.
 */
let cachedToken: { token: string; refreshAt: number } | null = null;
let pendingToken: Promise<string | null> | null = null;

/** This customer's Realtime token, or null when the API can't give one (signed out, not set up, offline). */
export function getRealtimeToken(): Promise<string | null> {
  if (cachedToken && Date.now() < cachedToken.refreshAt) return Promise.resolve(cachedToken.token);
  pendingToken ??= fetch('/api/v1/realtime/token', { credentials: 'include', cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) return null;
      const body = await res.json();
      const expiresAt = new Date(body?.expiresAt).getTime();
      if (typeof body?.token !== 'string' || !body.token || Number.isNaN(expiresAt)) return null;
      cachedToken = { token: body.token, refreshAt: expiresAt - 60_000 };
      return body.token as string;
    })
    .catch(() => null)
    .then((token) => {
      if (!token) cachedToken = null;
      return token;
    })
    .finally(() => {
      pendingToken = null;
    });
  return pendingToken;
}

let client: SupabaseClient | null = null;

/**
 * The Realtime client, made on first use once the customer is signed in: supabase-js asks for a
 * token as soon as a client exists, and again whenever it needs a fresh one. With `accessToken`
 * set, `supabase.auth` is off; the app doesn't use it.
 */
export function getRealtimeClient(): SupabaseClient {
  client ??= createClient(cleanUrl, rawAnonKey?.trim() ?? '', {
    accessToken: getRealtimeToken,
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
  return client;
}

/** On sign-out: leave every channel, close the socket and forget the token. */
export function closeRealtime() {
  const current = client;
  client = null;
  cachedToken = null;
  if (current) {
    current.removeAllChannels().finally(() => current.realtime.disconnect());
  }
}
