<template>
  <div class="flex items-center justify-between gap-2 px-1">
    <div class="flex items-center space-x-2">
      <Calendar class="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
      <span class="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
        Periode
      </span>
    </div>

    <div class="flex items-center space-x-2">
      <button
        v-if="!isCurrentMonth"
        type="button"
        @click="$emit('reset')"
        class="px-2.5 py-1 rounded-xs text-[10px] font-bold uppercase tracking-wider receipt-stamp hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
      >
        Bulan Ini
      </button>

      <div class="inline-flex items-center rounded-xs bg-[var(--bg-paper)] border border-[var(--border-rule)] p-0.5">
        <button
          type="button"
          @click="$emit('step', -1)"
          class="p-1.5 rounded-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-paper-recessed)] transition-colors cursor-pointer"
          aria-label="Bulan sebelumnya"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>

        <span class="px-2.5 sm:px-3 text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)] min-w-[96px] text-center">
          {{ label }}
        </span>

        <button
          type="button"
          @click="$emit('step', 1)"
          class="p-1.5 rounded-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-paper-recessed)] transition-colors cursor-pointer"
          aria-label="Bulan berikutnya"
        >
          <ChevronRight class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-vue-next';
import { formatMonthLabel, getCurrentMonthISO } from '../../utils/date';

const props = defineProps<{
  month: string;
}>();

defineEmits<{
  (e: 'step', delta: number): void;
  (e: 'reset'): void;
}>();

const label = computed(() => formatMonthLabel(props.month, true));
const isCurrentMonth = computed(() => props.month === getCurrentMonthISO());
</script>
