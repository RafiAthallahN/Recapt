<template>
  <div class="receipt-paper receipt-grain receipt-edge-top receipt-edge-bottom p-5 sm:p-7 space-y-4 my-2">
    <!-- Receipt Header -->
    <div class="flex items-center justify-between gap-2">
      <div class="space-y-0.5">
        <span class="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-[var(--ink-primary)] block">
          RECAPT // ARUS KAS
        </span>
        <span class="text-[10px] uppercase tracking-[0.12em] text-[var(--ink-muted)] block">
          RINGKASAN BULANAN
        </span>
      </div>
      <span class="text-[11px] font-bold px-2.5 py-1 rounded-xs receipt-stamp shrink-0">
        {{ monthLabel }}
      </span>
    </div>

    <div class="receipt-spacer-solid"></div>

    <!-- Line Items Breakdown (Receipt Style with Dotted Leaders) -->
    <div class="space-y-2.5 text-xs sm:text-sm">
      <!-- Income -->
      <div class="flex items-baseline">
        <span class="inline-flex items-center space-x-1.5 shrink-0">
          <span class="text-[10px] font-bold px-1 py-0.5 rounded-xs bg-[var(--bg-income-tint)] text-[var(--ink-income)]">INC</span>
          <span class="font-medium uppercase tracking-wider text-[var(--ink-secondary)]">Pemasukan</span>
        </span>
        <span class="receipt-leader"></span>
        <span class="font-bold text-[var(--ink-income)] shrink-0" :title="formatIDR(totalIncome)">
          {{ formatIDR(totalIncome) }}
        </span>
      </div>

      <!-- Outcome -->
      <div class="flex items-baseline">
        <span class="inline-flex items-center space-x-1.5 shrink-0">
          <span class="text-[10px] font-bold px-1 py-0.5 rounded-xs bg-[var(--bg-outcome-tint)] text-[var(--ink-outcome)]">OUT</span>
          <span class="font-medium uppercase tracking-wider text-[var(--ink-secondary)]">Pengeluaran</span>
        </span>
        <span class="receipt-leader"></span>
        <span class="font-bold text-[var(--ink-outcome)] shrink-0" :title="formatIDR(totalOutcome)">
          {{ formatIDR(totalOutcome) }}
        </span>
      </div>

      <!-- Saving -->
      <div class="flex items-baseline">
        <span class="inline-flex items-center space-x-1.5 shrink-0">
          <span class="text-[10px] font-bold px-1 py-0.5 rounded-xs bg-[var(--bg-saving-tint)] text-[var(--ink-saving)]">SAV</span>
          <span class="font-medium uppercase tracking-wider text-[var(--ink-secondary)]">Tabungan</span>
        </span>
        <span class="receipt-leader"></span>
        <span class="font-bold text-[var(--ink-saving)] shrink-0" :title="formatIDR(totalSaving)">
          {{ formatIDR(totalSaving) }}
        </span>
      </div>
    </div>

    <div class="receipt-spacer-dashed"></div>

    <!-- Total Balance -->
    <div class="space-y-2 pt-1">
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span class="text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-[var(--ink-primary)]">
          TOTAL SALDO
        </span>
        <h1
          class="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight truncate"
          :class="balance >= 0 ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-outcome)]'"
          :title="formatIDR(balance)"
        >
          {{ formatIDR(balance) }}
        </h1>
      </div>

      <div v-if="savingWithdrawal > 0" class="flex justify-end">
        <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-xs bg-[var(--bg-amber-tint)] text-[var(--ink-amber)] border border-[var(--border-rule)]">
          * Termasuk tarik tabungan {{ formatIDR(savingWithdrawal) }}
        </span>
      </div>
    </div>

    <!-- Receipt Barcode Footer -->
    <div class="pt-2 flex flex-col items-center space-y-1.5 opacity-60">
      <div class="flex items-stretch h-6 gap-[2px] w-full max-w-[240px] justify-center" aria-hidden="true">
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-transparent"></span>
        <span class="w-[3px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[2px] bg-transparent"></span>
        <span class="w-[4px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[2px] bg-transparent"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[3px] bg-transparent"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[4px] bg-[var(--ink-primary)]"></span>
        <span class="w-[2px] bg-transparent"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[2px] bg-transparent"></span>
        <span class="w-[3px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[2px] bg-transparent"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[4px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-transparent"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[3px] bg-[var(--ink-primary)]"></span>
      </div>
      <span class="text-[10px] tracking-[0.28em] text-[var(--ink-muted)]">
        {{ month.replace('-', '') }}001970
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { formatIDR } from '../../utils/currency';
import { formatMonthLabel } from '../../utils/date';

const props = defineProps<{
  month: string;
  balance: number;
  totalIncome: number;
  totalOutcome: number;
  totalSaving: number;
  savingWithdrawal?: number;
}>();

const monthLabel = computed(() => formatMonthLabel(props.month));
const savingWithdrawal = computed(() => props.savingWithdrawal ?? 0);
</script>
