<template>
  <div class="grid grid-cols-2 gap-3 sm:gap-4">
    <!-- Total Cash (Liquid) -->
    <div class="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 min-w-0">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-400 min-w-0">
          <Wallet class="w-4 h-4 shrink-0" />
          <span class="text-xs font-bold uppercase tracking-wider truncate">Total Cash</span>
        </div>
        <span class="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
          Semua Waktu
        </span>
      </div>
      <p
        class="text-lg sm:text-2xl font-extrabold tracking-tight truncate"
        :class="totalCash >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'"
        :title="formatIDR(totalCash)"
      >
        {{ formatIDR(totalCash) }}
      </p>
      <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">
        Kas tersedia (likuid)
      </p>
    </div>

    <!-- Total Asset (Accumulated Savings) -->
    <div class="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 min-w-0">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center space-x-1.5 text-blue-600 dark:text-blue-400 min-w-0">
          <PiggyBank class="w-4 h-4 shrink-0" />
          <span class="text-xs font-bold uppercase tracking-wider truncate">Total Asset</span>
        </div>
        <span class="hidden sm:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
          Semua Waktu
        </span>
      </div>
      <p
        class="text-lg sm:text-2xl font-extrabold tracking-tight truncate"
        :class="totalAsset >= 0 ? 'text-slate-900 dark:text-white' : 'text-rose-600 dark:text-rose-400'"
        :title="formatIDR(totalAsset)"
      >
        {{ formatIDR(totalAsset) }}
      </p>
      <p class="text-[11px] text-slate-500 dark:text-slate-400 truncate">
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
