<template>
  <div
    class="receipt-paper receipt-grain rounded-xs flex items-center justify-between p-4 hover:border-[var(--border-strong)] transition-colors group"
    :class="{ 'opacity-60': item.bought === 1 }"
  >
    <div class="flex items-center space-x-3.5 min-w-0">
      <!-- Checkbox Button -->
      <button
        @click="$emit('toggleBought', item)"
        class="w-5 h-5 rounded-xs border flex items-center justify-center transition-all shrink-0 cursor-pointer"
        :class="item.bought === 1 ? 'bg-[var(--ink-income)] border-[var(--ink-income)] text-white' : 'border-[var(--border-strong)] text-transparent hover:border-[var(--ink-income)]'"
        title="Tandai Sudah Dibeli"
      >
        <Check class="w-3.5 h-3.5 stroke-[3]" />
      </button>

      <!-- Title & Price -->
      <div class="min-w-0">
        <h4
          class="font-bold text-xs sm:text-sm text-[var(--ink-primary)] truncate"
          :class="{ 'line-through text-[var(--ink-muted)]': item.bought === 1 }"
        >
          {{ item.name }}
        </h4>
        <p class="text-xs font-bold text-[var(--ink-secondary)] mt-0.5">
          {{ formatIDR(item.price) }}
        </p>
      </div>
    </div>

    <!-- Actions -->
    <div class="flex items-center space-x-2 shrink-0">
      <button
        @click="$emit('delete', item.id)"
        class="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-xs text-[var(--ink-muted)] hover:text-[var(--ink-outcome)] hover:bg-[var(--bg-outcome-tint)] transition-all cursor-pointer"
        title="Hapus Wishlist"
      >
        <Trash2 class="w-4 h-4" />
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Check, Trash2 } from 'lucide-vue-next';
import { formatIDR } from '../../utils/currency';
import type { WishlistItem } from '../../types/database';

defineProps<{
  item: WishlistItem;
}>();

defineEmits<{
  (e: 'toggleBought', item: WishlistItem): void;
  (e: 'delete', id: string): void;
}>();
</script>
