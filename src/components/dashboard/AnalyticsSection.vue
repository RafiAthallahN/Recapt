<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between px-1">
      <h3 class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Analisis Arus Kas
      </h3>
    </div>

    <!-- Row 1: Monthly Category Breakdown & Weekly Comparison -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <!-- Card 1: Monthly Expense Category Distribution (SQLite-backed) -->
      <div class="rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2">
            <PieChart class="w-4 h-4 text-blue-500" />
            <h4 class="font-bold text-sm text-slate-900 dark:text-white">Pengeluaran per Kategori</h4>
          </div>
          <span class="text-[11px] text-slate-400 font-medium">{{ monthLabel }}</span>
        </div>

        <div v-if="categoryBreakdown.length === 0" class="py-8 text-center text-xs text-slate-400">
          Belum ada pengeluaran pada {{ monthLabel }}
        </div>

        <div v-else class="space-y-3">
          <div v-for="cat in categoryBreakdown" :key="cat.name" class="space-y-1">
            <div class="flex items-center justify-between text-xs font-medium gap-2">
              <span class="text-slate-700 dark:text-slate-300 truncate">{{ cat.name }}</span>
              <span class="font-bold text-slate-900 dark:text-white shrink-0">
                {{ formatIDR(cat.total) }}
                <span class="text-[11px] font-normal text-slate-400">({{ cat.percentage }}%)</span>
              </span>
            </div>
            <div class="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                class="bg-slate-900 dark:bg-white h-full rounded-full transition-all"
                :style="{ width: `${cat.percentage}%` }"
              ></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Card 2: Weekly Comparison (with saving included) -->
      <div class="rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div class="flex items-center justify-between">
          <div class="flex items-center space-x-2">
            <TrendingUp class="w-4 h-4 text-emerald-500" />
            <h4 class="font-bold text-sm text-slate-900 dark:text-white">Tren Mingguan</h4>
          </div>
          <span class="text-[11px] text-slate-400 font-medium">6 Minggu Terakhir</span>
        </div>

        <div v-if="weeklyTotals.length === 0" class="py-8 text-center text-xs text-slate-400">
          Belum ada data mingguan
        </div>

        <div v-else class="space-y-3">
          <div v-for="wt in weeklyTotals" :key="wt.week" class="space-y-1">
            <div class="flex items-center justify-between text-xs font-medium gap-2">
              <span class="text-slate-600 dark:text-slate-300 font-mono shrink-0">{{ wt.week }}</span>
              <span class="text-slate-500 dark:text-slate-400 truncate text-[11px]">
                In: {{ formatIDR(wt.income) }} · Save: {{ formatIDR(wt.saving) }} · Out: {{ formatIDR(wt.outcome) }}
              </span>
            </div>
            <div class="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex">
              <div
                class="bg-emerald-500 h-full transition-all"
                :style="{ width: `${getPercentage(wt.income, wt.income + wt.saving + wt.outcome)}%` }"
              ></div>
              <div
                class="bg-blue-500 h-full transition-all"
                :style="{ width: `${getPercentage(wt.saving, wt.income + wt.saving + wt.outcome)}%` }"
              ></div>
              <div
                class="bg-rose-500 h-full transition-all"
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
