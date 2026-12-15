import {
  getDb,
  bumpDbRevision,
  FALLBACK_KEYS,
  getFallback,
  saveFallback,
} from './client';
import { getCurrentISOString } from '../utils/date';
import type { Category, PaylaterProvider, RecurringTemplate } from '../types/database';

export async function fetchRecurringTemplates(): Promise<RecurringTemplate[]> {
  const db = await getDb();
  if (db) {
    return await db.select<RecurringTemplate[]>(
      `SELECT
         r.*,
         COALESCE(c.name, r.category) AS category_name,
         p.name AS paylater_provider_name
       FROM recurring_templates r
       LEFT JOIN categories c ON r.category_id = c.id
       LEFT JOIN paylater_providers p ON r.paylater_provider_id = p.id
       WHERE r.is_deleted = 0
       ORDER BY r.active DESC, r.day_of_month ASC`
    );
  }

  const categories = getFallback<Category>(FALLBACK_KEYS.categories, []);
  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const providers = getFallback<PaylaterProvider>(FALLBACK_KEYS.paylaterProviders, []);
  const provMap = new Map(providers.map((p) => [p.id, p.name]));

  return getFallback<RecurringTemplate>(FALLBACK_KEYS.recurring, [])
    .filter((r) => r.is_deleted === 0)
    .map((r) => ({
      ...r,
      category_name: (r.category_id ? catMap.get(r.category_id) : null) ?? r.category ?? null,
      paylater_provider_name: r.paylater_provider_id ? provMap.get(r.paylater_provider_id) ?? null : null,
    }))
    .sort((a, b) => b.active - a.active || a.day_of_month - b.day_of_month);
}

export async function addRecurringTemplate(
  template: Omit<RecurringTemplate, 'is_deleted'>
): Promise<void> {
  const db = await getDb();
  if (db) {
    await db.execute(
      `INSERT INTO recurring_templates (
         id, description, amount, type, category, category_id, paylater_provider_id,
         day_of_month, start_date, total_installments, installments_paid, active,
         created_at, updated_at, is_deleted
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 0)`,
      [
        template.id,
        template.description,
        template.amount,
        template.type,
        template.category ?? null,
        template.category_id ?? null,
        template.paylater_provider_id ?? null,
        template.day_of_month,
        template.start_date,
        template.total_installments ?? null,
        template.installments_paid,
        template.active,
        template.created_at,
        template.updated_at,
      ]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<RecurringTemplate>(FALLBACK_KEYS.recurring, []);
  current.push({ ...template, is_deleted: 0 });
  saveFallback(FALLBACK_KEYS.recurring, current);
  bumpDbRevision();
}

export async function updateRecurringProgress(
  id: string,
  installmentsPaid: number,
  active: number
): Promise<void> {
  const db = await getDb();
  const updatedAt = getCurrentISOString();
  if (db) {
    await db.execute(
      `UPDATE recurring_templates
       SET installments_paid = $1, active = $2, updated_at = $3
       WHERE id = $4`,
      [installmentsPaid, active, updatedAt, id]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<RecurringTemplate>(FALLBACK_KEYS.recurring, []);
  const idx = current.findIndex((r) => r.id === id);
  if (idx !== -1) {
    current[idx].installments_paid = installmentsPaid;
    current[idx].active = active;
    current[idx].updated_at = updatedAt;
    saveFallback(FALLBACK_KEYS.recurring, current);
    bumpDbRevision();
  }
}

export async function toggleRecurringActive(id: string, active: number): Promise<void> {
  const db = await getDb();
  const updatedAt = getCurrentISOString();
  if (db) {
    await db.execute(
      `UPDATE recurring_templates SET active = $1, updated_at = $2 WHERE id = $3`,
      [active, updatedAt, id]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<RecurringTemplate>(FALLBACK_KEYS.recurring, []);
  const idx = current.findIndex((r) => r.id === id);
  if (idx !== -1) {
    current[idx].active = active;
    current[idx].updated_at = updatedAt;
    saveFallback(FALLBACK_KEYS.recurring, current);
    bumpDbRevision();
  }
}

export async function deleteRecurringTemplate(id: string): Promise<void> {
  const db = await getDb();
  const updatedAt = getCurrentISOString();
  if (db) {
    await db.execute(
      `UPDATE recurring_templates SET is_deleted = 1, updated_at = $1 WHERE id = $2`,
      [updatedAt, id]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<RecurringTemplate>(FALLBACK_KEYS.recurring, []);
  const idx = current.findIndex((r) => r.id === id);
  if (idx !== -1) {
    current[idx].is_deleted = 1;
    current[idx].updated_at = updatedAt;
    saveFallback(FALLBACK_KEYS.recurring, current);
    bumpDbRevision();
  }
}
