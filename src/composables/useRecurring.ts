import { ref, computed, watch } from 'vue';
import { dbRevision } from '../db/client';
import {
  fetchRecurringTemplates,
  addRecurringTemplate as repoAddTemplate,
  updateRecurringProgress,
  toggleRecurringActive as repoToggleActive,
  deleteRecurringTemplate as repoDeleteTemplate,
} from '../db/recurringRepo';
import { ensureSystemCategory } from '../db/categoriesRepo';
import { useTransactions } from './useTransactions';
import { getCurrentISOString, getTodayISO } from '../utils/date';
import type { RecurringTemplate, RecurringType } from '../types/database';

const templates = ref<RecurringTemplate[]>([]);
const isLoading = ref(false);
let revisionWatcherRegistered = false;

async function loadTemplates() {
  isLoading.value = true;
  try {
    templates.value = await fetchRecurringTemplates();
  } finally {
    isLoading.value = false;
  }
}

export function useRecurring() {
  const { transactions, loadTransactions, addQuickTransaction } = useTransactions();

  if (!revisionWatcherRegistered) {
    revisionWatcherRegistered = true;
    watch(dbRevision, () => {
      void loadTemplates();
    });
  }

  const activeTemplates = computed(() => {
    return templates.value.filter((t) => t.active === 1);
  });

  const inactiveTemplates = computed(() => {
    return templates.value.filter((t) => t.active === 0);
  });

  const totalMonthlyCommitments = computed(() => {
    return activeTemplates.value
      .filter((t) => t.type === 'outcome' || t.type === 'debt_payment')
      .reduce((acc, t) => acc + t.amount, 0);
  });

  const paidThisMonthIds = computed(() => {
    const currentMonthPrefix = getTodayISO().substring(0, 7);
    return new Set(
      transactions.value
        .filter((tx) => tx.recurring_template_id && tx.date.startsWith(currentMonthPrefix))
        .map((tx) => tx.recurring_template_id!)
    );
  });

  /**
   * Auto-generation engine:
   * Checks due templates for current month and generates transactions automatically.
   */
  async function checkAndGenerateRecurringTransactions(): Promise<number> {
    await loadTemplates();
    await loadTransactions();

    const todayStr = getTodayISO(); // YYYY-MM-DD (local)
    const today = new Date(`${todayStr}T00:00:00`);
    const currentDay = today.getDate();
    const currentMonthPrefix = todayStr.substring(0, 7); // YYYY-MM

    let generatedCount = 0;

    for (const t of activeTemplates.value) {
      if (t.start_date > todayStr) continue;

      if (currentDay >= t.day_of_month) {
        const alreadyGenerated = transactions.value.some((tx) => {
          return tx.recurring_template_id === t.id && tx.date.startsWith(currentMonthPrefix);
        });

        if (!alreadyGenerated) {
          const dueDate = `${currentMonthPrefix}-${String(t.day_of_month).padStart(2, '0')}`;
          const newPaidCount = t.installments_paid + 1;
          const isFinished = t.total_installments ? newPaidCount >= t.total_installments : false;
          const newActive = isFinished ? 0 : t.active;

          let desc = t.description;
          if (t.total_installments) {
            desc += ` (${newPaidCount}/${t.total_installments})`;
          }

          let categoryId = t.category_id ?? null;
          let categoryName = t.category_name ?? t.category ?? null;

          if (t.type !== 'debt_payment' && !categoryId) {
            const sysCat = await ensureSystemCategory(categoryName || 'Tagihan Rutin', t.type);
            categoryId = sysCat.id;
            categoryName = sysCat.name;
          }

          await addQuickTransaction({
            type: t.type,
            description: desc,
            amount: t.amount,
            category: t.type === 'debt_payment' ? null : categoryName,
            category_id: t.type === 'debt_payment' ? null : categoryId,
            paylater_provider_id: t.paylater_provider_id ?? null,
            date: dueDate > todayStr ? todayStr : dueDate,
            recurring_template_id: t.id,
          });

          await updateRecurringProgress(t.id, newPaidCount, newActive);
          generatedCount++;
        }
      }
    }

    if (generatedCount > 0) {
      await loadTemplates();
      await loadTransactions();
    }

    return generatedCount;
  }

  async function createTemplate(payload: {
    description: string;
    amount: number;
    type: RecurringType;
    category?: string | null;
    category_id?: string | null;
    paylater_provider_id?: string | null;
    day_of_month: number;
    start_date?: string;
    total_installments?: number | null;
  }) {
    const now = getCurrentISOString();
    const newTemplate: Omit<RecurringTemplate, 'is_deleted'> = {
      id:
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `rec_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      description: payload.description,
      amount: payload.amount,
      type: payload.type,
      category: payload.type === 'debt_payment' ? null : payload.category ?? null,
      category_id: payload.type === 'debt_payment' ? null : payload.category_id ?? null,
      paylater_provider_id: payload.type === 'debt_payment' ? payload.paylater_provider_id ?? null : null,
      day_of_month: payload.day_of_month,
      start_date: payload.start_date || getTodayISO(),
      total_installments: payload.total_installments ?? null,
      installments_paid: 0,
      active: 1,
      created_at: now,
      updated_at: now,
    };

    await repoAddTemplate(newTemplate);
    await checkAndGenerateRecurringTransactions();
  }

  async function toggleTemplateActive(id: string, nextActive: number) {
    await repoToggleActive(id, nextActive);
    await loadTemplates();
    if (nextActive === 1) {
      await checkAndGenerateRecurringTransactions();
    }
  }

  async function deleteTemplate(id: string) {
    await repoDeleteTemplate(id);
    await loadTemplates();
  }

  return {
    templates,
    activeTemplates,
    inactiveTemplates,
    totalMonthlyCommitments,
    paidThisMonthIds,
    isLoading,
    loadTemplates,
    checkAndGenerateRecurringTransactions,
    createTemplate,
    toggleTemplateActive,
    deleteTemplate,
  };
}
