# Portfolio Watcher

Your portfolio, kept in order. Portfolio Watcher rebuilds your holdings from your own trades, prices them through the day, and tells you plainly how you're doing, across every account and currency.

**Live:** [portfolio-watcher-lemon.vercel.app](https://portfolio-watcher-lemon.vercel.app/), with a no-account sample at `/demo`.

| Home, phone | Home, desktop |
|---|---|
| ![Home on a phone](screenshots/home-mobile.png) | ![Home on desktop](screenshots/home-desktop.png) |

| Holdings | Stock page, dark | Watchlist |
|---|---|---|
| ![Holdings](screenshots/holdings-desktop.png) | ![Stock page](screenshots/stock-mobile.png) | ![Watchlist](screenshots/watchlist-desktop.png) |

## What it does

- **One honest number.** Multiple portfolios (a TFSA, an RRSP, a taxable account) shown separately or together. Canadian and US listings keep their own currency, and totals convert to your base currency (CAD or USD) at the rate on each trade date.
- **Returns that match reality.** Total return counts unrealized gains, realized gains from sales, and dividends.
- **The ledger line.** Home opens with a plain sentence ("Up $412.18 today. Hammond Power did most of the work."), your balance, and a chart. Drag across the chart, or use the arrow keys, to see any past day.
- **Stock pages** with your position, transactions, notes, key facts, a 52-week range, and a target.
- **Watchlist** with targets, alerts that are checked in the app as prices refresh, categories, and a side-by-side comparison.
- **Activity** grouped by month, with search, filters, undoable deletes, and CSV export.
- **CSV import** from a Yahoo Finance portfolio export, with a preview and a reason for every row that can't come in.
- **Market** overview: indices by region, futures and FX, and sector movers.
- **Installable** on iPhone and Android (PWA), with light and dark themes that follow the system.

## Stack

Next.js 16 (App Router, React 19), TypeScript, Tailwind CSS 4 with design tokens, TanStack Query, Supabase (auth and Postgres), Base UI, Vaul, Sonner, NumberFlow, Motion, d3-shape. Prices come from Yahoo Finance through the app's own API routes.

The design system (type, colour, motion, components) is documented in [DESIGN.md](DESIGN.md). The full redesign rationale is in [docs/superpowers/specs](docs/superpowers/specs/2026-11-25-portfolio-watcher-redesign-design.md).

## Getting started

Requires Node 20 or newer and a Supabase project.

```bash
npm install
cp .env.example .env.local   # then fill in the values below
npm run dev
```

`.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_LOGO_DEV_API_KEY=optional_logo_dev_key   # company logos; monograms are shown without it
```

Database: run `supabase/schema.sql` (and `supabase/migrations/*.sql`) in the Supabase SQL editor. The base-currency setting lives in Supabase Auth user metadata, so no extra migration is needed.

Auth redirect URLs to allow in Supabase: `http://localhost:3000/auth/callback` and `https://<your-domain>/auth/callback` (sign-up confirmation and password reset both use it).

You don't need an account to look around: open `/demo` for a sample portfolio that runs entirely in the browser.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint (Next + React Compiler rules) |
| `npm run typecheck` | TypeScript |
| `npm test` | Unit tests (Vitest): formatting, currency, the calculation engine, parsing, sentences |
| `npm run test:e2e` | End-to-end tests (Playwright) on a phone and a desktop viewport, including axe accessibility checks in both themes |

## Project structure

```
app/
  (marketing)/   landing page
  (auth)/        sign in, sign up, password reset
  (app)/         Home (/dashboard), holdings, stock/[symbol], watchlist, market, activity, settings
  api/           quotes (batched), history, fx, search: thin wrappers over Yahoo Finance
  demo/          enter and leave the no-account sample
components/
  ui/            primitives: buttons, inputs, segmented control, responsive sheet, menus, lists, swipe rows
  finance/       money, deltas, tickers, logos, the ledger line, holding and transaction rows
  charts/        performance chart (1:1 scrub), sparkline, allocation bar, range bar, indexed comparison
  shell/         tab bar, rail, top bar, search, add menu, lazy overlays
features/        one folder per screen or flow (home, holdings, stock, watchlist, activity, transactions, import, market, settings, landing, auth)
lib/
  calc/          pure, tested engine: average-cost holdings, FX, realized gains, dividends, value series
  data/          DataSource and MarketSource (Supabase and API routes, or the demo fixture and synthetic market)
  query/         TanStack Query hooks and keys
  format.ts      money, percent and date formatting (Intl, real minus sign)
styles/tokens.css   design tokens for both themes
tests/           unit tests, e2e tests, fixtures (recorded Yahoo responses, a sample CSV)
```

## How the numbers work

- Holdings use the average-cost method. A buy adds its cost (including fees) at the trade-date exchange rate; a sale realizes the gain against that converted cost; a dividend adds its amount at its payment date's rate.
- Current value converts at today's rate. If a historical rate is missing, today's rate is used and the screen says so.
- A holding without a current price is left out of totals and called out, rather than counted as zero.
- Period changes on the chart exclude money you added or took out, so a deposit never looks like a gain.

Prices can be delayed. Portfolio Watcher shows your own records and isn't investment advice.

## License

MIT
