<template>
  <div class="receipt-paper receipt-grain rounded-xs p-5 space-y-4">
    <!-- Header -->
    <div class="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-strong)]">
      <div class="flex items-center space-x-2 min-w-0">
        <Target class="w-4 h-4 text-[var(--ink-primary)] shrink-0" />
        <h4 class="font-bold text-xs sm:text-sm uppercase tracking-[0.12em] text-[var(--ink-primary)] truncate">
          Budget & Target Bulanan
        </h4>
      </div>

      <button
        type="button"
        @click="$emit('openDrawer')"
        class="inline-flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider receipt-stamp hover:text-[var(--ink-primary)] transition-colors shrink-0 cursor-pointer"
      >
        <SlidersHorizontal class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">Kelola Kategori & Budget</span>
        <span class="sm:hidden">Kelola</span>
      </button>
    </div>

    <!-- Empty State -->
    <div v-if="visibleItems.length === 0" class="py-6 text-center space-y-2">
      <p class="text-xs text-[var(--ink-muted)]">
        Belum ada pengeluaran, tabungan, atau budget kategori untuk {{ monthLabel }}.
      </p>
      <button
        type="button"
        @click="$emit('openDrawer')"
        class="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] underline underline-offset-4 cursor-pointer"
      >
        Atur Budget Sekarang
      </button>
    </div>

    <!-- Budget Progress Rows -->
    <div v-else class="divide-y divide-dashed divide-[var(--border-rule)]">
      <div
        v-for="item in visibleItems"
        :key="item.category_id"
        class="py-3 first:pt-0 last:pb-0 space-y-1.5"
      >
        <div class="flex items-center justify-between gap-2 text-xs">
          <div class="flex items-center space-x-1.5 min-w-0">
            <span class="font-bold text-[var(--ink-primary)] truncate">
              {{ item.category_name }}
            </span>
            <span
              class="px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-wider shrink-0"
              :class="
                item.category_type === 'saving'
                  ? 'bg-[var(--bg-saving-tint)] text-[var(--ink-saving)]'
                  : 'bg-[var(--bg-paper-recessed)] text-[var(--ink-secondary)] border border-[var(--border-rule)]'
              "
            >
              {{ item.category_type === 'saving' ? 'Target' : 'Batas' }}
            </span>
            <span
              v-if="item.is_archived"
              class="px-1.5 py-0.5 rounded-xs bg-[var(--bg-paper-recessed)] text-[9px] text-[var(--ink-muted)] uppercase shrink-0"
            >
              Arsip
            </span>
          </div>

          <div class="flex items-center space-x-1.5 shrink-0">
            <span class="font-bold text-[var(--ink-primary)]">
              {{ formatIDR(item.actual_amount) }}
            </span>
            <span v-if="item.budget_amount" class="text-[var(--ink-muted)]">
              / {{ formatIDR(item.budget_amount) }}
            </span>
            <button
              v-else
              type="button"
              @click="$emit('openDrawer', item.category_id)"
              class="text-[10px] font-bold text-[var(--ink-muted)] hover:text-[var(--ink-primary)] underline underline-offset-2 cursor-pointer"
            >
              Atur
            </button>
          </div>
        </div>

        <!-- Progress Bar (only when budgeted) -->
        <div v-if="item.budget_amount" class="space-y-1">
          <div class="w-full h-2 rounded-xs bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] overflow-hidden">
            <div
              class="h-full transition-all duration-300"
              :class="getBarColorClass(item)"
              :style="{ width: `${Math.min(100, item.percentage ?? 0)}%` }"
            ></div>
          </div>

          <div class="flex items-center justify-between text-[11px]">
            <span :class="getStatusTextClass(item)" class="font-bold">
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
    return pct >= 100 ? 'bg-[var(--ink-income)]' : 'bg-[var(--ink-saving)]';
  }
  if (pct >= 100) return 'bg-[var(--ink-outcome)]';
  if (pct >= 80) return 'bg-[var(--ink-amber)]';
  return 'bg-[var(--ink-income)]';
}

function getStatusTextClass(item: CategoryBudgetProgress): string {
  const pct = item.percentage ?? 0;
  if (item.category_type === 'saving') {
    return pct >= 100 ? 'text-[var(--ink-income)]' : 'text-[var(--ink-saving)]';
  }
  if (pct >= 100) return 'text-[var(--ink-outcome)]';
  if (pct >= 80) return 'text-[var(--ink-amber)]';
  return 'text-[var(--ink-income)]';
}
</script>
