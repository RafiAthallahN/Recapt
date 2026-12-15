import {
  getDb,
  bumpDbRevision,
  FALLBACK_KEYS,
  getFallback,
  saveFallback,
} from './client';
import { getCurrentISOString } from '../utils/date';
import type { Category, PaylaterProvider, Transaction } from '../types/database';

export async function fetchTransactions(): Promise<Transaction[]> {
  const db = await getDb();
  if (db) {
    return await db.select<Transaction[]>(
      `SELECT
         t.*,
         COALESCE(c.name, t.category) AS category_name,
         p.name AS paylater_provider_name
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       LEFT JOIN paylater_providers p ON t.paylater_provider_id = p.id
       WHERE t.is_deleted = 0
       ORDER BY t.date DESC, t.created_at DESC`
    );
  }

  const categories = getFallback<Category>(FALLBACK_KEYS.categories, []);
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const providers = getFallback<PaylaterProvider>(FALLBACK_KEYS.paylaterProviders, []);
  const provMap = new Map(providers.map((p) => [p.id, p.name]));

  return getFallback<Transaction>(FALLBACK_KEYS.transactions, [])
    .filter((t) => t.is_deleted === 0)
    .map((t) => ({
      ...t,
      category_name: (t.category_id ? catMap.get(t.category_id) : null) ?? t.category ?? null,
      paylater_provider_name: t.paylater_provider_id ? provMap.get(t.paylater_provider_id) ?? null : null,
    }))
    .sort((a, b) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at));
}

export async function addTransaction(tx: Omit<Transaction, 'is_deleted'>): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.execute(
      `INSERT INTO transactions (
         id, date, type, description, amount, category, category_id,
         paylater_provider_id, recurring_template_id, wishlist_item_id,
         created_at, updated_at, is_deleted
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 0)`,
      [
        tx.id,
        tx.date,
        tx.type,
        tx.description,
        tx.amount,
        tx.category ?? null,
        tx.category_id ?? null,
        tx.paylater_provider_id ?? null,
        tx.recurring_template_id ?? null,
        tx.wishlist_item_id ?? null,
        tx.created_at,
        tx.updated_at,
      ]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<Transaction>(FALLBACK_KEYS.transactions, []);
  current.push({ ...tx, is_deleted: 0 });
  saveFallback(FALLBACK_KEYS.transactions, current);
  bumpDbRevision();
}

export async function updateTransaction(tx: Partial<Transaction> & { id: string }): Promise<void> {
  const db = await getDb();
  const updatedAt = getCurrentISOString();

  if (db) {
    const sets: string[] = [];
    const params: unknown[] = [];
    const pushField = (col: string, val: unknown) => {
      params.push(val);
      sets.push(`${col} = $${params.length}`);
    };

    if ('date' in tx && tx.date !== undefined) pushField('date', tx.date);
    if ('type' in tx && tx.type !== undefined) pushField('type', tx.type);
    if ('description' in tx && tx.description !== undefined) pushField('description', tx.description);
    if ('amount' in tx && tx.amount !== undefined) pushField('amount', tx.amount);
    if ('category' in tx) pushField('category', tx.category ?? null);
    if ('category_id' in tx) pushField('category_id', tx.category_id ?? null);
    if ('paylater_provider_id' in tx) pushField('paylater_provider_id', tx.paylater_provider_id ?? null);

    pushField('updated_at', updatedAt);
    params.push(tx.id);
    const idParam = `$${params.length}`;

    await db.execute(
      `UPDATE transactions SET ${sets.join(', ')} WHERE id = ${idParam}`,
      params
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<Transaction>(FALLBACK_KEYS.transactions, []);
  const idx = current.findIndex((t) => t.id === tx.id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], ...tx, updated_at: updatedAt };
    saveFallback(FALLBACK_KEYS.transactions, current);
    bumpDbRevision();
  }
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDb();
  const updatedAt = getCurrentISOString();
  if (db) {
    await db.execute(
      `UPDATE transactions SET is_deleted = 1, updated_at = $1 WHERE id = $2`,
      [updatedAt, id]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<Transaction>(FALLBACK_KEYS.transactions, []);
  const idx = current.findIndex((t) => t.id === id);
  if (idx !== -1) {
    current[idx].is_deleted = 1;
    current[idx].updated_at = updatedAt;
    saveFallback(FALLBACK_KEYS.transactions, current);
    bumpDbRevision();
  }
}
