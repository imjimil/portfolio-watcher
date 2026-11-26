# Portfolio Watcher Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild Portfolio Watcher's whole UI on the "Kept ledger" design language: a mobile-first shell, a correct multi-currency engine that counts dividends, and an honest landing page. All of it lands on a `redesign` branch.

**Architecture:**
- **Pages:** Next 16 App Router with route groups `(marketing)`, `(auth)` and `(app)`. Each page is a thin composition of `features/*` components.
- **Data access:** all data flows through a `DataSource` (Supabase, or an in-memory demo fixture) and a `MarketSource` (the server API routes, or deterministic synthetic data in demo). Both sit behind TanStack Query hooks.
- **Calculations:** derived numbers come from pure, unit-tested functions in `lib/calc`.
- **Styling:** tokens live in Tailwind 4 `@theme`, and components use semantic utilities only.

**Tech Stack:** next 16.4, react 19.3, tailwindcss 4.3, @tanstack/react-query 5, @base-ui/react 1.9, motion 14, vaul 1.1, sonner 2, @number-flow/react 0.6, cmdk 1.1, next-themes 0.4, @phosphor-icons/react 2.1, d3-shape and d3-scale, cva, react-virtuoso, papaparse, vitest, @playwright/test.

**Spec:** `docs/superpowers/specs/2026-11-25-portfolio-watcher-redesign-design.md`. Section numbers below (§) refer to it.

## Global Constraints

- **Branch:** `redesign`. Supabase migrations are additive only: new nullable columns, no drops or renames.
- **Fonts:** Literata (`opsz`, `wght`) and Radio Canada (`wght`, `wdth`) through `next/font/google`, latin subset. No Inter.
- **Colors:** every color comes from the §5.3 tokens. Components contain no hard-coded palette classes (`gray-*`, `emerald-*`…) and no `dark:` variants.
- **Text:**
  - Minimum size is 12px.
  - Uppercase only for ISO codes and tickers.
  - Sentence case.
  - Minus is U+2212.
  - Deltas are always signed.
  - Percentages: 2 decimals below 100%, 1 decimal at or above.
- **Motion:** the §6.1 easing and duration tokens only. Animate transform, opacity and clip-path only. Never `transition: all`, `ease-in` or `scale(0)`. Every motion has a reduced-motion variant. Hover styles only under `(hover:hover) and (pointer:fine)`.
- **Touch targets** ≥ 44×44px. Visible 2px accent focus ring with a 2px offset.
- **Chart line** always uses `accent`. Only figures use `gain`/`loss`.
- **Base currency** is CAD or USD; null resolves to CAD for `en-CA` and USD otherwise. Transactions are priced in their listing's currency.
- **Total return** = unrealized + realized + dividends, all in base currency, with cost and flows converted at trade-date FX.
- **No invented claims** on any page. Demo data is labeled "Sample portfolio".
- **Budgets:** first-load JS ≤ 160 KB gzip per app route; CLS ≤ 0.05.

## Review Focus

1. **A symbol with no quote** (delisted, or the API fails). Expected: the row shows "Price unavailable" with any last-known value, totals exclude it and say so, and no `NaN` or `$0` ever appears. The test lives in Task 7 and Task 9.
2. **Selling everything, or more than you hold.** Expected: the holding disappears, its realized gain stays in the totals, and quantity never goes negative. The form blocks an oversell with a sentence error. Tests in Task 7 and Task 18.
3. **FX rate missing** for a currency. Expected: the current rate is used as a fallback with `fxFallback: true` flagged in the UI. Unconverted amounts are never summed. If no rate exists at all, the holding is excluded like a missing quote. Test in Task 7.
4. **Market closed or no intraday data on 1D.** Expected: the series falls back to the last two daily closes, the sentence says markets are closed, and "Updated" shows the as-of time. Tests in Task 10 and Task 7.
5. **Empty states:** no portfolios, a portfolio with no transactions, an empty watchlist, or the scope set to a deleted portfolio. Expected: a teaching empty state, and the scope falls back to "all". Tests in Task 9 and the Task 24 e2e.

---

## Phase 0: Foundations

### Task 1: Branch, upgrade, remove dead dependencies

**Files:** Modify `package.json`, `next.config.js` → `next.config.ts`, `middleware.ts` (rename to `proxy.ts` only if the Next 16 codemod requires it), `postcss.config.js`, `tailwind.config.ts` (delete after the v4 migration), `app/globals.css`, `tsconfig.json`.

- [ ] `git switch -c redesign`
- [ ] `npx @next/codemod@latest upgrade latest`, then pin next 16.4.x, react and react-dom 19.3.x, and matching @types. Uninstall `next-auth @auth/core @auth/supabase-adapter bcryptjs`.
- [ ] `npx @tailwindcss/upgrade` (v4.3, CSS-first config).
- [ ] Run `npm run build`. Expected: compiles with no type errors. Fix whatever the codemods missed.
- [ ] Commit: `chore: upgrade to Next 16, React 19.3, Tailwind 4; drop unused auth deps`

### Task 2: Test tooling

**Files:** Create `vitest.config.ts`, `playwright.config.ts`, `tests/unit/.gitkeep`, `tests/e2e/smoke.spec.ts`. Modify the `package.json` scripts: `test` (vitest run), `test:e2e` (playwright), `typecheck` (tsc --noEmit).

- [ ] Write the smoke e2e: `/` returns 200 and has a `<h1>`; `/login` shows an email field.
- [ ] Run `npm test` (no tests yet, exits 0) and `npm run test:e2e` (passes against `next dev`).
- [ ] Commit.

## Phase 1: Design system

### Task 3: Tokens, fonts, theme, metadata

**Files:** Create `styles/tokens.css`, `components/providers.tsx`, `app/manifest.ts`. Modify `app/layout.tsx` and `app/globals.css`. Delete `components/ThemeProvider.tsx` once all imports have moved to next-themes.

**Interfaces — Produces:**
- Tailwind color utilities: `canvas surface surface-2 line ink ink-2 ink-3 accent accent-soft gain loss warning on-accent`.
- Font utilities: `font-serif font-sans`.
- Type utilities: `text-balance-hero text-title text-section text-sentence text-body text-ui text-meta text-label`.
- Easing variables: `--ease-out --ease-in-out --ease-drawer`. Duration variables: `--dur-press --dur-micro --dur-pop --dur-menu --dur-route --dur-sheet`.
- `<Providers>`: next-themes (`attribute="data-theme"`, `defaultTheme="system"`, `enableSystem`), QueryClientProvider, Toaster.

- [ ] `tokens.css`: define the light values in `@theme`, and dark values under `[data-theme="dark"]`, using the exact §5.3 OKLCH values. Also:
  - `accent-soft = color-mix(in oklch, var(--color-accent) 12%, var(--color-surface))`
  - `warning`: light `oklch(0.62 0.13 75)`, dark `oklch(0.80 0.12 80)`
  - type utilities per the §5.2 table, mobile values first and desktop values under `@media (min-width:1024px)`
- [ ] `layout.tsx` loads Literata (`axes:['opsz']`) and Radio_Canada (`axes:['wdth']`) as CSS variables. Sets:
  - metadata title template `%s · Portfolio Watcher`
  - viewport `themeColor` per scheme (light `#f4f7f2`, dark `#111815`) and `viewportFit:'cover'`
  - body classes `bg-canvas text-ink font-sans antialiased`
- [ ] `globals.css`:
  - base `font-variant-numeric: lining-nums tabular-nums` on `.num`
  - `::selection` in accent-soft
  - focus-visible ring
  - the `prefers-reduced-motion` block
  - delete every landing blob/gradient keyframe
- [ ] `manifest.ts`: name "Portfolio Watcher", `display:'standalone'`, `background_color` = canvas, icons from `app/icon.svg` and `app/apple-icon.png`.
- [ ] Verify with `npm run build`, then load `/` in both themes with no flash. Check: on a dark-OS reload the first paint is already dark (Playwright `colorScheme:'dark'` screenshot).
- [ ] Commit.

### Task 4: UI primitives

**Files:** Create in `components/ui/`: `button.tsx`, `icon-button.tsx`, `input.tsx` (Input, MoneyInput, Field), `segmented.tsx`, `select.tsx` (Base UI), `menu.tsx` (Base UI), `sheet.tsx` (ResponsiveSheet), `toast.ts`, `skeleton.tsx`, `empty-state.tsx`, `banner.tsx`, `list.tsx` (ListGroup, ListRow), `chip.tsx`, `use-media.ts`. Also create `app/(dev)/dev/system/page.tsx`, which calls `notFound()` when `NODE_ENV==='production'`.

**Interfaces — Produces:**
- `Button({variant:'primary'|'secondary'|'ghost'|'danger', size:'md'|'lg'|'sm', loading?, ...button})`
- `IconButton({label: string, icon, ...})`. `label` is required and becomes `aria-label`.
- `Segmented<T extends string>({value: T, options: {value:T,label:string}[], onChange(v:T), size?})`. The selected thumb moves with motion `layoutId`.
- `ResponsiveSheet({open, onOpenChange, title, description?, children, footer?})`. It renders a Vaul Drawer below 768px and a Base UI Dialog above.
- `ListGroup({children})`, `ListRow({leading?, title, subtitle?, trailing?, trailingSub?, href?, onClick?})`
- `toast` re-exports `sonner`'s `toast`. `Skeleton({className})` and `EmptyState({title, body, actions})`.

- [ ] Implement each primitive with cva variants:
  - Press feedback is `active:scale-[.97]`, 120ms, ease-out.
  - Radii follow §5.4: buttons and inputs 12, list groups 18, sheet top 24, chips pill.
- [ ] The `/dev/system` page renders every primitive in its states (default, disabled, loading, error) plus a theme toggle.
- [ ] Verify with a Playwright screenshot of `/dev/system` at 390 and 1280 in both themes, then review it visually.
- [ ] Commit.

## Phase 2: Data and currency

### Task 5: Formatting and currency helpers (TDD)

**Files:** Create `lib/format.ts`, `lib/currency.ts`, `tests/unit/format.test.ts`, `tests/unit/currency.test.ts`.

**Interfaces — Produces:**
- `formatMoney(amount: number, currency: string, opts?: {sign?: boolean; compact?: boolean; code?: boolean}): string`
- `formatPercent(pct: number, opts?: {sign?: boolean}): string`
- `formatQuantity(q: number): string`
- `splitMoney(amount, currency): {whole: string; fraction: string}`, used for the dimmed cents
- `formatDateShort(iso: string): string`
- `currencyForSymbol(symbol: string, hinted?: string): string`
- `displayTicker(symbol): {ticker: string; exchange?: 'TSX'|'TSXV'|'NEO'|'CBOE CA'}`
- `defaultBaseCurrency(locale: string): 'CAD'|'USD'`

- [ ] Tests:
  - `formatMoney(-1234.5,'CAD',{sign:true}) === '−$1,234.50'`
  - `formatMoney(1234.5,'USD',{sign:true,code:true}) === '+$1,234.50 USD'`
  - `formatPercent(17.654,{sign:true}) === '+17.65%'`
  - `formatPercent(-0.004,{sign:true}) === '−0.00%'` (the sign follows the value)
  - `formatPercent(123.45) === '123.5%'`
  - `displayTicker('HPS-A.TO')` gives `{ticker:'HPS.A', exchange:'TSX'}`
  - `displayTicker('AMD.NE')` gives `{ticker:'AMD', exchange:'NEO'}`
  - `currencyForSymbol('SHOP.TO') === 'CAD'`, `currencyForSymbol('SOFI') === 'USD'`, and `currencyForSymbol('X', 'GBp') === 'GBP'`
  - `defaultBaseCurrency('en-CA') === 'CAD'`, `defaultBaseCurrency('en-US') === 'USD'`
- [ ] Run the tests: fail, implement, pass. Commit.

### Task 6: Types

**Files:** Modify `types/index.ts`.

**Interfaces — Produces:**
```ts
type Currency = string;
type Range = '1d'|'1w'|'1m'|'6m'|'ytd'|'1y'|'all';
interface Transaction { id; portfolioId: string; symbol; type:'buy'|'sell'|'dividend'; quantity; price; date /*YYYY-MM-DD*/; fees?; notes? }
type NewTransaction = Omit<Transaction,'id'>;
interface PortfolioMeta { id; name; description?; createdAt }
interface Profile { id; email; name; baseCurrency: Currency | null; createdAt }
interface Quote { symbol; name; price; previousClose; currency; exchange?; marketState: 'open'|'closed'|'pre'|'post';
  asOf: string; dayHigh?; dayLow?; high52?; low52?; volume?; marketCap?; peRatio?; dividendYield? }
interface PricePoint { t: number /*epoch ms*/; v: number }
interface WatchlistItem { symbol; name; targetPrice?; notes?; category?; addedAt; priceWhenAdded? }
interface Alert { id; symbol; type:'price_above'|'price_below'|'change_percent'; value; isActive; triggered; createdAt }
```
- [ ] Keep the old types as `Legacy*` aliases until Task 24 deletes the old pages. Commit.

### Task 7: Calculation engine (TDD)

**Files:** Create `lib/calc/fx.ts`, `lib/calc/holdings.ts`, `lib/calc/series.ts`, and `tests/unit/calc.*.test.ts` with fixtures in `tests/fixtures/portfolio.ts`.

**Interfaces — Produces:**
```ts
interface FxTable { base: Currency; current: Record<Currency, number>; daily: Record<Currency, PricePoint[]> }
// rate(fx, 'USD', '2024-03-01') -> USD->base on or before that date; falls back to current, reports fallback
function rate(fx: FxTable, from: Currency, date?: string): { rate: number; fallback: boolean } | null
interface HoldingView { symbol; name; currency; quantity; avgCost; price: number|null; previousClose: number|null;
  value: number; costBasis: number; unrealized; realized; dividends; totalReturn; totalReturnPct; dayChange; dayChangePct;
  weight; firstBought; priced: boolean; fxFallback: boolean }
interface Summary { base; value; costBasis; invested; unrealized; realized; dividends; totalReturn; totalReturnPct;
  dayChange; dayChangePct; unpricedCount; fxFallback: boolean }
function computeHoldings(txs: Transaction[], quotes: Record<string, Quote>, fx: FxTable, names?: Record<string,string>): HoldingView[]
function summarize(holdings: HoldingView[], closed: ClosedPosition[], base: Currency): Summary
// computeHoldings also returns closed positions: use computePortfolio()
function computePortfolio(txs, quotes, fx, names?): { holdings: HoldingView[]; summary: Summary }
interface SeriesPoint { t: number; value: number; flow: number /* cumulative net external flow, base ccy */ }
function buildSeries(txs, prices: Record<string, PricePoint[]>, fx: FxTable, from: number, to: number): SeriesPoint[]
function periodChange(series: SeriesPoint[], atIndex?: number): { gain: number; pct: number }
```
Rules, not derivable from the signatures:
- **Cost method:** average cost, as the old engine used, so numbers stay at parity.
  - A buy adds `qty*price+fees` (native), converted at the trade-date rate into `costBasis`.
  - A sell takes `realized = qty*(price−avgCostNative)*rate(tradeDate) − fees*rate`. It reduces quantity, capped at the quantity held, and reduces `costBasis` proportionally.
  - A dividend adds `quantity*price*rate(date)` to `dividends`. Its `quantity` is the share count (or 1) and its `price` is the per-share amount (or the total), exactly as stored today.
- **Holding returns:** `value = qty*price*rate(current)`. `totalReturn = unrealized + realized + dividends`. `invested` = the sum of all buy costs (base). `totalReturnPct = totalReturn / invested * 100` (0 when `invested` is 0).
- **Day change:** `dayChange = qty*(price−previousClose)*rate(current)`.
- **Missing price:** `priced=false`, `value=0`, and the holding is excluded from `summary.value` and `weight`. `summary.unpricedCount` counts these holdings.
- **Flows:** a buy adds +cost, a sell adds −proceeds, a dividend adds −amount (base, trade-date FX).
- **Period change:** `gain = (V_end−V_start) − (F_end−F_start)` and `pct = gain / (V_start + buys in period) * 100`.
- **Series dates:** on each date, value each held symbol at the last price on or before that date.

Tests (exact numbers come from `tests/fixtures/portfolio.ts`):
- [ ] USD-only fixture, buys only: totals equal the old `calculateHoldings` for the same input (parity).
- [ ] Mixed fixture: buy 10 SHOP.TO at 100 CAD, plus buy 10 SOFI at 10 USD on a date where USD→CAD = 1.30. Current USD→CAD = 1.40, prices 120 CAD and 12 USD, base CAD. Expected: `value = 1200 + 168 = 1368`, `costBasis = 1000 + 130 = 1130`, `unrealized = 238`.
- [ ] Sell all 10 SHOP.TO at 150 → the holding is gone, `summary.realized = 500`, and `summary.totalReturn` includes 500.
- [ ] Sell 15 when holding 10 → quantity is 0, never negative.
- [ ] Dividend of $2 × 10 SOFI on a date at rate 1.35 → `dividends = 27`.
- [ ] Missing quote for a held symbol → `priced=false`, `summary.unpricedCount=1`, and no NaN anywhere (assert `Number.isFinite` on every number).
- [ ] FX `daily` empty but `current` present → `fxFallback=true`. No FX at all → the holding is treated as unpriced.
- [ ] `buildSeries` over three days with a buy on day 2 → `flow` steps on day 2, and `periodChange` excludes the contribution.
- [ ] Commit.

### Task 8: Market API routes

**Files:**
- Create `app/api/quotes/route.ts`, `app/api/fx/route.ts`, and `lib/market/yahoo.ts`, the server-only parser: `parseChart(json): {quote: Quote; points: PricePoint[]}`.
- Modify `app/api/historical/route.ts` to accept `range: Range` and return `{symbol, currency, points}`.
- Tests: `tests/unit/yahoo.test.ts`, with recorded fixtures in `tests/fixtures/yahoo-chart-*.json`.

**Interfaces:**
- `GET /api/quotes?symbols=A,B` returns `{quotes: Record<string, Quote>, errors: string[]}`. It fans out to the chart endpoint (`range=5d&interval=1d`, plus `meta`) with concurrency 6, and sets `Cache-Control: s-maxage=30, stale-while-revalidate=60`. At most 50 symbols; more returns a 400.
- `GET /api/fx?from=USD,EUR&to=CAD&range=5y` returns `{current: Record<Currency, number>, daily: Record<Currency, PricePoint[]>}`. It uses Yahoo `${from}${to}=X`; `from===to` gives rate 1.
- The Range mapping:

  | Range | Yahoo range | Interval |
  |---|---|---|
  | 1d | 1d | 5m |
  | 1w | 5d | 30m |
  | 1m | 1mo | 1d |
  | 6m | 6mo | 1d |
  | ytd | ytd | 1d |
  | 1y | 1y | 1d |
  | all | max | 1wk when the first trade is more than 5 years ago, else 5y/1d |

  For 1d with no intraday points, fall back to `5d/1d` and keep the last 2 points.
- `marketState` comes from `meta.currentTradingPeriod` compared with now.

- [ ] Tests: `parseChart` on the recorded TSX fixture gives `currency 'CAD'` and `price === meta.regularMarketPrice`. A fixture missing `regularMarketPrice` gives a `null` quote (which callers treat as an error), never 0. An empty intraday fixture triggers the 1d fallback.
- [ ] Commit.

### Task 9: Data sources and query hooks

**Files:**
- `lib/data/source.ts`: `DataSource` and `MarketSource` interfaces.
- `lib/data/supabase-source.ts`: granular CRUD that replaces `lib/storage.ts`.
- `lib/data/demo-source.ts` and `lib/data/demo-market.ts`: in-memory, seeded, labeled.
- `lib/data/api-market.ts`.
- `lib/data/context.tsx`: `DataProvider({mode})`.
- `lib/query/keys.ts` and `lib/query/hooks.ts`.
- `lib/scope.ts`: the `useScope` hook.
- `supabase/migrations/2026-11-25_profile_base_currency.sql`: `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS base_currency TEXT;`
- Tests: `tests/unit/demo-source.test.ts` and `tests/unit/scope.test.ts`.

**Interfaces — Produces:**
```ts
interface DataSource { kind:'supabase'|'demo';
  getProfile(): Promise<Profile>; updateProfile(p: Partial<Pick<Profile,'name'|'baseCurrency'>>): Promise<Profile>;
  listPortfolios(): Promise<PortfolioMeta[]>; createPortfolio(i:{name:string;description?:string}): Promise<PortfolioMeta>;
  updatePortfolio(id:string, p:{name?:string;description?:string}): Promise<void>; deletePortfolio(id:string): Promise<void>;
  listTransactions(): Promise<Transaction[]>; addTransactions(t: NewTransaction[]): Promise<Transaction[]>;
  updateTransaction(t: Transaction): Promise<void>; deleteTransactions(ids: string[]): Promise<void>;
  listWatchlist(): Promise<WatchlistItem[]>; upsertWatchlist(i: WatchlistItem): Promise<void>; removeWatchlist(symbols: string[]): Promise<void>;
  listAlerts(): Promise<Alert[]>; upsertAlert(a: Omit<Alert,'id'|'createdAt'> & {id?:string}): Promise<Alert>; deleteAlert(id:string): Promise<void>;
  getDefaultPortfolioId(): Promise<string|null>; setDefaultPortfolioId(id:string|null): Promise<void> }
interface MarketSource { quotes(symbols:string[]): Promise<{quotes:Record<string,Quote>;errors:string[]}>;
  history(symbol:string, range:Range): Promise<PricePoint[]>; fx(from:Currency[], to:Currency, range:Range): Promise<{current:Record<string,number>;daily:Record<string,PricePoint[]>}>;
  search(q:string): Promise<{symbol:string;name:string;exchange?:string;type?:string}[]>;
  indices(): Promise<MarketGroupItem[]>; futures(): Promise<MarketGroupItem[]>; sectors(): Promise<SectorItem[]> }
// hooks (lib/query/hooks.ts)
useData(): { data: DataSource; market: MarketSource; demo: boolean }
useScope(): { scope: 'all'|string; setScope(s:'all'|string): void }   // URL ?p=, persisted via setDefaultPortfolioId
useProfile(), useBaseCurrency(): Currency, usePortfolios(), useTransactions() /* all */, useScopedTransactions()
useQuotes(symbols), useHistory(symbol, range), useFx(currencies, range)
usePortfolioView(): { status:'loading'|'ready'|'empty'|'error'; holdings; summary; asOf?: string; marketOpen: boolean; refetch() }
usePortfolioSeries(range): { status; points: SeriesPoint[] }
useWatchlist(), useAlerts()
useAddTransactions(), useUpdateTransaction(), useDeleteTransactions() /* optimistic; shows sonner toast with Undo that re-adds */
useCreatePortfolio(), useUpdatePortfolio(), useDeletePortfolio(), useWatchlistMutations(), useAlertMutations(), useUpdateProfile()
```
- **Freshness:** quotes have `staleTime` 30s when any market is open and 5min otherwise, `refetchOnWindowFocus` on, and `refetchInterval` 60s while the document is visible and a market is open. Histories have `staleTime` 10min, except 1d at 60s.
- **Demo mode:** the `pw_demo=1` cookie, set by `/demo`, which redirects to `/dashboard`. `proxy`/middleware lets app pages (not `/api`) through when that cookie is present. `DataProvider` picks the demo sources when the cookie is set. The demo fixture holds two portfolios ("Long term" and "TFSA", nine TSX/US holdings), 40 transactions over 3 years, dividends, a 6-name watchlist and 2 alerts. Prices come from a seeded random walk anchored to the fixture's current prices, so the series are deterministic per day.
- [ ] Tests:
  - demo `addTransactions` then `listTransactions` includes the new transaction
  - `deleteTransactions` removes it
  - `useScope` resolves an unknown portfolio id to `'all'`, via the pure `resolveScope(id, portfolios)`
- [ ] Commit.

### Task 10: Summary sentence and alerts (TDD)

**Files:** Create `lib/summary.ts`, `lib/alerts.ts`, and tests for both.

**Interfaces — Produces:**
- `summarySentence(input:{summary:Summary; holdings:HoldingView[]; marketOpen:boolean; lastClose?:{weekday:string}; empty:boolean; stale?:{asOf:string}}): string`
- `evaluateAlerts(alerts:Alert[], quotes:Record<string,Quote>): {triggered: Alert[]}`

Sentence rules, first match wins:
1. `empty` → "Add your first holding to see how it's doing."
2. `stale` → "Prices are from {time}. We'll refresh when the market opens."
3. `|dayChangePct| < 0.1` → "A quiet day. Your portfolio moved less than 0.1%."
4. `!marketOpen` → "Markets are closed. You finished {weekday} {up|down} {pct}."
5. When one holding accounts for at least 50% of the absolute day change, in the same direction → "{Up|Down} {money} today. {Name} did most of the work."
6. Otherwise → "{Up|Down} {money} today across {n} holdings."

`Name` is the company's short name (the first two words, with a trailing ", Inc." or "Corporation" removed).

- [ ] Tests: one per rule, with exact strings. Also: an `above` alert at 100 with price 101 triggers; an inactive alert never triggers; a `change_percent` alert at 5 with change −5.2% triggers (it compares the absolute value).
- [ ] Commit.

## Phase 3: Shell, charts, Home, stock page

### Task 11: App shell and routing

**Files:**
- Move routes into `app/(marketing)/page.tsx`, `app/(auth)/{login,signup,forgot-password,reset-password}`, and `app/(app)/{dashboard,holdings,stock/[symbol],watchlist,market,activity,settings}/page.tsx`.
- Create `app/(app)/layout.tsx`, `app/demo/route.ts`, `components/shell/{tab-bar,rail,top-bar,scope-switcher,search-palette,add-sheet,page-header}.tsx`.
- Modify `next.config.ts`: redirects `/transactions→/activity` and `/profile→/settings` (both permanent).
- Modify the proxy/middleware so demo mode can reach app pages (Task 9).

**Interfaces — Produces:**
- `PageHeader({title, actions?, back?})`: a Literata title that collapses on scroll via a CSS scroll-driven animation (static under reduced motion).
- `openSearch()` and `openAdd(kind?)` through `useShell()` context.

- [ ] Shell per §7.2:
  - **Mobile:** tab bar with 5 tabs, Phosphor Regular/Fill icons, 12.5px labels, a canvas blur and safe-area padding.
  - **768–1023px:** a 72px icon rail.
  - **≥1024px:** a 232px rail with wordmark, ScopeSwitcher, nav, and "Search or add ⌘K".
  - Content max width 1180px.
- [ ] `SearchPalette` (cmdk): groups for Holdings, Watchlist and Market search (debounced 200ms). Enter opens `/stock/[symbol]`. Opens on ⌘K/Ctrl+K with no animation.
- [ ] Verify with Playwright at 390, 800 and 1280 in demo mode: tab or rail navigation reaches all 5 destinations, and ⌘K opens search. Commit.

### Task 12: Chart kit

**Files:** Create `components/charts/{performance-chart,sparkline,allocation-bar,range-bar,indexed-lines}.tsx` and `components/charts/scale.ts`.

**Interfaces — Produces:**
- `PerformanceChart({points: {t:number;v:number}[]; baseline?: number; markers?: {t:number; label:string}[]; onScrub(i: number|null): void; height?: number; ariaLabel: string})`
- `Sparkline({points, baseline?, width?, height?})`
- `AllocationBar({items:{key:string;label:string;weight:number;value:string}[]})`: first 6 by weight, then "Other"; uses the §5.3 categorical slot colors through `--color-cat-1..6`.
- `RangeBar({low, high, value, marks?:{value:number;label:string}[]})`
- `IndexedLines({series:{key;label;points}[]})`

Specs:
- PerformanceChart per §7.10:
  - Pointer events with `setPointerCapture` and `touch-action: pan-y`.
  - Scrub state lives in a motion value or ref, never React state per move. `onScrub` is called with the index, throttled through rAF.
  - Visually-hidden `<table>` fallback.
  - The period cross-fade is 180ms.
- Allocation segments: 2px surface gaps, rounded outer ends, and direct labels on segments wider than 14%.
- [ ] Unit test `scale.ts`: `nearestIndex(points, x)` returns the closest point.
- [ ] Visual check in `/dev/system`.
- [ ] Commit.

### Task 13: Ledger line and Home

**Files:** Create `components/finance/{money,delta,ticker,company-logo,ledger-line}.tsx`, `features/home/*`. Modify `app/(app)/dashboard/page.tsx`.

**Interfaces — Produces:**
- `Money({amount, currency, size?:'hero'|'ui', dimFraction?})`. NumberFlow when `animate`.
- `Delta({amount?, pct?, currency})`. Colored, signed, U+2212.
- `Ticker({symbol, name, size?})`, which uses `displayTicker`.
- `CompanyLogo({symbol, size})`, from logo.dev with a monogram fallback.
- `LedgerLine({sentence, amount, currency, delta, deltaLabel, chart})`: the §5.7 unit. Scrub swaps the sentence for a date, the amount for the point value, and the delta for the change since the period start. Release returns all three to now.

- [ ] Home per §7.3:
  - ledger line with the period Segmented (1D 1W 1M 6M YTD All)
  - "Updated N min ago" button that refetches
  - Today (top 3 movers)
  - holdings preview (5) with "See all"
  - allocation
  - recent activity (3)
  - per-portfolio list when scope=all and there is more than one portfolio
  - Desktop: an 8/4 split per the comp.
- [ ] Loading skeletons match the layout. The empty state follows §7.9 first-run: add / import / "Explore with a sample portfolio" (links to `/demo`).
- [ ] Verify the demo screenshots at 390 and 1280 in both themes. Scrub works with mouse and touch (Playwright `page.mouse` drag changes the hero amount). Commit.

### Task 14: Stock detail page

**Files:** Create `features/stock/*`. Modify `app/(app)/stock/[symbol]/page.tsx`.

- [ ] Per §7.5:
  - header with back, watch toggle, and a menu (alert, target, note)
  - ledger line on price
  - your position (with dividends shown as their own line)
  - on your watchlist (target RangeBar, alerts)
  - key facts (decision 14: hide missing fields)
  - transactions for this symbol
  - notes (decision 13)
  - a sticky Buy/Sell bar on mobile, which opens the transaction sheet (Task 18) prefilled
- [ ] Shared element: `<ViewTransition name={`logo-${symbol}`}>` on the logo and ticker in list rows and on this header. Pages use `nav-forward`/`nav-back` types.
- [ ] Verify by opening a holding from Home in demo mode: the logo morphs (screenshot mid-transition is not required). Commit.

## Phase 4: Holdings and watchlist

### Task 15: Holdings

**Files:** `features/holdings/*`, `app/(app)/holdings/page.tsx`.
- [ ] Per §7.4:
  - summary row: value, cost basis, unrealized, realized and dividends, today
  - allocation
  - concentration facts (largest holding %, top 3 %)
  - "Compared with the market": IndexedLines of the portfolio vs `^GSPC` vs `^GSPTSE`, period Segmented
  - mobile list with sort Segmented (Value / Today / Return / Name)
  - desktop sortable table (`aria-sort`) with a sticky header
  - export CSV via the existing `lib/exportHoldings.ts`, adapted to `HoldingView`
- [ ] Test: `sortHoldings(h, 'return')` orders by `totalReturnPct` descending; unpriced rows go last. Commit.

### Task 16: Watchlist

**Files:** `features/watchlist/*` (list, row, swipe-row, target-sheet, alert-sheet, note-sheet, compare-sheet), `app/(app)/watchlist/page.tsx`.
- [ ] Per §7.6:
  - summary sentence
  - category chips
  - sort menu
  - rows with Sparkline (1D plus previous-close baseline), price, delta, and a target progress bar when a target is set
  - mobile `SwipeRow` (motion drag x, rubber-band 0.2, snap on distance>40% or velocity>500) revealing Target, Alert and Remove
  - Remove gives a toast with Undo
  - desktop table with a row menu
  - compare mode (2–4 selected) opens a sheet with IndexedLines
  - triggered alerts show a warning-colored "Alert met" chip (decision 12)
- [ ] Add-to-watchlist runs through SearchPalette's "Watch" action and the Add sheet.
- [ ] Test: a pure `targetProgress(price, target, priceWhenAdded?)` gives 0..1 and handles target < price (a downside target). Commit.

## Phase 5: Activity and flows

### Task 17: Activity

**Files:** `features/activity/*`, `app/(app)/activity/page.tsx`.
- [ ] Per §7.8:
  - search, type chips, month groups with sticky headers
  - Virtuoso `GroupedVirtuoso`
  - rows with a type glyph in neutral ink
  - tap to edit (Task 18 sheet)
  - swipe to delete with Undo
  - desktop table with multi-select, bulk delete (confirm sheet), and export CSV
- [ ] Test: `groupByMonth(txs)` produces groups ordered newest first, with "November 2026"-style labels. Commit.

### Task 18: Transaction sheet (add/edit)

**Files:** `features/transactions/{transaction-sheet,symbol-step,form,validate}.tsx|ts`.

**Interfaces — Produces:** `openTransaction({symbol?, type?, editing?: Transaction})` through `useShell()`.

- [ ] Per §7.9:
  - step 1 is the symbol search, skipped when a symbol is given
  - step 2 has Segmented Buy/Sell/Dividend, quantity, price prefilled from the close on that date (`useHistory` lookup), date, fees, portfolio select, and a collapsible note
  - a live sentence
  - the primary button label is "Add buy" / "Add sell" / "Add dividend" / "Save changes"
  - inputs use `inputmode="decimal"`
- [ ] `validateTransaction(input, heldQty)` returns sentence errors. Tests:
  - quantity ≤ 0 gives "Enter how many shares."
  - selling 15 while holding 10 gives "You hold 10 shares of SHOP, so you can sell up to 10."
  - a future date gives "Pick a date on or before today."
- [ ] After save: toast "Added buy of 10 SHOP" with Undo. Commit.

### Task 19: CSV import, create portfolio, first run

**Files:** `features/import/{import-sheet,parse}.ts|tsx` (papaparse), `features/portfolios/create-sheet.tsx`.

- [ ] `parseYahooCsv(text)` maps the Yahoo portfolio export columns `Symbol, Trade Date (YYYYMMDD), Purchase Price, Quantity, Commission, Comment` to `NewTransaction[]`, plus `{row, message}[]` errors. Behavior must match the current `CreatePortfolioModal`/`CSVImportSection` parsing; read those before deleting them. Rows with no trade date are skipped with a reason.
- [ ] Tests: a sample Yahoo CSV fixture gives N transactions and the expected errors.
- [ ] Flow: choose a file, preview (rows plus errors), pick or create a portfolio, import, then a summary sentence.
- [ ] `CreatePortfolioSheet` collects name and description.
- [ ] First run: a new user with no portfolios sees the Home empty state. Creating a first transaction auto-creates "My portfolio" only at that moment (no silent creation on load).
- [ ] Commit.

## Phase 6: Market, settings, auth

### Task 20: Market

**Files:** `features/market/*`, `app/(app)/market/page.tsx`. Adapt the existing `api/market/*` route outputs inside `api-market.ts`.
- [ ] Per §7.7:
  - market status sentence
  - indices by region Segmented, rows with sparklines
  - futures and FX grouped
  - sector rows with their top 3 names linking to `/stock/[symbol]`
  - desktop 3 columns
- [ ] Commit.

### Task 21: Settings

**Files:** `features/settings/*`, `app/(app)/settings/page.tsx`.
- [ ] Per §7.12:
  - profile name
  - base currency Segmented CAD/USD (`updateProfile`), with every view reflecting it immediately
  - theme Segmented System/Light/Dark
  - default period
  - portfolios: rename, delete with a typed-name confirm, set default
  - data: import and export
  - security: change password through `supabase.auth.updateUser`
  - sign out
- [ ] In demo mode, show a "You're exploring a sample portfolio" banner with "Leave demo" (clears the cookie).
- [ ] Commit.

### Task 22: Auth pages

**Files:** `app/(auth)/*/page.tsx`, `features/auth/auth-card.tsx`.
- [ ] Single column, Literata title, Field inputs, sentence errors, Button loading state. Keep the existing Supabase calls and redirects exactly. Commit.

## Phase 7: Landing

### Task 23: Landing page

**Files:** `app/(marketing)/page.tsx`, `features/landing/*`. Delete `components/{LandingPage,FeatureSection,BenefitsSection,CTASection,HowItWorksSection,CSVImportSection,Header}.tsx`.
- [ ] Per §7.11:
  - **Hero** on an ink-blue field: wordmark, headline "Your portfolio, kept in order.", one-sentence explanation, "Create a free account" and "Sign in". A live LedgerLine plus PerformanceChart on demo fixture data, labeled "Sample portfolio", that visitors can scrub.
  - **Four capability sections** with real UI excerpts.
  - **"Try it with sample data"** links to `/demo`.
  - **Footer.**
  - One orchestrated reveal (opacity + 12px translate, 60ms stagger, `--ease-out`, ≤ 600ms total), with a reduced-motion fade only.
- [ ] Verify the first viewport at 390 and 1280: what it is, why, and the action are all visible. Grep shows no "50,000", "99.9", "testimonial" or "Pro". Commit.

## Phase 8: Hardening

### Task 24: Remove legacy, QA, docs

**Files:**
- Delete the old `components/*.tsx` that are no longer imported, `components/skeletons/*`, `lib/storage.ts`, `lib/stockService.ts`, `lib/portfolioCalculator.ts`, `lib/historicalPortfolio.ts`, `lib/portfolioPerformance.ts`, `hooks/useScrollAnimation.ts`, and the `Legacy*` types.
- Uninstall recharts and lucide-react.
- Create `tests/e2e/{demo-flows,a11y}.spec.ts`, `DESIGN.md`. Update `README.md`.

- [ ] **E2E in demo mode:**
  - open Home and scrub
  - switch scope
  - add a buy, then see it in Activity
  - delete with undo
  - open a stock from Holdings
  - remove from watchlist with undo
  - switch the base currency to USD and see the hero code change
  - Viewports 390×844 and 1280×800.
- [ ] **a11y:** `@axe-core/playwright` on every app route in both themes returns 0 violations.
- [ ] Checks:
  - `grep -rE "(bg|text|border)-(gray|emerald|red|blue)-[0-9]" app components features` returns nothing
  - `grep -r "dark:" components features app` returns nothing
  - `npm run build` per-route JS within budget
- [ ] Run the §11 review skills that are available (frontend-design self-critique, Emil review-animations checklist, Vercel web-design-guidelines) over the changed files. Fix their findings.
- [ ] Write `DESIGN.md` from the built tokens. Refresh the README screenshots from demo mode.
- [ ] Commit.
