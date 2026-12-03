import {
  getDb,
  bumpDbRevision,
  FALLBACK_KEYS,
  getFallback,
  saveFallback,
} from './client';
import { getCurrentISOString } from '../utils/date';
import type { Category, CategoryType } from '../types/database';

function makeCategoryId(type: CategoryType, name: string): string {
  const normalized = name.trim().toLowerCase();
  const base = `cat:${type}:${normalized}`;
  // If a soft-deleted row with the deterministic ID exists, or for user-created categories,
  // we use crypto.randomUUID() if needed, or deterministic ID when not colliding.
  return base;
}

function makeUuid(prefix: string): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

export async function fetchCategories(
  type?: CategoryType,
  includeDeleted: boolean = false
): Promise<Category[]> {
  const db = await getDb();
  if (db) {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (!includeDeleted) {
      conditions.push('is_deleted = 0');
    }
    if (type) {
      conditions.push(`type = $${params.length + 1}`);
      params.push(type);
    }
    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    return await db.select<Category[]>(
      `SELECT * FROM categories ${whereClause} ORDER BY LOWER(name) ASC`,
      params
    );
  }

  return getFallback<Category>(FALLBACK_KEYS.categories, [])
    .filter((c) => (includeDeleted || c.is_deleted === 0) && (!type || c.type === type))
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}

export async function createCategory(name: string, type: CategoryType): Promise<Category> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Nama kategori tidak boleh kosong');
  }

  const now = getCurrentISOString();
  const db = await getDb();

  if (db) {
    // Check if an active category with the same normalized name & type already exists
    const existingActive = await db.select<Category[]>(
      `SELECT * FROM categories WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) AND type = $2 AND is_deleted = 0 LIMIT 1`,
      [trimmed, type]
    );
    if (existingActive.length > 0) {
      return existingActive[0];
    }

    // Check if deterministic ID already exists (e.g., previously soft-deleted)
    const deterministicId = makeCategoryId(type, trimmed);
    const idCollision = await db.select<{ id: string }[]>(
      `SELECT id FROM categories WHERE id = $1 LIMIT 1`,
      [deterministicId]
    );
    const id = idCollision.length > 0 ? makeUuid('cat') : deterministicId;

    const category: Category = {
      id,
      name: trimmed,
      type,
      created_at: now,
      updated_at: now,
      is_deleted: 0,
    };

    await db.execute(
      `INSERT INTO categories (id, name, type, created_at, updated_at, is_deleted)
       VALUES ($1, $2, $3, $4, $5, 0)`,
      [category.id, category.name, category.type, category.created_at, category.updated_at]
    );
    bumpDbRevision();
    return category;
  }

  const current = getFallback<Category>(FALLBACK_KEYS.categories, []);
  const existing = current.find(
    (c) => c.is_deleted === 0 && c.type === type && c.name.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (existing) return existing;

  const category: Category = {
    id: makeUuid('cat'),
    name: trimmed,
    type,
    created_at: now,
    updated_at: now,
    is_deleted: 0,
  };
  current.push(category);
  saveFallback(FALLBACK_KEYS.categories, current);
  bumpDbRevision();
  return category;
}

export async function ensureSystemCategory(name: string, type: CategoryType): Promise<Category> {
  return createCategory(name, type);
}

export async function renameCategory(id: string, newName: string): Promise<void> {
  const trimmed = newName.trim();
  if (!trimmed) {
    throw new Error('Nama kategori tidak boleh kosong');
  }
  const now = getCurrentISOString();
  const db = await getDb();
  if (db) {
    await db.execute(
      `UPDATE categories SET name = $1, updated_at = $2 WHERE id = $3`,
      [trimmed, now, id]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<Category>(FALLBACK_KEYS.categories, []);
  const idx = current.findIndex((c) => c.id === id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], name: trimmed, updated_at: now };
    saveFallback(FALLBACK_KEYS.categories, current);
    bumpDbRevision();
  }
}

export async function archiveCategory(id: string): Promise<void> {
  const now = getCurrentISOString();
  const db = await getDb();
  if (db) {
    await db.execute(
      `UPDATE categories SET is_deleted = 1, updated_at = $1 WHERE id = $2`,
      [now, id]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<Category>(FALLBACK_KEYS.categories, []);
  const idx = current.findIndex((c) => c.id === id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], is_deleted: 1, updated_at: now };
    saveFallback(FALLBACK_KEYS.categories, current);
    bumpDbRevision();
  }
}

export async function mergeCategories(sourceId: string, targetId: string): Promise<void> {
  if (sourceId === targetId) return;
  const now = getCurrentISOString();
  const db = await getDb();
  if (db) {
    await db.execute('BEGIN TRANSACTION;');
    try {
      await db.execute(
        `UPDATE transactions SET category_id = $1, updated_at = $2 WHERE category_id = $3`,
        [targetId, now, sourceId]
      );
      await db.execute(
        `UPDATE recurring_templates SET category_id = $1, updated_at = $2 WHERE category_id = $3`,
        [targetId, now, sourceId]
      );
      await db.execute(
        `UPDATE category_budgets SET is_deleted = 1, updated_at = $1 WHERE category_id = $2 AND is_deleted = 0`,
        [now, sourceId]
      );
      await db.execute(
        `UPDATE categories SET is_deleted = 1, updated_at = $1 WHERE id = $2`,
        [now, sourceId]
      );
      await db.execute('COMMIT;');
      bumpDbRevision();
    } catch (err) {
      await db.execute('ROLLBACK;');
      throw err;
    }
    return;
  }

  const current = getFallback<Category>(FALLBACK_KEYS.categories, []);
  const idx = current.findIndex((c) => c.id === sourceId);
  if (idx !== -1) {
    current[idx] = { ...current[idx], is_deleted: 1, updated_at: now };
    saveFallback(FALLBACK_KEYS.categories, current);
    bumpDbRevision();
  }
}
