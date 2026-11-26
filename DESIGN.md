# Portfolio Watcher design system

"Kept ledger": the calm of a well-kept notebook. Humanist and soft, and calm about losses. Numbers are the hero and chrome recedes. Tokens live in `styles/tokens.css`; this document describes the system as built.

## Principles

1. **Sentence first.** Every primary screen opens with one plain line generated from real data (`lib/summary.ts`, `features/watchlist/logic.ts`, `features/market/status.ts`), set in the serif.
2. **Calm about loss.** Charts are always ink blue. Direction lives only in the signed, coloured figure.
3. **One memorable move: the ledger line** (`components/finance/ledger-line.tsx`). Scrubbing the chart rewrites the sentence, the balance and the change for that moment; letting go returns them to now.
4. **Thumb first.** Every action is reachable by touch, and hover only adds. Swipe actions are also reachable by keyboard.
5. **Honest data.** Currencies are shown where ambiguous, missing prices and fallback FX rates are called out, and nothing is invented.

## Type

| Role (utility) | Face | Size / line (mobile → ≥1024px) | Weight |
|---|---|---|---|
| `type-hero` | Literata, opsz 72, tabular lining | 48/52 → 64/68 | 420 |
| `type-title` | Literata, opsz 32 | 28/34 → 32/38 | 480 |
| `type-section` | Literata, opsz 24 | 20/26 → 22/28 | 500 |
| `type-sentence` | Literata, opsz 18 | 17/24 → 19/28 | 400 |
| `type-body` | Radio Canada | 16/24 | 400 |
| `type-ui` / `type-ui-strong` | Radio Canada | 15/20 | 500 / 600 |
| `type-meta` | Radio Canada | 13.5/18 | 400 |
| `type-label` | Radio Canada | 12.5/16 | 500 |

- Text is never smaller than 12px.
- Sentence case everywhere; uppercase only for ISO codes and tickers.
- Minus is U+2212, and deltas are always signed.
- Percentages have 2 decimals below 100% and 1 at or above.
- Cents in the hero are dimmed (`ink-3`).

## Colour

OKLCH tokens, with light values in `@theme static` and dark values under `[data-theme='dark']`.

| Token | Light | Dark | Job |
|---|---|---|---|
| `canvas` | #f4f7f2 | #111815 | page |
| `surface` | #fcfdfb | #19211d | lists, tables, sheets |
| `surface-2` | #ecefe9 | #222a26 | inputs, chips, selected |
| `line` | #dde1dc | #2b322f | hairlines |
| `ink` / `ink-2` / `ink-3` | #19251f / #4d5853 / #636b67 | #e8ece7 / #afb6b0 / #8d948e | text |
| `accent` | #34589d | #8eb1f1 | chart line, primary action, focus, selection |
| `gain` / `loss` | #267543 / #af3c40 | #72cf8e / #f28885 | figures only |
| `field` / `on-field` | ink blue / paper | | landing hero only |

- **Contrast:** every text pair is at least 4.5:1, checked in code and by axe in both themes.
- **Data palette:** `cat-1…6` in fixed order, validated for colour-vision deficiency. A seventh series and beyond folds into "Other".

## Shape and depth

- **Spacing:** 4px base.
- **Radii by hierarchy:**
  - sheets 24
  - list groups and tables 18
  - controls 12
  - logos 10
  - chips are pills
- **Separation:** tone (canvas → surface) plus 1px hairlines.
- **Shadow:** a single tinted `--shadow-float`, used only on floating layers (menus, dialogs, toasts).

## Motion

| Moment | Treatment |
|---|---|
| Press | `scale(.97)`, 120ms, ease-out (`pressable`) |
| Tabs, segmented controls, ⌘K | instant (used many times a day) |
| List → detail, back | View Transition slide 24px + fade, 260ms; logo shared-element morph |
| Sheets (phone) | Vaul edge sheet, drag-to-dismiss with velocity |
| Dialogs (desktop) | fade + scale .97→1, 200ms in / 150ms out |
| Menus, selects | 180ms from the trigger (`--transform-origin`) |
| Balance changes | NumberFlow digit roll, 550ms, never on first paint |
| Chart scrub | 1:1 with the pointer via direct DOM writes; no easing |
| Swipe rows | Motion drag, rubber-band 0.2, spring settle seeded with release velocity |
| Landing | one reveal, 12px rise with a 60ms stagger |

- **Easing:** `--ease-out: cubic-bezier(0.23,1,0.32,1)`, `--ease-in-out: cubic-bezier(0.77,0,0.175,1)`, `--ease-drawer: cubic-bezier(0.32,0.72,0,1)`.
- **Never:** `ease-in`, `transition: all`, `scale(0)`, or animating layout properties.
- **Reduced motion:** transforms are removed and fades kept.

## Components

- **`components/ui`:**
  - `Button`, `IconButton`
  - `Field`, `Input`, `MoneyInput`
  - `Segmented`, `Select` (Base UI on desktop, native on phones)
  - `Menu`, `ResponsiveSheet` (Vaul sheet on phones, Base UI dialog on desktop)
  - `ListGroup`, `ListRow`, `SwipeRow`, `Chip`, `Tag`
  - `Skeleton`, `EmptyState`, `Banner`, `toast`
- **`components/finance`:** `Money`, `SplitMoney`, `HeroAmount`, `Delta`, `Ticker`, `CompanyLogo`, `HoldingRow`, `TransactionRow`, `LedgerLine`, `UpdatedButton`, `SymbolSearch`.
- **`components/charts`:** `PerformanceChart`, `Sparkline`, `AllocationBar`, `RangeBar`, `IndexedLines`.

## Rules for new UI

- Use tokens only. No palette classes (`gray-*`, `emerald-*`) and no `dark:` variants.
- Every interactive component has hover (gated to fine pointers), focus-visible, active, disabled, loading and error states.
- Skeletons match the final layout. Refreshing never replaces content.
- Errors are sentences that say what to do next.
- Destructive actions are undoable or need confirmation.
- Overlays load lazily on first use.
