/**
 * A same-origin path to send the visitor to after sign-in, or `fallback`.
 *
 * Only relative paths on this site are allowed. "//evil.example" and "/\evil.example" both start
 * with "/" but browsers resolve them to another host, so the path is resolved against this origin
 * and must stay on it.
 */
export function safeReturnPath(raw: string | null | undefined, origin: string, fallback = '/dashboard'): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return fallback;
  // Backslashes and control characters are normalised away by browsers in surprising ways.
  if (raw.includes('\\') || [...raw].some((c) => c.charCodeAt(0) < 0x20 || c.charCodeAt(0) === 0x7f)) return fallback;
  try {
    const url = new URL(raw, origin);
    if (url.origin !== new URL(origin).origin) return fallback;
    const path = `${url.pathname}${url.search}${url.hash}`;
    // "/..//evil.example" normalises to "//evil.example": check again after resolving.
    return path.startsWith('//') ? fallback : path;
  } catch {
    return fallback;
  }
}
