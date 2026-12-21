export const AUTH_CONFIG = {

	// Cookie key where the backend session token will be stored
	AUTH_COOKIE_NAME: "mg_session",

	// Authentication entry point
	SIGN_IN_ROUTE: "/sign-in",

	// Explicit whitelist of routes accessible without authentication
	PUBLIC_ROUTES: ["/sign-in", "/sign-up", "/catalog", "/anonymous", "/api", "/auth"],
};
