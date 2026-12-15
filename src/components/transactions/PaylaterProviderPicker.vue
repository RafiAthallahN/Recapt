<template>
  <div class="space-y-2">
    <!-- Search / Quick Create Input -->
    <div class="relative">
      <CreditCard class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
      <input
        v-model="query"
        type="text"
        :placeholder="placeholder || 'Cari atau buat provider (mis. SPayLater)...'"
        class="w-full pl-8 pr-8 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--border-strong)] transition-all"
      />
      <button
        v-if="modelValue"
        type="button"
        @click="clearSelection"
        class="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer"
        title="Hapus pilihan provider"
      >
        <X class="w-3.5 h-3.5" />
      </button>
    </div>

    <!-- Inline 1-tap Create Action -->
    <button
      v-if="canCreateInline"
      type="button"
      :disabled="isCreating"
      @click="handleInlineCreate"
      class="w-full flex items-center justify-between px-3 py-2 rounded-xs bg-[var(--bg-amber-tint)] border border-[var(--border-rule)] text-[var(--ink-amber)] text-xs font-bold transition-colors cursor-pointer"
    >
      <span class="flex items-center space-x-1.5 truncate">
        <Plus class="w-3.5 h-3.5 shrink-0" />
        <span class="truncate">Tambah "{{ query.trim() }}"</span>
      </span>
      <span class="text-[10px] uppercase tracking-wider opacity-80 shrink-0">Tap</span>
    </button>

    <!-- Provider Chips -->
    <div v-if="filteredProviders.length > 0" class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto py-0.5">
      <button
        v-for="prov in filteredProviders"
        :key="prov.id"
        type="button"
        @click="selectProvider(prov)"
        class="px-2.5 py-1 rounded-xs text-[11px] font-bold uppercase tracking-wider border transition-all cursor-pointer flex items-center space-x-1.5"
        :class="
          modelValue === prov.id
            ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)] border-[var(--ink-primary)]'
            : 'bg-[var(--bg-paper-recessed)] text-[var(--ink-secondary)] border-[var(--border-rule)] hover:border-[var(--border-strong)]'
        "
      >
        <span>{{ prov.name }}</span>
        <span
          v-if="showBalances && balanceFor(prov.id) > 0"
          class="text-[9px] opacity-80"
        >
          ({{ formatIDR(balanceFor(prov.id)) }})
        </span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { CreditCard, Plus, X } from 'lucide-vue-next';
import { usePaylater } from '../../composables/usePaylater';
import { formatIDR } from '../../utils/currency';
import type { PaylaterProvider } from '../../types/database';

const props = defineProps<{
  modelValue: string | null;
  placeholder?: string;
  showBalances?: boolean;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | null): void;
  (e: 'select', provider: PaylaterProvider | null): void;
}>();

const { providers, balances, loadPaylaterData, createProvider } = usePaylater();

const query = ref('');
const isCreating = ref(false);

const filteredProviders = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return providers.value;
  return providers.value.filter((p) => p.name.toLowerCase().includes(q));
});

const canCreateInline = computed(() => {
  const q = query.value.trim();
  if (!q) return false;
  return !providers.value.some((p) => p.name.trim().toLowerCase() === q.toLowerCase());
});

function balanceFor(providerId: string): number {
  return balances.value.find((b) => b.provider_id === providerId)?.remaining_debt ?? 0;
}

function selectProvider(prov: PaylaterProvider) {
  if (props.modelValue === prov.id) {
    clearSelection();
    return;
  }
  emit('update:modelValue', prov.id);
  emit('select', prov);
}

function clearSelection() {
  emit('update:modelValue', null);
  emit('select', null);
}

async function handleInlineCreate() {
  const name = query.value.trim();
  if (!name || isCreating.value) return;

  isCreating.value = true;
  try {
    const created = await createProvider(name);
    query.value = '';
    emit('update:modelValue', created.id);
    emit('select', created);
  } finally {
    isCreating.value = false;
  }
}

onMounted(() => {
  void loadPaylaterData();
});
</script>
