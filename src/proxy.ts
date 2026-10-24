import { NextResponse, type NextRequest } from 'next/server';
import { AUTH_CONFIG } from '@/config/auth.config';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const sessionToken =
    request.cookies.get(AUTH_CONFIG.AUTH_COOKIE_NAME)?.value ??
    request.cookies.get('__Host-mg_session')?.value;

  const isPublicRoute = AUTH_CONFIG.PUBLIC_ROUTES.some((route) =>
    pathname.startsWith(route)
  );

  // Unauthenticated user requesting a protected page -> Redirect to sign-in
  if (!sessionToken && !isPublicRoute) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = AUTH_CONFIG.SIGN_IN_ROUTE;
    if (pathname !== '/') {
      redirectUrl.searchParams.set('redirectTo', pathname);
    }
    return NextResponse.redirect(redirectUrl);
  }

  // Prevent redirect loops if an error param is present on /sign-in
  if (sessionToken && pathname === AUTH_CONFIG.SIGN_IN_ROUTE && request.nextUrl.searchParams.has('error')) {
    const response = NextResponse.next();
    response.cookies.delete(AUTH_CONFIG.AUTH_COOKIE_NAME);
    response.cookies.delete('__Host-mg_session');
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // App icons, share images and the web manifest load without a session: link-preview crawlers
    // and the browser's manifest fetch send no cookie.
    '/((?!_next/static|_next/image|favicon.ico|icon|apple-icon|opengraph-image|twitter-image|manifest.webmanifest|pwa-icon/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
