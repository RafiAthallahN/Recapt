<template>
  <div class="grid grid-cols-2 gap-3 sm:gap-4">
    <!-- Total Cash (Liquid) -->
    <div class="receipt-paper receipt-grain rounded-xs p-4 sm:p-5 space-y-2.5 min-w-0">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center space-x-1.5 text-[var(--ink-income)] min-w-0">
          <Wallet class="w-3.5 h-3.5 shrink-0" />
          <span class="text-[11px] font-bold uppercase tracking-[0.12em] truncate">Total Cash</span>
        </div>
        <span class="hidden sm:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-xs receipt-stamp shrink-0">
          ALL-TIME
        </span>
      </div>
      <div class="receipt-spacer-dashed"></div>
      <p
        class="text-base sm:text-xl lg:text-2xl font-bold tracking-tight truncate"
        :class="totalCash >= 0 ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-outcome)]'"
        :title="formatIDR(totalCash)"
      >
        {{ formatIDR(totalCash) }}
      </p>
      <p class="text-[10px] text-[var(--ink-muted)] uppercase tracking-wider truncate">
        Kas tersedia (likuid)
      </p>
    </div>

    <!-- Total Asset (Accumulated Savings) -->
    <div class="receipt-paper receipt-grain rounded-xs p-4 sm:p-5 space-y-2.5 min-w-0">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center space-x-1.5 text-[var(--ink-saving)] min-w-0">
          <PiggyBank class="w-3.5 h-3.5 shrink-0" />
          <span class="text-[11px] font-bold uppercase tracking-[0.12em] truncate">Total Asset</span>
        </div>
        <span class="hidden sm:inline-block text-[9px] font-bold px-1.5 py-0.5 rounded-xs receipt-stamp shrink-0">
          ALL-TIME
        </span>
      </div>
      <div class="receipt-spacer-dashed"></div>
      <p
        class="text-base sm:text-xl lg:text-2xl font-bold tracking-tight truncate"
        :class="totalAsset >= 0 ? 'text-[var(--ink-primary)]' : 'text-[var(--ink-outcome)]'"
        :title="formatIDR(totalAsset)"
      >
        {{ formatIDR(totalAsset) }}
      </p>
      <p class="text-[10px] text-[var(--ink-muted)] uppercase tracking-wider truncate">
        Akumulasi tabungan & aset
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Wallet, PiggyBank } from 'lucide-vue-next';
import { formatIDR } from '../../utils/currency';

defineProps<{
  totalCash: number;
  totalAsset: number;
}>();
</script>
