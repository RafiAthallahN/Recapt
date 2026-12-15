import { getDb, FALLBACK_KEYS, getFallback } from './client';
import { getISOWeekString, getMonthDateBounds, getTrailingMonths } from '../utils/date';
import type {
  Category,
  CategoryBreakdownItem,
  CategoryMonthlySeries,
  CategoryType,
  MonthlyTotal,
  Transaction,
  WealthSummary,
  WeeklyTotal,
} from '../types/database';

export async function fetchWealthSummary(): Promise<WealthSummary> {
  const db = await getDb();
  if (db) {
    const rows = await db.select<WealthSummary[]>(
      `SELECT
         COALESCE(total_cash, 0) AS total_cash,
         COALESCE(total_asset, 0) AS total_asset,
         COALESCE(total_debt, 0) AS total_debt
       FROM wealth_summary`
    );
    return rows[0] ?? { total_cash: 0, total_asset: 0, total_debt: 0 };
  }

  const txs = getFallback<Transaction>(FALLBACK_KEYS.transactions, []).filter(
    (t) => t.is_deleted === 0
  );
  let total_cash = 0;
  let total_asset = 0;
  let total_debt = 0;
  for (const t of txs) {
    if (t.type === 'income') total_cash += t.amount;
    else if (t.type === 'outcome') total_cash -= t.amount;
    else if (t.type === 'saving') {
      total_cash -= t.amount;
      total_asset += t.amount;
    } else if (t.type === 'saving_withdrawal') {
      total_cash += t.amount;
      total_asset -= t.amount;
    } else if (t.type === 'paylater_expense') {
      total_debt += t.amount;
    } else if (t.type === 'debt_payment') {
      total_cash -= t.amount;
      total_debt -= t.amount;
    }
  }
  return { total_cash, total_asset, total_debt };
}

export async function fetchNetIncome(): Promise<number> {
  const summary = await fetchWealthSummary();
  return summary.total_cash;
}

export async function fetchMonthlySummary(month: string): Promise<MonthlyTotal> {
  const { start, nextStart } = getMonthDateBounds(month);
  const db = await getDb();

  if (db) {
    const rows = await db.select<Omit<MonthlyTotal, 'month' | 'balance'>[]>(
      `SELECT
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
         COALESCE(SUM(CASE WHEN type = 'outcome' THEN amount ELSE 0 END), 0) AS outcome,
         COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0) AS saving,
         COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0) AS saving_withdrawal,
         COALESCE(SUM(CASE WHEN type = 'paylater_expense' THEN amount ELSE 0 END), 0) AS paylater_expense,
         COALESCE(SUM(CASE WHEN type = 'debt_payment' THEN amount ELSE 0 END), 0) AS debt_payment
       FROM transactions
       WHERE is_deleted = 0 AND date >= $1 AND date < $2`,
      [start, nextStart]
    );
    const r = rows[0] ?? {
      income: 0,
      outcome: 0,
      saving: 0,
      saving_withdrawal: 0,
      paylater_expense: 0,
      debt_payment: 0,
    };
    return {
      month,
      income: r.income,
      outcome: r.outcome,
      saving: r.saving,
      saving_withdrawal: r.saving_withdrawal,
      paylater_expense: r.paylater_expense,
      debt_payment: r.debt_payment,
      balance: r.income - r.outcome - r.saving + r.saving_withdrawal - r.debt_payment,
    };
  }

  const txs = getFallback<Transaction>(FALLBACK_KEYS.transactions, []).filter(
    (t) => t.is_deleted === 0 && t.date >= start && t.date < nextStart
  );
  let income = 0;
  let outcome = 0;
  let saving = 0;
  let saving_withdrawal = 0;
  let paylater_expense = 0;
  let debt_payment = 0;
  for (const t of txs) {
    if (t.type === 'income') income += t.amount;
    else if (t.type === 'outcome') outcome += t.amount;
    else if (t.type === 'saving') saving += t.amount;
    else if (t.type === 'saving_withdrawal') saving_withdrawal += t.amount;
    else if (t.type === 'paylater_expense') paylater_expense += t.amount;
    else if (t.type === 'debt_payment') debt_payment += t.amount;
  }
  return {
    month,
    income,
    outcome,
    saving,
    saving_withdrawal,
    paylater_expense,
    debt_payment,
    balance: income - outcome - saving + saving_withdrawal - debt_payment,
  };
}

export async function fetchCategoryBreakdownForMonth(
  month: string,
  type: CategoryType = 'outcome',
  topN: number = 4
): Promise<CategoryBreakdownItem[]> {
  const { start, nextStart } = getMonthDateBounds(month);
  const db = await getDb();

  let rawRows: { category_id: string | null; name: string; total: number }[] = [];

  if (db) {
    rawRows = await db.select<{ category_id: string | null; name: string; total: number }[]>(
      `SELECT
         t.category_id AS category_id,
         COALESCE(c.name, NULLIF(TRIM(t.category), ''), 'Lainnya') AS name,
         SUM(t.amount) AS total
       FROM transactions t
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.is_deleted = 0
         AND (t.type = $1 OR ($1 = 'outcome' AND t.type = 'paylater_expense'))
         AND t.date >= $2
         AND t.date < $3
       GROUP BY COALESCE(t.category_id, COALESCE(NULLIF(LOWER(TRIM(t.category)), ''), '__uncategorized__'))
       ORDER BY total DESC`,
      [type, start, nextStart]
    );
  } else {
    const categories = getFallback<Category>(FALLBACK_KEYS.categories, []);
    const catMap = new Map(categories.map((c) => [c.id, c.name]));
    const txs = getFallback<Transaction>(FALLBACK_KEYS.transactions, []).filter(
      (t) =>
        t.is_deleted === 0 &&
        (t.type === type || (type === 'outcome' && t.type === 'paylater_expense')) &&
        t.date >= start &&
        t.date < nextStart
    );
    const grouped = new Map<string, { category_id: string | null; name: string; total: number }>();
    for (const t of txs) {
      const name =
        (t.category_id ? catMap.get(t.category_id) : null) ??
        (t.category?.trim() || 'Lainnya');
      const key = t.category_id ?? name.toLowerCase();
      const existing = grouped.get(key);
      if (existing) {
        existing.total += t.amount;
      } else {
        grouped.set(key, { category_id: t.category_id ?? null, name, total: t.amount });
      }
    }
    rawRows = Array.from(grouped.values()).sort((a, b) => b.total - a.total);
  }

  const grandTotal = rawRows.reduce((acc, r) => acc + r.total, 0);
  if (grandTotal <= 0) return [];

  const top = rawRows.slice(0, topN).map((r) => ({ ...r }));
  const rest = rawRows.slice(topN);

  if (rest.length > 0) {
    const restSum = rest.reduce((acc, r) => acc + r.total, 0);
    const existingOther = top.find((r) => r.name.toLowerCase() === 'lainnya');
    if (existingOther) {
      existingOther.total += restSum;
    } else {
      top.push({ category_id: null, name: 'Lainnya', total: restSum });
    }
  }

  return top.map((item) => ({
    category_id: item.category_id,
    name: item.name,
    total: item.total,
    percentage: Math.round((item.total / grandTotal) * 100),
  }));
}

export async function fetchMonthlyTotalsWindow(
  endMonth: string,
  count: number = 6
): Promise<MonthlyTotal[]> {
  const months = getTrailingMonths(endMonth, count);
  const start = `${months[0]}-01`;
  const { nextStart } = getMonthDateBounds(endMonth);
  const db = await getDb();

  const byMonth = new Map<string, MonthlyTotal>();
  for (const m of months) {
    byMonth.set(m, {
      month: m,
      income: 0,
      outcome: 0,
      saving: 0,
      saving_withdrawal: 0,
      paylater_expense: 0,
      debt_payment: 0,
      balance: 0,
    });
  }

  if (db) {
    const rows = await db.select<MonthlyTotal[]>(
      `SELECT
         strftime('%Y-%m', date) AS month,
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS income,
         COALESCE(SUM(CASE WHEN type = 'outcome' THEN amount ELSE 0 END), 0) AS outcome,
         COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0) AS saving,
         COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0) AS saving_withdrawal,
         COALESCE(SUM(CASE WHEN type = 'paylater_expense' THEN amount ELSE 0 END), 0) AS paylater_expense,
         COALESCE(SUM(CASE WHEN type = 'debt_payment' THEN amount ELSE 0 END), 0) AS debt_payment,
         COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0)
         - COALESCE(SUM(CASE WHEN type = 'outcome' THEN amount ELSE 0 END), 0)
         - COALESCE(SUM(CASE WHEN type = 'saving' THEN amount ELSE 0 END), 0)
         + COALESCE(SUM(CASE WHEN type = 'saving_withdrawal' THEN amount ELSE 0 END), 0)
         - COALESCE(SUM(CASE WHEN type = 'debt_payment' THEN amount ELSE 0 END), 0) AS balance
       FROM transactions
       WHERE is_deleted = 0 AND date >= $1 AND date < $2
       GROUP BY month
       ORDER BY month ASC`,
      [start, nextStart]
    );
    for (const r of rows) {
      if (byMonth.has(r.month)) {
        byMonth.set(r.month, r);
      }
    }
  } else {
    const txs = getFallback<Transaction>(FALLBACK_KEYS.transactions, []).filter(
      (t) => t.is_deleted === 0 && t.date >= start && t.date < nextStart
    );
    for (const t of txs) {
      const m = t.date.substring(0, 7);
      const entry = byMonth.get(m);
      if (!entry) continue;
      if (t.type === 'income') entry.income += t.amount;
      else if (t.type === 'outcome') entry.outcome += t.amount;
      else if (t.type === 'saving') entry.saving += t.amount;
      else if (t.type === 'saving_withdrawal') entry.saving_withdrawal += t.amount;
      else if (t.type === 'paylater_expense') entry.paylater_expense += t.amount;
      else if (t.type === 'debt_payment') entry.debt_payment += t.amount;
      entry.balance =
        entry.income - entry.outcome - entry.saving + entry.saving_withdrawal - entry.debt_payment;
    }
  }

  return months.map((m) => byMonth.get(m)!);
}

export async function fetchCategoryTrendsWindow(
  endMonth: string,
  count: number = 6,
  type: CategoryType = 'outcome'
): Promise<CategoryMonthlySeries[]> {
  const months = getTrailingMonths(endMonth, count);
  const start = `${months[0]}-01`;
  const { nextStart } = getMonthDateBounds(endMonth);
  const db = await getDb();

  interface RawTrendRow {
    category_id: string;
    category_name: string;
    category_type: CategoryType;
    month: string;
    total: number;
  }

  let rows: RawTrendRow[] = [];

  if (db) {
    rows = await db.select<RawTrendRow[]>(
      `SELECT
         c.id AS category_id,
         c.name AS category_name,
         c.type AS category_type,
         strftime('%Y-%m', t.date) AS month,
         SUM(t.amount) AS total
       FROM transactions t
       JOIN categories c ON t.category_id = c.id
       WHERE t.is_deleted = 0
         AND (t.type = $1 OR ($1 = 'outcome' AND t.type = 'paylater_expense'))
         AND t.date >= $2
         AND t.date < $3
       GROUP BY c.id, month
       ORDER BY month ASC`,
      [type, start, nextStart]
    );
  } else {
    const categories = getFallback<Category>(FALLBACK_KEYS.categories, []);
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const txs = getFallback<Transaction>(FALLBACK_KEYS.transactions, []).filter(
      (t) =>
        t.is_deleted === 0 &&
        (t.type === type || (type === 'outcome' && t.type === 'paylater_expense')) &&
        t.category_id &&
        t.date >= start &&
        t.date < nextStart
    );
    const agg = new Map<string, RawTrendRow>();
    for (const t of txs) {
      const cat = catMap.get(t.category_id!);
      if (!cat) continue;
      const month = t.date.substring(0, 7);
      const key = `${cat.id}::${month}`;
      const existing = agg.get(key);
      if (existing) existing.total += t.amount;
      else {
        agg.set(key, {
          category_id: cat.id,
          category_name: cat.name,
          category_type: cat.type,
          month,
          total: t.amount,
        });
      }
    }
    rows = Array.from(agg.values());
  }

  const seriesMap = new Map<
    string,
    { category_id: string; category_name: string; category_type: CategoryType; byMonth: Map<string, number>; sum: number }
  >();

  for (const r of rows) {
    let entry = seriesMap.get(r.category_id);
    if (!entry) {
      entry = {
        category_id: r.category_id,
        category_name: r.category_name,
        category_type: r.category_type,
        byMonth: new Map(),
        sum: 0,
      };
      seriesMap.set(r.category_id, entry);
    }
    entry.byMonth.set(r.month, r.total);
    entry.sum += r.total;
  }

  return Array.from(seriesMap.values())
    .sort((a, b) => b.sum - a.sum)
    .map((entry) => ({
      category_id: entry.category_id,
      category_name: entry.category_name,
      category_type: entry.category_type,
      points: months.map((m) => ({
        month: m,
        total: entry.byMonth.get(m) ?? 0,
      })),
    }));
}

export async function fetchWeeklyTotals(): Promise<WeeklyTotal[]> {
  const db = await getDb();
  if (db) {
    return await db.select<WeeklyTotal[]>(
      `SELECT week, income, outcome, saving
       FROM weekly_totals
       ORDER BY week DESC
       LIMIT 6`
    );
  }

  const txs = getFallback<Transaction>(FALLBACK_KEYS.transactions, []).filter(
    (t) => t.is_deleted === 0
  );
  const groups: Record<string, { income: number; outcome: number; saving: number }> = {};
  for (const t of txs) {
    const weekStr = getISOWeekString(t.date);
    if (!weekStr) continue;
    if (!groups[weekStr]) groups[weekStr] = { income: 0, outcome: 0, saving: 0 };
    if (t.type === 'income') groups[weekStr].income += t.amount;
    if (t.type === 'outcome' || t.type === 'paylater_expense') groups[weekStr].outcome += t.amount;
    if (t.type === 'saving') groups[weekStr].saving += t.amount;
  }
  return Object.entries(groups)
    .map(([week, vals]) => ({ week, ...vals }))
    .sort((a, b) => b.week.localeCompare(a.week))
    .slice(0, 6);
}
