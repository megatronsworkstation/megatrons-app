import { createHash, randomBytes } from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { HANDOVER_COOKIE, handoverCookieOptions } from '@/lib/handover';

/** Starts a sign-in handover (see lib/handover.ts): sets the verifier cookie and returns its challenge. */
export async function POST(request: NextRequest) {
  // Only this site's own pages may start a sign-in.
  const sameOrigin =
    request.headers.get('sec-fetch-site') === 'same-origin' ||
    request.headers.get('origin') === request.nextUrl.origin;
  if (!sameOrigin) {
    return NextResponse.json({ code: 'FORBIDDEN', message: 'Sign-in must start on this site.' }, { status: 403 });
  }

  const verifier = randomBytes(32).toString('base64url');
  // PKCE S256: base64url(SHA-256(verifier)), 43 characters.
  const challenge = createHash('sha256').update(verifier).digest('base64url');

  const response = NextResponse.json({ challenge }, { headers: { 'Cache-Control': 'no-store' } });
  response.cookies.set(HANDOVER_COOKIE, verifier, handoverCookieOptions);
  return response;
}
