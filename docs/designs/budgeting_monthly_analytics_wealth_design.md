# Recapt Budgeting, Monthly Analytics & Wealth Tracking

*   **Author:** RafiAthallahN
*   **Status:** Proposed
*   **Date:** 2026-12-02

--------------------------------------------------------------------------------

## Overview

Recapt is a local-first personal finance application built with Tauri 2, Vue 3, and SQLite for Android and desktop. Today it functions primarily as a fast transaction logger with recurring bills and a wishlist, but it lacks monthly budgeting, normalized categories, period-scoped reporting, and cumulative asset tracking.

This design defines a 3-slice feature upgrade that closes the functional gap with a monthly personal budget dashboard while fixing existing state, date, currency, and analytics defects in the codebase. Visual theme refactoring and remote cloud sync are deferred so the underlying data model and core workflows stabilize first.

## The Problem

Users tracking personal finances in Recapt currently run into five concrete limitations:

1. **No Spending Accountability (Budgets):** Recapt records what was already spent but cannot compare actual spending against monthly category caps or savings targets. Users have no warning when a category exceeds its budget.
2. **All-Time vs. Weekly-Only Reporting:** The dashboard displays an all-time net balance labeled *"Periode Ini"* alongside a 6-week summary, with no `YYYY-MM` monthly period selector and no multi-month or per-category trend view.
3. **Fragmented Free-Text Categories:** Categories are stored as nullable free-text strings on `transactions` and `recurring_templates`. Minor spelling or casing differences (`"Makan"` vs. `"makan "`) split analytics, and renaming a category breaks historical continuity.
4. **No Asset Visibility or Withdrawal Accounting:** Cumulative savings are not shown separately from liquid cash. Moving money out of savings (such as *Dana Darurat* or investments) back to spendable cash cannot be recorded cleanly without either inflating monthly income or entering negative amounts that break UI validation.
5. **Existing Correctness Defects:** Several bugs undermine trust in the numbers: `AnalyticsSection.vue` omits `saving` from its bar chart and computes Top-4 category percentages against only the Top-4 sum instead of total expenses; `useTransactions()` creates isolated per-component refs so `QuickAddModal` submissions do not refresh the dashboard; default dates use UTC instead of local time (shifting early-morning WIB entries on the 1st of a month into the previous month); `formatIDR()` drops negative signs; `useDatabase.ts` silently falls back to an empty `localStorage` store if SQLite fails to open or migrate; and recurring installment counters are never persisted to SQLite.

## Goals

*   **Normalized Categories Without Logging Friction:** Store categories in a dedicated `categories` table linked by `category_id` from both `transactions` and `recurring_templates`, losslessly migrating existing free-text data while keeping mobile quick-logging fast via inline category creation in `QuickAddModal`.
*   **Historically Accurate Monthly Budgets:** Track per-category monthly budgets using effective-dated records so editing a budget in month `M` never alters `Actual vs. Budget` reports for months prior to `M`, and future months inherit the latest cap automatically without manual rollover.
*   **Accurate Cash vs. Asset & Withdrawal Tracking:** Surface cumulative `Total Cash` and `Total Asset` cards separately from month-scoped KPIs (`Income`, `Saving`, `Expenses`, `Monthly Balance`), supporting a dedicated positive-amount `saving_withdrawal` flow that conserves total wealth without distorting monthly income or expense totals.
*   **Period-Scoped Analytics & Responsive Trend Charts:** Provide a `YYYY-MM` month selector, SQLite-backed monthly category breakdowns (rolling categories 5+ and uncategorized entries into `"Lainnya"` against total monthly expenses), and zero-dependency responsive Vue SVG charts for 6-month cash flow (using gross monthly `saving`) and selectable per-category trends.
*   **Safe Migration & Baseline Correctness:** Protect existing user data with a Rust-side pre-migration v1 SQLite backup, surface Tauri DB/migration errors visibly instead of falling back to `localStorage`, and fix cross-view reactivity, local-time date defaults, negative IDR formatting, partial transaction updates, and recurring installment persistence.
*   **Staged Delivery:** Execute the milestone in 3 sequential vertical slices (Foundation & Migration -> Monthly Scoping, Categories & Budgets -> Trend Charts).

## Non-Goals

*   **Visual Theme Overhaul:** Restyling colors, typography, and design tokens is deferred until after these features land. New UI components will use clean Tailwind structure so they are straightforward to restyle later.
*   **Remote Cloud Sync Engine:** `useSync.ts` remains a local metadata stub. New tables will only preserve the existing `id`, `created_at`, `updated_at`, and `is_deleted` columns plus deterministic migration IDs for future sync compatibility.
*   **Full Browser `localStorage` Analytics Parity:** Tauri SQLite is the primary runtime. Complex new budget and multi-month SQL queries will not be duplicated in the browser `localStorage` fallback.
*   **Adding a 5th Content Tab to `BottomNav.vue`:** Mobile bottom navigation stays at 4 tabs plus the center Quick-Add button; Category and Budget management will live in a modal/drawer launched from the Dashboard.

## Open Questions

*   **Question 1 (Legacy `weekly_totals` Retention):** Should the existing 6-week `weekly_totals` view and UI section in `AnalyticsSection.vue` be retired and replaced by the 6-month cash flow chart, or kept alongside it as a toggle?
*   **Question 2 (Budget Edit Scope on Past/Current Months):** When a user edits a category's budget while viewing month `M`, should the default behavior apply from month `M` forward (carrying into future months until the next change point), or should the UI also offer a *"This month only"* option?

## Critical User Journeys (CUJs)

### CUJ 1: Fast Mobile Logging with Inline Category Creation

*   **Given**: The user is on the Dashboard or Track view on Android or desktop and opens `QuickAddModal` to log a new expense.
*   **When**: The user selects `Expenses`, types a new category name (e.g., `"Kopi"`) that does not exist yet, taps `+ Create "Kopi"`, enters an amount, and submits.
*   **Then**: The app creates the category in SQLite under type `outcome`, saves the transaction linked to its `category_id` with the local `YYYY-MM-DD` date, closes the modal, and immediately refreshes the Dashboard's cumulative wealth cards, monthly KPIs, and budget progress bars without requiring a reload.

### CUJ 2: Setting and Updating Historically Accurate Monthly Budgets

*   **Given**: The user set a `"Makan"` spending cap of `Rp 1.500.000` in `2025-04` and spent `Rp 1.650.000` (`110%`, overspent). In `2025-05`, the user opens the Dashboard Category & Budget drawer and raises `"Makan"` to `Rp 2.000.000`.
*   **When**: The user views `2025-05` and then switches the `YYYY-MM` period selector back to `2025-04`.
*   **Then**: `2025-05` (and subsequent months) evaluates spending against `Rp 2.000.000`, while `2025-04` still displays `Rp 1.650.000 / Rp 1.500.000 (110%)` with its overspend warning intact. Saving targets (`type = 'saving'`) display `>=100%` as goal completion rather than an overspend warning.

### CUJ 3: Withdrawing from Savings Without Distorting Monthly Income

*   **Given**: The user has `Total Cash = Rp 3.000.000` and `Total Asset = Rp 10.000.000` (*Dana Darurat*), with `Rp 5.000.000` monthly income and `Rp 1.000.000` monthly savings deposits in the current month.
*   **When**: The user logs a `saving_withdrawal` of `Rp 2.000.000` to cover an emergency expense.
*   **Then**: `Total Asset` decreases to `Rp 8.000.000`, `Total Cash` increases to `Rp 5.000.000` (and `wishlist_leftover` reflects the updated liquid cash), monthly `Income` remains `Rp 5.000.000`, monthly `Saving` in the 6-month chart remains `Rp 1.000.000` (gross deposits), and monthly `Balance` accounts for the `+ Rp 2.000.000` returned to cash.

### CUJ 4: Period Switching & Responsive Trend Inspection

*   **Given**: The user has at least 4–6 months of transaction history across more than 4 expense categories.
*   **When**: The user switches the `YYYY-MM` selector on the Dashboard, inspects the category breakdown, and taps a bar on the 6-month Cash Flow chart or selects a category pill on the Category Trend chart on a mobile viewport.
*   **Then**: Month-scoped KPIs and budget bars update immediately from SQLite while cumulative `Total Cash` / `Total Asset` remain clearly separated as all-time totals. Categories beyond Top-4 roll into `"Lainnya"` so percentages sum to `100%` of total monthly expenses, and tapping any chart point displays a clear touch summary readout without hover-only tooltips.

## Technical Plan (Architecture)

### 1. System Data Flow

```text
+-------------------------------------------------------------------+
| Rust Startup (src-tauri/src/lib.rs)                               |
| 1. If recapt.db exists & version < 2 -> copy to recapt.db.v1.bak  |
| 2. tauri-plugin-sql runs Migration 02 atomically                  |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| SQLite (recapt.db)                                                |
| Tables: transactions (rebuilt), recurring_templates, categories,  |
|         category_budgets, wishlist_items, sync_meta               |
| Views:  wealth_summary, net_income, wishlist_leftover,            |
|         monthly_totals, weekly_totals                             |
+---------------------------------+---------------------------------+
                                  |
                                  v
+-------------------------------------------------------------------+
| Data Layer (src/db/)                                              |
| client.ts: getDb(), dbError, dbRevision, bumpDbRevision()         |
|            (localStorage fallback gated to non-Tauri browser dev) |
| Repos: transactionsRepo, categoriesRepo, budgetsRepo,             |
|        analyticsRepo, recurringRepo, wishlistRepo                 |
+---------------------------------+---------------------------------+
                                  | (reactive dbRevision watch)
                                  v
+-------------------------------------------------------------------+
| Vue 3 Presentation Layer (src/components/)                        |
| DashboardView:                                                    |
|   - WealthSummaryCards (All-Time: Total Cash, Total Asset)        |
|   - MonthPeriodPicker (YYYY-MM)                                   |
|   - Monthly KPIs + BudgetProgressCard (type-aware % polarity)     |
|   - CategoryBudgetDrawer (manage categories & effective budgets)  |
|   - MonthlyCashFlowChart (6-mo SVG) & CategoryTrendChart (SVG)    |
| QuickAddModal:                                                    |
|   - Saving Deposit / Withdraw toggle + inline Category Picker     |
+-------------------------------------------------------------------+
```

### 2. SQLite Schema & Migration `02` (`src-tauri/migrations/02_budgets_and_monthly.sql`)

#### Pre-Migration Safety (Rust)
Before `tauri-plugin-sql` applies Migration `02` in `src-tauri/src/lib.rs`, a Rust startup helper checks the app data directory for `recapt.db`. If `recapt.db` exists and `recapt.db.v1.bak` does not exist yet, it copies `recapt.db` to `recapt.db.v1.bak` before plugin initialization. This guarantees a local recovery copy if a v2 rebuild ever fails on an existing device.

#### New Tables & Indexes
1. **`categories`**:
   ```sql
   CREATE TABLE IF NOT EXISTS categories (
       id          TEXT PRIMARY KEY,
       name        TEXT NOT NULL,
       type        TEXT NOT NULL CHECK (type IN ('income', 'outcome', 'saving')),
       created_at  TEXT NOT NULL,
       updated_at  TEXT NOT NULL,
       is_deleted  INTEGER NOT NULL DEFAULT 0
   );

   CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_active_name_type
   ON categories(LOWER(TRIM(name)), type)
   WHERE is_deleted = 0;
   ```
   Using a partial expression index avoids two bugs: soft-deleted categories (`is_deleted = 1`) do not block recreating a category with the same name, and identical labels (such as `"Investasi"` or `"Lainnya"`) can exist under different transaction types.

2. **`category_budgets` (Effective-Dated Ledger)**:
   ```sql
   CREATE TABLE IF NOT EXISTS category_budgets (
       id               TEXT PRIMARY KEY,
       category_id      TEXT NOT NULL REFERENCES categories(id),
       effective_month  TEXT NOT NULL, -- 'YYYY-MM'
       amount           INTEGER CHECK (amount IS NULL OR amount >= 0), -- NULL = unset from this month onward
       created_at       TEXT NOT NULL,
       updated_at       TEXT NOT NULL,
       is_deleted       INTEGER NOT NULL DEFAULT 0
   );

   CREATE UNIQUE INDEX IF NOT EXISTS idx_category_budgets_active
   ON category_budgets(category_id, effective_month)
   WHERE is_deleted = 0;

   CREATE INDEX IF NOT EXISTS idx_category_budgets_lookup
   ON category_budgets(category_id, effective_month DESC)
   WHERE is_deleted = 0;
   ```
   For any target month `M`, a category's active budget is resolved by selecting the single active row with the greatest `effective_month <= M`. Setting `amount = NULL` (or `0` treated as unset in UI) removes the cap from month `M` onward without touching months prior to `M`.

#### Atomic Table Rebuild & Deterministic Category Backfill
SQLite cannot `ALTER` a `CHECK` constraint in place. Inside Migration `02` (wrapped with `PRAGMA foreign_keys = OFF;` and restored at the end):
1. `DROP VIEW IF EXISTS wishlist_leftover; DROP VIEW IF EXISTS net_income; DROP VIEW IF EXISTS weekly_totals;`
2. Seed `categories` from distinct non-empty `TRIM(category)` + `type` across both `transactions` and `recurring_templates`, grouped by `LOWER(TRIM(category)), type` so casing/whitespace variants fold into one row. Use deterministic IDs (`'cat:' || type || ':' || LOWER(TRIM(category))`) so future multi-device sync reconciles migrated categories without duplicates.
3. Rebuild `transactions` as `transactions_new` with:
   * `type TEXT NOT NULL CHECK (type IN ('income', 'outcome', 'saving', 'saving_withdrawal'))`
   * `amount INTEGER NOT NULL CHECK (amount > 0)`
   * `category TEXT` (retained as read-only legacy column in v2 for rollback verification)
   * `category_id TEXT REFERENCES categories(id)` (backfilled by matching `LOWER(TRIM(category))` and `type`)
4. Add `category_id TEXT REFERENCES categories(id)` to `recurring_templates` and backfill by matching `LOWER(TRIM(category))` and `type`.
5. Recreate indexes, including composite index `idx_transactions_deleted_date_type_cat ON transactions(is_deleted, date, type, category_id)`.
6. Recreate updated SQLite views:
   * **`wealth_summary`**:
     * `total_cash = SUM(income) - SUM(outcome) - SUM(saving) + SUM(saving_withdrawal)`
     * `total_asset = SUM(saving) - SUM(saving_withdrawal)`
   * **`net_income`**: `SELECT total_cash AS net FROM wealth_summary` (keeps `wishlist_leftover` automatically accurate when savings are withdrawn).
   * **`monthly_totals`**: groups by `strftime('%Y-%m', date)` returning `month`, `income`, `outcome`, `saving` (gross deposits), `saving_withdrawal`, and `balance` (`income - outcome - saving + saving_withdrawal`).
   * **`weekly_totals`**: recreated with `saving` included so Slice 1 fixes work before Slice 3 introduces monthly trend charts.

### 3. Data Layer Decomposition, Reactivity & Bug Fixes

* **Client & Error Isolation (`src/db/client.ts`)**:
  * Centralize `getDb()`, reactive `dbError = ref<string | null>(null)`, and reactive `dbRevision = ref(0)` with `bumpDbRevision()`.
  * Gate `localStorage` fallback strictly on `!('__TAURI_INTERNALS__' in window)`. Inside Tauri, any SQLite load or migration failure sets `dbError` and renders a blocking diagnostic banner in `App.vue` instead of silently falling back to empty `localStorage`.
  * Run `PRAGMA foreign_keys = ON;` once when the SQLite connection opens.
* **Domain Repositories (`src/db/*.ts`)**:
  * Decompose the 317-line `useDatabase.ts` into focused modules sharing `getDb()`: `transactionsRepo.ts`, `categoriesRepo.ts`, `budgetsRepo.ts`, `analyticsRepo.ts`, `recurringRepo.ts`, and `wishlistRepo.ts`.
  * Every write method calls `bumpDbRevision()` on completion. Dashboard, Track, Wishlist, and Budget composables watch `dbRevision` so submitting `QuickAddModal` immediately refreshes all visible KPIs, budgets, and charts.
  * **Range-based period queries**: `analyticsRepo.ts` queries month-scoped totals using index-friendly bounds (`date >= $monthStart AND date < $nextMonthStart`) rather than `strftime()` in `WHERE` clauses.
  * **Historical soft-delete safety**: Category breakdown and budget-vs-actual queries `LEFT JOIN categories` **without** filtering `c.is_deleted = 0` on existing transactions, so archiving a category never erases its label in past months. Active pickers and zero-actual current-month budget rows filter `c.is_deleted = 0`.
* **Prerequisite Bug Fixes**:
  * Replace `new Date().toISOString().substring(0, 10)` in `useTransactions.ts` with local `getTodayISO()` from `src/utils/date.ts`.
  * Fix `formatIDR()` in `src/utils/currency.ts` to preserve a leading `-` sign when `amount < 0`.
  * Replace `COALESCE` in `updateTransaction` with explicit field updates so `category_id` can be cleared back to `NULL`.
  * Persist `installments_paid` and `active` updates to SQLite inside `useRecurring.ts` and resolve `'Tagihan Rutin'` / `'Wishlist'` auto-generated transactions against seeded `categories` rows.

### 4. Responsive Vue 3 UI & Zero-Dependency SVG Charts

* **Scope Separation on Dashboard (`DashboardView.vue`)**:
  * Top section: `WealthSummaryCards.vue` displays all-time cumulative **Total Cash** (*Kas Tersedia*) and **Total Asset** (*Total Tabungan/Aset*) with explicit all-time labels.
  * Below wealth cards: `MonthPeriodPicker.vue` (`< Apr 2025 >`) scopes the monthly KPI strip (`Income`, `Saving`, `Expenses`, `Monthly Balance`), `BudgetProgressCard.vue`, and `CategoryBreakdownCard.vue`.
* **Budget Progress & Polarity (`BudgetProgressCard.vue`)**:
  * Expense categories (`outcome`) render as **Spending Caps**: `<80%` neutral/emerald, `80–99%` amber, `>=100%` rose with explicit overspend badge (`114% · +Rp 210.000`).
  * Saving categories (`saving`) render as **Saving Targets**: `>=100%` displays as goal achieved (emerald) rather than an overspend warning.
  * Unbudgeted categories with spending still appear with a *"Tanpa batas"* label and a quick action to set a cap.
* **Category & Budget Management (`CategoryBudgetDrawer.vue`)**:
  * Opens as a responsive slide-over drawer (desktop) / bottom sheet (mobile) directly from the Dashboard, keeping `BottomNav.vue` at 4 tabs + center FAB.
  * Allows creating, renaming, archiving (`is_deleted = 1`), and merging categories, plus editing effective-dated budgets for the selected `YYYY-MM` period.
* **Fast Mobile Capture (`QuickAddModal.vue`)**:
  * Groups Saving into **Deposit** (`saving`) and **Withdraw** (`saving_withdrawal`) so users do not see an overcrowded 4-button top bar.
  * Replaces the free-text category `<input>` with a type-filtered searchable combobox/chip picker (`CategoryPicker.vue`) offering 1-tap inline **`+ Buat "[nama]"`** creation.
* **Zero-Dependency SVG Charts (Slice 3)**:
  * `MonthlyCashFlowChart.vue`: 6-month chronological (`ASC`, zero-filled) grouped bar SVG showing gross `Income`, `Saving`, and `Expenses`. Tapping any month column highlights it and updates a dedicated summary card below the chart (no hover-only tooltips).
  * `CategoryTrendChart.vue`: Multi-month SVG line chart scoped to the 6-month window ending at `selectedMonth`, controlled by horizontally scrollable category filter pills (defaulting to the top spending category on mobile, with multi-select comparison on wider desktop viewports).

## Alternatives Considered

### Alternative A: Flat `monthly_budget` Column on `categories`

*   **Pros**: Simplest schema (one extra integer column on `categories`), single-table query for budget progress, no join or effective-month lookup required.
*   **Cons**: Editing a category's budget overwrites the only stored cap, retroactively altering `Actual vs. Budget` percentages and overspend history for all previous months.
*   **Reason for Rejection**: Rejected by author: past months must preserve the budget cap that was active during that month.

### Alternative B: Eager Per-Month `category_budgets(category_id, month, amount)` Rows

*   **Pros**: Direct equality join on `(category_id, month)` with no `MAX(effective_month)` subquery.
*   **Cons**: Either forces the user to manually re-enter every category's budget at the start of each month, or requires a background rollover job that duplicates rows on an offline-first mobile app and complicates editing future months.
*   **Reason for Rejection**: Rejected by author: effective-dated change points preserve historical accuracy while carrying forward automatically with zero rollover logic.

### Alternative C: Negative `amount` on `type = 'saving'` for Savings Withdrawals

*   **Pros**: Avoids rebuilding the `transactions` table in SQLite to expand the `type` `CHECK` constraint.
*   **Cons**: Violates existing positive-amount invariants (`QuickAddModal.vue` `min="1"`, `RecurringView.vue` validation), allows negative values to leak into formatting and bar math, and blurs gross monthly savings deposits with emergency withdrawals.
*   **Reason for Rejection**: Rejected by author: a dedicated positive-amount `saving_withdrawal` type keeps ledger amounts strictly positive and keeps monthly cash-flow metrics unambiguous.

### Alternative D: Keep Free-Text `transactions.category` Without `category_id` Foreign Keys

*   **Pros**: Zero schema changes to `transactions` and `recurring_templates`; `categories` acts only as an autocomplete list and budget lookup by string.
*   **Cons**: Renaming a category silently orphans all historical transactions and breaks budget tracking unless a bulk `UPDATE` rewrites every historical row; casing/whitespace drift remains possible on future writes.
*   **Reason for Rejection**: Rejected by author: `category_id` foreign keys guarantee rename-safe history, while keeping legacy `category TEXT` read-only in v2 preserves rollback safety.

### Alternative E: Third-Party Charting Library (`ECharts` or `Chart.js` / `vue-chartjs`)

*   **Pros**: Out-of-the-box axis scaling, animations, and multi-series line charts with minimal custom SVG math.
*   **Cons**: Adds bundle weight to the Android WebView build, requires JavaScript color synchronization for dark/light mode and the upcoming Tailwind theme refactor, and relies on canvas hover tooltips that feel awkward on touchscreens.
*   **Reason for Rejection**: Rejected by author: zero-dependency responsive Vue SVG inherits Tailwind styling directly and provides native tap-to-select mobile summaries.

### Alternative F: Dedicated 5th Navigation Tab for Categories & Budgets

*   **Pros**: Gives category and budget management a full-screen dedicated route.
*   **Cons**: `BottomNav.vue` already packs 4 tabs plus a center floating action button (5 flex slots); adding another tab crowds mobile navigation on small Android screens.
*   **Reason for Rejection**: Rejected by author: launching Category & Budget management from a Dashboard modal/drawer keeps mobile navigation uncluttered.

### Alternative G: Net Saving (`saving - saving_withdrawal`) in Monthly Charts

*   **Pros**: Reflects net monthly asset change in a single bar series.
*   **Cons**: When a user withdraws more than they deposit in a month (e.g., an emergency expense), net saving goes negative and forces negative-axis bar handling in the 6-month cash flow chart.
*   **Reason for Rejection**: Rejected by author: displaying gross monthly `saving` deposits keeps monthly charts strictly non-negative, while withdrawals are reflected in cumulative `Total Cash`, `Total Asset`, and monthly `Balance`.

### Alternative H: Single Monolithic Implementation PR

*   **Pros**: Ships all features in one pass without intermediate checkpoints.
*   **Cons**: Bundles a destructive SQLite table rebuild, repository decomposition, reactivity/bug fixes, budget management UI, and custom SVG charts into one large diff with high regression risk.
*   **Reason for Rejection**: Rejected by author: 3 sequential vertical slices isolate SQLite migration risk from budgeting and charting UI work.

--------------------------------------------------------------------------------

## Non-Functional Requirements

* **Migration Safety & Rollback:** Migration `02` runs inside a single SQLite transaction, preserves the legacy `transactions.category` column as read-only in v2, and is preceded by a Rust-side `recapt.db.v1.bak` file copy. Recovery from a failed migration is documented as restoring `recapt.db.v1.bak` over `recapt.db`.
* **Performance & Android WebView Footprint:** Zero new runtime npm dependencies are added (`package.json` stays at 5 runtime packages). All monthly, budget, and 6-month aggregations run in SQLite returning O(10–100) rows rather than scanning full transaction arrays in Vue reactivity.
* **Data Integrity:** `PRAGMA foreign_keys = ON` is enabled per connection; `transactions.amount > 0` is enforced at the database level; local timezone dates (`getTodayISO()`) prevent UTC month-boundary drift.

--------------------------------------------------------------------------------

## Detailed Implementation Plan

Implementation is executed in 3 sequential vertical slices inside one unified file manifest below:
* **Slice 1 (Foundation, Migration & Core Fixes):** Items 1–16, 20–22, 26, 31–33, 36.
* **Slice 2 (Monthly Scoping, Categories & Historical Budgets):** Items 17–19, 23–25, 29–30, 34–35.
* **Slice 3 (Multi-Month & Category Trend Charts):** Items 27–28 (and final wiring in Items 26 and 29).

### Target Files to Create/Modify

#### 1. `src-tauri/migrations/02_budgets_and_monthly.sql` (Create)
*   **Type / Scope**: SQLite Migration (Slice 1)
*   **Proposed Changes**: Disable foreign keys for the atomic rebuild, drop dependent v1 views (`wishlist_leftover`, `net_income`, `weekly_totals`), create `categories` with partial unique index `idx_categories_active_name_type`, create effective-dated `category_budgets` with lookup and active unique indexes, seed `categories` deterministically (`'cat:' || type || ':' || LOWER(TRIM(category))`) from distinct non-empty values in `transactions` and `recurring_templates` plus system categories (`Tagihan Rutin` and `Wishlist` under `outcome`), rebuild `transactions` with `type IN ('income', 'outcome', 'saving', 'saving_withdrawal')`, `CHECK (amount > 0)`, nullable `category_id` FK, and read-only legacy `category` text, add `category_id` to `recurring_templates` and backfill both tables, create composite index `idx_transactions_deleted_date_type_cat`, recreate `wealth_summary`, `net_income`, `wishlist_leftover`, `monthly_totals`, and `weekly_totals`, and re-enable foreign keys.

#### 2. `src-tauri/src/lib.rs` (Modify)
*   **Type / Scope**: Rust Tauri Entrypoint (Slice 1)
*   **Proposed Changes**: Register Migration `version: 2` (`02_budgets_and_monthly.sql`) in `tauri_plugin_sql::Builder`. Add a pre-migration startup helper that checks the Tauri app data directory and copies `recapt.db` to `recapt.db.v1.bak` (only when `recapt.db` exists and `recapt.db.v1.bak` does not) before `tauri_plugin_sql` executes migrations.

#### 3. `src/types/database.ts` (Modify)
*   **Type / Scope**: TypeScript Domain Types (Slice 1)
*   **Proposed Changes**: Expand `TransactionType` to `'income' | 'outcome' | 'saving' | 'saving_withdrawal'`. Add optional `category_id?: string | null` and joined `category_name?: string | null` fields to `Transaction` and `RecurringTemplate`. Add `Category`, `CategoryBudget`, `MonthlyTotal`, `WealthSummary`, `CategoryBreakdownItem`, `CategoryBudgetProgress`, and `CategoryMonthlySeries` interfaces.

#### 4. `src/utils/currency.ts` (Modify)
*   **Type / Scope**: Formatting Utility (Slice 1)
*   **Proposed Changes**: Fix `formatIDR(amount)` to prefix `'-'` when `amount < 0` instead of stripping the sign via `Math.abs(amount)`. Update `getTransactionSign` / display helpers to handle `'saving_withdrawal'` consistently.

#### 5. `src/utils/date.ts` (Modify)
*   **Type / Scope**: Date Utility (Slice 1 & 2)
*   **Proposed Changes**: Add local-timezone helpers `getCurrentMonthISO()` (`YYYY-MM`), `shiftMonth(ym, delta)`, `getMonthDateBounds(ym)` returning `{ start: 'YYYY-MM-01', nextStart: 'YYYY-MM-01' }` for index-friendly SQL range queries, `getTrailingMonths(endMonth, count)` returning an ascending `YYYY-MM[]` array for zero-filled 6-month charts, and `formatMonthLabel(ym)`.

#### 6. `src/db/client.ts` (Create)
*   **Type / Scope**: Database Connection & Reactivity Core (Slice 1)
*   **Proposed Changes**: Centralize `getDb()`, `isTauriRuntime()` (`'__TAURI_INTERNALS__' in window`), reactive `dbError = ref<string | null>(null)`, reactive `dbRevision = ref(0)`, and `bumpDbRevision()`. Run `PRAGMA foreign_keys = ON` on connection open. Restrict `localStorage` fallback strictly to non-Tauri browser dev mode; in Tauri runtime, capture and expose SQLite/migration errors via `dbError` instead of falling back.

#### 7. `src/db/transactionsRepo.ts` (Create)
*   **Type / Scope**: Transactions Repository (Slice 1)
*   **Proposed Changes**: Move transaction CRUD out of `useDatabase.ts`. Join `categories` (`LEFT JOIN categories c ON t.category_id = c.id` without filtering `c.is_deleted = 0`) to populate `category_name`. Replace `COALESCE` in `updateTransaction` with explicit field updates so `category_id` can be cleared to `NULL`. Call `bumpDbRevision()` after every insert, update, or soft-delete.

#### 8. `src/db/categoriesRepo.ts` (Create)
*   **Type / Scope**: Categories Repository (Slice 1 & 2)
*   **Proposed Changes**: Implement `fetchCategories(type?, includeDeleted?)`, `createCategory(name, type)`, `renameCategory(id, name)`, `archiveCategory(id)` (`is_deleted = 1`), `mergeCategories(sourceId, targetId)` (repointing `transactions.category_id`, `recurring_templates.category_id`, and soft-deleting `sourceId` in one transaction), and `ensureSystemCategory(name, type)` for `'Tagihan Rutin'` and `'Wishlist'`. All writes call `bumpDbRevision()`.

#### 9. `src/db/budgetsRepo.ts` (Create)
*   **Type / Scope**: Effective-Dated Budgets Repository (Slice 2)
*   **Proposed Changes**: Implement `upsertCategoryBudget(categoryId, effectiveMonth, amount, scope: 'from_month' | 'single_month')` and `fetchBudgetProgressForMonth(month)`. Resolve each category's active budget as the latest active `category_budgets` row with `effective_month <= month`. Join month-scoped `transactions` using `date >= $start AND date < $nextStart` so budgeted categories with `0` actual spend still render, and historical archived categories with transactions in `month` still render.

#### 10. `src/db/analyticsRepo.ts` (Create)
*   **Type / Scope**: Analytics & Wealth Repository (Slice 1, 2 & 3)
*   **Proposed Changes**: Implement SQLite-backed queries: `fetchWealthSummary()` (reading `wealth_summary` view), `fetchMonthlySummary(month)` (range query over `transactions`), `fetchCategoryBreakdownForMonth(month, type)` (full SQLite aggregation rolling categories beyond Top-4 and uncategorized rows into `"Lainnya"` against total monthly expenses), `fetchMonthlyTotalsWindow(endMonth, count)` (6-month `ASC` zero-filled gross `income`, `outcome`, `saving`, `saving_withdrawal`, `balance`), `fetchCategoryTrendsWindow(endMonth, count, categoryIds)` (6-month `ASC` zero-filled per-category series), and `fetchWeeklyTotals()` (reading `weekly_totals` view).

#### 11. `src/db/recurringRepo.ts` (Create)
*   **Type / Scope**: Recurring Templates Repository (Slice 1)
*   **Proposed Changes**: Move recurring CRUD out of `useDatabase.ts`, include `category_id` + joined `category_name`, and add `updateRecurringProgress(id, installmentsPaid, active)` so `useRecurring.ts` persists installment counters to SQLite. Call `bumpDbRevision()` on writes.

#### 12. `src/db/wishlistRepo.ts` (Create)
*   **Type / Scope**: Wishlist Repository (Slice 1)
*   **Proposed Changes**: Move wishlist CRUD out of `useDatabase.ts` and read `wishlist_leftover` view directly so wishlist affordability automatically reflects `saving_withdrawal` adjustments in `net_income`. Call `bumpDbRevision()` on writes.

#### 13. `src/composables/useDatabase.ts` (Modify)
*   **Type / Scope**: Compatibility Facade (Slice 1)
*   **Proposed Changes**: Replace the 317-line monolith with a thin wrapper re-exporting `initDatabase`, `dbError`, `dbRevision`, and repository helpers from `src/db/*` so existing imports remain unbroken during staged migration.

#### 14. `src/composables/useTransactions.ts` (Modify)
*   **Type / Scope**: Transactions Composable (Slice 1)
*   **Proposed Changes**: Delegate CRUD to `transactionsRepo.ts`, default missing transaction dates to local `getTodayISO()` instead of `toISOString()`, accept `category_id` and `'saving_withdrawal'`, surface errors cleanly instead of swallowing them, and watch `dbRevision` so every mounted consumer stays in sync after `QuickAddModal` writes.

#### 15. `src/composables/useRecurring.ts` (Modify)
*   **Type / Scope**: Recurring Composable (Slice 1)
*   **Proposed Changes**: Delegate to `recurringRepo.ts`, persist `installments_paid` and `active` changes via `updateRecurringProgress()`, and resolve `'Tagihan Rutin'` via `ensureSystemCategory()` when a template has no `category_id`.

#### 16. `src/composables/useWishlist.ts` (Modify)
*   **Type / Scope**: Wishlist Composable (Slice 1)
*   **Proposed Changes**: Delegate to `wishlistRepo.ts`, watch `dbRevision`, and resolve `'Wishlist'` via `ensureSystemCategory()` when marking an item bought and generating its transaction.

#### 17. `src/composables/useCategories.ts` (Create)
*   **Type / Scope**: Categories Composable (Slice 2)
*   **Proposed Changes**: Expose reactive category lists filtered by `TransactionType` (`income | outcome | saving`), watching `dbRevision`, plus actions for inline create, rename, archive, and merge.

#### 18. `src/composables/useBudgets.ts` (Create)
*   **Type / Scope**: Budgets Composable (Slice 2)
*   **Proposed Changes**: Manage `budgetProgress` for `selectedMonth`, watching both `selectedMonth` and `dbRevision`, and expose `saveBudget(categoryId, month, amount, scope)` delegating to `budgetsRepo.ts`.

#### 19. `src/composables/useAnalytics.ts` (Create)
*   **Type / Scope**: Period & Analytics Composable (Slice 2 & 3)
*   **Proposed Changes**: Own shared reactive `selectedMonth` (defaulting to `getCurrentMonthISO()`), `wealthSummary`, `monthlySummary`, `categoryBreakdown`, `monthlyCashFlowWindow`, and `categoryTrends`. Automatically reload from `analyticsRepo.ts` whenever `selectedMonth` or `dbRevision` changes.

#### 20. `src/App.vue` (Modify)
*   **Type / Scope**: Root Shell (Slice 1)
*   **Proposed Changes**: Render a visible fatal error banner when `dbError` is non-null in Tauri runtime (showing migration/SQL diagnostic details and recovery instructions for `recapt.db.v1.bak`). Pass `category_id` from `QuickAddModal` submit payload into `addQuickTransaction()`.

#### 21. `src/components/dashboard/WealthSummaryCards.vue` (Create)
*   **Type / Scope**: All-Time Wealth UI Component (Slice 1)
*   **Proposed Changes**: Render two clearly labeled all-time cumulative cards: **Total Cash** (*Kas Tersedia*) and **Total Asset** (*Total Tabungan/Aset*), visually separated from month-scoped KPIs.

#### 22. `src/components/dashboard/HeroNetIncome.vue` (Modify)
*   **Type / Scope**: Monthly KPI Summary Card (Slice 1 & 2)
*   **Proposed Changes**: Scope the card to the active `YYYY-MM` period (displaying the formatted month label instead of ambiguous *"Periode Ini"*), showing monthly `Balance`, `Income`, `Expenses`, and gross `Saving` (with an optional subtle indicator when `saving_withdrawal > 0` in that month).

#### 23. `src/components/dashboard/MonthPeriodPicker.vue` (Create)
*   **Type / Scope**: Period Selector Component (Slice 2)
*   **Proposed Changes**: Render a compact responsive `< Apr 2025 >` stepper with a quick *"Bulan Ini"* jump button, bound to `selectedMonth` (`YYYY-MM`).

#### 24. `src/components/dashboard/BudgetProgressCard.vue` (Create)
*   **Type / Scope**: Budget vs. Actual Component (Slice 2)
*   **Proposed Changes**: Render per-category `Actual vs. Budget` rows and Tailwind progress bars for `selectedMonth`. Apply spending-cap polarity for `outcome` (`<80%` neutral/emerald, `80–99%` amber, `>=100%` rose with overspend delta badge) and saving-target polarity for `saving` (`>=100%` emerald achieved). Render unbudgeted categories with *"Tanpa batas"* and a quick *"Atur Budget"* button that opens `CategoryBudgetDrawer`.

#### 25. `src/components/dashboard/CategoryBudgetDrawer.vue` (Create)
*   **Type / Scope**: Category & Budget Management Drawer/Sheet (Slice 2)
*   **Proposed Changes**: Responsive bottom sheet (mobile) / slide-over drawer (desktop) launched from the Dashboard. Supports creating, renaming, archiving, and merging categories, plus editing effective-dated budgets for `selectedMonth` with explicit scope control (*"Mulai bulan ini & seterusnya"* default, optional *"Bulan ini saja"*).

#### 26. `src/components/dashboard/AnalyticsSection.vue` (Modify)
*   **Type / Scope**: Dashboard Analytics Container (Slice 1, 2 & 3)
*   **Proposed Changes**: In Slice 1, add the missing `saving` segment to the weekly bar chart and remove client-side `recentTransactions` slicing in favor of SQLite-backed category breakdown with `"Lainnya"` rollup against total monthly expenses. In Slice 3, host `MonthlyCashFlowChart.vue` and `CategoryTrendChart.vue` in a responsive 1-column mobile / 2-column desktop grid.

#### 27. `src/components/dashboard/MonthlyCashFlowChart.vue` (Create)
*   **Type / Scope**: Zero-Dependency SVG Chart (Slice 3)
*   **Proposed Changes**: Render a responsive 6-month chronological (`ASC`) grouped bar SVG chart for gross `Income`, `Saving`, and `Expenses`. Support tap-to-select month columns updating an explicit summary readout card below the chart (touch-first, no hover-only tooltips), defaulting to 4 visible months or horizontal scroll on narrow mobile viewports.

#### 28. `src/components/dashboard/CategoryTrendChart.vue` (Create)
*   **Type / Scope**: Zero-Dependency SVG Chart (Slice 3)
*   **Proposed Changes**: Render a responsive 6-month SVG line chart scoped to `selectedMonth` with horizontally scrollable category filter pills (single-select default on mobile, optional multi-select on `md+` desktop) and tap-to-select month point readout.

#### 29. `src/components/dashboard/DashboardView.vue` (Modify)
*   **Type / Scope**: Main Dashboard View (Slice 1, 2 & 3)
*   **Proposed Changes**: Wire `useAnalytics()`, `useBudgets()`, and `dbRevision` refresh. Remove client-side all-time `computed()` sums. Compose `WealthSummaryCards`, `MonthPeriodPicker`, monthly `HeroNetIncome`, `BudgetProgressCard`, `AnalyticsSection`, `RecentLedger`, and `CategoryBudgetDrawer` in clear visual hierarchy.

#### 30. `src/components/transactions/CategoryPicker.vue` (Create)
*   **Type / Scope**: Shared Category Selector Component (Slice 2)
*   **Proposed Changes**: Type-filtered searchable combobox/chip picker used by `QuickAddModal` and `RecurringView`. Displays active categories for the selected `type` (`income | outcome | saving`) and offers an inline 1-tap `+ Buat "[nama]"` action that creates the category and selects its `category_id` without leaving the modal.

#### 31. `src/components/transactions/QuickAddModal.vue` (Modify)
*   **Type / Scope**: Fast Transaction Input Modal (Slice 1 & 2)
*   **Proposed Changes**: In Slice 1, add a **Setor / Tarik** (*Deposit / Withdraw*) toggle inside the Saving mode mapping to `'saving'` vs. `'saving_withdrawal'` while keeping `amount > 0`. In Slice 2, replace the free-text category `<input>` with `CategoryPicker` (hidden or mapped to saving categories when withdrawing) and emit `category_id`.

#### 32. `src/components/transactions/TransactionItem.vue` (Modify)
*   **Type / Scope**: Transaction Row Component (Slice 1)
*   **Proposed Changes**: Render distinct label/icon styling for `'saving_withdrawal'` and display `transaction.category_name || transaction.category || 'Lainnya'`.

#### 33. `src/components/transactions/TrackView.vue` (Modify)
*   **Type / Scope**: Ledger View (Slice 1 & 2)
*   **Proposed Changes**: Include `'saving_withdrawal'` in type filter chips/display, watch `dbRevision` for live updates, and display normalized category names.

#### 34. `src/components/recurring/RecurringView.vue` (Modify)
*   **Type / Scope**: Recurring Templates View (Slice 2)
*   **Proposed Changes**: Replace the free-text category input with `CategoryPicker` and persist `category_id` on new recurring templates.

#### 35. `src/components/recurring/RecurringCard.vue` (Modify)
*   **Type / Scope**: Recurring Item Card (Slice 2)
*   **Proposed Changes**: Display `template.category_name || template.category || 'Tagihan Rutin'` and accurate persisted `installments_paid` progress.

#### 36. `src-tauri/tests/migration_v2_test.rs` (Create)
*   **Type / Scope**: Rust SQLite Migration Integration Test (Slice 1)
*   **Proposed Changes**: Spin up an in-memory/temp SQLite database, execute `01_initial_schema.sql`, insert realistic dirty v1 rows (mixed casing/whitespace categories like `"Makan"`, `"makan "`, `NULL` categories, cross-type `"Investasi"`, recurring templates, wishlist items), execute `02_budgets_and_monthly.sql`, and assert: zero row loss, deterministic `category_id` backfill, partial unique index permits soft-delete + recreate and cross-type duplicates, `CHECK (amount > 0)` rejects non-positive amounts, and `wealth_summary` / `net_income` / `wishlist_leftover` / `monthly_totals` match expected totals after inserting a `saving_withdrawal`.

### Verification Plan

*   **Compilation/Build**:
    *   Frontend typecheck & production bundle: `bun run build` (`vue-tsc --noEmit && vite build`).
    *   Rust backend compilation: `cargo check --manifest-path src-tauri/Cargo.toml`.
*   **Automated Tests**:
    *   SQLite v1 -> v2 migration & accounting invariant test: `cargo test --manifest-path src-tauri/Cargo.toml`.
    *   Pure utility checks for `date.ts` (month bounds, trailing 6-month zero-fill, local UTC+7 boundary) and `currency.ts` (negative IDR sign).
*   **Manual E2E Verification (Tauri Desktop & Android Viewport)**:
    *   Verify pre-migration `recapt.db.v1.bak` creation on first launch against an existing v1 database.
    *   Verify CUJ 1: create category inline in `QuickAddModal` and confirm Dashboard KPIs and budgets refresh immediately without reload.
    *   Verify CUJ 2: edit a category budget in `2025-05` and confirm `2025-04` retains its previous budget cap and overspend `%`.
    *   Verify CUJ 3: log a `saving_withdrawal` and confirm `Total Asset` drops, `Total Cash` and `wishlist_leftover` rise, monthly `Income` is unchanged, and monthly `Saving` shows gross deposits.
    *   Verify CUJ 4: switch `YYYY-MM` periods on narrow mobile (`360px`) and desktop (`1280px`) viewports, confirming `"Lainnya"` sums to `100%` of total monthly expenses and tap-to-select chart readouts work without hover.

--------------------------------------------------------------------------------

*Drafted with EGM*
