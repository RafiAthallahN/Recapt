import { ref, computed, watch } from 'vue';
import { dbRevision } from '../db/client';
import {
  fetchRecurringTemplates,
  addRecurringTemplate as repoAddTemplate,
  updateRecurringProgress,
  deleteRecurringTemplate as repoDeleteTemplate,
} from '../db/recurringRepo';
import { ensureSystemCategory } from '../db/categoriesRepo';
import { useTransactions } from './useTransactions';
import { getCurrentISOString, getTodayISO } from '../utils/date';
import type { CategoryType, RecurringTemplate } from '../types/database';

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
      .filter((t) => t.type === 'outcome')
      .reduce((acc, t) => acc + t.amount, 0);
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
          let categoryName = t.category_name ?? t.category ?? 'Tagihan Rutin';

          if (!categoryId) {
            const sysCat = await ensureSystemCategory(categoryName, t.type);
            categoryId = sysCat.id;
            categoryName = sysCat.name;
          }

          await addQuickTransaction({
            type: t.type,
            description: desc,
            amount: t.amount,
            category: categoryName,
            category_id: categoryId,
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
    type: CategoryType;
    category?: string | null;
    category_id?: string | null;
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
      category: payload.category ?? null,
      category_id: payload.category_id ?? null,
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

  async function deleteTemplate(id: string) {
    await repoDeleteTemplate(id);
    await loadTemplates();
  }

  return {
    templates,
    activeTemplates,
    inactiveTemplates,
    totalMonthlyCommitments,
    isLoading,
    loadTemplates,
    checkAndGenerateRecurringTransactions,
    createTemplate,
    deleteTemplate,
  };
}
