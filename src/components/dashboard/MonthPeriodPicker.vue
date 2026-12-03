<template>
  <div class="flex items-center justify-between gap-2 px-1">
    <div class="flex items-center space-x-2">
      <Calendar class="w-4 h-4 text-slate-400 shrink-0" />
      <span class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Periode Bulanan
      </span>
    </div>

    <div class="flex items-center space-x-2">
      <button
        v-if="!isCurrentMonth"
        type="button"
        @click="$emit('reset')"
        class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
      >
        Bulan Ini
      </button>

      <div class="inline-flex items-center rounded-xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-0.5 shadow-2xs">
        <button
          type="button"
          @click="$emit('step', -1)"
          class="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          aria-label="Bulan sebelumnya"
        >
          <ChevronLeft class="w-4 h-4" />
        </button>

        <span class="px-2.5 sm:px-3 text-xs sm:text-sm font-bold text-slate-900 dark:text-white min-w-[96px] text-center">
          {{ label }}
        </span>

        <button
          type="button"
          @click="$emit('step', 1)"
          class="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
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
