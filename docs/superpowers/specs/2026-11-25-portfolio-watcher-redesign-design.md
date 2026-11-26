# Portfolio Watcher redesign: design

Date: 2026-11-25
Status: draft for approval
Decided with the owner:
- redesign + restructure
- both themes, following the system setting
- stack upgrade first
- multi-currency fix included
- transaction prices are in the listing's own currency
- returns include dividends
- built on a long-lived `redesign` branch with preview deploys, merged once when done

![Desktop home, light](redesign-assets/desktop-home-light.png)

The comps in `redesign-assets/` are direction sketches rendered with the real proposed fonts and color tokens. They are evidence for the type, color, and density decisions below, not pixel specs.

---

## 1. Intent

### What this is

Portfolio Watcher tracks a person's own stock portfolios from their own transactions. It rebuilds history from those transactions, prices holdings from Yahoo Finance, and shows gains, allocation, a watchlist with targets and alerts, and a market overview. The engine already works. This redesign makes it something people want to open every day.

### Who it's for, and the scene

A self-directed retail investor, often Canadian, holding a mix of TSX names, Canadian depositary receipts (`.NE`) and US stocks. They glance at their phone one to three times a day: on the bus in the morning, and on the couch in the evening (often in dark mode). On weekends they sit at a laptop and log trades, import a CSV, or review how things are spread.

That scene decides most things. The phone is the primary device, so it gets designed first. Dark and light both matter, so both get composed. A daily glance must answer "how am I doing?" in under two seconds, and a weekend session must make data entry quick and trustworthy.

### The feeling

The owner asked for a finance app that feels like Anthropic: humanist, soft, natural, not rough. In practice that means:

- It speaks in sentences before it shows stats ("Up $412.18 today. Hammond Power did most of the work.").
- The type has a literary voice for the big moments and a warm, legible humanist sans for everything you operate.
- It is calm about losses. A red day shows as a number in the loss color, not a screen washed in red.
- Chrome recedes. Separation comes from tone, not borders. Motion explains change and never decorates.
- It does not copy Anthropic's look (ivory paper, clay accent, Tiempos-style serif). That palette is the most common AI-generated aesthetic, and copying it would make the product look borrowed. The plan takes Anthropic's qualities and builds its own world from them (section 5).

### What success looks like

1. A first-time visitor understands what the app is within one viewport of the landing page, and nothing on it is invented.
2. On a phone, Home answers "how am I doing, and why" without scrolling, in either theme.
3. Logging a trade takes under 20 seconds on a phone with one thumb.
4. Totals are correct across CAD and USD holdings, and the user can see which currency every number is in.
5. Interactions hold 60 fps on a mid-range phone (chart scrub, sheets, list scroll). Field INP stays under 200 ms.
6. WCAG 2.2 AA across both themes, with verified contrast (section 5.3).
7. A designer looking at it would not guess it was generated: no stat-card grid, no rainbow donut, no gradient logo tile, no tracked uppercase labels.

## 2. Goals, non-goals, anti-goals

**Goals**
- A new visual language (type, color, shape, motion, voice) applied to every surface, mobile-first, with an equally strong desktop layout.
- A new app shell and navigation, a real stock detail page, and responsive sheet/dialog patterns that replace nine hand-rolled modals.
- A shared data layer so screens open instantly from cache and refresh quietly in the background.
- Correct multi-currency math and display.
- An honest landing page.
- A stack on current versions (Next 16.4, React 19.3, Tailwind 4.3).

**Non-goals**
- New product capabilities beyond what exists today (no dividend calendar, net-worth tracking, brokerage sync or AI insights). The summary sentence is presentation of data the app already has, not a new feature.
- A native app. The web app becomes an installable PWA instead.
- Changing data providers (Yahoo Finance via server routes stays).
- Changing the Supabase schema beyond what currency support needs.

**Anti-goals** (what would make this a failure even if it technically works)
- It looks like every other fintech dashboard: near-black, neon green/red, grids of identical stat cards.
- It looks like a Claude.ai clone: cream paper, terracotta accent, serif everywhere.
- Motion for its own sake: entrance choreography on every load, hover lifts on every card, counters that spin on first paint.
- It is pretty but slower or less trustworthy than today: layout shift on price refresh, numbers that jump columns, ambiguous currencies.
- Fabricated social proof anywhere.

## 3. What exists today (audit)

Read from the code on 2026-11-25 (commit `7b2a164`).

**Stack**: Next 14 App Router, React 18, Tailwind 3, Supabase (auth + Postgres), Recharts 2, Lucide 0.294, Inter. `next-auth`, `@auth/core`, `@auth/supabase-adapter` and `bcryptjs` are installed but never imported. They are dead dependencies.

**Surfaces**: landing (`components/LandingPage.tsx`, 729 lines), login/signup/forgot/reset, dashboard (880), holdings (382 + `HoldingsTable` 381), market (669), watchlist (1,366), transactions/"Activity" (967), profile (747). Nine modals or sheets: AddTransaction, CreatePortfolio (530), HoldingDetail, Alert, TargetPrice, Notes, DeleteTransaction, StockActionSheet (hand-rolled drag), plus two hand-rolled toasts (ActionToast, DeleteToast).

**Visual system findings**
- No tokens. 2,394 hard-coded palette classes (`bg-gray-800`, `text-emerald-600`…) and 1,340 `dark:` variants. Every component restates both themes by hand, so the themes drift.
- Type: Inter only, 16 different sizes including 9 px, 10 px and 11 px text (52 uses below 12 px), and 57 uppercase tracked labels.
- Radius: six radius values used interchangeably regardless of hierarchy.
- Motion: 29 `animate-pulse`, 18 spinners, durations from 100 to 1,000 ms with no system. The landing page runs four infinite blob/gradient animations. There is no `prefers-reduced-motion` handling anywhere.
- Charts: the dashboard line turns fully red on a down period. Allocation is a 9-color rainbow donut. The watchlist renders a full Recharts `LineChart` per row for sparklines, which is heavy.
- Theme: `ThemeProvider` applies the class in `useEffect`, so dark-mode users get a light flash on every load.
- Mobile: a bottom tab bar exists (good), but the period selector is duplicated for mobile and desktop, horizontal swipers hide content on Market, and actions on watchlist cards are four equal-weight colored buttons.

**Behavior and engineering findings**
- Every page loads its own data on mount. Dashboard also reloads all portfolios on every `focus` and `visibilitychange` event, then swaps the stat cards for skeletons while refreshing, so the screen flashes when you return to the tab.
- `getMultipleStocks` makes one HTTP request per symbol from the browser.
- `formatCurrency` hard-codes USD (`lib/utils.ts:11`), so CAD holdings are labeled and summed as US dollars. This is a correctness bug for the target user.
- The landing page invents claims: "Trusted by 50,000+ investors", "$2.5B+ assets tracked", "99.9% uptime", "150+ countries", star-rated testimonials, and a Pro pricing tier that doesn't exist.
- The product has three names: "Portfolio" in the UI, "Advanced Stock Portfolio Tracker" in metadata, "Portfolio Watcher" in the README.

**Worth keeping**: the calculation engine (`portfolioCalculator`, `historicalPortfolio`, `portfolioPerformance`) with its careful date handling; the Supabase schema and RLS; the server-side Yahoo routes; the undo-after-delete pattern; the CSV import; the logo.dev integration.

## 4. Approaches considered

### Visual direction

| | A. Kept ledger (chosen) | B. Fintech standard | C. Anthropic clone |
|---|---|---|---|
| Look | Lichen-grey paper / spruce night, ink-blue accent, Literata for voice and the balance, Radio Canada for UI | Near-white / near-black, a neo-grotesk, saturated green/red, charts colored by direction | Ivory paper, clay accent, Tiempos-like serif, sans UI |
| Strength | Humanist and calm as asked, distinct from every competitor, numbers stay first-class | Instantly familiar, low risk | Literally on-brief |
| Weakness | New look must be executed with care; serif numerals are unusual in finance | Exactly the generic look the owner wants to escape; "rough" | The most common AI-generated look; borrowed identity; clay collides with the loss color |

Direction A is recommended and assumed below. B is the safe fallback if A fails a real-device review in Phase 3.

### Stack, scope, currency

The owner picked these during brainstorming:
- **Upgrade first.** Do the Next/React/Tailwind upgrade in Phase 0, so tokens, View Transitions and the new component layer are built once. The alternative (redesign on Tailwind 3, migrate later) writes the token layer twice.
- **Redesign + restructure.** Visual-only would keep the per-page data loading, flashes, modals and missing stock page. Those are half of what makes the current app feel rough.
- **Currency fix included.** The design has to show currencies anyway, and wrong totals make every other improvement pointless.

## 5. Design language

### 5.1 Principles

1. **Sentence first, then numbers.** Every primary screen opens with one plain-language line generated from real data, set in the serif. Numbers follow and support it.
2. **The number is the hero; chrome recedes.** No icon tiles next to values, no borders where tone separates, no badges where a colored figure is enough.
3. **Calm about loss.** Direction lives in the figure's color and sign, never in the chart line or the background. The chart is always ink blue.
4. **One memorable move: the ledger line** (5.7). Everything else is quiet and standard.
5. **Thumb first, pointer enhanced.** Every action is reachable by touch. Hover only adds; it never hides actions from touch users.
6. **Honest data.** Every amount shows its currency when it could be ambiguous, stale prices say so, and nothing on the marketing page is invented.
7. **Motion shows what changed** (section 6). It doesn't perform.

### 5.2 Typography

**Families**

| Role | Family | Why this one |
|---|---|---|
| Voice and hero numbers: the summary sentence, the portfolio balance, page and section titles | **Literata** (variable, `opsz` 7–72, `wght` 200–900) | A contemporary text serif designed for long reading (Google Play Books). It has the warmth of the serif Anthropic uses without being Tiempos or a trendy display serif. The `opsz` axis gives a finer cut for the 48–64 px balance and a sturdier one for 17 px sentences. It has a full figure set: `tnum`, `pnum`, `lnum`, `onum`, `zero`. |
| Everything operated: UI, labels, tables, inputs, body | **Radio Canada** (variable, `wght` 300–700, `wdth` 75–100) | A humanist sans (open apertures, angled terminals) made for CBC/Radio-Canada. It feels warm without being cute, and its default figures are already tabular, so columns align without fighting the font. The `wdth` axis lets dense mobile tables narrow numbers instead of truncating them. |

Both are SIL OFL, served from Google Fonts through `next/font/google` with only the needed axes (`opsz`/`wght` for Literata, `wght`/`wdth` for Radio Canada) and the `latin` subset.

**How they were chosen.** 40 open-source candidates were downloaded and inspected with fontTools for figure features, axes, x-height and default digit widths (appendix A). Fourteen sans and fourteen serifs were rendered with real portfolio figures (`redesign-assets/specimen-*.png`). Three pairings were then rendered on a phone Home screen in both themes (`redesign-assets/mobile-pairings.png`).
- Atkinson Hyperlegible Next was rejected because its tabular zeros are slashed ("8,1Ø2.4Ø"), which reads as technical.
- Schibsted Grotesk was rejected because its tabular mode also monospaces punctuation.
- Commissioner was rejected because it has no tabular figures.
- Faces on impeccable's overused list (Fraunces, Newsreader, Instrument Sans, DM Sans, Plus Jakarta, IBM Plex, Inter as display) were excluded up front.

**Role scale.** Fixed rem values, not fluid; ratio about 1.2. Mobile values first, desktop (≥1024 px) where different.

| Token | Family | Size / line-height | Weight | Notes |
|---|---|---|---|---|
| `type-balance` | Literata, `opsz` 72 | 48/52 → 64/68 | 420 | tracking −0.015em; cents in `ink-3`; currency code beside it in sans 13/600 |
| `type-title` | Literata, `opsz` 32 | 28/34 → 32/38 | 480 | page titles (Holdings, Watchlist…) |
| `type-section` | Literata, `opsz` 24 | 20/26 → 22/28 | 500 | section headings |
| `type-sentence` | Literata, `opsz` 18 | 17/24 → 19/28 | 400 | the summary line, `ink-2`, max 34ch on mobile, 60ch on desktop |
| `type-body` | Radio Canada | 16/24 | 400 | prose, form help |
| `type-ui` | Radio Canada | 15/20 | 500 | row values, buttons, inputs |
| `type-ui-strong` | Radio Canada | 15/20 | 600 | tickers, emphasized values |
| `type-meta` | Radio Canada | 13.5/18 | 400 | company names, timestamps, `ink-3` |
| `type-label` | Radio Canada | 12.5/16 | 500 | table headers, tab labels, segmented controls; sentence case, never uppercase |

The floor is 12 px for any text. Uppercase is allowed only for real codes (CAD, USD, TSX, tickers).

**Numerals**
- UI numbers: tabular lining (Radio Canada's default). Literata balance: `font-variant-numeric: lining-nums tabular-nums`, so NumberFlow digit rolls don't shift width. Prose inside sentences: proportional lining.
- Minus is U+2212 (−), not a hyphen. Deltas always carry a sign. Percentages have 2 decimals below 100% and 1 decimal at or above.
- In `type-balance` the cents render in `ink-3`, a small and calm detail.
- Currency display: base-currency totals show the code once beside the hero (`$22,455.73 CAD`). Rows show native price with a muted code (`14.85 USD`) and value in base currency. A `$` alone never stands for two currencies on one screen.
- Tickers: show the exchange suffix in the secondary line rather than in the ticker (`HPS.A`, "Hammond Power, TSX"). The full symbol stays in search and URLs.

### 5.3 Color

**The world.** The world is ledger paper and fountain-pen ink. The light theme is a pale lichen-grey paper with a hint of green, deliberately not cream. The dark theme is a soft spruce night, deliberately not near-black. The one accent is ink blue: the color of handwriting in a ledger, used for the chart line, selection, focus, links and the primary action. Gain and loss use a fern green and a rosehip red, kept off the accent and off the chart.

**Strategy.** Restrained, which impeccable prescribes for Operate surfaces: tinted neutrals plus one accent, with color doing real jobs (action, selection, state, data). The landing page may go further (section 7.11).

**Tokens.** Authored in OKLCH, so lightness and chroma are predictable. The hex values are the computed sRGB equivalents.

| Token | Light | Dark | Job |
|---|---|---|---|
| `canvas` | `oklch(0.972 0.006 130)` #f4f7f2 | `oklch(0.200 0.012 168)` #111815 | page ground |
| `surface` | `oklch(0.993 0.003 130)` #fcfdfb | `oklch(0.237 0.013 168)` #19211d | lists, tables, sheets |
| `surface-2` | `oklch(0.948 0.008 130)` #ecefe9 | `oklch(0.275 0.013 168)` #222a26 | selected chip, input fill, logo tile, rail |
| `line` | `oklch(0.905 0.008 140)` #dde1dc | `oklch(0.310 0.012 165)` #2b322f | hairline separators only |
| `ink` | `oklch(0.25 0.02 165)` #19251f | `oklch(0.94 0.008 140)` #e8ece7 | primary text |
| `ink-2` | `oklch(0.45 0.016 165)` #4d5853 | `oklch(0.77 0.012 150)` #afb6b0 | sentence, secondary text |
| `ink-3` | `oklch(0.52 0.012 165)` #636b67 | `oklch(0.66 0.012 150)` #8d948e | meta, cents, axis labels |
| `accent` | `oklch(0.47 0.12 262)` #34589d | `oklch(0.76 0.10 262)` #8eb1f1 | chart line, primary button, selection, focus ring, links |
| `gain` | `oklch(0.50 0.11 152)` #267543 | `oklch(0.78 0.13 152)` #72cf8e | positive figures |
| `loss` | `oklch(0.52 0.15 22)` #af3c40 | `oklch(0.74 0.13 22)` #f28885 | negative figures |
| `warning` | to tune in Phase 1 | to tune in Phase 1 | stale data, near target |

Derived tokens: `accent-soft` (accent at about 12% over surface) for selected rows and the chart area fill; `focus` = accent with a 2 px ring plus a 2 px canvas offset; `overlay` = ink at 40% (light) / black at 55% (dark) behind sheets; `on-accent` for text on primary buttons.

**Verified contrast** (WCAG 2.x, computed):

| Pair | Light | Dark |
|---|---|---|
| ink on canvas / surface | 14.7 / 15.6 | 15.2 / 13.9 |
| ink-2 on canvas / surface | 6.8 / 7.2 | 8.8 / 8.0 |
| ink-3 on canvas / surface / surface-2 | 5.1 / 5.4 / 4.7 | 5.8 / 5.3 / 4.8 |
| accent on canvas / surface | 6.4 / 6.8 | 8.4 / 7.7 |
| gain on surface / surface-2 | 5.6 / 4.9 | 8.7 / 7.8 |
| loss on surface / surface-2 | 5.8 / 5.1 | 6.8 / 6.0 |

Every text pair passes AA (4.5:1). Gain and loss are never the only signal: figures always carry + or −, and charts and lists use position and labels.

**Data categorical palette.** Used for allocation segments and benchmark lines; never reused for status. Run through the dataviz skill's validator: lightness band, chroma floor, adjacent-pair CVD separation and normal-vision floor all PASS in both modes.

| Slot | Light | Dark |
|---|---|---|
| 1 (ink blue, matches accent) | #3860ac | #6991dc |
| 2 (ochre) | #c0851f | #c5953b |
| 3 (verdigris) | #008f83 | #0f9b89 |
| 4 (plum) | #884f91 | #9a579e |
| 5 (sky) | #50a9d9 | #49a8ce |
| 6 (umber) | #ac5c2e | #b66028 |
| Other | `ink-3` | `ink-3` |

Light slot 5 is under 3:1 against the surface (validator WARN), which the rules allow only with direct labels. Allocation always ships direct labels plus a list, so it is covered. Holdings beyond six fold into "Other"; hues are never generated.

**Dark mode** is its own composition, not an inversion. Elevation is shown by lighter surfaces (canvas → surface → surface-2), never by shadows. The accent and semantic colors are re-stepped for the dark ground, as the table shows. Set `color-scheme` and a per-theme `<meta name="theme-color">` so the browser chrome matches.

### 5.4 Shape, space, depth

- **Spacing**: 4 px base; the scale is 4, 8, 12, 16, 20, 24, 32, 40, 56, 72. Mobile side gutter 20 px; desktop content padding 40 px. Leave more space above a heading than below it.
- **Radius by hierarchy**, not one value everywhere: sheet top corners 24; list containers and tables 18; inputs and buttons 12; logo tiles 10; chips and segmented controls full pill; the chart has no container at all and sits on the canvas.
- **Depth**: separation by tone (canvas vs surface) and 1 px `line` hairlines inside lists. Shadows only on floating layers (menus, popovers, toasts, the desktop dialog). Use one soft shadow token tinted from `ink`, not grey `rgba(0,0,0,.1)`.
- **Containers**: lists and tables sit in one surface container per section. No grid of identical cards. Stats live in sentences, list rows or a single summary row.

### 5.5 Iconography and imagery

- **Phosphor Icons** (`@phosphor-icons/react` 2.1) at the Regular weight, with the Fill weight for the active tab. Its rounded terminals match the humanist type better than Lucide's geometric strokes, and the fill variant gives tabs a clear active state without a colored pill. Icons appear only where they speed recognition: tabs, row actions, inputs. They don't decorate stat values.
- **Company logos**: keep logo.dev, set in a 10-radius `surface-2` tile. Fall back to a one-letter monogram in Radio Canada 600.
- **No** gradient logo tile, no gradient avatars, no blobs, no grid patterns, no noise. The wordmark is "Portfolio Watcher" set in Literata 500. A small mark (an ink-blue nib-like tick or an open-book glyph) is explored in Phase 1 for the favicon and PWA icon.

### 5.6 Voice and copy

- Sentence case everywhere, plain verbs, no exclamation marks, no "Oops".
- **The summary sentence** comes from deterministic rules, not AI. Each rule has a template and a threshold. Examples:
  - Day move with a dominant contributor: "Up $412.18 today. Hammond Power did most of the work."
  - Flat day: "A quiet day. Your portfolio moved less than 0.1%."
  - Market closed: "Markets are closed. You finished Friday up 0.8%."
  - Nothing yet: "Add your first holding to see how it's doing."
  - Stale prices: "Prices are from 4:00 PM ET. We'll refresh when the market opens."
- An action keeps its name through the whole flow: the "Add buy" button produces a toast that says "Added buy of 10 SHOP" with Undo.
- Errors say what happened and what to do: "Couldn't reach the price service. Showing prices from 3:58 PM. Try again."
- Empty states invite an action, never "Nothing here."

### 5.7 Signature move: the ledger line

The top of Home, and of every stock page, is one composed unit:

```
Up $412.18 today. Hammond Power did           <- type-sentence, ink-2
most of the work.
$22,455.73  CAD                               <- type-balance (cents ink-3), code in sans
+$3,368.79 (17.65%) since you started         <- type-ui, gain/loss color on the figure only
[ chart: ink-blue line, faint accent fill, no axes, no grid ]
 1D  1W  1M  6M  YTD  All                     <- segmented control
```

- **Scrub**: touch-and-drag (or hover on desktop) on the chart moves a hairline and dot 1:1 with the finger. While scrubbing:
  - the balance becomes the value at that point
  - the sentence becomes the date ("Tuesday, Oct 28")
  - the delta becomes the change since the period start

  On release the three spring back to now. The balance is a NumberFlow, so digits roll instead of the whole number swapping.
- **Changing the period** cross-fades the line (180 ms) and rolls the delta. The chart never turns red; the period's direction lives in the delta figure only.
- **Transaction markers**: small dots on the line where you bought or sold. Tapping one shows "Bought 10 SHOP at $145.12".
- The stock detail page uses the same unit, keyed to the stock's price. The ticker and logo arrive from the list through a shared-element View Transition (section 6).

This is the one place the product is allowed to be memorable. Everything around it stays standard and quiet.

## 6. Motion system

Built from Emil Kowalski's animate and gestures skills, the Apple fluid-interface principles, and the Vercel View Transitions skill. Rule zero: work out whether something should animate at all before deciding how.

### 6.1 Tokens

```css
--ease-out:    cubic-bezier(0.23, 1, 0.32, 1);    /* enter/exit, default */
--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);   /* on-screen movement */
--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);    /* edge sheets (Vaul) */
--dur-press: 120ms;  --dur-micro: 160ms;  --dur-pop: 180ms;
--dur-menu: 200ms;   --dur-route: 260ms;  --dur-sheet: 500ms; /* edge sheet only */
```

Motion springs: `{ type: "spring", bounce: 0, duration: 0.4 }` by default. `bounce: 0.15` with the release velocity only after a gesture (drag or fling). There is no `ease-in` anywhere, no `transition: all`, no `scale(0)`, and nothing animates width, height, top or left (accordion height is the single exception).

### 6.2 Tools, cheapest first

1. CSS transitions for press, hover, color and toggles.
2. CSS `@starting-style` for simple mount fades.
3. React `<ViewTransition>` (bundled with Next 16) for route changes, the shared element from list row to stock page, list reorders, and Suspense reveals.
4. `motion` 14 (motion.dev) for springs, layout animations, exit animations and gesture-driven values: chart scrub, swipe rows.
5. Libraries for components that are hard to get right:
   - Vaul for bottom sheets
   - Sonner for toasts, including swipe-to-dismiss and undo
   - NumberFlow for digit transitions
   - Base UI for accessible dialogs, menus, popovers and selects
   - cmdk for search and the command palette

### 6.3 Catalogue of motion moments

| Moment | Frequency | Purpose | Tool and recipe |
|---|---|---|---|
| Button / row press | tens/day | feedback | CSS `scale(0.97)` on `:active`, 120 ms ease-out; respond on pointer-down |
| Tab switch (bottom bar) | tens/day | none needed | **no animation**; icon swaps Regular → Fill instantly |
| Route push: list row → stock page | occasional | spatial ("going deeper") | ViewTransition `share` on logo + ticker; page body `nav-forward` slide 24 px + fade, 260 ms ease-out; back reverses |
| Lateral route (tab to tab) | tens/day | none | `default="none"`; instant |
| Bottom sheet open/close | occasional | spatial | Vaul edge sheet, 500 ms `--ease-drawer`; overlay opacity tied to drag progress; velocity-aware dismiss |
| Desktop dialog | occasional | state | Base UI Dialog, fade + `scale(0.97→1)`, 200 ms ease-out; exits faster (150 ms) |
| Menu / popover / select | tens/day | state | 180 ms ease-out, `transform-origin` at the trigger, `scale(0.96→1)` + fade |
| ⌘K palette | many/day | none | **no animation** (Raycast rule) |
| Balance and price updates | on change | state | NumberFlow digit roll (~600 ms, its own easing); never on first paint |
| Chart scrub | constant while dragging | direct manipulation | motion value bound 1:1 to the pointer, no easing; release springs the readout back |
| Chart period change | occasional | prevent a jarring jump | cross-fade old/new path 180 ms; the delta rolls with NumberFlow |
| Toast with undo | occasional | feedback | Sonner; enters from the bottom on mobile, swipe down to dismiss; transitions, not keyframes |
| Swipe row actions (watchlist, activity) | occasional | spatial | motion drag `x`, `touch-action: pan-y`, rubber-band at the edge, snap open/closed with a velocity-seeded spring |
| List reorder (sort change) | occasional | list identity | ViewTransition per-item key, or motion `layout`, 220 ms |
| Skeleton → content | each load | data arrived | content fades in over 150 ms; skeletons are static tone (no shimmer sweep) with an opacity breathe only after 1 s |
| Large title collapse on scroll | constant | spatial | CSS scroll-driven animation (`animation-timeline: scroll()`): the Literata page title shrinks into a compact header; static fallback |
| Landing page | once per visit | explanation | one orchestrated reveal of the live demo in the hero; nothing loops |

### 6.4 Reduced motion and input gating

- With `prefers-reduced-motion: reduce`, transforms are removed and opacity changes are kept at the same timing. Sheets fade instead of sliding. NumberFlow swaps without spinning. View Transitions become cross-fades. Scrub tracking stays, because it is direct manipulation.
- Hover effects only under `@media (hover: hover) and (pointer: fine)`.

### 6.5 Performance rules

- Animate only `transform`, `opacity` and `clip-path`.
- Never drive a child's transform through a CSS variable on its parent.
- No React state per pointermove; use motion values or direct style writes.
- Sparklines are static SVG paths, with no chart library per row.
- Verify on real devices over LAN (iOS Safari and Android Chrome), at 120 Hz where available. Use the `review-animations` and `animation-performance` skills as the gate for each phase.

## 7. Information architecture and screens

### 7.1 Routes

```
app/
  (marketing)/page.tsx                 /            landing
  (auth)/login, signup, forgot-password, reset-password
  (app)/layout.tsx                     app shell (tab bar / rail, search, sheets, toaster)
  (app)/dashboard/page.tsx             /dashboard   Home
  (app)/holdings/page.tsx              /holdings
  (app)/stock/[symbol]/page.tsx        /stock/SHOP.TO   NEW stock detail
  (app)/watchlist/page.tsx             /watchlist
  (app)/market/page.tsx                /market
  (app)/activity/page.tsx              /activity    (redirect from /transactions)
  (app)/settings/page.tsx              /settings    (redirect from /profile)
  auth/callback, auth/confirm, api/*   unchanged, plus api/quotes (batch) and api/fx
```

The portfolio scope ("All portfolios" or one portfolio) is global. It lives in the URL (`?p=all` or `?p=<id>`), so views can be shared and bookmarked, and the last choice is persisted through the existing `active_portfolio` storage.

### 7.2 Shell and navigation

**Mobile (< 768 px)**

```
+--------------------------------------+
| All portfolios v          (search) (J) |  <- scope switcher (opens sheet), search sheet, avatar -> Settings
|                                      |
|  [ page content ]                    |
|                                      |
+--------------------------------------+
|  Home  Holdings  Watchlist  Market  Activity |  <- 5 tabs, Phosphor icons + 12.5px labels,
+--------------------------------------+     blurred canvas, safe-area padding
```

- Add (transaction, watchlist symbol, CSV import, new portfolio) is a "+" in the Home and Holdings headers. It opens one "Add" sheet with those four choices. It is not a floating action button.
- Search opens a full-height sheet (cmdk) that searches holdings, the watchlist and the market. A result opens the stock page.

**Tablet (768–1023 px)**: an icon rail (72 px) replaces the tab bar; content gets two columns where useful.

**Desktop (≥ 1024 px)**: the 232 px left rail from the comp holds the wordmark, the scope switcher, the five destinations, and "Search or add ⌘K" at the bottom. The avatar menu sits at the rail foot. Content max width is 1180 px, with a 12-column grid and 24 px gutters.

### 7.3 Home (`/dashboard`)

**Mobile**, top to bottom:
1. The ledger line (5.7).
2. **Today**: the top 3 movers among your holdings, as rows.
3. **Holdings preview**: the top 5 by value plus "See all 12".
4. **How it's spread**: the allocation bar plus a legend list (7.10).
5. **Recent activity**: the last 3 transactions plus "See all".

If you have more than one portfolio and the scope is "All", a compact per-portfolio list follows ("Long term $18,204, TFSA $4,251"). It replaces today's blue gradient "All Portfolios" card.

**Desktop** (see the comp): the ledger line and chart take 8 columns. The right column holds Today movers, near-target watchlist notes and the allocation bar. Below, the full-width holdings table.

The four stat cards (Value / Invested / Return / Today) are removed. Their information lives in the ledger line: value, total return, and today in the sentence. "Total invested" moves to Holdings.

### 7.4 Holdings (`/holdings`)

- **Summary row**: market value, cost basis, unrealized and realized return, today. One surface container, five figures, no icons.
- **Allocation bar** with a legend.
- **Concentration and benchmark**: plain-language facts ("Your largest holding is 35% of the portfolio. Your top three are 55%.") and "Compared with the market". The comparison is a single-axis chart of you vs S&P 500 vs TSX, indexed to 100 at the period start. It replaces the health score dial and the 3-card comparison. The facts keep the feature without grading the user.
- **List**:
  - Mobile rows: logo, ticker, name and exchange, value in base currency, then today's change and total return in a quieter secondary line. The sort control is a segmented button: Value / Today / Return / Name.
  - Desktop table: Holding, Shares, Price (native + code), Value (base), Today, Total return, Weight (inline bar). Sortable headers, sticky header, row hover in `accent-soft`.
- A row opens `/stock/[symbol]` (replaces `HoldingDetailModal`).

### 7.5 Stock detail (`/stock/[symbol]`), new

```
<- Back                                  (star) (...)
[logo] SHOP  Shopify, TSX
The ledger line for the stock: "Down 1.12% today, $1.64 a share."
145.12 CAD
[chart 1D 1W 1M 6M YTD 1Y All, with your buy/sell markers]
-- Your position ------------------------------------
14 shares   Avg cost 88.79   Value $2,031.67   Return +63.40%
First bought Mar 2023   Realized +$212.40
-- On your watchlist ---------------------------------
Target 160.00   [=======|---] 9.3% to go    Alert above 155
-- Key facts ----------------------------------------
52-week range [low ------*----- high]   Market cap 214B   P/E 78.1   Dividend --
-- Transactions (5) ---------------------------------
-- Notes --------------------------------------------
[ Buy ]  [ Sell ]          (sticky bottom bar on mobile)
```

This one page absorbs HoldingDetailModal, StockActionSheet, TargetPriceModal, AlertModal and NotesModal. Their forms become small sheets launched from here.

### 7.6 Watchlist (`/watchlist`)

- Filter chips by category (existing `category` field), plus a sort menu.
- **Mobile rows**: ticker and name, a static SVG sparkline (1D with a previous-close dashed baseline), price, and change. A thin target-progress bar appears under the row only when a target is set. Swipe left reveals Target, Alert and Remove; Remove shows a toast with Undo. Tap opens the stock page.
- **Desktop**: a table with the same columns, plus a row overflow menu and visible-on-focus actions.
- **Compare**: a selection mode (pick 2–4) opens a sheet with one indexed chart (single axis, 100 = start).
- The six stat cards at the top are replaced by one sentence: "6 names. Two are within 3% of your target. Biggest move today: HD +0.98%."

### 7.7 Market (`/market`)

- Market status line: "TSX and NYSE are open. Closes in 2 h 14 m."
- **Indices**: a region segmented control (Americas / Europe / Asia-Pacific) over a list of rows with sparklines. This replaces the hidden horizontal swipers.
- **Futures and FX**: the same row pattern, grouped by category.
- **Sector movers**: sector rows showing performance with their top three names inline. A name opens the stock page, which replaces the StockActionSheet.
- Desktop: three columns.

### 7.8 Activity (`/activity`)

- Search and type chips (All / Buys / Sells / Dividends). Results are grouped by month under sticky month headers.
- **Row**: a type glyph (↓ bought, ↑ sold, ¤ dividend, in neutral ink rather than red/green), ticker, "10 at 145.12", amount in native currency, and date.
- Tap edits the transaction in a sheet. Swipe deletes, with an Undo toast. This replaces DeleteTransactionModal for single deletes; bulk delete keeps a confirm.
- **Desktop**: a table with bulk selection and an export button.
- Long histories are virtualized (Virtuoso) instead of paginated.

### 7.9 Flows

- **Add transaction** (sheet on mobile, dialog on desktop, same component; see the sketch below):
  1. Symbol search with your holdings and recent symbols first.
  2. The form: segmented Buy / Sell / Dividend, quantity, price (prefilled with the close for the chosen date), date, fees, and portfolio. Notes are collapsed.
  3. A live sentence under the form: "Buying 10 SHOP at $145.12 = $1,451.20 CAD."

  Then the primary button "Add buy". Use `inputmode="decimal"`, native date input, and keep focus inside the sheet. Validate inline (sell quantity can't exceed holdings), with errors in sentence form.
- **CSV import**: choose or drop a file, then preview the parsed rows with per-row errors, choose a portfolio, import. Finish with a sentence summary. It is reachable from the Add sheet and Settings → Data. This replaces the 530-line CreatePortfolioModal's import path.
- **Create portfolio**: name plus optional description in a small sheet. Importing transactions into it is the CSV flow above.
- **First run**: an empty Home shows the ledger line slot with "Add your first holding to see how it's doing" and three choices: add a transaction, import a CSV, or explore with a sample portfolio. The sample portfolio is clearly labeled and removable in one tap. This replaces auto-creating a silent "My Portfolio".

```
Add buy -----------------------------------------
 [ Buy | Sell | Dividend ]
 Symbol   SHOP.TO  Shopify          (change)
 Shares   [ 10        ]
 Price    [ 145.12    ] CAD   Close on Nov 24
 Date     [ 2026-11-24 ]
 Fees     [ 0.00      ]
 Portfolio [ Long term v ]
 + Add a note
 Buying 10 SHOP at $145.12 = $1,451.20 CAD.
 [            Add buy             ]
```

### 7.10 Data visualization specs

Built under the dataviz skill's rules:
- **Performance chart**: a single series, so no legend; the title is the ledger line. Line 2 px in `accent`, area fill `accent` 14%→0%. No y-axis, no gridlines. A dashed `line`-colored baseline at the period's starting value. The crosshair and dot hit target covers the full chart height. The scrub readout is the ledger line itself, not a floating tooltip on mobile; desktop also shows a small date label. A screen-reader summary sentence and a "Show as table" control are present.
- **Sparklines**: 1.5 px `ink-2` line (not red/green) plus a previous-close dashed baseline. Direction is carried by the adjacent colored figure.
- **Allocation bar**: one horizontal bar of segments in the categorical order, sized by weight. There is a 2 px surface gap between segments, the 4 px rounded ends sit on the outer corners, and anything past six holdings folds into "Other". The top three are direct-labeled in the bar when there's room; the legend list below shows ticker, weight and value. This replaces the 9-color donut.
- **52-week range and target bars**: a hairline track with a dot for the current price and tick marks for the target or alert.
- **Benchmark comparison**: up to three series indexed to 100, a single axis, direct labels at the line ends, plus a legend.
- **Charting implementation**: a small in-house kit on `d3-shape` + `d3-scale` rendering plain SVG (PerformanceChart, Sparkline, AllocationBar, RangeBar, IndexedLines). This gives full control of touch scrubbing, motion values and theming, and lets Recharts be removed from the bundle.

### 7.11 Landing page (`/`), Persuade mode

- **Hero**: the wordmark and one honest headline in Literata ("Your portfolio, kept in order." is a placeholder to iterate), a one-sentence explanation, "Create a free account" and "Sign in". Next to or under it sits a **live** ledger line using a clearly labeled sample portfolio. Visitors can scrub the chart and switch periods: the product proves itself instead of claiming numbers.
- **Then, three to four real capabilities**, each shown with real UI:
  - multiple portfolios and currencies in one number
  - import from a Yahoo Finance CSV
  - a watchlist with targets and alerts
  - installable on your phone
- **Remove** the 50,000 users, $2.5B, 99.9% uptime and 150 countries claims, the testimonials, and the pricing section. If it's free, say "Free" in one line.
- The landing page may use bolder color (impeccable's "Committed" strategy): the hero can sit on a full ink-blue field with paper-colored type. The app itself stays Restrained.
- Motion: one orchestrated reveal of the demo on load. Respect reduced motion.

### 7.12 Settings (`/settings`)

Sections:
- Profile: name, email.
- Preferences:
  - base currency: CAD/USD, defaulting to CAD for `en-CA` and to USD otherwise
  - theme: System/Light/Dark
  - default chart period
- Portfolios: rename, describe, delete with a typed confirm, set the default.
- Data: import CSV, export transactions/holdings CSV.
- Security: change password.
- Sign out.

Mobile is a grouped list with sheets. Desktop is a two-column page.

### 7.13 States

- **Loading**: skeletons that match the final layout exactly, so nothing shifts when content lands. The balance skeleton is a `surface-2` block at the `type-balance` cap height.
- **Refreshing**: never replaces content. A quiet "Updated 1 min ago" in `ink-3` under the ledger line; tap to refresh.
- **Stale or closed market**: the sentence says so (5.6). Prices carry an as-of time.
- **Partial failure**: a holding without a price shows the last known price with a clock glyph and "as of 3:58 PM"; totals footnote it.
- **Offline**: a single banner, and cached data stays visible.
- **Errors**: inline next to the thing that failed, in sentence form, with a retry.

## 8. Currency model

- Add `currency` to `Stock` and `Holding`, from Yahoo chart `meta.currency`. `.TO`, `.V` and `.NE` resolve to CAD; US listings to USD.
- **Transactions are recorded in the listing's own currency** (owner-confirmed). The `transactions` table needs no currency column, and existing rows need no backfill. A transaction's currency is the currency of its symbol.
- Add `base_currency` to `profiles` (migration). It defaults by locale and can be changed in Settings. CAD and USD are offered at launch.
- **The FX and format layer is generic**: any listing currency converts to the base through Yahoo `XXXYYY=X` pairs. A GBP or EUR listing found in search is therefore valued correctly, not blocked.
- FX: a new `/api/fx?pair=USDCAD` route (any pair accepted) for the current rate, plus daily history for charts and trade-date lookups. It is cached like quotes. Trade-date rates come from the cached daily FX history query and are not stored per transaction.
- **Dividends count toward return** (owner-confirmed). Total return = unrealized gain + realized gain + dividends received, each converted to base currency at its own date's rate. Holdings and the stock page show the dividend portion as its own line, so price return stays visible.
- **Valuation**: current value converts at the current rate. **Cost basis converts at the trade date's rate** (historical FX), so returns separate stock performance from currency movement correctly. If historical FX is unavailable, fall back to the current rate and flag it in the UI ("Cost converted at today's rate").
- **Display**: rows show native price plus code; values and totals are in base currency, with the code shown once on the hero; FX disclosure sits under the hero ("US holdings converted at 1.3712").
- **History**: `historicalPortfolio` converts each day's USD holdings value at that day's FX before summing.
- Formatting is centralized in `lib/format.ts`, with `formatMoney(amount, currency, opts)` and `formatDelta`, built on `Intl.NumberFormat` and the user's locale. It is fully unit-tested, because nothing here can be eyeballed.

## 9. Architecture

### 9.1 Stack after Phase 0

next 16.4, react 19.3, typescript 5.x, tailwindcss 4.3 (CSS-first `@theme`), plus these libraries:

| Library | Job |
|---|---|
| @tanstack/react-query 5.108 | data cache, background refresh, optimistic updates |
| @base-ui/react 1.9 | accessible dialogs, menus, popovers, selects |
| motion 14.14 | springs, layout and exit animations, gestures |
| vaul 1.1 | bottom sheets |
| sonner 2.0 | toasts with swipe and undo |
| @number-flow/react 0.6 | digit transitions |
| cmdk 1.1 | search and command palette |
| next-themes 0.4 | theme switching without a flash |
| @phosphor-icons/react 2.1 | icons |
| d3-shape, d3-scale | chart kit geometry |
| class-variance-authority, clsx, tailwind-merge | component variants and class merging |
| react-virtuoso | virtualized long lists |

**Removed**: next-auth, @auth/core, @auth/supabase-adapter, bcryptjs, recharts, lucide-react, the Inter font.

Versions are as of 2026-11-25 (`npm view`); pin exact versions in Phase 0.

### 9.2 Structure

```
app/(marketing) (auth) (app) api/
components/ui/        primitives: Button, IconButton, Input, MoneyInput, Select, Segmented, Tabs,
                      Sheet (Vaul) + Dialog (Base UI) behind one ResponsiveSheet, Menu, Popover,
                      Tooltip, Toaster, Skeleton, EmptyState, Banner, ListRow, DataTable
components/finance/   Money, Delta, Ticker, CompanyLogo, LedgerLine, SummarySentence
components/charts/    PerformanceChart, Sparkline, AllocationBar, RangeBar, IndexedLines
features/<area>/      home, holdings, stock, watchlist, market, activity, settings, add-transaction,
                      import-csv: screen components + hooks, each file small and single-purpose
lib/                  format.ts, currency.ts, calc/* (existing engine), query/* (keys, hooks), supabase/*
styles/tokens.css     @theme tokens for both themes
```

The 880–1,366-line page files get split so each page file only composes feature components.

### 9.3 Theming

- Tokens are defined once in `styles/tokens.css` under `@theme`, with dark values under `[data-theme="dark"]` (next-themes `attribute="data-theme"`, `defaultTheme="system"`).
- Components use semantic utilities (`bg-surface`, `text-ink-2`, `text-gain`), so the 1,340 `dark:` variants disappear. A `dark:` variant in a component becomes a code-review smell.
- Fonts: `next/font/google` for `Literata({ axes: ['opsz'] })` and `Radio_Canada({ axes: ['wdth'] })`, exposed as `--font-serif` / `--font-sans`, with `display: 'swap'` and metric-adjusted fallbacks.

### 9.4 Data layer

Query keys and freshness:
- `['portfolios']`
- `['transactions', portfolioId]`
- `['quotes', symbols]`, batched through `/api/quotes?symbols=…`, which fans out server-side with a concurrency limit and `s-maxage=30`
- `['history', symbol, range]`
- `['fx', pair, range]`

Quotes go stale after 30 s while a market is open and 5 min when closed. They refetch on focus, and on a 60 s interval while visible during market hours.

Derived data (holdings, portfolio history, allocation, the summary sentence) comes from pure, memoized selectors over cached queries. If history reconstruction for "All" exceeds about 16 ms, it moves to a Web Worker.

Mutations:
- Add and edit are optimistic, with rollback on error.
- Delete is optimistic: the row is removed and a 5 s Undo toast either restores it or lets the delete stand. This keeps today's behavior and drops the custom toast.

Remove the manual `focus`/`visibilitychange` reloaders and the skeleton-on-refresh behavior.

Server Components render the shell and static content. Data screens are client components prefetched through Query, with server prefetch via Supabase SSR where it cuts first paint.

### 9.5 PWA and mobile platform

- `app/manifest.ts` with name, icons, `display: standalone` and theme colors; apple-touch-icon; `viewport-fit=cover` with `env(safe-area-inset-*)` padding.
- Use `100dvh` layouts, `overscroll-behavior` on sheets, and `touch-action` on gesture surfaces. Tap targets are at least 44×44 px, enlarged with invisible hitboxes where the visual is smaller.
- No custom pull-to-refresh in v1: data auto-refreshes and "Updated 1 min ago" is tappable. Revisit if real-device testing says otherwise.

### 9.6 Accessibility

Target WCAG 2.2 AA:
- verified contrast (5.3)
- visible focus ring on every control (2 px accent plus offset)
- full keyboard paths, including the ⌘K palette and table sorting
- Base UI semantics for dialogs and menus
- charts expose a summary sentence and a table view
- color never stands alone
- text scales with browser zoom up to 200% without loss
- reduced motion honored (6.4)

### 9.7 Performance budgets

Mobile, p75:
- LCP ≤ 2.0 s on 4G
- INP ≤ 200 ms
- CLS ≤ 0.05
- first-load JS ≤ 160 KB gzip per app route

Two variable font files, latin subset, preloaded. A 60 fps scrub and sheet drag on an iPhone 12-class and a Pixel 6a-class device.

### 9.8 Testing and verification

- Vitest unit tests for `format`, `currency`, the calc engine and the sentence rules, written test-first.
- Playwright end-to-end tests for these flows:
  - sign in
  - add a buy
  - delete with undo
  - import CSV
  - switch portfolio
  - open a stock from holdings
  - change base currency
- Visual snapshots at 390×844, 768×1024 and 1280×800, in both themes.
- axe-core in end-to-end tests.
- Lighthouse CI with the budgets above.
- A real-device checklist per phase.

## 10. Roadmap

Each phase gets its own implementation plan (superpowers `writing-plans`) and ends with verification before the next one starts.

| Phase | Delivers | Exit criteria |
|---|---|---|
| **0. Foundations** | Upgrade to Next 16.4 / React 19.3 / Tailwind 4.3 (official upgrade codemods); remove dead deps; Vitest + Playwright; route groups and an empty app shell; next-themes (fixes the flash); fonts; `tokens.css` | Builds clean; every existing page renders and works (old look acceptable); end-to-end smoke tests pass |
| **1. Design system** | Tokens for both themes; type roles; primitives; ResponsiveSheet; Toaster; Money/Delta/NumberFlow; Skeleton; icons; wordmark and app icon; a dev-only `/dev/system` page showing every component in both themes and states | Gate: the impeccable `critique` + `audit` and the Emil `review-animations` reviews pass; contrast re-verified in the browser |
| **2. Data and currency** | TanStack Query layer; batched quotes; FX route; currency model; dividends in return; `format.ts`; profile `base_currency` migration; reloader hacks removed; in-app alert evaluation | Unit tests green; a USD-only portfolio with no dividends matches the old app's numbers to the cent; fixtures with dividends and with mixed CAD/USD match hand-computed totals |
| **3. Home, stock page, chart kit** | LedgerLine + SummarySentence + PerformanceChart with scrub and markers; Sparkline; AllocationBar; `/stock/[symbol]`; shared-element View Transition | 60 fps scrub on real devices; motion review passes; Home answers "how am I doing" above the fold at 390×844. If direction A doesn't hold up on device here, fall back to B before going further |
| **4. Holdings and watchlist** | Both screens per 7.4 and 7.6; swipe actions; compare; target and alert sheets | Feature parity checklist against the old pages; end-to-end tests |
| **5. Activity and flows** | Activity list/table, Add/Edit transaction, delete + undo, CSV import, create portfolio, first-run with sample portfolio | Logging a trade under 20 s on a phone; import of a real Yahoo CSV works end to end |
| **6. Market, settings, auth** | Market per 7.7; Settings per 7.12; auth pages restyled | Parity and visual snapshots |
| **7. Landing page** | Honest landing with live demo | No unverifiable claims; first-viewport test (what it is, why, what to do) |
| **8. Hardening and polish** | impeccable `harden` + `polish`; Vercel web-design-guidelines review; a11y pass; perf budgets; cross-device QA; DESIGN.md written from the built system; README screenshots refreshed | All budgets met; zero axe violations; review findings resolved |

**Delivery**: all phases land on a long-lived `redesign` branch, with Vercel preview deploys for real-device testing, and merge to `main` once Phase 8 passes. Nothing needs to stay backward-compatible with the old pages in the meantime. The one exception is that Supabase migrations must not break the live app on `main`: they are additive only, such as the new `profiles.base_currency` column with a default.

Order rationale: tokens and data come before screens, so screens are built once. Home and the stock page come first among screens because the signature move lives there and is the riskiest piece to get right.

## 11. Skills to use during the build

These were found, reviewed and partly read during this design. Installing them into the project was blocked by the session's permission rules, so the owner installs them (appendix C).

- **impeccable** (pbakaus): `shape` before each screen; `critique` and `audit` as phase gates; `typeset`, `layout`, `adapt`, `clarify`, `onboard`, `harden`, `polish` per phase.
- **Emil Kowalski's skills**: `animate`, `gestures`, `review-animations`, `animation-performance`, `find-animation-opportunities`, `pick-ui-library`, `ask-sonner`, `apple-design`, `emil-design-eng`.
- **Vercel**: `react-view-transitions`, `react-best-practices`, `web-design-guidelines`.
- **Already available**: `frontend-design`, `dataviz` (run its palette validator whenever a chart color changes), and superpowers `writing-plans`, `test-driven-development`, `subagent-driven-development`, `verification-before-completion`, `requesting-code-review`.

## 12. Decisions made in this design

These are calls made by the designer, not the owner. Check them while reading.

1. Direction A, "Kept ledger": Literata + Radio Canada, lichen/spruce neutrals, ink-blue accent.
2. The chart line is always ink blue; direction is shown only in figures.
3. The four Home stat cards, the six Watchlist stat cards, and the allocation donut are removed in favor of the ledger line, sentences, and an allocation bar.
4. The portfolio health score becomes plain-language concentration facts; the benchmark comparison becomes one indexed chart.
5. Phosphor replaces Lucide; an in-house d3-based SVG chart kit replaces Recharts.
6. A new `/stock/[symbol]` page absorbs five modals. `/transactions` becomes `/activity` and `/profile` becomes `/settings`, with redirects; `/dashboard` keeps its URL but is labeled Home.
7. Cost basis converts at trade-date FX, falling back to the current rate with a visible note. The base currency defaults to CAD for `en-CA`.
8. The landing page loses all invented numbers, the testimonials and pricing, and gains a live sample-data demo.
9. The product name is "Portfolio Watcher" everywhere.
10. No custom pull-to-refresh, haptics or keyboard-shortcut animations in v1.
11. **Landing demo and sample portfolio use a static synthetic fixture**: labeled data shipped with the app, with no live Yahoo calls for anonymous visitors and no database rows. This keeps `/api/*` behind auth. The first-run "explore with a sample portfolio" is a client-side, read-only demo mode that is left with one tap, so there is no `is_sample` schema change.
12. **Alerts get evaluated in the app.** Alerts are saved today but nothing ever checks them. After each quote refresh, active alerts are checked; a met alert is marked triggered, shown on the watchlist row and stock page, and announced once with a toast. There are no push notifications (that would be a new capability). The landing page says "alerts you see in the app", never "notifications".
13. **Notes on the stock page** show what exists today, with no schema change: the watchlist note (editable) when the stock is watched, plus that symbol's transaction notes. For a held but unwatched stock, the notes section shows only the transaction notes.
14. **Key facts show only what Yahoo's chart data returns**: 52-week range, day range, volume and exchange. Market cap, P/E and dividend yield appear only when present, and the section hides empty fields instead of showing "—". Adding the `quoteSummary` endpoint is out of scope.

## 13. Left to the builder

- Exact tuning of `warning`, `accent-soft` and shadow tokens, and of spacing inside components, within the rules above.
- The landing headline and supporting copy (placeholders here).
- The wordmark's companion glyph.
- The exact sentence-rule thresholds (e.g. what counts as "a quiet day"), as long as they are documented and tested.
- Whether a given chart transition uses ViewTransition or motion `layout`, as long as section 6 holds.

## 14. Risks

- **Serif numerals in finance are unusual.** Mitigated: they are used only on hero figures, which are tabular and lining; all operated numbers are in the sans. The phase 3 device review is the checkpoint, with direction B as the fallback.
- **The Tailwind 4 migration across 14k lines.** Mitigated: Phase 0 migrates mechanically before any redesign, with smoke tests. Most old classes are deleted anyway as screens are rebuilt.
- **Yahoo endpoints can change or rate-limit.** Mitigated by server-side batching, caching, and as-of states that degrade gracefully.
- **Historical FX coverage** for old trades. Mitigated by the visible fallback note.
- **Literata's variable file size** with `opsz` is larger than a static weight. Mitigated with the latin subset, preload, metric fallbacks and `swap`; measured against the 9.7 budget in Phase 1.

---

## Appendix A: font evaluation

Inspected with fontTools from Google Fonts sources (google/fonts, 2026-11-25). "TAB" means the default digits are already equal-width.

| Font | Default digits | Axes | Figure features | Verdict |
|---|---|---|---|---|
| **Radio Canada** | TAB | wght 300–700, wdth 75–100 | tnum, pnum, case, frac, sups | **chosen sans**: humanist, tabular by default, width axis for mobile |
| **Literata** | prop | opsz 7–72, wght 200–900 | tnum, pnum, lnum, onum, zero, case, frac | **chosen serif**: optical sizes, full figure set |
| Atkinson Hyperlegible Next | prop | wght 200–800 | tnum, pnum | rejected: slashed tabular zero reads technical |
| Onest, Golos Text, Figtree, Public Sans, Red Hat Text | prop | wght | tnum (+ lnum/onum for some) | good grotesques, less humanist |
| Merriweather Sans | prop | wght 300–800 | tnum, lnum, onum, zero | humanist but heavy at UI sizes |
| Geologica | prop | wght, SHRP, CRSV, slnt | tnum, pnum | interesting softness axis; wide |
| Source Sans 3 | TAB | wght 200–900 | pnum, onum (no tnum toggle needed) | solid but bland |
| Schibsted Grotesk | prop | wght | tnum, zero | rejected: tabular mode spaces punctuation |
| Commissioner | prop | wght, FLAR, VOLM, slnt | **no tnum** | rejected for data |
| Hedvig Letters Sans | — | static, 400 only | — | rejected: single weight |
| Source Serif 4, Piazzolla, Petrona, Faustina, Brygada 1918, Gelasio | various | opsz on some | full sets | strong runners-up for the serif; Petrona is the softest alternative |

## Appendix B: research notes and sources

- Anthropic's brand type: Styrene (Commercial Type) for headlines and Tiempos (Klim) for body, as documented in a 2024 foundry write-up. The newer "Anthropic Sans/Serif" naming is reported by unofficial sources only. The product does not copy these; it borrows the serif-voice / sans-UI split. [type.today: Styrene in use, Anthropic](https://type.today/en/journal/anthropic)
- Calm-finance benchmark: Copilot Money describes its interface as "deliberately calm" and was an Apple Design Award finalist (2024); used as the craft bar, not as a look to copy. [Webby 2025 listing](https://winners.webbyawards.com/2025/apps-software/app-features/best-practices/337284/copilot-money), [9to5Mac](https://9to5mac.com/2025/06/26/copilot-money-is-the-budgeting-app-youve-been-looking-for/)
- Wealthsimple pairs Caslon and Futura "to convey the security of your money" while treating type as "fun and approachable", a precedent for a serif voice in finance. [Wealthsimple magazine: website redesign](https://wealthsimple.com/en-ca/magazine/website-redesign)
- Design skills reviewed: [pbakaus/impeccable](https://github.com/pbakaus/impeccable), [emilkowalski/skills](https://github.com/emilkowalski/skills), [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills); overview of the ecosystem: [Snyk: top Claude skills for UI/UX engineers](https://snyk.io/articles/top-claude-skills-ui-ux-engineers/).
- Library versions verified with `npm view` on 2026-11-25.

## Appendix C: installing the design skills

Run from the project root. These copy reviewed, markdown-first skills into `.claude/skills/`. impeccable's launcher downloads a checksummed binary from its GitHub releases on first use.

```sh
tmp=$(mktemp -d)
git clone --depth 1 https://github.com/pbakaus/impeccable "$tmp/impeccable"
git clone --depth 1 https://github.com/emilkowalski/skills "$tmp/emil"
git clone --depth 1 https://github.com/vercel-labs/agent-skills "$tmp/vercel"
mkdir -p .claude/skills
cp -R "$tmp/impeccable/.claude/skills/impeccable" .claude/skills/
for s in emil-design-eng animate choreograph gestures animation-performance review-animations \
         find-animation-opportunities pick-ui-library apple-design ask-sonner; do
  cp -R "$tmp/emil/skills/$s" .claude/skills/
done
for s in web-design-guidelines react-best-practices react-view-transitions; do
  cp -R "$tmp/vercel/skills/$s" .claude/skills/
done
```
