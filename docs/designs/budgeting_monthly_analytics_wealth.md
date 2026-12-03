# Recapt Budgeting, Monthly Analytics & Wealth Tracking

* **Author:** RafiAthallahN
* **Date:** 2026-12-01

## Overview

This refactor upgrades Recapt's Tauri SQLite data layer and responsive Vue 3 interface to close the gap between the current expense logger and a monthly personal budget dashboard. It adds normalized categories, historically accurate per-month category budgets, `YYYY-MM` period filtering with multi-month and per-category trend charts, cumulative Total Cash vs. Total Asset tracking that handles savings withdrawals cleanly, and fixes existing calculation and state bugs in the dashboard.

The target user is the primary Recapt user tracking personal income, spending, and savings across Android mobile and desktop Tauri builds. Visual theme refactoring and remote cloud sync are intentionally excluded from this phase so the data model and feature workflows settle first.

## Analysis

Seven independent review lenses audited this hypothesis against the live Recapt codebase (`01_initial_schema.sql`, `src-tauri/src/lib.rs`, `useDatabase.ts`, `useTransactions.ts`, `useRecurring.ts`, `useWishlist.ts`, `useSync.ts`, `DashboardView.vue`, `AnalyticsSection.vue`, `QuickAddModal.vue`, and `BottomNav.vue`).

### Core Architectural & UX Contradictions (Inventive Catalyst)

1. **Historical Budget Accuracy vs. Monthly Maintenance Friction**
   * **Contradiction:** Storing a single `monthly_budget` on `categories` rewrites past months whenever a budget changes, while storing a separate row for every `(category, month)` forces users (or background rollover jobs) to re-enter budgets every month.
   * **Resolution Pattern (Effective-Dated Ledger):** Store only change points in `category_budgets (id, category_id, effective_month, amount, created_at, updated_at, is_deleted)` with `UNIQUE(category_id, effective_month) WHERE is_deleted = 0`. Resolve the active budget for month `M` at read time as the latest row with `effective_month <= M` (using `amount = 0` or `NULL` to remove a cap from month `M` onward).
   * **Secondary Trade-offs:** Slightly more complex read query (mitigated by an index on `(category_id, effective_month DESC)`), and the edit UI must clearly state whether a change applies to *"This month and future months"* or *"This month only"*.
   * **Ideal Final Result:** Users edit a budget only when their plan changes; past months stay immutable, future months inherit automatically, and no rollover jobs exist.

2. **Savings Withdrawals vs. Clean Monthly Cash Flow**
   * **Contradiction:** Pulling money out of *Dana Darurat* or *Investment* must reduce `Total Asset` and restore `Total Cash`, yet logging it as `income` inflates monthly earnings and logging it as a negative `saving` breaks positive-amount validation (`QuickAddModal.vue` `min="1"`) and chart math.
   * **Resolution Pattern (Flow-Type Separation):** Add a 4th positive-amount transaction type, `saving_withdrawal`. Keep monthly `income` and `outcome` strictly external, compute `total_cash = income - outcome - saving + saving_withdrawal`, and compute `total_asset = saving - saving_withdrawal`.
   * **Secondary Trade-offs:** Because `01_initial_schema.sql` enforces `CHECK (type IN ('income', 'outcome', 'saving'))`, adding `saving_withdrawal` requires a SQLite table rebuild in Migration `02` (`CREATE` new table, copy rows, `DROP` dependent views and old table, `RENAME`, recreate indexes and views). `QuickAddModal` should group Deposit and Withdraw under Saving to avoid clutter.
   * **Ideal Final Result:** Withdrawing savings conserves total wealth (`Total Cash + Total Asset`), keeps all transaction amounts strictly positive, and keeps monthly income and expense stats accurate.

3. **Strict Category Normalization vs. Fast Mobile Logging**
   * **Contradiction:** Enforcing `category_id` foreign keys prevents `"Makan"` / `"makan "` fragmentation and preserves history on renames, but forcing users to open a separate settings screen to create a category breaks mobile quick-logging.
   * **Resolution Pattern (Intermediary + Just-in-Time Normalization):** Link both `transactions` and `recurring_templates` via nullable `category_id TEXT REFERENCES categories(id)`. Enforce uniqueness with a partial index `UNIQUE(LOWER(TRIM(name)), type) WHERE is_deleted = 0` (avoiding soft-delete locks and cross-type collisions like `"Investasi"` or `"Lainnya"`). In `QuickAddModal`, provide a type-filtered searchable picker with a 1-tap inline **`+ Create "[name]"`** action.
   * **Secondary Trade-offs:** Migration `02` must fold casing/whitespace duplicates, seed deterministic IDs (e.g., derived from `type || ':' || LOWER(TRIM(name))`) so future multi-device sync does not split-brain, and resolve the hardcoded `'Tagihan Rutin'` (`useRecurring.ts:78`) and `'Wishlist'` (`useWishlist.ts:67`) strings against seeded categories. Historical queries must `LEFT JOIN categories` without filtering `c.is_deleted = 0` so archived categories still display in past months.
   * **Ideal Final Result:** Mobile entry stays as fast as free text while SQLite stores clean, rename-safe foreign keys.

4. **Full-Period Accuracy & Multi-Month Trends vs. Mobile Clarity & Performance**
   * **Contradiction:** Multi-line charts with many categories clutter mobile viewports and tempt heavy charting libraries, while client-side slicing (`AnalyticsSection.vue`) creates inaccurate totals.
   * **Resolution Pattern (SQLite Push-Down + Focus-Plus-Context UI):** Push all monthly, budget, and 6-month aggregations into SQLite queries backed by a composite index `transactions(is_deleted, date, type, category_id)` using range predicates (`date >= $start AND date < $nextMonthStart`) instead of `strftime()` in `WHERE` clauses. On mobile, show Top-N categories + `"Lainnya"` against true total monthly expenses, use tap-to-select summary cards (no hover-only tooltips), and use selectable category pills for per-category trends instead of plotting every category line at once.
   * **Secondary Trade-offs:** Requires a reactive refresh trigger on DB writes so period queries reload immediately.
   * **Ideal Final Result:** Every KPI and chart matches the full SQLite ledger with sub-millisecond queries and stays legible on Android screens.

### Critical Existing Codebase Defects & Operational Risks Found

1. **Silent Migration Failure Fallback (`useDatabase.ts:10-18`):** `getDb()` catches *any* error from `Database.load('sqlite:recapt.db')`—including a broken v2 SQL migration—and silently falls back to an empty `localStorage` store. In production Tauri builds, a migration error looks like total data loss. **Mitigation:** Gate `localStorage` fallback strictly on non-Tauri runtime (`!('__TAURI_INTERNALS__' in window)`), surface Tauri DB/migration errors visibly in the UI, and write a Rust-side pre-migration DB backup (`recapt.db.v1.bak`) before applying Migration `02`.
2. **Broken Cross-View Reactivity (`useTransactions.ts:8`):** `useTransactions()` creates a fresh local `ref<Transaction[]>([])` per caller. Submitting `QuickAddModal` in `App.vue` does not refresh `DashboardView` or `TrackView` until remount. **Mitigation:** Introduce a shared module-level state or reactive `dbRevision` counter incremented on every write.
3. **Month-Boundary Timezone Bug (`useTransactions.ts:55`):** Default transaction dates use `new Date().toISOString().substring(0, 10)` (UTC) instead of local `getTodayISO()` (`src/utils/date.ts:5-11`). In UTC+7, transactions logged between 00:00 and 07:00 on the 1st of a month land in the previous `YYYY-MM` period.
4. **Negative Currency Sign Bug (`src/utils/currency.ts:10`):** `formatIDR()` calls `Math.abs(amount)` without prefixing `-`, so negative balances render as positive numbers.
5. **Broken Partial Updates (`useDatabase.ts:92-95`):** `updateTransaction` uses `COALESCE($5, category)`, making it impossible to clear a category back to `NULL` or update an amount to `0`.
6. **Unpersisted Recurring Installments (`useRecurring.ts:84-96`):** `checkAndGenerateRecurringTransactions()` updates `installments_paid` and `active` in memory without writing a SQL `UPDATE`, then immediately overwrites them via `loadTemplates()`.
7. **God-Composable & Unused Views (`useDatabase.ts`):** `useDatabase.ts` (317 lines) duplicates inline SQL and drifting `localStorage` logic while ignoring the existing `weekly_totals`, `net_income`, and `wishlist_leftover` SQLite views. Decompose data access into domain repositories (`categories`, `budgets`, `analytics`, `transactions`) sharing `getDb()`, and query SQL views directly.
8. **UX Clarity & Semantics:**
   * Separate **All-Time Cumulative** cards (`Total Cash`, `Total Asset`) from **Month-Scoped** KPIs (`Income`, `Saving`, `Expenses`, `Monthly Balance`) so switching `YYYY-MM` never confuses users.
   * Differentiate `% usage` polarity: `>100%` is a warning for `outcome` (Spending Cap) but a positive result for `saving` (Saving Target). Represent unset budgets explicitly (`NULL` or *"Tanpa batas"*) rather than `0%`.
   * `BottomNav.vue` already packs 5 items (4 tabs + center FAB); Category & Budget management should live in a drawer/modal launched from the Dashboard rather than adding a 6th bottom-nav tab.

### Scope & Delivery Risk (Zoom-Out Counter-Argument)

The `egm-zoom-out` reviewer flagged that shipping all 5 items in one big-bang PR carries high regression risk across Rust, SQLite migration, composables, and Dashboard views. Even while keeping all 5 items in this feature milestone, breaking implementation into **3 sequential slices** (Slice 1: Migration `02`, repository decomposition, reactive state & `AnalyticsSection` fixes, Cash/Asset cards -> Slice 2: `YYYY-MM` selector, Categories & Effective-Dated Budgets -> Slice 3: 6-Month Cash Flow & Category Trend Charts) keeps each step testable and reversible.

## Goals vs. Non-Goals

* **In-Scope Goals:**
  * Atomic SQLite Migration `02` (with Rust-side v1 backup) adding `categories`, effective-dated `category_budgets`, `category_id` links + lossless backfill for `transactions` and `recurring_templates`, `saving_withdrawal` type, `monthly_totals`, and `wealth_summary` (keeping `net_income` and `wishlist_leftover` consistent).
  * Domain-scoped database repositories and shared reactive invalidation across views (`dbRevision` / singleton state).
  * Fixes for `AnalyticsSection.vue` (render `saving`, query SQLite for full period totals, fix Top-4 denominator with `"Lainnya"` rollup) and prerequisite correctness bugs (Tauri error visibility, local UTC+7 date default, negative `formatIDR` sign, `updateTransaction` null-clearing, recurring installment persistence).
  * Responsive mobile + desktop UI for Cumulative `Total Cash` vs. `Total Asset`, `YYYY-MM` period selector, `Actual vs. Budget` progress bars with overspend/target semantics, inline category creation in `QuickAddModal`, and 6-month cash flow + selectable category trend charts.
* **Out-of-Scope Non-Goals:**
  * Visual theme/style overhaul (deferred until after features land; keep new UI easy to restyle with Tailwind).
  * Remote cloud sync implementation (`useSync.ts` remains local metadata only; new tables simply keep `id`, `created_at`, `updated_at`, `is_deleted` columns).
  * Full `localStorage` parity for complex new analytics queries (Tauri SQLite is the primary runtime; browser fallback is minimal/dev-only).
  * Adding a 6th tab to `BottomNav.vue`.

## Alternatives Weighed

* **Flat `monthly_budget` column on `categories` (Drafted in `recapt_gap_analysis_brainstorming_brief.md`, re-proposed by `egm-zoom-out`):** Rejected because the author requires past months to preserve their historical budget caps when future budgets change.
* **Eager per-month `category_budgets(category_id, month, amount)` rows without carry-forward:** Rejected because it either forces manual budget re-entry every month or requires fragile background rollover jobs on an offline-first mobile app. Effective-dated rows achieve historical fidelity with zero rollover logic.
* **Negative `amount` on `type = 'saving'` for savings withdrawals:** Rejected because existing UI (`QuickAddModal.vue`, `RecurringView.vue`) assumes strictly positive amounts, and signed values complicate monthly saving vs. withdrawal reporting.
* **Keep free-text `transactions.category` without `category_id` FK (Proposed by `egm-zoom-out`):** Rejected as primary model because renaming a category would orphan past transactions and break historical budget tracking. Retaining the legacy `category` text column as read-only during v2 preserves rollback safety without sacrificing FK integrity.
* **Heavy charting libraries (ECharts, Chart.js / `vue-chartjs`):** Rejected by author in favor of zero-dependency responsive Vue SVG to avoid Android WebView bundle overhead, dark-mode Canvas syncing, and friction during the upcoming Tailwind theme refactor.
* **Dedicated 5th navigation tab for Categories & Budgets:** Rejected by author to keep `BottomNav.vue` uncluttered (4 tabs + center FAB); Category & Budget management will launch from a modal/drawer on the Dashboard.
* **Net saving (`saving - saving_withdrawal`) in monthly charts:** Rejected to keep monthly bar charts strictly non-negative and unambiguous; monthly `Saving` displays gross deposits while `saving_withdrawal` is reflected in cumulative `Total Cash`, `Total Asset`, and monthly `Balance`.
* **Single monolithic PR for all 5 feature areas:** Rejected in favor of 3 sequential vertical slices to isolate SQLite migration risk from UI/charting work.

## Key Decisions & Staging for Next Steps

All key ideation decisions are locked for `/egm-draft`:

* **Historical Budget Model:** Effective-dated `category_budgets (category_id, effective_month, amount)` resolved at read time (`MAX(effective_month) <= target_month`), keeping past months immutable with zero monthly rollover jobs.
* **Category Normalization:** Normalized `categories` table with partial unique index `UNIQUE(LOWER(TRIM(name)), type) WHERE is_deleted = 0`, deterministic backfill IDs, nullable `category_id` FK on both `transactions` and `recurring_templates`, read-only retention of legacy `category` text during v2, and inline quick-create inside `QuickAddModal`.
* **Savings Withdrawals & Monthly Display:** Dedicated positive-amount `saving_withdrawal` type via atomic Migration `02` table rebuild (with Rust-side `recapt.db.v1.bak` backup). Monthly KPIs and the 6-month chart show **gross** `saving` deposits; withdrawals adjust cumulative `Total Cash` (`+ saving_withdrawal`), `Total Asset` (`- saving_withdrawal`), and monthly `Balance`.
* **Charting Implementation:** Zero-dependency responsive Vue SVG components (`MonthlyCashFlowChart`, `CategoryTrendChart`) + Tailwind progress bars for `Actual vs. Budget` with tap-to-select mobile summaries.
* **Category & Budget Management Placement:** Modal/drawer launched directly from the Dashboard (preserving the current 4-tab + center FAB `BottomNav.vue`).
* **Delivery Cadence (3 Sequential Slices):**
  1. **Slice 1 — Foundation, Migration & Core Fixes:** Rust v1 DB backup + Migration `02`, domain-scoped repositories + Tauri error surfacing (gating `localStorage` fallback strictly to non-Tauri), shared reactive refresh (`dbRevision`), `AnalyticsSection.vue` + UTC date + `formatIDR` + recurring installment fixes, Cumulative `Total Cash` vs. `Total Asset` cards, and `saving_withdrawal` support.
  2. **Slice 2 — Monthly Scoping, Categories & Historical Budgets:** `YYYY-MM` period selector, Dashboard Category & Effective-Dated Budget modal/drawer, `Actual vs. Budget` progress bars with type-aware polarity (`outcome` cap vs. `saving` target), and inline category creation in `QuickAddModal` / `RecurringView`.
  3. **Slice 3 — Multi-Month & Category Trend Charts:** 6-month grouped Cash Flow SVG chart and selectable per-category monthly trend SVG chart.
