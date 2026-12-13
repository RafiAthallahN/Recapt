<template>
  <div class="flex items-center justify-between py-2.5 px-1 hover:bg-[var(--bg-paper-recessed)]/60 transition-colors group">
    <div class="flex items-center space-x-3 min-w-0">
      <!-- Type Code Stamp -->
      <span
        class="w-9 py-1 rounded-xs text-[10px] font-bold uppercase tracking-wider text-center shrink-0"
        :class="{
          'bg-[var(--bg-outcome-tint)] text-[var(--ink-outcome)]': transaction.type === 'outcome',
          'bg-[var(--bg-income-tint)] text-[var(--ink-income)]': transaction.type === 'income',
          'bg-[var(--bg-saving-tint)] text-[var(--ink-saving)]': transaction.type === 'saving',
          'bg-[var(--bg-amber-tint)] text-[var(--ink-amber)]': transaction.type === 'saving_withdrawal',
        }"
      >
        {{ typeCode }}
      </span>

      <!-- Content -->
      <div class="min-w-0">
        <h4 class="font-bold text-xs sm:text-sm text-[var(--ink-primary)] truncate leading-tight">
          {{ transaction.description }}
        </h4>
        <div class="flex items-center flex-wrap gap-1.5 mt-0.5 text-[10px] text-[var(--ink-muted)]">
          <span
            v-if="displayCategory"
            class="inline-block px-1.5 py-0.5 rounded-xs receipt-stamp text-[9px] font-bold"
          >
            {{ displayCategory }}
          </span>
          <span
            v-if="transaction.type === 'saving_withdrawal'"
            class="inline-block px-1.5 py-0.5 rounded-xs bg-[var(--bg-amber-tint)] text-[9px] font-bold uppercase text-[var(--ink-amber)]"
          >
            Tarik Tabungan
          </span>
          <span v-if="transaction.recurring_template_id" class="inline-flex items-center space-x-1 text-[10px] font-bold uppercase text-[var(--ink-amber)]">
            <Repeat class="w-3 h-3" />
            <span>Rutin</span>
          </span>
        </div>
      </div>
    </div>

    <!-- Amount & Delete Action -->
    <div class="flex items-center space-x-2.5 ml-3 shrink-0">
      <span
        class="font-bold text-xs sm:text-sm tracking-tight whitespace-nowrap"
        :class="{
          'text-[var(--ink-outcome)]': transaction.type === 'outcome',
          'text-[var(--ink-income)]': transaction.type === 'income',
          'text-[var(--ink-saving)]': transaction.type === 'saving',
          'text-[var(--ink-amber)]': transaction.type === 'saving_withdrawal',
        }"
      >
        {{ formatIDRWithSign(transaction.amount, transaction.type) }}
      </span>

      <button
        @click="$emit('delete', transaction.id)"
        class="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-xs text-[var(--ink-muted)] hover:text-[var(--ink-outcome)] hover:bg-[var(--bg-outcome-tint)] transition-all active:scale-90 cursor-pointer"
        title="Hapus Transaksi"
      >
        <Trash2 class="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Repeat, Trash2 } from 'lucide-vue-next';
import { formatIDRWithSign } from '../../utils/currency';
import type { Transaction } from '../../types/database';

const props = defineProps<{
  transaction: Transaction;
}>();

defineEmits<{
  (e: 'delete', id: string): void;
}>();

const displayCategory = computed(() => {
  return props.transaction.category_name || props.transaction.category || null;
});

const typeCode = computed(() => {
  switch (props.transaction.type) {
    case 'income':
      return 'INC';
    case 'saving':
      return 'SAV';
    case 'saving_withdrawal':
      return 'WDR';
    default:
      return 'OUT';
  }
});
</script>
