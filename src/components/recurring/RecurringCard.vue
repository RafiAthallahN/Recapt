<template>
  <div
    class="receipt-paper receipt-grain rounded-xs p-4 space-y-3 relative group"
    :class="{ 'opacity-65': template.active === 0 }"
  >
    <div class="flex items-start justify-between gap-2">
      <div class="space-y-1 min-w-0">
        <div class="flex items-center flex-wrap gap-1.5">
          <span
            class="px-1.5 py-0.5 rounded-xs text-[9px] font-bold uppercase tracking-wider"
            :class="{
              'bg-[var(--bg-outcome-tint)] text-[var(--ink-outcome)]': template.type === 'outcome' || template.type === 'debt_payment',
              'bg-[var(--bg-income-tint)] text-[var(--ink-income)]': template.type === 'income',
              'bg-[var(--bg-saving-tint)] text-[var(--ink-saving)]': template.type === 'saving',
            }"
          >
            {{ typeLabel }}
          </span>
          <span
            v-if="template.paylater_provider_name"
            class="px-1.5 py-0.5 rounded-xs bg-[var(--bg-amber-tint)] text-[9px] font-bold uppercase text-[var(--ink-amber)]"
          >
            {{ template.paylater_provider_name }}
          </span>
          <span v-else class="px-1.5 py-0.5 rounded-xs receipt-stamp text-[9px] font-bold">
            {{ displayCategory }}
          </span>
          <span class="text-[10px] font-bold text-[var(--ink-muted)] uppercase">
            Tgl {{ template.day_of_month }}
          </span>
        </div>
        <h4 class="font-bold text-xs sm:text-sm text-[var(--ink-primary)] truncate">
          {{ template.description }}
        </h4>
      </div>

      <button
        @click="$emit('delete', template.id)"
        class="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-xs text-[var(--ink-muted)] hover:text-[var(--ink-outcome)] hover:bg-[var(--bg-outcome-tint)] transition-all cursor-pointer shrink-0"
        title="Hapus Aturan"
      >
        <Trash2 class="w-4 h-4" />
      </button>
    </div>

    <!-- Price & Installment / Subscribe Checklist Status -->
    <div class="flex items-end justify-between pt-2.5 border-t border-dashed border-[var(--border-rule)] gap-2">
      <div>
        <span class="text-[10px] uppercase tracking-wider text-[var(--ink-muted)] block">Jumlah</span>
        <span class="font-bold text-sm text-[var(--ink-primary)]">
          {{ formatIDR(template.amount) }}
        </span>
      </div>

      <div class="flex flex-col items-end space-y-1">
        <span
          v-if="paidThisMonth"
          class="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-xs bg-[var(--bg-income-tint)] text-[var(--ink-income)]"
        >
          ✓ Terbit Bln Ini
        </span>

        <button
          v-if="!template.total_installments"
          type="button"
          @click="$emit('toggleActive')"
          class="inline-flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-xs border transition-colors cursor-pointer"
          :class="
            template.active === 1
              ? 'bg-[var(--bg-income-tint)] border-[var(--border-rule)] text-[var(--ink-income)]'
              : 'bg-[var(--bg-paper-recessed)] border-[var(--border-rule)] text-[var(--ink-muted)]'
          "
          :title="template.active === 1 ? 'Klik untuk jeda langganan' : 'Klik untuk aktifkan langganan'"
        >
          <CheckSquare v-if="template.active === 1" class="w-3 h-3" />
          <Square v-else class="w-3 h-3" />
          <span>{{ template.active === 1 ? 'Subscribed' : 'Dijeda' }}</span>
        </button>

        <span v-else class="text-[11px] font-bold text-[var(--ink-amber)]">
          Cicilan: {{ template.installments_paid }}/{{ template.total_installments }}
        </span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { Trash2, CheckSquare, Square } from 'lucide-vue-next';
import { formatIDR } from '../../utils/currency';
import type { RecurringTemplate } from '../../types/database';

const props = defineProps<{
  template: RecurringTemplate;
  paidThisMonth?: boolean;
}>();

defineEmits<{
  (e: 'toggleActive'): void;
  (e: 'delete', id: string): void;
}>();

const displayCategory = computed(() => {
  return props.template.category_name || props.template.category || 'Tagihan Rutin';
});

const typeLabel = computed(() => {
  switch (props.template.type) {
    case 'income':
      return 'Masuk';
    case 'saving':
      return 'Tabung';
    case 'debt_payment':
      return 'Cicilan';
    default:
      return 'Keluar';
  }
});
</script>
