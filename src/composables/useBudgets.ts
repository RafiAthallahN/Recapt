import { ref, watch } from 'vue';
import { dbRevision } from '../db/client';
import {
  fetchBudgetProgressForMonth,
  upsertCategoryBudget,
} from '../db/budgetsRepo';
import { useAnalytics } from './useAnalytics';
import type { CategoryBudgetProgress } from '../types/database';

const budgetProgress = ref<CategoryBudgetProgress[]>([]);
const isLoading = ref(false);
let watchersRegistered = false;

export function useBudgets() {
  const { selectedMonth } = useAnalytics();

  async function loadBudgetProgress() {
    isLoading.value = true;
    try {
      budgetProgress.value = await fetchBudgetProgressForMonth(selectedMonth.value);
    } finally {
      isLoading.value = false;
    }
  }

  if (!watchersRegistered) {
    watchersRegistered = true;
    watch([selectedMonth, dbRevision], () => {
      void loadBudgetProgress();
    });
  }

  async function saveBudget(
    categoryId: string,
    month: string,
    amount: number | null,
    scope: 'from_month' | 'single_month' = 'from_month'
  ) {
    await upsertCategoryBudget(categoryId, month, amount, scope);
    await loadBudgetProgress();
  }

  return {
    budgetProgress,
    isLoading,
    loadBudgetProgress,
    saveBudget,
  };
}
