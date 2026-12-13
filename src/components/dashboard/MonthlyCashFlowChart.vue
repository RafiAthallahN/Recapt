<template>
  <div class="receipt-paper receipt-grain rounded-xs p-5 space-y-4">
    <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-strong)]">
      <div class="flex items-center space-x-2">
        <BarChart3 class="w-4 h-4 text-[var(--ink-income)] shrink-0" />
        <h4 class="font-bold text-xs uppercase tracking-[0.12em] text-[var(--ink-primary)]">Arus Kas 6 Bulan</h4>
      </div>
      <div class="flex items-center space-x-2.5 text-[10px] font-bold uppercase">
        <span class="flex items-center space-x-1 text-[var(--ink-income)]">
          <span class="w-2 h-2 rounded-xs bg-[var(--ink-income)] inline-block"></span>
          <span>In</span>
        </span>
        <span class="flex items-center space-x-1 text-[var(--ink-saving)]">
          <span class="w-2 h-2 rounded-xs bg-[var(--ink-saving)] inline-block"></span>
          <span>Sav</span>
        </span>
        <span class="flex items-center space-x-1 text-[var(--ink-outcome)]">
          <span class="w-2 h-2 rounded-xs bg-[var(--ink-outcome)] inline-block"></span>
          <span>Out</span>
        </span>
      </div>
    </div>

    <div v-if="!hasAnyData" class="py-10 text-center text-xs text-[var(--ink-muted)]">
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
        <!-- Subtle horizontal dashed grid lines -->
        <line x1="0" y1="20" x2="360" y2="20" stroke="var(--border-rule)" stroke-dasharray="3 3" stroke-width="1" />
        <line x1="0" y1="75" x2="360" y2="75" stroke="var(--border-rule)" stroke-dasharray="3 3" stroke-width="1" />
        <line x1="0" y1="130" x2="360" y2="130" stroke="var(--border-strong)" stroke-width="1" />

        <g
          v-for="(item, idx) in items"
          :key="item.month"
          class="cursor-pointer"
          @click="selectedMonthKey = item.month"
        >
          <!-- Transparent Touch Hit Target -->
          <rect
            :x="idx * 60 + 4"
            y="8"
            width="52"
            height="148"
            fill="transparent"
          />

          <!-- Income Bar -->
          <rect
            :x="idx * 60 + 11"
            :y="barY(item.income)"
            width="10"
            :height="barHeight(item.income)"
            rx="1"
            fill="var(--ink-income)"
            class="transition-all duration-300"
            :opacity="activeMonth?.month === item.month ? 1 : 0.45"
          />
          <!-- Saving Bar (gross) -->
          <rect
            :x="idx * 60 + 25"
            :y="barY(item.saving)"
            width="10"
            :height="barHeight(item.saving)"
            rx="1"
            fill="var(--ink-saving)"
            class="transition-all duration-300"
            :opacity="activeMonth?.month === item.month ? 1 : 0.45"
          />
          <!-- Outcome Bar -->
          <rect
            :x="idx * 60 + 39"
            :y="barY(item.outcome)"
            width="10"
            :height="barHeight(item.outcome)"
            rx="1"
            fill="var(--ink-outcome)"
            class="transition-all duration-300"
            :opacity="activeMonth?.month === item.month ? 1 : 0.45"
          />

          <!-- Month X Label -->
          <text
            :x="idx * 60 + 30"
            y="146"
            text-anchor="middle"
            class="text-[10px] font-bold uppercase"
            :fill="activeMonth?.month === item.month ? 'var(--ink-primary)' : 'var(--ink-muted)'"
          >
            {{ shortMonth(item.month) }}
          </text>

          <!-- Selected Month Underline Indicator -->
          <rect
            v-if="activeMonth?.month === item.month"
            :x="idx * 60 + 18"
            y="151"
            width="24"
            height="2"
            rx="1"
            fill="var(--ink-primary)"
          />
        </g>
      </svg>

      <!-- Touch-First Selected Month Summary Readout -->
      <div
        v-if="activeMonth"
        class="p-3 rounded-xs receipt-well space-y-2"
      >
        <div class="flex items-center justify-between text-xs pb-1.5 border-b border-dashed border-[var(--border-rule)]">
          <span class="font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            {{ formatMonthLabel(activeMonth.month) }}
          </span>
          <span
            class="font-bold"
            :class="activeMonth.balance >= 0 ? 'text-[var(--ink-income)]' : 'text-[var(--ink-outcome)]'"
          >
            Saldo: {{ formatIDR(activeMonth.balance) }}
          </span>
        </div>

        <div class="grid grid-cols-3 gap-2 text-[11px]">
          <div>
            <span class="text-[var(--ink-muted)] uppercase block text-[10px]">Masuk</span>
            <span class="font-bold text-[var(--ink-income)]">{{ formatIDR(activeMonth.income) }}</span>
          </div>
          <div>
            <span class="text-[var(--ink-muted)] uppercase block text-[10px]">Tabung</span>
            <span class="font-bold text-[var(--ink-saving)]">{{ formatIDR(activeMonth.saving) }}</span>
          </div>
          <div>
            <span class="text-[var(--ink-muted)] uppercase block text-[10px]">Keluar</span>
            <span class="font-bold text-[var(--ink-outcome)]">{{ formatIDR(activeMonth.outcome) }}</span>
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
