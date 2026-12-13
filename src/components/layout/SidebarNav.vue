<template>
  <aside class="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--border-rule)] bg-[var(--bg-paper)] transition-colors duration-200">
    <!-- Brand / Header -->
    <div class="p-5 flex items-center justify-between border-b border-[var(--border-strong)]">
      <div class="flex items-center space-x-3">
        <div class="w-9 h-9 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] flex items-center justify-center font-bold text-lg">
          R
        </div>
        <div>
          <h1 class="font-bold text-[var(--ink-primary)] tracking-[0.18em] uppercase text-sm leading-tight">recapt</h1>
          <p class="text-[10px] text-[var(--ink-muted)] uppercase tracking-[0.12em]">Personal Ledger</p>
        </div>
      </div>
      <!-- Theme Toggle -->
      <button
        @click="$emit('toggleDark')"
        class="p-2 rounded-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-paper-recessed)] border border-transparent hover:border-[var(--border-rule)] transition-colors"
        :title="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
      >
        <Sun v-if="isDark" class="w-4 h-4" />
        <Moon v-else class="w-4 h-4" />
      </button>
    </div>

    <!-- Quick Add Action CTA -->
    <div class="px-4 pt-5 pb-4 border-b border-dashed border-[var(--border-rule)]">
      <button
        @click="$emit('openQuickAdd')"
        class="w-full py-2.5 px-4 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] font-bold text-xs uppercase tracking-[0.1em] flex items-center justify-center space-x-2 hover:opacity-90 active:scale-[0.99] transition-all cursor-pointer"
      >
        <Plus class="w-4 h-4 stroke-[2.5]" />
        <span>Catat Transaksi</span>
      </button>
    </div>

    <!-- Nav Items -->
    <nav class="flex-1 px-3 py-4 space-y-1">
      <p class="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
        -- Menu --
      </p>

      <button
        @click="$emit('update:activeTab', 'dashboard')"
        class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xs font-medium text-xs uppercase tracking-wider transition-colors cursor-pointer"
        :class="activeTab === 'dashboard'
          ? 'bg-[var(--bg-paper-recessed)] text-[var(--ink-primary)] border border-[var(--border-rule)] font-bold'
          : 'text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--bg-paper-recessed)]/60 hover:text-[var(--ink-primary)]'"
      >
        <LayoutDashboard class="w-4 h-4 shrink-0" />
        <span>Dashboard</span>
      </button>

      <button
        @click="$emit('update:activeTab', 'track')"
        class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xs font-medium text-xs uppercase tracking-wider transition-colors cursor-pointer"
        :class="activeTab === 'track'
          ? 'bg-[var(--bg-paper-recessed)] text-[var(--ink-primary)] border border-[var(--border-rule)] font-bold'
          : 'text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--bg-paper-recessed)]/60 hover:text-[var(--ink-primary)]'"
      >
        <ReceiptText class="w-4 h-4 shrink-0" />
        <span>Transaksi</span>
      </button>

      <button
        @click="$emit('update:activeTab', 'wishlist')"
        class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xs font-medium text-xs uppercase tracking-wider transition-colors cursor-pointer"
        :class="activeTab === 'wishlist'
          ? 'bg-[var(--bg-paper-recessed)] text-[var(--ink-primary)] border border-[var(--border-rule)] font-bold'
          : 'text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--bg-paper-recessed)]/60 hover:text-[var(--ink-primary)]'"
      >
        <Gift class="w-4 h-4 shrink-0" />
        <span>Wishlist</span>
      </button>

      <button
        @click="$emit('update:activeTab', 'recurring')"
        class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xs font-medium text-xs uppercase tracking-wider transition-colors cursor-pointer"
        :class="activeTab === 'recurring'
          ? 'bg-[var(--bg-paper-recessed)] text-[var(--ink-primary)] border border-[var(--border-rule)] font-bold'
          : 'text-[var(--ink-secondary)] border border-transparent hover:bg-[var(--bg-paper-recessed)]/60 hover:text-[var(--ink-primary)]'"
      >
        <Repeat class="w-4 h-4 shrink-0" />
        <span>Tagihan Rutin</span>
      </button>
    </nav>

    <!-- Footer info with mini barcode motif -->
    <div class="p-4 border-t border-dashed border-[var(--border-rule)] space-y-2.5">
      <div class="flex items-center justify-between text-[11px] text-[var(--ink-secondary)]">
        <div class="flex items-center space-x-2">
          <span class="w-2 h-2 rounded-full bg-[var(--ink-income)] inline-block"></span>
          <span>SQLite Local</span>
        </div>
        <span class="text-[10px] text-[var(--ink-muted)]">v0.1</span>
      </div>
      <!-- Mini Receipt Barcode Strip -->
      <div class="flex items-stretch h-4 gap-[2px] opacity-40" aria-hidden="true">
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[3px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-transparent"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[4px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[2px] bg-transparent"></span>
        <span class="w-[3px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-transparent"></span>
        <span class="w-[4px] bg-[var(--ink-primary)]"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[3px] bg-transparent"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
        <span class="w-[3px] bg-[var(--ink-primary)]"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-transparent"></span>
        <span class="w-[2px] bg-[var(--ink-primary)]"></span>
        <span class="w-[4px] bg-[var(--ink-primary)]"></span>
        <span class="w-[1px] bg-[var(--ink-primary)]"></span>
      </div>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { LayoutDashboard, ReceiptText, Gift, Repeat, Plus, Sun, Moon } from 'lucide-vue-next';

defineProps<{
  activeTab: string;
  isDark: boolean;
}>();

defineEmits<{
  (e: 'update:activeTab', tab: string): void;
  (e: 'openQuickAdd'): void;
  (e: 'toggleDark'): void;
}>();
</script>
