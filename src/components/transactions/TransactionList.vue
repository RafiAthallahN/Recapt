<template>
  <div class="space-y-4">
    <div
      v-for="[date, items] in groupedTransactions"
      :key="date"
      class="receipt-paper receipt-grain rounded-xs p-4 sm:p-5 space-y-2"
    >
      <!-- Date Header -->
      <div class="flex items-center justify-between pb-2 border-b border-[var(--border-strong)]">
        <h3 class="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
          {{ formatDateRelative(date) }}
        </h3>
        <span class="text-[11px] text-[var(--ink-muted)] font-bold">
          {{ formatDateShort(date) }}
        </span>
      </div>

      <!-- Receipt Line Items -->
      <div class="divide-y divide-dashed divide-[var(--border-rule)]">
        <TransactionItem
          v-for="item in items"
          :key="item.id"
          :transaction="item"
          @delete="$emit('delete', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import TransactionItem from './TransactionItem.vue';
import { formatDateRelative, formatDateShort } from '../../utils/date';
import type { Transaction } from '../../types/database';

defineProps<{
  groupedTransactions: [string, Transaction[]][];
}>();

defineEmits<{
  (e: 'delete', id: string): void;
}>();
</script>
