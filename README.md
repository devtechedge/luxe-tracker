# Luxe Tracker

High-fashion global launch & price disparity tracker for Prada, Gucci, Balenciaga, Louis Vuitton and Versace. 19 intelligence panels across 5 regions with arbitrage detection, FX hedge calculator, landed-cost optimizer and brand pulse.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?logo=vercel)](https://luxe-disparity-tracker.vercel.app/)
[![CI](https://github.com/devtechedge/luxe-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/devtechedge/luxe-tracker/actions/workflows/ci.yml)
[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-06b6d4?logo=tailwindcss)](https://tailwindcss.com/)
[![Recharts](https://img.shields.io/badge/Recharts-2-orange)](https://recharts.org/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

## Live Demo

**https://luxe-disparity-tracker.vercel.app/**

Pure client-side deterministic snapshot (seeded PRNG anchored to a fixed UTC reference instant). Zero environment variables, no network calls, no backend. Server render and browser hydration render identical dates, day counts, and chart series on every reload.

## Screenshots

### Overview - Live Telemetry
![Overview](docs/screenshots/01-overview.png)

### Price Disparity Matrix
![Price Matrix](docs/screenshots/02-price-matrix.png)

### Arbitrage Opportunity Finder
![Arbitrage](docs/screenshots/03-arbitrage.png)

### Competitive Brand Comparison
![Competitive Matrix](docs/screenshots/04-competitive-matrix.png)

### Sustainability Scores
![Sustainability](docs/screenshots/05-sustainability.png)

## Features

- **Live Telemetry Overview** - editorial hero number, 8-column KPI strip, FX rates, region & brand markup charts
- **Price Disparity Matrix** - sortable 5-region matrix with EUR baseline, duties, taxes and landed cost
- **Launch Calendar** - 90-day rolling grid of regional drops with status badges
- **Arbitrage Opportunity Detector** - net profit after duties, taxes and shipping per region pair
- **Landed-Cost Optimizer** - cheapest buying region recommendation per SKU
- **Price History & Anomaly Flags** - 91-point daily time series per SKU and region with >3 % daily move detection (per-region baselines, never cross-region jumps)
- **FX Volatility Hedge Calculator** - 90-day FX history + what-if revaluation
- **Brand Pulse Radar** - 5-dimensional prestige / hype / scarcity / FX risk / resale score
- **Stock-Out Risk Index** - sell-out probability from inventory × hype × days-to-launch
- **Hype Predictor** - weighted brand, category, season and exclusivity scores with days-to-launch from the fixed reference clock
- **Launch Conflicts** - same-day multi-brand drops grouped by risk level and weekly launch density
- **Competitive Matrix** - category price leaders and value leaders across maisons
- **Runway Tracker, VIP Tier Simulator, Sustainability, Trend Forecast, Drop Queue, Watchlist & Alerts** (plus dark/light editorial theme toggle synced to `<html data-theme>`)

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript 5 |
| Styling | Tailwind CSS 4 (CSS-first `@theme`) |
| Charts | Recharts 2 |
| Icons | Lucide React |
| Theme | Custom dark / light with zero-FOUC bootstrap |
| Data | Deterministic in-browser snapshot (mulberry32 PRNG) |

## Quick Start

```bash
git clone https://github.com/devtechedge/luxe-tracker.git
cd luxe-tracker
bun install --frozen-lockfile
bun run dev          # → http://localhost:3000
```

No environment variables required. Bun is the package manager (`bun.lock` only; `package-lock.json` is gitignored so CI and Vercel always build the same dependency tree).

## Tests & CI

```bash
bun run test          # 40 unit tests: snapshot counts, calendar grid placement, per-region history, VIP, validation, CSP contract
bun run typecheck     # strict TypeScript (strict: true, ignoreBuildErrors: false)
bun run test:e2e      # 4 Playwright Chromium tests - telemetry, Price Matrix nav, theme toggle, calendar grid + CSP
bun run audit         # bun audit
```

GitHub Actions runs unit + typecheck + Playwright e2e on code pushes to `main` (`paths-ignore` skips docs-only pushes). Dependabot uses `package-ecosystem: "bun"` to update `bun.lock` (weekly grouped patch/minor, majors ignored) plus GitHub Actions updates.

## Security

See [SECURITY.md](./SECURITY.md). Public demo has no backend, no env vars, and no auth boundary. Watchlist / alerts / spend in `localStorage` are allow-listed on read.

HTTP response headers set by both `next.config.ts` and `vercel.json` include a Content-Security-Policy (`default-src 'self'`, `connect-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, `'unsafe-eval'` in development only), HSTS, COOP, `X-Frame-Options: DENY`, and `Cache-Control: public, max-age=31536000, immutable` on production `/_next/static` assets. `bun audit` reports **0 vulnerabilities** across the full and production trees.

## Architecture

Single Vercel deployment. All analytics are pure functions over a seeded in-memory snapshot (`src/lib/data-snapshot.ts` + `src/lib/analytics.ts`) anchored to `SNAPSHOT_REFERENCE_UTC`, so relative dates, launch countdowns, and FX series never depend on wall-clock time or viewer timezone. Watchlist and alerts persist in `localStorage`. Dark/light theme applies before paint via an inline bootstrap script and stays synced in React through `useSyncExternalStore` on `<html data-theme>` (no stale-closure toggle, no effect-driven setState).

## License

MIT License. See [LICENSE](./LICENSE) for details.

---

Brand names and prices are synthetic and used for demonstration only. Trademarks belong to their respective owners.
