import { ref, watch } from 'vue';
import { dbRevision } from '../db/client';
import {
  fetchWealthSummary,
  fetchMonthlySummary,
  fetchCategoryBreakdownForMonth,
  fetchMonthlyTotalsWindow,
  fetchCategoryTrendsWindow,
  fetchWeeklyTotals,
} from '../db/analyticsRepo';
import { getCurrentMonthISO, shiftMonth } from '../utils/date';
import type {
  CategoryBreakdownItem,
  CategoryMonthlySeries,
  MonthlyTotal,
  WealthSummary,
  WeeklyTotal,
} from '../types/database';

const selectedMonth = ref<string>(getCurrentMonthISO());
const wealthSummary = ref<WealthSummary>({ total_cash: 0, total_asset: 0, total_debt: 0 });
const monthlySummary = ref<MonthlyTotal>({
  month: selectedMonth.value,
  income: 0,
  outcome: 0,
  saving: 0,
  saving_withdrawal: 0,
  paylater_expense: 0,
  debt_payment: 0,
  balance: 0,
});
const categoryBreakdown = ref<CategoryBreakdownItem[]>([]);
const monthlyCashFlowWindow = ref<MonthlyTotal[]>([]);
const categoryTrends = ref<CategoryMonthlySeries[]>([]);
const weeklyTotals = ref<WeeklyTotal[]>([]);
const isLoading = ref(false);
let watchersRegistered = false;

async function loadAnalytics() {
  isLoading.value = true;
  try {
    const month = selectedMonth.value;
    const [wealth, monthly, breakdown, cashFlow, trends, weekly] = await Promise.all([
      fetchWealthSummary(),
      fetchMonthlySummary(month),
      fetchCategoryBreakdownForMonth(month, 'outcome', 4),
      fetchMonthlyTotalsWindow(month, 6),
      fetchCategoryTrendsWindow(month, 6, 'outcome'),
      fetchWeeklyTotals(),
    ]);

    wealthSummary.value = wealth;
    monthlySummary.value = monthly;
    categoryBreakdown.value = breakdown;
    monthlyCashFlowWindow.value = cashFlow;
    categoryTrends.value = trends;
    weeklyTotals.value = weekly;
  } finally {
    isLoading.value = false;
  }
}

export function useAnalytics() {
  if (!watchersRegistered) {
    watchersRegistered = true;
    watch([selectedMonth, dbRevision], () => {
      void loadAnalytics();
    });
  }

  function setSelectedMonth(ym: string) {
    selectedMonth.value = ym;
  }

  function stepMonth(delta: number) {
    selectedMonth.value = shiftMonth(selectedMonth.value, delta);
  }

  function resetToCurrentMonth() {
    selectedMonth.value = getCurrentMonthISO();
  }

  return {
    selectedMonth,
    wealthSummary,
    monthlySummary,
    categoryBreakdown,
    monthlyCashFlowWindow,
    categoryTrends,
    weeklyTotals,
    isLoading,
    loadAnalytics,
    setSelectedMonth,
    stepMonth,
    resetToCurrentMonth,
  };
}
