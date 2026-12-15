<template>
  <div class="space-y-6">
    <!-- Header Controls -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-dashed border-[var(--border-rule)]">
      <div>
        <h2 class="text-xl sm:text-2xl font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">Catatan Transaksi</h2>
        <p class="text-xs text-[var(--ink-secondary)]">Riwayat pemasukan, pengeluaran, dan tabungan</p>
      </div>

      <button
        @click="$emit('openQuickAdd')"
        class="hidden sm:inline-flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] font-bold text-xs uppercase tracking-[0.1em] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
      >
        <Plus class="w-4 h-4 stroke-[2.5]" />
        <span>Tambah Transaksi</span>
      </button>
    </div>

    <!-- Search & Filter Bar -->
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
      <!-- Search Input -->
      <div class="relative flex-1">
        <Search class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Cari transaksi..."
          class="w-full pl-10 pr-4 py-2 bg-[var(--bg-paper)] border border-[var(--border-rule)] rounded-xs text-xs text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--border-strong)] transition-all"
        />
      </div>

      <!-- Type Filter Pills -->
      <div class="flex items-center p-1 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs space-x-1 shrink-0 overflow-x-auto scrollbar-none w-full sm:w-auto">
        <button
          @click="selectedTypeFilter = 'all'"
          class="flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-xs text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer"
          :class="selectedTypeFilter === 'all' ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'"
        >
          Semua
        </button>
        <button
          @click="selectedTypeFilter = 'outcome'"
          class="flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-xs text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer"
          :class="selectedTypeFilter === 'outcome' ? 'bg-[var(--ink-outcome)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-outcome)]'"
        >
          Keluar
        </button>
        <button
          @click="selectedTypeFilter = 'income'"
          class="flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-xs text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer"
          :class="selectedTypeFilter === 'income' ? 'bg-[var(--ink-income)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-income)]'"
        >
          Masuk
        </button>
        <button
          @click="selectedTypeFilter = 'saving'"
          class="flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-xs text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer"
          :class="selectedTypeFilter === 'saving' ? 'bg-[var(--ink-saving)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-saving)]'"
        >
          Tabung
        </button>
        <button
          @click="selectedTypeFilter = 'saving_withdrawal'"
          class="flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-xs text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer"
          :class="selectedTypeFilter === 'saving_withdrawal' ? 'bg-[var(--ink-amber)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-amber)]'"
        >
          Tarik
        </button>
        <button
          @click="selectedTypeFilter = 'paylater_expense'"
          class="flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-xs text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer"
          :class="selectedTypeFilter === 'paylater_expense' ? 'bg-[var(--ink-amber)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-amber)]'"
        >
          PayLater
        </button>
        <button
          @click="selectedTypeFilter = 'debt_payment'"
          class="flex-1 sm:flex-initial text-center px-2.5 sm:px-3 py-1.5 rounded-xs text-[10px] sm:text-[11px] font-bold uppercase tracking-wider whitespace-nowrap transition-all cursor-pointer"
          :class="selectedTypeFilter === 'debt_payment' ? 'bg-[var(--ink-outcome)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-outcome)]'"
        >
          Bayar
        </button>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-if="groupedTransactionsByDate.length === 0"
      class="receipt-paper receipt-grain rounded-xs p-12 text-center space-y-3"
    >
      <div class="w-12 h-12 rounded-xs bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] text-[var(--ink-muted)] flex items-center justify-center mx-auto">
        <ReceiptText class="w-6 h-6" />
      </div>
      <h3 class="font-bold uppercase tracking-wider text-[var(--ink-primary)] text-sm">Belum ada transaksi</h3>
      <p class="text-xs text-[var(--ink-secondary)] max-w-sm mx-auto">
        Catat pengeluaran atau pemasukan pertamamu untuk mulai memantau arus kas secara real-time.
      </p>
      <button
        @click="$emit('openQuickAdd')"
        class="inline-flex items-center space-x-2 py-2 px-4 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] font-bold text-xs uppercase tracking-wider transition-opacity hover:opacity-90 cursor-pointer"
      >
        <Plus class="w-4 h-4" />
        <span>Catat Sekarang</span>
      </button>
    </div>

    <!-- Grouped Transactions List -->
    <TransactionList
      v-else
      :grouped-transactions="groupedTransactionsByDate"
      @delete="deleteTransaction"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue';
import { Plus, Search, ReceiptText } from 'lucide-vue-next';
import TransactionList from './TransactionList.vue';
import { useTransactions } from '../../composables/useTransactions';

defineEmits<{
  (e: 'openQuickAdd'): void;
}>();

const {
  searchQuery,
  selectedTypeFilter,
  groupedTransactionsByDate,
  loadTransactions,
  deleteTransaction,
} = useTransactions();

onMounted(() => {
  loadTransactions();
});
</script>
