use sqlx::{sqlite::SqlitePoolOptions, Row};

#[tokio::test]
async fn test_v1_to_v2_migration_and_invariants() {
    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .connect("sqlite::memory:")
        .await
        .expect("Failed to open in-memory SQLite");

    // 1. Apply v1 schema
    sqlx::raw_sql(include_str!("../migrations/01_initial_schema.sql"))
        .execute(&pool)
        .await
        .expect("Failed to execute v1 schema");

    // 2. Seed dirty v1 data
    let now = "2025-04-01T00:00:00.000Z";
    sqlx::query(
        "INSERT INTO transactions (id, date, type, description, amount, category, created_at, updated_at, is_deleted) VALUES
         ('tx1', '2025-04-01', 'income', 'Gaji', 10000000, 'Gaji', ?, ?, 0),
         ('tx2', '2025-04-02', 'outcome', 'Makan Siang', 50000, 'Makan', ?, ?, 0),
         ('tx3', '2025-04-03', 'outcome', 'Makan Malam', 75000, 'makan ', ?, ?, 0),
         ('tx4', '2025-04-04', 'outcome', 'Tanpa Kategori', 25000, NULL, ?, ?, 0),
         ('tx5', '2025-04-05', 'saving', 'Dana Darurat', 2000000, 'Investasi', ?, ?, 0),
         ('tx6', '2025-04-06', 'income', 'Dividen', 500000, 'Investasi', ?, ?, 0)"
    )
    .bind(now).bind(now)
    .bind(now).bind(now)
    .bind(now).bind(now)
    .bind(now).bind(now)
    .bind(now).bind(now)
    .bind(now).bind(now)
    .execute(&pool)
    .await
    .expect("Failed to insert v1 transactions");

    sqlx::query(
        "INSERT INTO recurring_templates (id, description, amount, type, category, day_of_month, start_date, created_at, updated_at, is_deleted) VALUES
         ('rec1', 'Katering', 1500000, 'outcome', '  Makan  ', 1, '2025-01-01', ?, ?, 0)"
    )
    .bind(now).bind(now)
    .execute(&pool)
    .await
    .expect("Failed to insert v1 recurring template");

    sqlx::query(
        "INSERT INTO wishlist_items (id, name, price, bought, created_at, updated_at, is_deleted) VALUES
         ('w1', 'Laptop', 5000000, 0, ?, ?, 0)"
    )
    .bind(now).bind(now)
    .execute(&pool)
    .await
    .expect("Failed to insert v1 wishlist item");

    // 3. Apply v2 migration
    sqlx::raw_sql(include_str!("../migrations/02_budgets_and_monthly.sql"))
        .execute(&pool)
        .await
        .expect("Failed to execute v2 migration");

    // 4. Assert zero row loss
    let tx_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM transactions")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(tx_count, 6);

    // 5. Assert deterministic category_id backfill & casing/whitespace folding
    let tx2_cat: Option<String> = sqlx::query_scalar("SELECT category_id FROM transactions WHERE id = 'tx2'")
        .fetch_one(&pool)
        .await
        .unwrap();
    let tx3_cat: Option<String> = sqlx::query_scalar("SELECT category_id FROM transactions WHERE id = 'tx3'")
        .fetch_one(&pool)
        .await
        .unwrap();
    let tx4_cat: Option<String> = sqlx::query_scalar("SELECT category_id FROM transactions WHERE id = 'tx4'")
        .fetch_one(&pool)
        .await
        .unwrap();
    let tx5_cat: Option<String> = sqlx::query_scalar("SELECT category_id FROM transactions WHERE id = 'tx5'")
        .fetch_one(&pool)
        .await
        .unwrap();
    let tx6_cat: Option<String> = sqlx::query_scalar("SELECT category_id FROM transactions WHERE id = 'tx6'")
        .fetch_one(&pool)
        .await
        .unwrap();
    let rec1_cat: Option<String> = sqlx::query_scalar("SELECT category_id FROM recurring_templates WHERE id = 'rec1'")
        .fetch_one(&pool)
        .await
        .unwrap();

    assert_eq!(tx2_cat.as_deref(), Some("cat:outcome:makan"));
    assert_eq!(tx3_cat.as_deref(), Some("cat:outcome:makan"));
    assert_eq!(tx4_cat, None);
    assert_eq!(tx5_cat.as_deref(), Some("cat:saving:investasi"));
    assert_eq!(tx6_cat.as_deref(), Some("cat:income:investasi"));
    assert_eq!(rec1_cat.as_deref(), Some("cat:outcome:makan"));

    // System categories exist
    let sys_count: i64 = sqlx::query_scalar(
        "SELECT COUNT(*) FROM categories WHERE id IN ('cat:outcome:tagihan rutin', 'cat:outcome:wishlist')"
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(sys_count, 2);

    // 6. Partial unique index: active duplicate fails, soft-delete + recreate succeeds
    let dup_res = sqlx::query(
        "INSERT INTO categories (id, name, type, created_at, updated_at, is_deleted) VALUES ('cat_dup', 'makan ', 'outcome', ?, ?, 0)"
    )
    .bind(now).bind(now)
    .execute(&pool)
    .await;
    assert!(dup_res.is_err(), "Active duplicate category name+type should fail");

    sqlx::query("UPDATE categories SET is_deleted = 1 WHERE id = 'cat:outcome:makan'")
        .execute(&pool)
        .await
        .unwrap();
    let recreate_res = sqlx::query(
        "INSERT INTO categories (id, name, type, created_at, updated_at, is_deleted) VALUES ('cat_new_makan', 'Makan', 'outcome', ?, ?, 0)"
    )
    .bind(now).bind(now)
    .execute(&pool)
    .await;
    assert!(recreate_res.is_ok(), "Recreating a soft-deleted category should succeed");

    // 7. CHECK (amount > 0) rejects zero and negative amounts
    let zero_res = sqlx::query(
        "INSERT INTO transactions (id, date, type, description, amount, created_at, updated_at, is_deleted) VALUES ('tx_zero', '2025-04-07', 'outcome', 'Zero', 0, ?, ?, 0)"
    )
    .bind(now).bind(now)
    .execute(&pool)
    .await;
    assert!(zero_res.is_err(), "Zero amount should be rejected");

    // 8. saving_withdrawal & views invariants
    sqlx::query(
        "INSERT INTO transactions (id, date, type, description, amount, created_at, updated_at, is_deleted) VALUES ('tx7', '2025-04-10', 'saving_withdrawal', 'Tarik Darurat', 500000, ?, ?, 0)"
    )
    .bind(now).bind(now)
    .execute(&pool)
    .await
    .expect("saving_withdrawal insert should succeed");

    let wealth_row = sqlx::query("SELECT total_cash, total_asset FROM wealth_summary")
        .fetch_one(&pool)
        .await
        .unwrap();
    let total_cash: i64 = wealth_row.get("total_cash");
    let total_asset: i64 = wealth_row.get("total_asset");
    // cash = 10,500,000 - 150,000 - 2,000,000 + 500,000 = 8,850,000
    assert_eq!(total_cash, 8_850_000);
    // asset = 2,000,000 - 500,000 = 1,500,000
    assert_eq!(total_asset, 1_500_000);

    let net_income: i64 = sqlx::query_scalar("SELECT net FROM net_income")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(net_income, 8_850_000);

    let wishlist_leftover: i64 = sqlx::query_scalar("SELECT leftover FROM wishlist_leftover")
        .fetch_one(&pool)
        .await
        .unwrap();
    assert_eq!(wishlist_leftover, 3_850_000);

    let monthly_row = sqlx::query(
        "SELECT income, outcome, saving, saving_withdrawal, balance FROM monthly_totals WHERE month = '2025-04'"
    )
    .fetch_one(&pool)
    .await
    .unwrap();
    assert_eq!(monthly_row.get::<i64, _>("income"), 10_500_000);
    assert_eq!(monthly_row.get::<i64, _>("outcome"), 150_000);
    assert_eq!(monthly_row.get::<i64, _>("saving"), 2_000_000);
    assert_eq!(monthly_row.get::<i64, _>("saving_withdrawal"), 500_000);
    assert_eq!(monthly_row.get::<i64, _>("balance"), 8_850_000);
}
