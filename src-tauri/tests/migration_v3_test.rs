use sqlx::{sqlite::SqlitePoolOptions, Row};

#[tokio::test]
async fn test_v1_to_v3_paylater_migration_and_views() {
    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect("sqlite::memory:")
        .await
        .expect("Failed to open in-memory SQLite");

    // 1. Apply v1 -> v2 -> v3 migrations
    sqlx::raw_sql(include_str!("../migrations/01_initial_schema.sql"))
        .execute(&pool)
        .await
        .expect("Failed to execute v1 schema");

    let now = "2026-04-01T00:00:00.000Z";
    sqlx::query(
        "INSERT INTO transactions (id, date, type, description, amount, category, created_at, updated_at, is_deleted) VALUES
         ('tx1', '2026-04-01', 'income', 'Gaji', 10000000, 'Gaji', ?, ?, 0),
         ('tx2', '2026-04-02', 'outcome', 'Makan Siang', 100000, 'Makan', ?, ?, 0),
         ('tx3', '2026-04-03', 'saving', 'Tabungan', 2000000, 'Investasi', ?, ?, 0)"
    )
    .bind(now).bind(now)
    .bind(now).bind(now)
    .bind(now).bind(now)
    .execute(&pool)
    .await
    .expect("Failed to insert v1 transactions");

    sqlx::raw_sql(include_str!("../migrations/02_budgets_and_monthly.sql"))
        .execute(&pool)
        .await
        .expect("Failed to execute v2 migration");

    sqlx::raw_sql(include_str!("../migrations/03_paylater_debt.sql"))
        .execute(&pool)
        .await
        .expect("Failed to execute v3 migration");

    // 2. Verify existing rows survived v3 rebuild
    let tx_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM transactions WHERE is_deleted = 0")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(tx_count, 3);

    // 3. Create multiple PayLater providers
    sqlx::query(
        "INSERT INTO paylater_providers (id, name, default_due_day, created_at, updated_at, is_deleted) VALUES
         ('prov1', 'SPayLater', 25, ?, ?, 0),
         ('prov2', 'Kredivo', 10, ?, ?, 0)"
    )
    .bind(now).bind(now)
    .bind(now).bind(now)
    .execute(&pool)
    .await
    .expect("Failed to insert paylater providers");

    // 4. Insert paylater_expense and debt_payment
    sqlx::query(
        "INSERT INTO transactions (id, date, type, description, amount, paylater_provider_id, created_at, updated_at, is_deleted) VALUES
         ('tx_pl1', '2026-04-05', 'paylater_expense', 'Sepatu', 600000, 'prov1', ?, ?, 0),
         ('tx_pl2', '2026-04-06', 'paylater_expense', 'Headset', 400000, 'prov2', ?, ?, 0),
         ('tx_dp1', '2026-04-15', 'debt_payment', 'Bayar SPayLater', 200000, 'prov1', ?, ?, 0)"
    )
    .bind(now).bind(now)
    .bind(now).bind(now)
    .bind(now).bind(now)
    .execute(&pool)
    .await
    .expect("Failed to insert paylater transactions");

    // 5. Verify wealth_summary:
    // total_cash = 10,000,000 - 100,000 - 2,000,000 - 200,000 = 7,700,000 (paylater_expense does NOT reduce cash)
    // total_asset = 2,000,000
    // total_debt = (600,000 + 400,000) - 200,000 = 800,000
    let wealth = sqlx::query("SELECT total_cash, total_asset, total_debt FROM wealth_summary")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(wealth.get::<i64, _>("total_cash"), 7_700_000);
    assert_eq!(wealth.get::<i64, _>("total_asset"), 2_000_000);
    assert_eq!(wealth.get::<i64, _>("total_debt"), 800_000);

    // 6. Verify paylater_balances per provider
    let prov1_rem: i64 = sqlx::query_scalar(
        "SELECT remaining_debt FROM paylater_balances WHERE provider_id = 'prov1'"
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    let prov2_rem: i64 = sqlx::query_scalar(
        "SELECT remaining_debt FROM paylater_balances WHERE provider_id = 'prov2'"
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(prov1_rem, 400_000);
    assert_eq!(prov2_rem, 400_000);

    // 7. Verify recurring_templates supports debt_payment + paylater_provider_id
    sqlx::query(
        "INSERT INTO recurring_templates (id, description, amount, type, paylater_provider_id, day_of_month, start_date, total_installments, created_at, updated_at, is_deleted) VALUES
         ('rec_dp1', 'Cicilan Sepatu', 200000, 'debt_payment', 'prov1', 25, '2026-05-25', 3, ?, ?, 0)"
    )
    .bind(now).bind(now)
    .execute(&pool)
    .await
    .expect("Failed to insert debt_payment recurring template");
}
