/**
 * Google sign-in hands the session over with a one-time code, not a token in the URL (login CSRF:
 * anyone could otherwise send a link that signs the victim into the sender's account).
 *
 * POST /auth/handover keeps a random verifier in this cookie and gives the page only its SHA-256
 * challenge, which goes to the API with the sign-in request. /auth/callback then trades the code the
 * API sends back, plus the verifier, for the session. A code opened in any other browser has no
 * verifier, so it can't be redeemed there.
 */
export const HANDOVER_COOKIE = 'mg_handover';

export const handoverCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/auth',
  maxAge: 600,
};
