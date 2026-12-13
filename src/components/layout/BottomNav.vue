<template>
  <nav
    class="fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-[380px] sm:w-auto sm:max-w-none"
    aria-label="Primary Navigation"
  >
    <div
      class="flex items-center justify-between sm:justify-center gap-1 sm:gap-1.5 p-1.5 rounded-full bg-[var(--bg-paper-elevated)]/95 dark:bg-[var(--bg-paper)]/95 backdrop-blur-md border border-[var(--border-rule)] shadow-[0_12px_30px_-8px_rgba(43,38,32,0.22),0_2px_8px_rgba(43,38,32,0.08)] dark:shadow-[0_14px_34px_-8px_rgba(0,0,0,0.75),0_2px_10px_rgba(0,0,0,0.45)] transition-colors duration-200"
    >
      <button
        v-for="item in navItems"
        :key="item.id"
        type="button"
        @click="item.isAction ? $emit('openQuickAdd') : $emit('update:activeTab', item.id)"
        :aria-label="item.label"
        :aria-current="!item.isAction && activeTab === item.id ? 'page' : undefined"
        class="group relative flex items-center justify-center flex-1 sm:flex-none w-14 sm:w-16 h-11 rounded-full transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink-primary)]"
        :class="
          item.isAction
            ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] hover:opacity-90 active:scale-95 shadow-xs'
            : activeTab === item.id
              ? 'bg-[var(--ink-primary)]/10 dark:bg-[var(--ink-primary)]/14 border border-[var(--border-rule)] text-[var(--ink-primary)]'
              : 'border border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--ink-primary)]/5'
        "
      >
        <component
          :is="item.icon"
          class="shrink-0 transition-transform duration-200 group-active:scale-90"
          :class="
            item.isAction
              ? 'w-5 h-5 stroke-[2.5]'
              : activeTab === item.id
                ? 'w-[19px] h-[19px] stroke-[2.4]'
                : 'w-[19px] h-[19px] stroke-[1.8]'
          "
        />

        <!-- Desktop Hover Label Tooltip -->
        <span
          class="pointer-events-none hidden sm:block absolute -top-9 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-[var(--ink-primary)] text-[var(--bg-paper)] text-[10px] font-bold uppercase tracking-wider whitespace-nowrap opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 shadow-sm"
        >
          {{ item.label }}
        </span>
      </button>
    </div>
  </nav>
</template>

<script setup lang="ts">
import { LayoutDashboard, ReceiptText, Plus, Gift, Repeat } from 'lucide-vue-next';

defineProps<{
  activeTab: string;
}>();

defineEmits<{
  (e: 'update:activeTab', tab: string): void;
  (e: 'openQuickAdd'): void;
}>();

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, isAction: false },
  { id: 'track', label: 'Transaksi', icon: ReceiptText, isAction: false },
  { id: 'quick-add', label: 'Catat', icon: Plus, isAction: true },
  { id: 'wishlist', label: 'Wishlist', icon: Gift, isAction: false },
  { id: 'recurring', label: 'Rutin', icon: Repeat, isAction: false },
] as const;
</script>
