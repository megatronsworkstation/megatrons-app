import { NextResponse, type NextRequest } from 'next/server';
import { apiBaseUrl } from '@/lib/api-base';
import { HANDOVER_COOKIE } from '@/lib/handover';
import { safeReturnPath } from '@/lib/safe-path';

/** Trades the one-time code and this browser's verifier for a session (see lib/handover.ts). */
async function redeem(code: string, verifier: string): Promise<{ token: string; expires: Date } | null> {
  try {
    // Server to server, without the visitor's cookies.
    const res = await fetch(`${apiBaseUrl()}/v1/auth/handover`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, verifier }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status !== 200) {
      console.error('Sign-in handover refused', res.status);
      return null;
    }
    const body = await res.json();
    const expires = new Date(body?.expiresAt);
    if (typeof body?.token !== 'string' || !body.token || Number.isNaN(expires.getTime())) return null;
    return { token: body.token, expires };
  } catch (err) {
    console.error('Sign-in handover failed', err);
    return null;
  }
}

export async function GET(request: NextRequest) {
  // A `token` query parameter is ignored: sessions only come from redeeming a code.
  const code = request.nextUrl.searchParams.get('code');
  const verifier = request.cookies.get(HANDOVER_COOKIE)?.value;
  const returnPath = safeReturnPath(request.nextUrl.searchParams.get('returnPath'), request.nextUrl.origin);

  const session = code && verifier ? await redeem(code, verifier) : null;

  const response = NextResponse.redirect(
    new URL(session ? returnPath : '/sign-in?error=handover_failed', request.url),
  );
  // The verifier is single-use, whatever happened.
  response.cookies.delete({ name: HANDOVER_COOKIE, path: '/auth' });
  if (!session) return response;

  const isProd = process.env.NODE_ENV === 'production';
  const cookieOpts = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    path: '/',
    expires: session.expires,
  };

  response.cookies.set('mg_session', session.token, cookieOpts);
  if (isProd) {
    response.cookies.set('__Host-mg_session', session.token, cookieOpts);
  }

  return response;
}
