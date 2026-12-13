<template>
  <div class="receipt-paper receipt-grain rounded-xs p-5 space-y-4">
    <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-[var(--border-strong)]">
      <div class="flex items-center space-x-2">
        <Activity class="w-4 h-4 text-[var(--ink-saving)] shrink-0" />
        <h4 class="font-bold text-xs uppercase tracking-[0.12em] text-[var(--ink-primary)]">Tren Kategori (6 Bln)</h4>
      </div>
      <span class="text-[10px] text-[var(--ink-muted)] font-bold uppercase">Pengeluaran</span>
    </div>

    <div v-if="series.length === 0" class="py-10 text-center text-xs text-[var(--ink-muted)]">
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
          class="px-2.5 py-1 rounded-xs text-[10px] font-bold uppercase tracking-wider whitespace-nowrap border transition-all shrink-0 flex items-center space-x-1.5 cursor-pointer"
          :class="
            selectedIds.includes(s.category_id)
              ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
              : 'bg-[var(--bg-paper-recessed)] text-[var(--ink-secondary)] border-[var(--border-rule)]'
          "
        >
          <span
            class="w-2 h-2 rounded-xs inline-block"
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
        <line x1="16" y1="20" x2="344" y2="20" stroke="var(--border-rule)" stroke-dasharray="3 3" stroke-width="1" />
        <line x1="16" y1="70" x2="344" y2="70" stroke="var(--border-rule)" stroke-dasharray="3 3" stroke-width="1" />
        <line x1="16" y1="120" x2="344" y2="120" stroke="var(--border-strong)" stroke-width="1" />

        <!-- Selected Lines -->
        <g v-for="s in activeSeries" :key="s.category_id">
          <polyline
            fill="none"
            :stroke="colorForSeries(s.category_id)"
            stroke-width="2"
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
            class="text-[10px] font-bold uppercase"
            :fill="selectedPointIdx === mIdx ? 'var(--ink-primary)' : 'var(--ink-muted)'"
          >
            {{ m.short }}
          </text>
        </g>
      </svg>

      <!-- Touch-First Point Summary Readout -->
      <div
        v-if="selectedMonthLabel"
        class="p-3 rounded-xs receipt-well space-y-1.5"
      >
        <div class="text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] pb-1 border-b border-dashed border-[var(--border-rule)]">
          {{ selectedMonthLabel }}
        </div>
        <div class="flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <div
            v-for="s in activeSeries"
            :key="s.category_id"
            class="flex items-center space-x-1.5"
          >
            <span
              class="w-2 h-2 rounded-xs inline-block"
              :style="{ backgroundColor: colorForSeries(s.category_id) }"
            ></span>
            <span class="text-[var(--ink-secondary)]">{{ s.category_name }}:</span>
            <span class="font-bold text-[var(--ink-primary)]">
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

const PALETTE = ['#2B5B84', '#B33A3A', '#2E6F40', '#B06E20', '#6E4A7E', '#3A7D7C'];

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
