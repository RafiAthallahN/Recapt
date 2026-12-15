import {
  getDb,
  bumpDbRevision,
  FALLBACK_KEYS,
  getFallback,
  saveFallback,
} from './client';
import { getCurrentISOString, getMonthDateBounds, shiftMonth } from '../utils/date';
import type {
  Category,
  CategoryBudget,
  CategoryBudgetProgress,
  Transaction,
} from '../types/database';

function makeBudgetId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `bud_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
}

async function upsertSingleRow(
  db: NonNullable<Awaited<ReturnType<typeof getDb>>>,
  categoryId: string,
  effectiveMonth: string,
  amount: number | null,
  now: string
): Promise<void> {
  const existing = await db.select<{ id: string }[]>(
    `SELECT id FROM category_budgets
     WHERE category_id = $1 AND effective_month = $2 AND is_deleted = 0
     LIMIT 1`,
    [categoryId, effectiveMonth]
  );

  if (existing.length > 0) {
    await db.execute(
      `UPDATE category_budgets SET amount = $1, updated_at = $2 WHERE id = $3`,
      [amount, now, existing[0].id]
    );
  } else {
    await db.execute(
      `INSERT INTO category_budgets (id, category_id, effective_month, amount, created_at, updated_at, is_deleted)
       VALUES ($1, $2, $3, $4, $5, $6, 0)`,
      [makeBudgetId(), categoryId, effectiveMonth, amount, now, now]
    );
  }
}

export async function upsertCategoryBudget(
  categoryId: string,
  effectiveMonth: string,
  amount: number | null,
  scope: 'from_month' | 'single_month' = 'from_month'
): Promise<void> {
  const normalizedAmount = amount !== null && amount > 0 ? Math.round(amount) : null;
  const now = getCurrentISOString();
  const db = await getDb();

  if (db) {
    await db.execute('BEGIN TRANSACTION;');
    try {
      if (scope === 'single_month') {
        const nextMonth = shiftMonth(effectiveMonth, 1);
        const nextExplicit = await db.select<{ id: string }[]>(
          `SELECT id FROM category_budgets
           WHERE category_id = $1 AND effective_month = $2 AND is_deleted = 0
           LIMIT 1`,
          [categoryId, nextMonth]
        );

        if (nextExplicit.length === 0) {
          const priorRows = await db.select<{ amount: number | null }[]>(
            `SELECT amount FROM category_budgets
             WHERE category_id = $1 AND effective_month <= $2 AND is_deleted = 0
             ORDER BY effective_month DESC
             LIMIT 1`,
            [categoryId, effectiveMonth]
          );
          const priorAmount = priorRows.length > 0 ? priorRows[0].amount : null;
          await upsertSingleRow(db, categoryId, nextMonth, priorAmount, now);
        }
      }

      await upsertSingleRow(db, categoryId, effectiveMonth, normalizedAmount, now);
      await db.execute('COMMIT;');
      bumpDbRevision();
    } catch (err) {
      await db.execute('ROLLBACK;');
      throw err;
    }
    return;
  }

  // Browser dev fallback
  const current = getFallback<CategoryBudget>(FALLBACK_KEYS.budgets, []);
  const upsertFallback = (m: string, val: number | null) => {
    const idx = current.findIndex(
      (b) => b.category_id === categoryId && b.effective_month === m && b.is_deleted === 0
    );
    if (idx !== -1) {
      current[idx] = { ...current[idx], amount: val, updated_at: now };
    } else {
      current.push({
        id: makeBudgetId(),
        category_id: categoryId,
        effective_month: m,
        amount: val,
        created_at: now,
        updated_at: now,
        is_deleted: 0,
      });
    }
  };

  if (scope === 'single_month') {
    const nextMonth = shiftMonth(effectiveMonth, 1);
    const hasNext = current.some(
      (b) => b.category_id === categoryId && b.effective_month === nextMonth && b.is_deleted === 0
    );
    if (!hasNext) {
      const prior = current
        .filter(
          (b) =>
            b.category_id === categoryId &&
            b.effective_month <= effectiveMonth &&
            b.is_deleted === 0
        )
        .sort((a, b) => b.effective_month.localeCompare(a.effective_month))[0];
      upsertFallback(nextMonth, prior ? prior.amount : null);
    }
  }

  upsertFallback(effectiveMonth, normalizedAmount);
  saveFallback(FALLBACK_KEYS.budgets, current);
  bumpDbRevision();
}

interface RawBudgetProgressRow {
  category_id: string;
  category_name: string;
  category_type: 'income' | 'outcome' | 'saving';
  is_deleted: number;
  budget_amount: number | null;
  effective_month: string | null;
  actual_amount: number;
}

export async function fetchBudgetProgressForMonth(
  month: string
): Promise<CategoryBudgetProgress[]> {
  const { start, nextStart } = getMonthDateBounds(month);
  const db = await getDb();

  if (db) {
    const rows = await db.select<RawBudgetProgressRow[]>(
      `SELECT
         c.id AS category_id,
         c.name AS category_name,
         c.type AS category_type,
         c.is_deleted AS is_deleted,
         (
           SELECT cb.amount
           FROM category_budgets cb
           WHERE cb.category_id = c.id
             AND cb.is_deleted = 0
             AND cb.effective_month <= $1
           ORDER BY cb.effective_month DESC
           LIMIT 1
         ) AS budget_amount,
         (
           SELECT cb.effective_month
           FROM category_budgets cb
           WHERE cb.category_id = c.id
             AND cb.is_deleted = 0
             AND cb.effective_month <= $1
           ORDER BY cb.effective_month DESC
           LIMIT 1
         ) AS effective_month,
         COALESCE((
           SELECT SUM(t.amount)
           FROM transactions t
           WHERE t.is_deleted = 0
             AND t.category_id = c.id
             AND (
               t.type = c.type
               OR (c.type = 'outcome' AND t.type = 'paylater_expense')
             )
             AND t.date >= $2
             AND t.date < $3
         ), 0) AS actual_amount
       FROM categories c
       WHERE c.type IN ('outcome', 'saving')
         AND (
           c.is_deleted = 0
           OR EXISTS (
             SELECT 1 FROM transactions t2
             WHERE t2.is_deleted = 0
               AND t2.category_id = c.id
               AND t2.date >= $2
               AND t2.date < $3
           )
         )
       ORDER BY c.type ASC, actual_amount DESC, LOWER(c.name) ASC`,
      [month, start, nextStart]
    );

    return rows.map((r) => {
      const hasBudget = r.budget_amount !== null && r.budget_amount > 0;
      return {
        category_id: r.category_id,
        category_name: r.category_name,
        category_type: r.category_type,
        budget_amount: hasBudget ? r.budget_amount : null,
        effective_month: r.effective_month,
        actual_amount: r.actual_amount ?? 0,
        percentage: hasBudget
          ? Math.round(((r.actual_amount ?? 0) / r.budget_amount!) * 100)
          : null,
        delta: hasBudget ? (r.actual_amount ?? 0) - r.budget_amount! : null,
        is_archived: r.is_deleted === 1,
      };
    });
  }

  // Browser dev fallback
  const categories = getFallback<Category>(FALLBACK_KEYS.categories, []).filter(
    (c) => c.type === 'outcome' || c.type === 'saving'
  );
  const budgets = getFallback<CategoryBudget>(FALLBACK_KEYS.budgets, []);
  const txs = getFallback<Transaction>(FALLBACK_KEYS.transactions, []).filter(
    (t) => t.is_deleted === 0 && t.date >= start && t.date < nextStart
  );

  return categories
    .filter((c) => c.is_deleted === 0 || txs.some((t) => t.category_id === c.id))
    .map((c) => {
      const activeBudget = budgets
        .filter(
          (b) => b.category_id === c.id && b.is_deleted === 0 && b.effective_month <= month
        )
        .sort((a, b) => b.effective_month.localeCompare(a.effective_month))[0];
      const budgetAmount =
        activeBudget && activeBudget.amount !== null && activeBudget.amount > 0
          ? activeBudget.amount
          : null;
      const actualAmount = txs
        .filter(
          (t) =>
            t.category_id === c.id &&
            (t.type === c.type || (c.type === 'outcome' && t.type === 'paylater_expense'))
        )
        .reduce((acc, t) => acc + t.amount, 0);

      return {
        category_id: c.id,
        category_name: c.name,
        category_type: c.type,
        budget_amount: budgetAmount,
        effective_month: activeBudget?.effective_month ?? null,
        actual_amount: actualAmount,
        percentage: budgetAmount ? Math.round((actualAmount / budgetAmount) * 100) : null,
        delta: budgetAmount ? actualAmount - budgetAmount : null,
        is_archived: c.is_deleted === 1,
      };
    });
}
