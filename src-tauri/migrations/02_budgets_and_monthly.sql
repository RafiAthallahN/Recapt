-- Migration 02: Normalized Categories, Effective-Dated Budgets, Monthly Views & Savings Withdrawals

PRAGMA foreign_keys = OFF;

-- Drop dependent v1 views before rebuilding transactions
DROP VIEW IF EXISTS wishlist_leftover;
DROP VIEW IF EXISTS net_income;
DROP VIEW IF EXISTS weekly_totals;

-- 1. Normalized categories table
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

-- 2. Effective-dated category budgets ledger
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

-- 3. Deterministically seed categories from existing transactions & recurring_templates
INSERT OR IGNORE INTO categories (id, name, type, created_at, updated_at, is_deleted)
SELECT
    'cat:' || type || ':' || LOWER(TRIM(category)) AS id,
    MIN(TRIM(category)) AS name,
    type,
    COALESCE(MIN(created_at), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    COALESCE(MAX(updated_at), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    0
FROM (
    SELECT category, type, created_at, updated_at
    FROM transactions
    WHERE category IS NOT NULL AND TRIM(category) != '' AND type IN ('income', 'outcome', 'saving')
    UNION ALL
    SELECT category, type, created_at, updated_at
    FROM recurring_templates
    WHERE category IS NOT NULL AND TRIM(category) != '' AND type IN ('income', 'outcome', 'saving')
)
GROUP BY LOWER(TRIM(category)), type;

-- Seed system default categories
INSERT OR IGNORE INTO categories (id, name, type, created_at, updated_at, is_deleted)
VALUES
    ('cat:outcome:tagihan rutin', 'Tagihan Rutin', 'outcome', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 0),
    ('cat:outcome:wishlist', 'Wishlist', 'outcome', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 0);

-- 4. Rebuild transactions with saving_withdrawal, positive amount check, and category_id FK
CREATE TABLE transactions_new (
    id                    TEXT PRIMARY KEY,
    date                  TEXT NOT NULL,
    type                  TEXT NOT NULL CHECK (type IN ('income', 'outcome', 'saving', 'saving_withdrawal')),
    description           TEXT NOT NULL,
    amount                INTEGER NOT NULL CHECK (amount > 0),
    category              TEXT,
    category_id           TEXT REFERENCES categories(id),
    recurring_template_id TEXT,
    wishlist_item_id      TEXT,
    created_at            TEXT NOT NULL,
    updated_at            TEXT NOT NULL,
    is_deleted            INTEGER NOT NULL DEFAULT 0
);

INSERT INTO transactions_new (
    id, date, type, description, amount, category, category_id,
    recurring_template_id, wishlist_item_id, created_at, updated_at, is_deleted
)
SELECT
    t.id,
    t.date,
    t.type,
    t.description,
    t.amount,
    t.category,
    CASE
        WHEN t.category IS NOT NULL AND TRIM(t.category) != '' AND t.type IN ('income', 'outcome', 'saving')
        THEN 'cat:' || t.type || ':' || LOWER(TRIM(t.category))
        ELSE NULL
    END AS category_id,
    t.recurring_template_id,
    t.wishlist_item_id,
    t.created_at,
    t.updated_at,
    t.is_deleted
FROM transactions t;

DROP TABLE transactions;
ALTER TABLE transactions_new RENAME TO transactions;

CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_deleted_date_type_cat ON transactions(is_deleted, date, type, category_id);

-- 5. Add category_id to recurring_templates and backfill
ALTER TABLE recurring_templates ADD COLUMN category_id TEXT REFERENCES categories(id);

UPDATE recurring_templates
SET category_id = 'cat:' || type || ':' || LOWER(TRIM(category))
WHERE category IS NOT NULL AND TRIM(category) != '' AND type IN ('income', 'outcome', 'saving');

-- 6. Recreate SQLite views
CREATE VIEW IF NOT EXISTS wealth_summary AS
SELECT
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'outcome' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0)
  + COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0) AS total_cash,
    COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0) AS total_asset
FROM transactions
WHERE is_deleted = 0;

CREATE VIEW IF NOT EXISTS net_income AS
SELECT total_cash AS net FROM wealth_summary;

CREATE VIEW IF NOT EXISTS wishlist_leftover AS
SELECT
    (SELECT COALESCE(net, 0) FROM net_income) -
    (SELECT COALESCE(SUM(price), 0) FROM wishlist_items WHERE bought = 0 AND is_deleted = 0) AS leftover;

CREATE VIEW IF NOT EXISTS monthly_totals AS
SELECT
    strftime('%Y-%m', date) AS month,
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
    COALESCE(SUM(CASE WHEN type = 'outcome' THEN amount ELSE 0 END), 0) AS outcome,
    COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0) AS saving,
    COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0) AS saving_withdrawal,
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'outcome' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0)
  + COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0) AS balance
FROM transactions
WHERE is_deleted = 0
GROUP BY month;

CREATE VIEW IF NOT EXISTS weekly_totals AS
SELECT
    strftime('%Y-W%W', date) AS week,
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
    COALESCE(SUM(CASE WHEN type = 'outcome' THEN amount ELSE 0 END), 0) AS outcome,
    COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0) AS saving
FROM transactions
WHERE is_deleted = 0
GROUP BY week;

PRAGMA foreign_keys = ON;
