-- Migration 03: Multi-Provider PayLater & Debt Tracking

PRAGMA foreign_keys = OFF;

-- Drop dependent v2 views before rebuilding transactions and recurring_templates
DROP VIEW IF EXISTS wishlist_leftover;
DROP VIEW IF EXISTS net_income;
DROP VIEW IF EXISTS wealth_summary;
DROP VIEW IF EXISTS monthly_totals;
DROP VIEW IF EXISTS weekly_totals;
DROP VIEW IF EXISTS paylater_balances;

-- 1. PayLater / Credit Providers Table
CREATE TABLE IF NOT EXISTS paylater_providers (
    id              TEXT PRIMARY KEY,
    name            TEXT NOT NULL,
    default_due_day INTEGER CHECK (default_due_day IS NULL OR default_due_day BETWEEN 1 AND 31),
    created_at      TEXT NOT NULL,
    updated_at      TEXT NOT NULL,
    is_deleted      INTEGER NOT NULL DEFAULT 0
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_paylater_providers_active_name
ON paylater_providers(LOWER(TRIM(name)))
WHERE is_deleted = 0;

-- 2. Rebuild transactions to support paylater_expense, debt_payment, and paylater_provider_id
CREATE TABLE transactions_new (
    id                    TEXT PRIMARY KEY,
    date                  TEXT NOT NULL,
    type                  TEXT NOT NULL CHECK (type IN ('income', 'outcome', 'saving', 'saving_withdrawal', 'paylater_expense', 'debt_payment')),
    description           TEXT NOT NULL,
    amount                INTEGER NOT NULL CHECK (amount > 0),
    category              TEXT,
    category_id           TEXT REFERENCES categories(id),
    paylater_provider_id  TEXT REFERENCES paylater_providers(id),
    recurring_template_id TEXT,
    wishlist_item_id      TEXT,
    created_at            TEXT NOT NULL,
    updated_at            TEXT NOT NULL,
    is_deleted            INTEGER NOT NULL DEFAULT 0
);

INSERT INTO transactions_new (
    id, date, type, description, amount, category, category_id,
    paylater_provider_id, recurring_template_id, wishlist_item_id,
    created_at, updated_at, is_deleted
)
SELECT
    id, date, type, description, amount, category, category_id,
    NULL, recurring_template_id, wishlist_item_id,
    created_at, updated_at, is_deleted
FROM transactions;

DROP TABLE transactions;
ALTER TABLE transactions_new RENAME TO transactions;

CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);
CREATE INDEX IF NOT EXISTS idx_transactions_deleted_date_type_cat ON transactions(is_deleted, date, type, category_id);
CREATE INDEX IF NOT EXISTS idx_transactions_provider ON transactions(paylater_provider_id, is_deleted);

-- 3. Rebuild recurring_templates to support debt_payment and paylater_provider_id
CREATE TABLE recurring_templates_new (
    id                   TEXT PRIMARY KEY,
    description          TEXT NOT NULL,
    amount               INTEGER NOT NULL,
    type                 TEXT NOT NULL CHECK (type IN ('income', 'outcome', 'saving', 'debt_payment')),
    category             TEXT,
    category_id          TEXT REFERENCES categories(id),
    paylater_provider_id TEXT REFERENCES paylater_providers(id),
    day_of_month         INTEGER NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
    start_date           TEXT NOT NULL,
    total_installments   INTEGER,
    installments_paid    INTEGER NOT NULL DEFAULT 0,
    active               INTEGER NOT NULL DEFAULT 1,
    created_at           TEXT NOT NULL,
    updated_at           TEXT NOT NULL,
    is_deleted           INTEGER NOT NULL DEFAULT 0
);

INSERT INTO recurring_templates_new (
    id, description, amount, type, category, category_id, paylater_provider_id,
    day_of_month, start_date, total_installments, installments_paid, active,
    created_at, updated_at, is_deleted
)
SELECT
    id, description, amount, type, category, category_id, NULL,
    day_of_month, start_date, total_installments, installments_paid, active,
    created_at, updated_at, is_deleted
FROM recurring_templates;

DROP TABLE recurring_templates;
ALTER TABLE recurring_templates_new RENAME TO recurring_templates;

-- 4. Recreate SQLite Views (with Total Debt kept separate from Cash & Asset)
CREATE VIEW IF NOT EXISTS wealth_summary AS
SELECT
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'outcome' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0)
  + COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'debt_payment' THEN amount ELSE 0 END), 0) AS total_cash,
    COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0) AS total_asset,
    COALESCE(SUM(CASE WHEN type = 'paylater_expense' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'debt_payment' THEN amount ELSE 0 END), 0) AS total_debt
FROM transactions
WHERE is_deleted = 0;

CREATE VIEW IF NOT EXISTS paylater_balances AS
SELECT
    p.id AS provider_id,
    p.name AS provider_name,
    p.default_due_day,
    COALESCE(SUM(CASE WHEN t.type = 'paylater_expense' AND t.is_deleted = 0 THEN t.amount ELSE 0 END), 0) AS total_charged,
    COALESCE(SUM(CASE WHEN t.type = 'debt_payment' AND t.is_deleted = 0 THEN t.amount ELSE 0 END), 0) AS total_paid,
    COALESCE(SUM(CASE WHEN t.type = 'paylater_expense' AND t.is_deleted = 0 THEN t.amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN t.type = 'debt_payment' AND t.is_deleted = 0 THEN t.amount ELSE 0 END), 0) AS remaining_debt
FROM paylater_providers p
LEFT JOIN transactions t ON t.paylater_provider_id = p.id
WHERE p.is_deleted = 0
GROUP BY p.id, p.name, p.default_due_day;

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
    COALESCE(SUM(CASE WHEN type = 'paylater_expense' THEN amount ELSE 0 END), 0) AS paylater_expense,
    COALESCE(SUM(CASE WHEN type = 'debt_payment' THEN amount ELSE 0 END), 0) AS debt_payment,
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'outcome' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0)
  + COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0)
  - COALESCE(SUM(CASE WHEN type = 'debt_payment' THEN amount ELSE 0 END), 0) AS balance
FROM transactions
WHERE is_deleted = 0
GROUP BY month;

CREATE VIEW IF NOT EXISTS weekly_totals AS
SELECT
    strftime('%Y-W%W', date) AS week,
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
    COALESCE(SUM(CASE WHEN type IN ('outcome', 'paylater_expense') THEN amount ELSE 0 END), 0) AS outcome,
    COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0) AS saving
FROM transactions
WHERE is_deleted = 0
GROUP BY week;

PRAGMA foreign_keys = ON;
