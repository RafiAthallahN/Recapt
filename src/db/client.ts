import Database from '@tauri-apps/plugin-sql';
import { ref } from 'vue';

export function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export const isTauriEnv = ref(isTauriRuntime());
export const dbError = ref<string | null>(null);
export const dbRevision = ref(0);

let dbInstance: Database | null = null;
let dbLoadPromise: Promise<Database | null> | null = null;

export function bumpDbRevision(): void {
  dbRevision.value += 1;
}

export async function getDb(): Promise<Database | null> {
  if (dbInstance) return dbInstance;

  if (!isTauriRuntime()) {
    isTauriEnv.value = false;
    return null;
  }

  if (dbLoadPromise) return dbLoadPromise;

  dbLoadPromise = (async () => {
    try {
      const db = await Database.load('sqlite:recapt.db');
      await db.execute('PRAGMA foreign_keys = ON;');
      dbInstance = db;
      isTauriEnv.value = true;
      dbError.value = null;
      return db;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      dbError.value = message;
      dbLoadPromise = null;
      throw err;
    }
  })();

  return dbLoadPromise;
}

// Browser-only localStorage helpers (never used inside Tauri runtime)
export const FALLBACK_KEYS = {
  transactions: 'recapt_fallback_transactions',
  recurring: 'recapt_fallback_recurring',
  wishlist: 'recapt_fallback_wishlist',
  categories: 'recapt_fallback_categories',
  budgets: 'recapt_fallback_budgets',
  paylaterProviders: 'recapt_fallback_paylater_providers',
} as const;

export function getFallback<T>(key: string, defaultVal: T[]): T[] {
  if (typeof localStorage === 'undefined') return defaultVal;
  const data = localStorage.getItem(key);
  if (!data) return defaultVal;
  try {
    return JSON.parse(data);
  } catch {
    return defaultVal;
  }
}

export function saveFallback<T>(key: string, data: T[]): void {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(data));
}
