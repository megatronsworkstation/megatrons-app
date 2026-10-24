/**
 * The Megatron API that /api/* is proxied to (next.config.ts). Also read on the server at request time
 * by /auth/callback, which finishes Google sign-in by calling the API directly.
 */
export function apiBaseUrl(): string {
  return (process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/+$/, '');
}
