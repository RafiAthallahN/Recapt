<template>
  <div class="rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center space-x-2">
        <BarChart3 class="w-4 h-4 text-emerald-500 shrink-0" />
        <h4 class="font-bold text-sm text-slate-900 dark:text-white">Arus Kas 6 Bulan</h4>
      </div>
      <div class="flex items-center space-x-2.5 text-[10px] font-semibold">
        <span class="flex items-center space-x-1 text-emerald-600 dark:text-emerald-400">
          <span class="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
          <span>Masuk</span>
        </span>
        <span class="flex items-center space-x-1 text-blue-600 dark:text-blue-400">
          <span class="w-2 h-2 rounded-full bg-blue-500 inline-block"></span>
          <span>Tabung</span>
        </span>
        <span class="flex items-center space-x-1 text-rose-600 dark:text-rose-400">
          <span class="w-2 h-2 rounded-full bg-rose-500 inline-block"></span>
          <span>Keluar</span>
        </span>
      </div>
    </div>

    <div v-if="!hasAnyData" class="py-10 text-center text-xs text-slate-400">
      Belum ada data transaksi pada jendela 6 bulan ini.
    </div>

    <div v-else class="space-y-3">
      <!-- Zero-dependency Responsive SVG Grouped Bar Chart -->
      <svg
        viewBox="0 0 360 156"
        class="w-full h-40 overflow-visible select-none"
        role="img"
        aria-label="Grafik arus kas 6 bulan"
      >
        <!-- Subtle horizontal grid lines -->
        <line x1="0" y1="20" x2="360" y2="20" class="stroke-slate-100 dark:stroke-slate-800" stroke-width="1" />
        <line x1="0" y1="75" x2="360" y2="75" class="stroke-slate-100 dark:stroke-slate-800" stroke-width="1" />
        <line x1="0" y1="130" x2="360" y2="130" class="stroke-slate-200 dark:stroke-slate-700" stroke-width="1" />

        <g
          v-for="(item, idx) in items"
          :key="item.month"
          class="cursor-pointer"
          @click="selectedMonthKey = item.month"
        >
          <!-- Highlight Column Backdrop -->
          <rect
            :x="idx * 60 + 4"
            y="8"
            width="52"
            height="144"
            rx="8"
            :class="
              activeMonth?.month === item.month
                ? 'fill-slate-100 dark:fill-slate-800/80'
                : 'fill-transparent hover:fill-slate-50 dark:hover:fill-slate-800/40'
            "
          />

          <!-- Income Bar -->
          <rect
            :x="idx * 60 + 11"
            :y="barY(item.income)"
            width="10"
            :height="barHeight(item.income)"
            rx="3"
            class="fill-emerald-500 transition-all duration-300"
          />
          <!-- Saving Bar (gross) -->
          <rect
            :x="idx * 60 + 25"
            :y="barY(item.saving)"
            width="10"
            :height="barHeight(item.saving)"
            rx="3"
            class="fill-blue-500 transition-all duration-300"
          />
          <!-- Outcome Bar -->
          <rect
            :x="idx * 60 + 39"
            :y="barY(item.outcome)"
            width="10"
            :height="barHeight(item.outcome)"
            rx="3"
            class="fill-rose-500 transition-all duration-300"
          />

          <!-- Month X Label -->
          <text
            :x="idx * 60 + 30"
            y="146"
            text-anchor="middle"
            class="text-[10px] font-semibold"
            :class="
              activeMonth?.month === item.month
                ? 'fill-slate-900 dark:fill-white'
                : 'fill-slate-400 dark:fill-slate-500'
            "
          >
            {{ shortMonth(item.month) }}
          </text>
        </g>
      </svg>

      <!-- Touch-First Selected Month Summary Readout -->
      <div
        v-if="activeMonth"
        class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-2"
      >
        <div class="flex items-center justify-between text-xs">
          <span class="font-bold text-slate-900 dark:text-white">
            {{ formatMonthLabel(activeMonth.month) }}
          </span>
          <span
            class="font-bold"
            :class="activeMonth.balance >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'"
          >
            Saldo: {{ formatIDR(activeMonth.balance) }}
          </span>
        </div>

        <div class="grid grid-cols-3 gap-2 text-[11px]">
          <div>
            <span class="text-slate-400 block">Masuk</span>
            <span class="font-bold text-emerald-600 dark:text-emerald-400">{{ formatIDR(activeMonth.income) }}</span>
          </div>
          <div>
            <span class="text-slate-400 block">Tabung</span>
            <span class="font-bold text-blue-600 dark:text-blue-400">{{ formatIDR(activeMonth.saving) }}</span>
          </div>
          <div>
            <span class="text-slate-400 block">Keluar</span>
            <span class="font-bold text-rose-600 dark:text-rose-400">{{ formatIDR(activeMonth.outcome) }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { BarChart3 } from 'lucide-vue-next';
import { formatIDR } from '../../utils/currency';
import { formatMonthLabel } from '../../utils/date';
import type { MonthlyTotal } from '../../types/database';

const props = defineProps<{
  items: MonthlyTotal[];
}>();

const selectedMonthKey = ref<string | null>(null);

watch(
  () => props.items,
  (next) => {
    if (next.length > 0 && (!selectedMonthKey.value || !next.some((i) => i.month === selectedMonthKey.value))) {
      selectedMonthKey.value = next[next.length - 1].month;
    }
  },
  { immediate: true }
);

const activeMonth = computed(() => {
  return props.items.find((i) => i.month === selectedMonthKey.value) ?? props.items[props.items.length - 1] ?? null;
});

const hasAnyData = computed(() => {
  return props.items.some((i) => i.income > 0 || i.outcome > 0 || i.saving > 0);
});

const maxValue = computed(() => {
  let max = 0;
  for (const item of props.items) {
    max = Math.max(max, item.income, item.outcome, item.saving);
  }
  return max > 0 ? max : 1;
});

const CHART_TOP = 20;
const CHART_BOTTOM = 130;
const CHART_HEIGHT = CHART_BOTTOM - CHART_TOP;

function barHeight(val: number): number {
  if (val <= 0) return 0;
  return Math.max(3, Math.round((val / maxValue.value) * CHART_HEIGHT));
}

function barY(val: number): number {
  return CHART_BOTTOM - barHeight(val);
}

function shortMonth(ym: string): string {
  const [yStr, mStr] = ym.split('-');
  const d = new Date(Number(yStr), Number(mStr) - 1, 1);
  return new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(d);
}
</script>
