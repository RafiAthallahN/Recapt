<template>
  <div class="space-y-3 sm:space-y-4">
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

    <!-- Separate Total Debt (PayLater) Card -->
    <div
      v-if="totalDebt > 0 || debtBalances.length > 0"
      class="receipt-paper receipt-grain rounded-xs p-4 sm:p-5 space-y-3"
    >
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center space-x-1.5 text-[var(--ink-amber)] min-w-0">
          <CreditCard class="w-3.5 h-3.5 shrink-0" />
          <span class="text-[11px] font-bold uppercase tracking-[0.12em] truncate">
            Total Hutang (PayLater)
          </span>
        </div>
        <span
          class="text-sm sm:text-lg font-bold tracking-tight shrink-0"
          :class="totalDebt > 0 ? 'text-[var(--ink-amber)]' : 'text-[var(--ink-income)]'"
        >
          {{ formatIDR(totalDebt) }}
        </span>
      </div>

      <template v-if="debtBalances.length > 0">
        <div class="receipt-spacer-dashed"></div>
        <div class="space-y-2 text-xs">
          <div
            v-for="prov in debtBalances"
            :key="prov.provider_id"
            class="flex items-center gap-2"
          >
            <span class="font-bold uppercase tracking-wider text-[var(--ink-secondary)] shrink-0">
              {{ prov.provider_name }}
            </span>
            <span class="receipt-leader"></span>
            <span class="font-bold text-[var(--ink-primary)] shrink-0">
              {{ formatIDR(prov.remaining_debt) }}
            </span>
            <button
              type="button"
              @click="$emit('payDebt', prov.provider_id)"
              class="px-2 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider bg-[var(--bg-outcome-tint)] text-[var(--ink-outcome)] border border-[var(--border-rule)] hover:opacity-85 transition-opacity shrink-0 cursor-pointer"
            >
              Bayar
            </button>
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Wallet, PiggyBank, CreditCard } from 'lucide-vue-next';
import { formatIDR } from '../../utils/currency';
import type { PaylaterProviderBalance } from '../../types/database';

defineProps<{
  totalCash: number;
  totalAsset: number;
  totalDebt: number;
  debtBalances: PaylaterProviderBalance[];
}>();

defineEmits<{
  (e: 'payDebt', providerId: string): void;
}>();
</script>
