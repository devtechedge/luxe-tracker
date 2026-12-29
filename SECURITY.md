# Security Assessment - Luxe Tracker

**Date:** 2026-09-06  
**Revised:** 2026-12-30 (CSP, immutable static caching, Bun-only lockfile and Dependabot, deterministic UTC snapshot, strict TS)
**Scope:** Auth, XSS, injection, localStorage hardening, CSP and HTTP headers, dependency risk, secrets hygiene, build config  
**Context:** Public deploy is a **pure client-side demo** ([luxe-disparity-tracker.vercel.app](https://luxe-disparity-tracker.vercel.app/)). No API routes, no database, no environment variables.

---

## Executive summary

| Area | Risk | Notes |
|------|------|--------|
| Authentication | **N/A (by design)** | No login; portfolio dashboard |
| Authorization | **N/A** | No mutating server surface |
| XSS | **Low** | One first-party `dangerouslySetInnerHTML` (theme bootstrap). React text escaping elsewhere |
| Injection (SQL) | **N/A** | No database. Prisma/Supabase were removed |
| localStorage | **Low (hardened)** | Watchlist / alerts / spend parsed through allow-lists |
| CSP & headers | **Hardened** | Content-Security-Policy, HSTS, COOP, `X-Frame-Options: DENY`, `nosniff`, immutable `/_next/static` caching |
| Dependency CVEs | **0 (full + prod)** | `bun audit` and `bun audit --production` both report 0 vulnerabilities (2026-12-30) |
| Secrets in repo | **None** | Zero env vars; `.env*` gitignored |
| Build config | **Hardened** | `ignoreBuildErrors` is **false**, `strict: true`, `reactStrictMode: true` - type errors fail CI/build |

**Overall (public Vercel demo):** Low residual risk - browser-only snapshot, no backend secrets, no auth boundary to break.

---

## 1. Authentication & session

**Findings**
- Public site requires no login (expected for a public demo).
- Watchlist, alerts, annual-spend, and theme persist in `localStorage` keyed under `luxe-tracker:*`.
- There is no server session, cookie, or token.

**Verdict:** Auth is intentionally absent. Do not claim the demo is “secured with NextAuth / Supabase Auth”.

**If auth is added later:** any future mutating API must check a server session; never trust client-only flags or `localStorage` user ids.

---

## 2. XSS

**Findings**
- `src/app/layout.tsx` injects a **first-party constant** theme script via `dangerouslySetInnerHTML`. The string is authored in-repo, contains no user input, and only reads `luxe-tracker:theme` (`dark` / `light`) or `prefers-color-scheme`.
- Brand names, SKUs, notes, watchlist labels, and alert messages render as React text nodes → default escaping.
- No Markdown / MDX / HTML sanitizer in the dependency graph.

**Hardening applied**
- Theme bootstrap remains a static IIFE; it is not interpolated with storage values beyond an allow-listed `'dark' | 'light'` check.
- Watchlist / alert payloads are allow-listed before they enter React state (`src/lib/validation.ts`).

---

## 3. localStorage / prototype pollution

Untrusted JSON in `localStorage` is the only writeable input on the public demo (extensions, shared-device DevTools, pasted payloads).

**Hardening applied (`src/lib/validation.ts`)**
- Watch type allow-list: `product` · `brand` · `region`
- Alert type allow-list: `price_drop` · `launch_reminder` · `stock_change` · `arbitrage`
- Brand / region allow-lists match the seeded snapshot
- Product ids must match `prod_<n>`
- Entry ids restricted to `[A-Za-z0-9:_-]`
- Control characters stripped; string lengths capped
- Arrays capped at 50; unknown keys dropped; `__proto__` / non-objects rejected
- Annual spend clamped to `[0, 10_000_000]`

Malformed payloads hydrate as empty / default rather than crashing the dashboard.

---

## 4. Injection (SQL / command)

**Findings**
- No SQL, no ORM, no child processes, no server actions.
- Analytics are pure functions over `src/lib/data-snapshot.ts` (mulberry32 seed `0xc0ffee`).

**Verdict:** N/A on the public path.

---

## 5. Dependency / supply chain

### Inventory

Runtime:

- `next`, `react`, `react-dom`
- `recharts`, `lucide-react`
- `clsx`, `class-variance-authority`, `tailwind-merge`

No NextAuth, Prisma, Supabase client, Markdown, or unused Radix/shadcn widgets. Nothing to drop in this pass.

**2026-12-30 audit and lockfile cleanup:**
- Removed `package-lock.json` and added it to `.gitignore`. CI (`bun install --frozen-lockfile`) and `test` (`bun test`) already used Bun; `vercel.json` now pins `"framework": "nextjs"` and `"bunVersion": "1.x"`. Having two diverging locks previously left Dependabot filing PRs against old `next 15.5.x` entries in `package-lock.json` while production built `16.5.3` from `bun.lock`.
- Removed `eslint` and `eslint-config-next` devDependencies. They were unused: there is no eslint config file in the repo and `lint` runs `tsc --noEmit`. Removing them also dropped the transitive eslint/minimatch/js-yaml advisory chain and resolved `eslint-config-next@15.5.25` mismatched with Next 16.
- Added patch-safe `overrides` for `postcss ^8.5.35`, `nanoid ^3.3.20`, `source-map-js ^1.2.2`, and `semver ^7.8.6` to clear transitive PostCSS path-traversal / source-map, nanoid loop, and semver ReDoS advisories.
- Result: `bun audit` reports **0 vulnerabilities** (checked 161 packages, full tree) and `bun audit --production` reports **0 vulnerabilities** (checked 109 packages).
- Dependabot `dependabot.yml` uses `package-ecosystem: "bun"` (text `bun.lock`, supported for version and security updates), not `npm` (which errors with `cannot update bun.lock` on Bun-only repos).

### How to re-audit

```bash
bun install --frozen-lockfile
bun audit --production
bun audit
```

---

## 6. Secrets & config hygiene

**Findings**
- `.gitignore` excludes `.env`, `.env*.local`, `.vercel`, logs.
- `package.json` scripts and `README.md` state **zero environment variables**.
- Vercel production is a static-data Next.js app; the live URL stays green without secrets.

---

## 7. Next.js / HTTP surface

| Endpoint | Auth | Notes |
|----------|------|--------|
| Dashboard `/` | None | Client-side snapshot + 19 panels |
| API routes | **None** | No `src/app/api` |

`next.config.ts`: `typescript.ignoreBuildErrors` is **false**, `tsconfig.json` `strict` is **true**, `reactStrictMode` is **true**, and `poweredByHeader` is **false**.

Both `next.config.ts` and `vercel.json` emit `Content-Security-Policy` built from `src/lib/csp.ts`:

- Production policy: `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'`.
- `'unsafe-eval'` is added only when `NODE_ENV !== 'production'` (React dev runtime). `script-src` keeps `'unsafe-inline'` for Next's inline RSC payloads and the first-party inline theme bootstrap script.
- `connect-src 'self'` blocks outbound XHR/WebSocket calls from the page (dashboard makes none).
- `Cache-Control: public, max-age=31536000, immutable` applies to `/_next/static/*` in production only.
- Unit tests (`src/lib/csp.test.ts`) assert the exact directives and verify `vercel.json` CSP equals `buildContentSecurityPolicy(false)`.

**Deterministic snapshot & theme sync:**
- Snapshot dates, launch countdowns, `daysToLaunch`, and hype decay all derive from `SNAPSHOT_REFERENCE_UTC` (a fixed UTC timestamp) plus the mulberry32 seeded PRNG, never `Date.now()` or local-time `getDate()`/`getDay()`. UTC getters and `timeZone: 'UTC'` are used in date formatting so SSR and browser hydration match in every timezone.
- `useTheme()` uses `useSyncExternalStore` subscribed to `<html data-theme>` (written before paint by the inline bootstrap script) and `toggle()` reads the live DOM attribute, so clicking the toggle never flips a stale React state value.

---

## 8. Residual risk & acceptance

**Accepted for portfolio demo**
- No user authentication on the public site.
- Synthetic brand names / prices (not live boutique feeds).
- Theme script uses `dangerouslySetInnerHTML` for zero-FOUC (first-party only).

**Not accepted**
- Shipping a backend later without auth on mutations.
- Re-enabling `ignoreBuildErrors`.
- Parsing `localStorage` with raw `JSON.parse` into React state.

---

## 9. Follow-ups (ordered)

1. **Done:** SECURITY.md.  
2. **Done:** Watchlist / alerts / spend allow-lists.  
3. **Done:** Unit tests (`bun test`).  
4. **Done:** `ignoreBuildErrors: false` (already set). Lean deps (already set).  
5. **Done:** GitHub Dependabot (majors ignored) + Playwright e2e on CI.
6. **Done (2026-12-30):** CSP + immutable static caching, Bun-only lockfile (`package-lock.json` removed and ignored), `package-ecosystem: "bun"` Dependabot, unused eslint stack removed, 0 `bun audit` advisories, `strict: true`, fixed UTC reference snapshot, per-region price-history deltas, correct UTC calendar day grid, and `useSyncExternalStore` theme store.

---

## 10. How to re-test

```bash
bun install --frozen-lockfile
bun run test
bun run typecheck
bun run test:e2e
bun run audit
```

To report a vulnerability, open a [GitHub security advisory](https://github.com/devtechedge/luxe-tracker/security/advisories) or an issue. There are no production secrets to rotate.

## Repository visibility

This repository is **public** under the MIT license. Source disclosure is intentional and does
not expose any secrets or infrastructure: the deployment serves static client-side assets with
zero backend routes, database connections, or environment secrets.
