use std::path::Path;
use tauri::Manager;
use tauri_plugin_sql::{Migration, MigrationKind};

// Learn more about Tauri commands at https://tauri.app/develop/calling-rust/
#[tauri::command]
fn greet(name: &str) -> String {
    format!("Hello, {}! You've been greeted from Rust!", name)
}

/// Copies an existing v1 `recapt.db` to `recapt.db.v1.bak` once before v2 migrations run.
fn backup_v1_database_in_dir(dir: &Path) {
    let db_path = dir.join("recapt.db");
    let backup_path = dir.join("recapt.db.v1.bak");

    if db_path.exists() && !backup_path.exists() {
        if let Err(err) = std::fs::copy(&db_path, &backup_path) {
            eprintln!(
                "Warning: failed to create pre-migration backup at {:?}: {}",
                backup_path, err
            );
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create_initial_schema",
            sql: include_str!("../migrations/01_initial_schema.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "budgets_and_monthly",
            sql: include_str!("../migrations/02_budgets_and_monthly.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "paylater_debt",
            sql: include_str!("../migrations/03_paylater_debt.sql"),
            kind: MigrationKind::Up,
        },
    ];

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            if let Ok(app_config_dir) = app.path().app_config_dir() {
                backup_v1_database_in_dir(&app_config_dir);
            }
            if let Ok(app_data_dir) = app.path().app_data_dir() {
                backup_v1_database_in_dir(&app_data_dir);
            }
            Ok(())
        })
        .plugin(
            tauri_plugin_sql::Builder::default()
                .add_migrations("sqlite:recapt.db", migrations)
                .build(),
        )
        .invoke_handler(tauri::generate_handler![greet])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
