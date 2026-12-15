<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex items-center justify-between gap-3 pb-3 border-b border-dashed border-[var(--border-rule)]">
      <div>
        <h2 class="text-xl sm:text-2xl font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">Dashboard</h2>
        <p class="text-xs text-[var(--ink-secondary)]">Ringkasan kekayaan, budget & arus kas bulanan</p>
      </div>

      <button
        @click="$emit('openQuickAdd')"
        class="hidden sm:inline-flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] font-bold text-xs uppercase tracking-[0.1em] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer shrink-0"
      >
        <Plus class="w-4 h-4 stroke-[2.5]" />
        <span>Catat Transaksi</span>
      </button>
    </div>

    <!-- All-Time Cumulative Wealth Cards -->
    <WealthSummaryCards
      :total-cash="wealthSummary.total_cash"
      :total-asset="wealthSummary.total_asset"
      :total-debt="wealthSummary.total_debt"
      :debt-balances="activeDebtBalances"
      @pay-debt="$emit('openPayDebt', $event)"
    />

    <!-- Month Period Selector -->
    <MonthPeriodPicker
      :month="selectedMonth"
      @step="stepMonth"
      @reset="resetToCurrentMonth"
    />

    <!-- Month-Scoped KPI Summary Card -->
    <HeroNetIncome
      :month="selectedMonth"
      :balance="monthlySummary.balance"
      :total-income="monthlySummary.income"
      :total-outcome="monthlySummary.outcome"
      :total-saving="monthlySummary.saving"
      :saving-withdrawal="monthlySummary.saving_withdrawal"
    />

    <!-- Budget vs Actual Progress -->
    <BudgetProgressCard
      :month="selectedMonth"
      :items="budgetProgress"
      @open-drawer="openBudgetDrawer"
    />

    <!-- Analytics Grid: Category Breakdown, Weekly, 6-Month Cash Flow & Category Trends -->
    <AnalyticsSection
      :month="selectedMonth"
      :weekly-totals="weeklyTotals"
      :category-breakdown="categoryBreakdown"
      :monthly-cash-flow-window="monthlyCashFlowWindow"
      :category-trends="categoryTrends"
    />

    <!-- Recent Activity Ledger Preview -->
    <RecentLedger
      :transactions="transactions"
      @view-all="$emit('viewTrackTab')"
      @delete="handleDelete"
    />

    <!-- Category & Effective-Dated Budget Management Drawer -->
    <CategoryBudgetDrawer
      :is-open="isDrawerOpen"
      :month="selectedMonth"
      :focus-category-id="drawerFocusCategoryId"
      @close="isDrawerOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Plus } from 'lucide-vue-next';
import WealthSummaryCards from './WealthSummaryCards.vue';
import MonthPeriodPicker from './MonthPeriodPicker.vue';
import HeroNetIncome from './HeroNetIncome.vue';
import BudgetProgressCard from './BudgetProgressCard.vue';
import AnalyticsSection from './AnalyticsSection.vue';
import RecentLedger from './RecentLedger.vue';
import CategoryBudgetDrawer from './CategoryBudgetDrawer.vue';
import { useTransactions } from '../../composables/useTransactions';
import { useAnalytics } from '../../composables/useAnalytics';
import { useBudgets } from '../../composables/useBudgets';
import { usePaylater } from '../../composables/usePaylater';

defineEmits<{
  (e: 'openQuickAdd'): void;
  (e: 'openPayDebt', providerId: string): void;
  (e: 'viewTrackTab'): void;
}>();

const { transactions, loadTransactions, deleteTransaction } = useTransactions();
const {
  selectedMonth,
  wealthSummary,
  monthlySummary,
  categoryBreakdown,
  monthlyCashFlowWindow,
  categoryTrends,
  weeklyTotals,
  loadAnalytics,
  stepMonth,
  resetToCurrentMonth,
} = useAnalytics();
const { budgetProgress, loadBudgetProgress } = useBudgets();
const { activeDebtBalances, loadPaylaterData } = usePaylater();

const isDrawerOpen = ref(false);
const drawerFocusCategoryId = ref<string | null>(null);

function openBudgetDrawer(categoryId?: string) {
  drawerFocusCategoryId.value = categoryId ?? null;
  isDrawerOpen.value = true;
}

async function handleDelete(id: string) {
  await deleteTransaction(id);
}

onMounted(async () => {
  await Promise.all([loadTransactions(), loadAnalytics(), loadBudgetProgress(), loadPaylaterData()]);
});
</script>
