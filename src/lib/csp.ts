/**
 * Single source of truth for the Content-Security-Policy.
 *
 * Shared by `next.config.ts` and `vercel.json` (kept equal by a unit test).
 * React development builds need `'unsafe-eval'` for source-map reconstruction;
 * production omits it. Inline scripts stay allowed for Next's streamed RSC
 * payloads and the first-party theme bootstrap script in `layout.tsx`.
 */
export function buildContentSecurityPolicy(isDev: boolean): string {
  const scriptSrc = isDev
    ? "script-src 'self' 'unsafe-inline' 'unsafe-eval'"
    : "script-src 'self' 'unsafe-inline'"

  return [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    "img-src 'self' data: blob:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')
}

export const PRODUCTION_CSP = buildContentSecurityPolicy(false)
