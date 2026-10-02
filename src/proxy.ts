import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_CONFIG } from '@/config/auth.config';

export function proxy(request: NextRequest) {
  // 1. DEVELOPMENT BYPASS: Allow full access while ENFORCE_AUTH is disabled
  if (!AUTH_CONFIG.ENFORCE_AUTH) {
    return NextResponse.next();
  }

  // 2. ENFORCEMENT MODE: Check session cookie against whitelist
  const { pathname } = request.nextUrl;
  const sessionToken = request.cookies.get(AUTH_CONFIG.AUTH_COOKIE_NAME)?.value;

  const isPublicRoute = AUTH_CONFIG.PUBLIC_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

  // Unauthenticated user requesting a protected page -> Redirect to sign-in
  if (!sessionToken && !isPublicRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = AUTH_CONFIG.SIGN_IN_ROUTE;
    redirectUrl.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  // Authenticated user navigating to sign-in -> Redirect to dashboard
  if (sessionToken && pathname === AUTH_CONFIG.SIGN_IN_ROUTE) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/dashboard';
    return NextResponse.redirect(redirectUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
