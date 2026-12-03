<template>
  <div class="rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-5 space-y-4">
    <div class="flex items-center justify-between gap-2">
      <div class="flex items-center space-x-2">
        <Activity class="w-4 h-4 text-blue-500 shrink-0" />
        <h4 class="font-bold text-sm text-slate-900 dark:text-white">Tren Kategori (6 Bulan)</h4>
      </div>
      <span class="text-[11px] text-slate-400 font-medium">Pengeluaran</span>
    </div>

    <div v-if="series.length === 0" class="py-10 text-center text-xs text-slate-400">
      Belum ada data kategori pada jendela 6 bulan ini.
    </div>

    <div v-else class="space-y-3">
      <!-- Horizontally Scrollable Category Filter Pills -->
      <div class="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        <button
          v-for="(s, idx) in series"
          :key="s.category_id"
          type="button"
          @click="toggleCategory(s.category_id)"
          class="px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border transition-all shrink-0 flex items-center space-x-1.5"
          :class="
            selectedIds.includes(s.category_id)
              ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
          "
        >
          <span
            class="w-2 h-2 rounded-full inline-block"
            :style="{ backgroundColor: lineColor(idx) }"
          ></span>
          <span>{{ s.category_name }}</span>
        </button>
      </div>

      <!-- Zero-dependency Responsive SVG Line Chart -->
      <svg
        viewBox="0 0 360 148"
        class="w-full h-36 overflow-visible select-none"
        role="img"
        aria-label="Grafik tren kategori 6 bulan"
      >
        <line x1="16" y1="20" x2="344" y2="20" class="stroke-slate-100 dark:stroke-slate-800" stroke-width="1" />
        <line x1="16" y1="70" x2="344" y2="70" class="stroke-slate-100 dark:stroke-slate-800" stroke-width="1" />
        <line x1="16" y1="120" x2="344" y2="120" class="stroke-slate-200 dark:stroke-slate-700" stroke-width="1" />

        <!-- Selected Lines -->
        <g v-for="s in activeSeries" :key="s.category_id">
          <polyline
            fill="none"
            :stroke="colorForSeries(s.category_id)"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
            :points="polylinePoints(s.points)"
          />
          <circle
            v-for="(pt, pIdx) in s.points"
            :key="pt.month"
            :cx="pointX(pIdx, s.points.length)"
            :cy="pointY(pt.total)"
            :r="selectedPointIdx === pIdx ? 5 : 3.5"
            :fill="colorForSeries(s.category_id)"
            class="cursor-pointer transition-all"
            @click="selectedPointIdx = pIdx"
          />
        </g>

        <!-- X-axis Month Labels & Tap Targets -->
        <g
          v-for="(m, mIdx) in monthLabels"
          :key="m.month"
          class="cursor-pointer"
          @click="selectedPointIdx = mIdx"
        >
          <rect
            :x="pointX(mIdx, monthLabels.length) - 22"
            y="10"
            width="44"
            height="134"
            fill="transparent"
          />
          <text
            :x="pointX(mIdx, monthLabels.length)"
            y="138"
            text-anchor="middle"
            class="text-[10px] font-semibold"
            :class="
              selectedPointIdx === mIdx
                ? 'fill-slate-900 dark:fill-white'
                : 'fill-slate-400 dark:fill-slate-500'
            "
          >
            {{ m.short }}
          </text>
        </g>
      </svg>

      <!-- Touch-First Point Summary Readout -->
      <div
        v-if="selectedMonthLabel"
        class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/60 space-y-1.5"
      >
        <div class="text-xs font-bold text-slate-900 dark:text-white">
          {{ selectedMonthLabel }}
        </div>
        <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <div
            v-for="s in activeSeries"
            :key="s.category_id"
            class="flex items-center space-x-1.5"
          >
            <span
              class="w-2 h-2 rounded-full inline-block"
              :style="{ backgroundColor: colorForSeries(s.category_id) }"
            ></span>
            <span class="text-slate-600 dark:text-slate-300">{{ s.category_name }}:</span>
            <span class="font-bold text-slate-900 dark:text-white">
              {{ formatIDR(s.points[selectedPointIdx]?.total ?? 0) }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { Activity } from 'lucide-vue-next';
import { formatIDR } from '../../utils/currency';
import { formatMonthLabel } from '../../utils/date';
import type { CategoryMonthlySeries } from '../../types/database';

const PALETTE = ['#3b82f6', '#f43f5e', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4'];

const props = defineProps<{
  series: CategoryMonthlySeries[];
}>();

const selectedIds = ref<string[]>([]);
const selectedPointIdx = ref(0);

watch(
  () => props.series,
  (next) => {
    if (next.length === 0) {
      selectedIds.value = [];
      return;
    }
    const valid = selectedIds.value.filter((id) => next.some((s) => s.category_id === id));
    selectedIds.value = valid.length > 0 ? valid : [next[0].category_id];
    const pointCount = next[0].points.length;
    if (pointCount > 0) {
      selectedPointIdx.value = pointCount - 1;
    }
  },
  { immediate: true }
);

function lineColor(idx: number): string {
  return PALETTE[idx % PALETTE.length];
}

function colorForSeries(categoryId: string): string {
  const idx = props.series.findIndex((s) => s.category_id === categoryId);
  return lineColor(idx >= 0 ? idx : 0);
}

function toggleCategory(categoryId: string) {
  const isDesktop = typeof window !== 'undefined' && window.innerWidth >= 768;
  if (!isDesktop) {
    selectedIds.value = [categoryId];
    return;
  }
  if (selectedIds.value.includes(categoryId)) {
    if (selectedIds.value.length > 1) {
      selectedIds.value = selectedIds.value.filter((id) => id !== categoryId);
    }
  } else {
    selectedIds.value = [...selectedIds.value, categoryId];
  }
}

const activeSeries = computed(() => {
  return props.series.filter((s) => selectedIds.value.includes(s.category_id));
});

const maxValue = computed(() => {
  let max = 0;
  for (const s of activeSeries.value) {
    for (const p of s.points) {
      if (p.total > max) max = p.total;
    }
  }
  return max > 0 ? max : 1;
});

const monthLabels = computed(() => {
  const pts = props.series[0]?.points ?? [];
  return pts.map((p) => {
    const [yStr, mStr] = p.month.split('-');
    const d = new Date(Number(yStr), Number(mStr) - 1, 1);
    return {
      month: p.month,
      short: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(d),
    };
  });
});

const selectedMonthLabel = computed(() => {
  const m = monthLabels.value[selectedPointIdx.value]?.month;
  return m ? formatMonthLabel(m) : '';
});

function pointX(idx: number, total: number): number {
  if (total <= 1) return 180;
  return 24 + (idx * (336 - 24)) / (total - 1);
}

function pointY(val: number): number {
  const top = 20;
  const bottom = 120;
  return bottom - (val / maxValue.value) * (bottom - top);
}

function polylinePoints(points: { month: string; total: number }[]): string {
  return points
    .map((p, idx) => `${pointX(idx, points.length)},${pointY(p.total)}`)
    .join(' ');
}
</script>
