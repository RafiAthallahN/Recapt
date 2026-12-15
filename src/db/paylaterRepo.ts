import {
  getDb,
  bumpDbRevision,
  FALLBACK_KEYS,
  getFallback,
  saveFallback,
} from './client';
import { getCurrentISOString } from '../utils/date';
import type {
  PaylaterProvider,
  PaylaterProviderBalance,
  Transaction,
} from '../types/database';

function makeProviderId(name: string): string {
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug ? `pl:${slug}` : `pl_${Date.now()}`;
}

function makeUuid(prefix: string): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

export async function fetchPaylaterProviders(
  includeDeleted: boolean = false
): Promise<PaylaterProvider[]> {
  const db = await getDb();
  if (db) {
    const whereClause = includeDeleted ? '' : 'WHERE is_deleted = 0';
    return await db.select<PaylaterProvider[]>(
      `SELECT * FROM paylater_providers ${whereClause} ORDER BY LOWER(name) ASC`
    );
  }

  return getFallback<PaylaterProvider>(FALLBACK_KEYS.paylaterProviders, [])
    .filter((p) => includeDeleted || p.is_deleted === 0)
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()));
}

export async function fetchPaylaterBalances(): Promise<PaylaterProviderBalance[]> {
  const db = await getDb();
  if (db) {
    return await db.select<PaylaterProviderBalance[]>(
      `SELECT
         provider_id,
         provider_name,
         default_due_day,
         COALESCE(total_charged, 0) AS total_charged,
         COALESCE(total_paid, 0) AS total_paid,
         COALESCE(remaining_debt, 0) AS remaining_debt
       FROM paylater_balances
       ORDER BY remaining_debt DESC, LOWER(provider_name) ASC`
    );
  }

  const providers = getFallback<PaylaterProvider>(FALLBACK_KEYS.paylaterProviders, []).filter(
    (p) => p.is_deleted === 0
  );
  const txs = getFallback<Transaction>(FALLBACK_KEYS.transactions, []).filter(
    (t) => t.is_deleted === 0 && t.paylater_provider_id
  );

  return providers
    .map((p) => {
      let total_charged = 0;
      let total_paid = 0;
      for (const t of txs) {
        if (t.paylater_provider_id !== p.id) continue;
        if (t.type === 'paylater_expense') total_charged += t.amount;
        else if (t.type === 'debt_payment') total_paid += t.amount;
      }
      return {
        provider_id: p.id,
        provider_name: p.name,
        default_due_day: p.default_due_day ?? null,
        total_charged,
        total_paid,
        remaining_debt: total_charged - total_paid,
      };
    })
    .sort((a, b) => b.remaining_debt - a.remaining_debt || a.provider_name.localeCompare(b.provider_name));
}

export async function createPaylaterProvider(
  name: string,
  defaultDueDay?: number | null
): Promise<PaylaterProvider> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Nama provider tidak boleh kosong');
  }

  const normalizedDueDay =
    typeof defaultDueDay === 'number' && defaultDueDay >= 1 && defaultDueDay <= 31
      ? Math.round(defaultDueDay)
      : null;

  const now = getCurrentISOString();
  const db = await getDb();

  if (db) {
    const existingActive = await db.select<PaylaterProvider[]>(
      `SELECT * FROM paylater_providers WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) AND is_deleted = 0 LIMIT 1`,
      [trimmed]
    );
    if (existingActive.length > 0) {
      return existingActive[0];
    }

    const deterministicId = makeProviderId(trimmed);
    const idCollision = await db.select<{ id: string }[]>(
      `SELECT id FROM paylater_providers WHERE id = $1 LIMIT 1`,
      [deterministicId]
    );
    const id = idCollision.length > 0 ? makeUuid('pl') : deterministicId;

    const provider: PaylaterProvider = {
      id,
      name: trimmed,
      default_due_day: normalizedDueDay,
      created_at: now,
      updated_at: now,
      is_deleted: 0,
    };

    await db.execute(
      `INSERT INTO paylater_providers (id, name, default_due_day, created_at, updated_at, is_deleted)
       VALUES ($1, $2, $3, $4, $5, 0)`,
      [provider.id, provider.name, provider.default_due_day, provider.created_at, provider.updated_at]
    );
    bumpDbRevision();
    return provider;
  }

  const current = getFallback<PaylaterProvider>(FALLBACK_KEYS.paylaterProviders, []);
  const existing = current.find(
    (p) => p.is_deleted === 0 && p.name.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (existing) return existing;

  const provider: PaylaterProvider = {
    id: makeUuid('pl'),
    name: trimmed,
    default_due_day: normalizedDueDay,
    created_at: now,
    updated_at: now,
    is_deleted: 0,
  };
  current.push(provider);
  saveFallback(FALLBACK_KEYS.paylaterProviders, current);
  bumpDbRevision();
  return provider;
}

export async function archivePaylaterProvider(id: string): Promise<void> {
  const now = getCurrentISOString();
  const db = await getDb();
  if (db) {
    await db.execute(
      `UPDATE paylater_providers SET is_deleted = 1, updated_at = $1 WHERE id = $2`,
      [now, id]
    );
    bumpDbRevision();
    return;
  }

  const current = getFallback<PaylaterProvider>(FALLBACK_KEYS.paylaterProviders, []);
  const idx = current.findIndex((p) => p.id === id);
  if (idx !== -1) {
    current[idx] = { ...current[idx], is_deleted: 1, updated_at: now };
    saveFallback(FALLBACK_KEYS.paylaterProviders, current);
    bumpDbRevision();
  }
}
