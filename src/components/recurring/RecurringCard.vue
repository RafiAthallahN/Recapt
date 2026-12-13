<template>
  <div
    class="receipt-paper receipt-grain rounded-xs p-4 space-y-3 relative group"
    :class="{ 'opacity-60': template.active === 0 }"
  >
    <div class="flex items-start justify-between">
      <div class="space-y-1">
        <div class="flex items-center flex-wrap gap-1.5">
          <span
            class="px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-wider"
            :class="{
              'bg-[var(--bg-outcome-tint)] text-[var(--ink-outcome)]': template.type === 'outcome',
              'bg-[var(--bg-income-tint)] text-[var(--ink-income)]': template.type === 'income',
              'bg-[var(--bg-saving-tint)] text-[var(--ink-saving)]': template.type === 'saving',
            }"
          >
            {{ template.type === 'outcome' ? 'Keluar' : template.type === 'income' ? 'Masuk' : 'Tabung' }}
          </span>
          <span class="px-1.5 py-0.5 rounded-xs receipt-stamp text-[9px] font-bold">
            {{ displayCategory }}
          </span>
          <span class="text-[10px] font-bold text-[var(--ink-muted)] uppercase">
            Tgl {{ template.day_of_month }}
          </span>
        </div>
        <h4 class="font-bold text-xs sm:text-sm text-[var(--ink-primary)]">
          {{ template.description }}
        </h4>
      </div>

      <button
        @click="$emit('delete', template.id)"
        class="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-xs text-[var(--ink-muted)] hover:text-[var(--ink-outcome)] hover:bg-[var(--bg-outcome-tint)] transition-all cursor-pointer"
        title="Hapus Aturan"
      >
        <Trash2 class="w-4 h-4" />
      </button>
    </div>

    <!-- Price & Installment Progress -->
    <div class="flex items-end justify-between pt-2.5 border-t border-dashed border-[var(--border-rule)]">
      <div>
        <span class="text-[10px] uppercase tracking-wider text-[var(--ink-muted)] block">Jumlah</span>
        <span class="font-bold text-sm text-[var(--ink-primary)]">
          {{ formatIDR(template.amount) }}
        </span>
      </div>

      <div class="text-right">
        <span v-if="template.total_installments" class="text-[11px] font-bold text-[var(--ink-amber)]">
          Cicilan: {{ template.installments_paid }}/{{ template.total_installments }}
        </span>
        <span v-else class="text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Langganan
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Trash2 } from 'lucide-vue-next';
import { formatIDR } from '../../utils/currency';
import type { RecurringTemplate } from '../../types/database';

const props = defineProps<{
  template: RecurringTemplate;
}>();

defineEmits<{
  (e: 'delete', id: string): void;
}>();

const displayCategory = computed(() => {
  return props.template.category_name || props.template.category || 'Tagihan Rutin';
});
</script>
