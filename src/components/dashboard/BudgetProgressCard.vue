<template>
  <div class="rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
    <!-- Header -->
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center space-x-2 min-w-0">
        <Target class="w-4 h-4 text-slate-700 dark:text-slate-300 shrink-0" />
        <h4 class="font-bold text-sm text-slate-900 dark:text-white truncate">
          Budget & Target Bulanan
        </h4>
      </div>

      <button
        type="button"
        @click="$emit('openDrawer')"
        class="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
      >
        <SlidersHorizontal class="w-3.5 h-3.5" />
        <span>Kelola Kategori & Budget</span>
      </button>
    </div>

    <!-- Empty State -->
    <div v-if="visibleItems.length === 0" class="py-6 text-center space-y-2">
      <p class="text-xs text-slate-400">
        Belum ada pengeluaran, tabungan, atau budget kategori untuk {{ monthLabel }}.
      </p>
      <button
        type="button"
        @click="$emit('openDrawer')"
        class="text-xs font-semibold text-slate-900 dark:text-white underline underline-offset-2"
      >
        Atur Budget Sekarang
      </button>
    </div>

    <!-- Budget Progress Rows -->
    <div v-else class="space-y-4">
      <div
        v-for="item in visibleItems"
        :key="item.category_id"
        class="space-y-1.5"
      >
        <div class="flex items-center justify-between gap-2 text-xs">
          <div class="flex items-center space-x-1.5 min-w-0">
            <span class="font-semibold text-slate-800 dark:text-slate-200 truncate">
              {{ item.category_name }}
            </span>
            <span
              class="px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0"
              :class="
                item.category_type === 'saving'
                  ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
              "
            >
              {{ item.category_type === 'saving' ? 'Target' : 'Batas' }}
            </span>
            <span
              v-if="item.is_archived"
              class="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-400 shrink-0"
            >
              Arsip
            </span>
          </div>

          <div class="flex items-center space-x-2 shrink-0">
            <span class="font-bold text-slate-900 dark:text-white">
              {{ formatIDR(item.actual_amount) }}
            </span>
            <span v-if="item.budget_amount" class="text-slate-400">
              / {{ formatIDR(item.budget_amount) }}
            </span>
            <button
              v-else
              type="button"
              @click="$emit('openDrawer', item.category_id)"
              class="text-[11px] font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 underline underline-offset-2"
            >
              Tanpa batas · Atur
            </button>
          </div>
        </div>

        <!-- Progress Bar (only when budgeted) -->
        <div v-if="item.budget_amount" class="space-y-1">
          <div class="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="getBarColorClass(item)"
              :style="{ width: `${Math.min(100, item.percentage ?? 0)}%` }"
            ></div>
          </div>

          <div class="flex items-center justify-between text-[11px]">
            <span :class="getStatusTextClass(item)" class="font-semibold">
              <template v-if="item.category_type === 'outcome'">
                <template v-if="(item.percentage ?? 0) >= 100">
                  {{ item.percentage }}% · Melebihi {{ formatIDR(Math.max(0, item.delta ?? 0)) }}
                </template>
                <template v-else-if="(item.percentage ?? 0) >= 80">
                  {{ item.percentage }}% · Mendekati batas (sisa {{ formatIDR(Math.max(0, -(item.delta ?? 0))) }})
                </template>
                <template v-else>
                  {{ item.percentage }}% · Sisa {{ formatIDR(Math.max(0, -(item.delta ?? 0))) }}
                </template>
              </template>
              <template v-else>
                <template v-if="(item.percentage ?? 0) >= 100">
                  {{ item.percentage }}% · Target Tercapai!
                </template>
                <template v-else>
                  {{ item.percentage }}% · Kurang {{ formatIDR(Math.max(0, -(item.delta ?? 0))) }}
                </template>
              </template>
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Target, SlidersHorizontal } from 'lucide-vue-next';
import { formatIDR } from '../../utils/currency';
import { formatMonthLabel } from '../../utils/date';
import type { CategoryBudgetProgress } from '../../types/database';

const props = defineProps<{
  month: string;
  items: CategoryBudgetProgress[];
}>();

defineEmits<{
  (e: 'openDrawer', categoryId?: string): void;
}>();

const monthLabel = computed(() => formatMonthLabel(props.month));

const visibleItems = computed(() => {
  return props.items.filter(
    (item) => (item.budget_amount !== null && item.budget_amount > 0) || item.actual_amount > 0
  );
});

function getBarColorClass(item: CategoryBudgetProgress): string {
  const pct = item.percentage ?? 0;
  if (item.category_type === 'saving') {
    return pct >= 100 ? 'bg-emerald-500' : 'bg-blue-500';
  }
  if (pct >= 100) return 'bg-rose-500';
  if (pct >= 80) return 'bg-amber-500';
  return 'bg-emerald-500';
}

function getStatusTextClass(item: CategoryBudgetProgress): string {
  const pct = item.percentage ?? 0;
  if (item.category_type === 'saving') {
    return pct >= 100
      ? 'text-emerald-600 dark:text-emerald-400'
      : 'text-blue-600 dark:text-blue-400';
  }
  if (pct >= 100) return 'text-rose-600 dark:text-rose-400';
  if (pct >= 80) return 'text-amber-600 dark:text-amber-400';
  return 'text-emerald-600 dark:text-emerald-400';
}
</script>
