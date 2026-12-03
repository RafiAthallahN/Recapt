import {
  getDb,
  bumpDbRevision,
  FALLBACK_KEYS,
  getFallback,
  saveFallback,
} from './client';
import { getCurrentISOString } from '../utils/date';
import type { WishlistItem } from '../types/database';

export async function fetchWishlist(): Promise<WishlistItem[]> {
  const db = await getDb();
  if (db) {
    return await db.select<WishlistItem[]>(
      'SELECT * FROM wishlist_items WHERE is_deleted = 0 ORDER BY bought ASC, created_at DESC'
    );
  }
  return getFallback<WishlistItem>(FALLBACK_KEYS.wishlist, [])
    .filter((w) => w.is_deleted === 0)
    .sort((a, b) => a.bought - b.bought || b.created_at.localeCompare(a.created_at));
}

export async function fetchWishlistLeftover(): Promise<number> {
  const db = await getDb();
  if (db) {
    const rows = await db.select<{ leftover: number | null }[]>(
      'SELECT COALESCE(leftover, 0) AS leftover FROM wishlist_leftover'
    );
    return rows[0]?.leftover ?? 0;
  }
  return 0;
}

export async function addWishlistItem(item: Omit<WishlistItem, 'is_deleted'>): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.execute(
      `INSERT INTO wishlist_items (id, name, price, bought, created_at, updated_at, is_deleted)
       VALUES ($1, $2, $3, $4, $5, $6, 0)`,
      [item.id, item.name, item.price, item.bought, item.created_at, item.updated_at]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<WishlistItem>(FALLBACK_KEYS.wishlist, []);
  current.push({ ...item, is_deleted: 0 });
  saveFallback(FALLBACK_KEYS.wishlist, current);
  bumpDbRevision();
}

export async function toggleWishlistBought(id: string, bought: boolean): Promise<void> {
  const db = await getDb();
  const updatedAt = getCurrentISOString();
  const boughtVal = bought ? 1 : 0;
  if (db) {
    await db.execute(
      `UPDATE wishlist_items SET bought = $1, updated_at = $2 WHERE id = $3`,
      [boughtVal, updatedAt, id]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<WishlistItem>(FALLBACK_KEYS.wishlist, []);
  const idx = current.findIndex((w) => w.id === id);
  if (idx !== -1) {
    current[idx].bought = boughtVal;
    current[idx].updated_at = updatedAt;
    saveFallback(FALLBACK_KEYS.wishlist, current);
    bumpDbRevision();
  }
}

export async function deleteWishlistItem(id: string): Promise<void> {
  const db = await getDb();
  const updatedAt = getCurrentISOString();
  if (db) {
    await db.execute(
      `UPDATE wishlist_items SET is_deleted = 1, updated_at = $1 WHERE id = $2`,
      [updatedAt, id]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<WishlistItem>(FALLBACK_KEYS.wishlist, []);
  const idx = current.findIndex((w) => w.id === id);
  if (idx !== -1) {
    current[idx].is_deleted = 1;
    current[idx].updated_at = updatedAt;
    saveFallback(FALLBACK_KEYS.wishlist, current);
    bumpDbRevision();
  }
}
