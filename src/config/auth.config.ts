export const AUTH_CONFIG = {
  // When false, Edge Middleware passes all requests through (open development mode).
  // When true, all routes except PUBLIC_ROUTES require a valid session cookie.
  ENFORCE_AUTH: false,

  // Cookie key where the backend session token will be stored
  AUTH_COOKIE_NAME: 'megatron_session_token',

  // Authentication entry point
  SIGN_IN_ROUTE: '/sign-in',

  // Explicit whitelist of routes accessible without authentication
  PUBLIC_ROUTES: [
    '/sign-in',
    '/sign-up',
    '/catalog',
  ],
};
