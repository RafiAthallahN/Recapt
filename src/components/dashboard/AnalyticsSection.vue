<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between px-1">
      <h3 class="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
        -- Analisis Arus Kas --
      </h3>
    </div>

    <!-- Row 1: Monthly Category Breakdown & Weekly Comparison -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <!-- Card 1: Monthly Expense Category Distribution (SQLite-backed) -->
      <div class="receipt-paper receipt-grain rounded-xs p-5 space-y-4">
        <div class="flex items-center justify-between pb-2.5 border-b border-[var(--border-strong)]">
          <div class="flex items-center space-x-2">
            <PieChart class="w-4 h-4 text-[var(--ink-saving)]" />
            <h4 class="font-bold text-xs uppercase tracking-[0.12em] text-[var(--ink-primary)]">Pengeluaran / Kategori</h4>
          </div>
          <span class="text-[10px] text-[var(--ink-muted)] font-bold uppercase">{{ monthLabel }}</span>
        </div>

        <div v-if="categoryBreakdown.length === 0" class="py-8 text-center text-xs text-[var(--ink-muted)]">
          Belum ada pengeluaran pada {{ monthLabel }}
        </div>

        <div v-else class="space-y-3">
          <div v-for="cat in categoryBreakdown" :key="cat.name" class="space-y-1">
            <div class="flex items-center justify-between text-xs gap-2">
              <span class="text-[var(--ink-secondary)] font-medium truncate">{{ cat.name }}</span>
              <span class="font-bold text-[var(--ink-primary)] shrink-0">
                {{ formatIDR(cat.total) }}
                <span class="text-[10px] font-normal text-[var(--ink-muted)]">({{ cat.percentage }}%)</span>
              </span>
            </div>
            <div class="w-full h-2 rounded-xs bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] overflow-hidden">
              <div
                class="bg-[var(--ink-primary)] h-full transition-all"
                :style="{ width: `${cat.percentage}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Card 2: Weekly Comparison (with saving included) -->
      <div class="receipt-paper receipt-grain rounded-xs p-5 space-y-4">
        <div class="flex items-center justify-between pb-2.5 border-b border-[var(--border-strong)]">
          <div class="flex items-center space-x-2">
            <TrendingUp class="w-4 h-4 text-[var(--ink-income)]" />
            <h4 class="font-bold text-xs uppercase tracking-[0.12em] text-[var(--ink-primary)]">Tren Mingguan</h4>
          </div>
          <span class="text-[10px] text-[var(--ink-muted)] font-bold uppercase">6 Minggu</span>
        </div>

        <div v-if="weeklyTotals.length === 0" class="py-8 text-center text-xs text-[var(--ink-muted)]">
          Belum ada data mingguan
        </div>

        <div v-else class="space-y-3">
          <div v-for="wt in weeklyTotals" :key="wt.week" class="space-y-1">
            <div class="flex items-center justify-between text-xs gap-2">
              <span class="text-[var(--ink-primary)] font-bold shrink-0">{{ wt.week }}</span>
              <span class="text-[var(--ink-muted)] truncate text-[10px]">
                In: {{ formatIDR(wt.income) }} · Sav: {{ formatIDR(wt.saving) }} · Out: {{ formatIDR(wt.outcome) }}
              </span>
            </div>
            <div class="w-full h-2 rounded-xs bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] overflow-hidden flex">
              <div
                class="bg-[var(--ink-income)] h-full transition-all"
                :style="{ width: `${getPercentage(wt.income, wt.income + wt.saving + wt.outcome)}%` }"
              ></div>
              <div
                class="bg-[var(--ink-saving)] h-full transition-all"
                :style="{ width: `${getPercentage(wt.saving, wt.income + wt.saving + wt.outcome)}%` }"
              ></div>
              <div
                class="bg-[var(--ink-outcome)] h-full transition-all"
                :style="{ width: `${getPercentage(wt.outcome, wt.income + wt.saving + wt.outcome)}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Row 2: 6-Month Cash Flow & Category Trend Charts -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <MonthlyCashFlowChart :items="monthlyCashFlowWindow" />
      <CategoryTrendChart :series="categoryTrends" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { TrendingUp, PieChart } from 'lucide-vue-next';
import MonthlyCashFlowChart from './MonthlyCashFlowChart.vue';
import CategoryTrendChart from './CategoryTrendChart.vue';
import { formatIDR } from '../../utils/currency';
import { formatMonthLabel } from '../../utils/date';
import type {
  CategoryBreakdownItem,
  CategoryMonthlySeries,
  MonthlyTotal,
  WeeklyTotal,
} from '../../types/database';

const props = defineProps<{
  month: string;
  weeklyTotals: WeeklyTotal[];
  categoryBreakdown: CategoryBreakdownItem[];
  monthlyCashFlowWindow: MonthlyTotal[];
  categoryTrends: CategoryMonthlySeries[];
}>();

const monthLabel = computed(() => formatMonthLabel(props.month, true));

function getPercentage(part: number, total: number): number {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.round((part / total) * 100));
}
</script>
