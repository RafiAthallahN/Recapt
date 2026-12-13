<template>
  <div class="receipt-paper receipt-grain rounded-xs p-5 space-y-3">
    <div class="flex items-center justify-between pb-2.5 border-b border-[var(--border-strong)]">
      <h3 class="text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
        Transaksi Terakhir
      </h3>
      <button
        @click="$emit('viewAll')"
        class="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center space-x-1 cursor-pointer"
      >
        <span>Lihat Semua</span>
        <ChevronRight class="w-3.5 h-3.5" />
      </button>
    </div>

    <div v-if="transactions.length === 0" class="py-8 text-center text-xs text-[var(--ink-muted)]">
      Belum ada transaksi tercatat. Tap tombol + untuk menambah!
    </div>

    <div v-else class="divide-y divide-dashed divide-[var(--border-rule)]">
      <TransactionItem
        v-for="tx in transactions.slice(0, 5)"
        :key="tx.id"
        :transaction="tx"
        @delete="$emit('delete', $event)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ChevronRight } from 'lucide-vue-next';
import TransactionItem from '../transactions/TransactionItem.vue';
import type { Transaction } from '../../types/database';

defineProps<{
  transactions: Transaction[];
}>();

defineEmits<{
  (e: 'viewAll'): void;
  (e: 'delete', id: string): void;
}>();
</script>
