<template>
  <div class="space-y-2">
    <!-- Search / Quick Create Input -->
    <div class="relative">
      <Tag class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        v-model="query"
        type="text"
        :placeholder="placeholder || 'Cari atau buat kategori...'"
        class="w-full pl-8 pr-8 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-white transition-all"
      />
      <button
        v-if="modelValue"
        type="button"
        @click="clearSelection"
        class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        title="Hapus pilihan kategori"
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
      class="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-colors"
    >
      <span class="flex items-center space-x-1.5 truncate">
        <Plus class="w-3.5 h-3.5 shrink-0" />
        <span class="truncate">Buat "{{ query.trim() }}"</span>
      </span>
      <span class="text-[10px] uppercase tracking-wider opacity-75 shrink-0">Tap untuk buat</span>
    </button>

    <!-- Category Chips -->
    <div v-if="filteredCategories.length > 0" class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto py-0.5">
      <button
        v-for="cat in filteredCategories"
        :key="cat.id"
        type="button"
        @click="selectCategory(cat)"
        class="px-2.5 py-1 rounded-lg text-xs font-medium border transition-all"
        :class="
          modelValue === cat.id
            ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-xs'
            : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700/60 hover:border-slate-400 dark:hover:border-slate-500'
        "
      >
        {{ cat.name }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { Tag, Plus, X } from 'lucide-vue-next';
import { useCategories } from '../../composables/useCategories';
import type { Category, CategoryType } from '../../types/database';

const props = defineProps<{
  modelValue: string | null;
  categoryType: CategoryType;
  placeholder?: string;
}>();

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | null): void;
  (e: 'select', category: Category | null): void;
}>();

const { getCategoriesByType, loadCategories, createCategory } = useCategories();

const query = ref('');
const isCreating = ref(false);

const typeCategories = computed(() => getCategoriesByType(props.categoryType));

const filteredCategories = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return typeCategories.value;
  return typeCategories.value.filter((c) => c.name.toLowerCase().includes(q));
});

const canCreateInline = computed(() => {
  const q = query.value.trim();
  if (!q) return false;
  return !typeCategories.value.some((c) => c.name.trim().toLowerCase() === q.toLowerCase());
});

function selectCategory(cat: Category) {
  if (props.modelValue === cat.id) {
    clearSelection();
    return;
  }
  emit('update:modelValue', cat.id);
  emit('select', cat);
  query.value = '';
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
    const created = await createCategory(name, props.categoryType);
    emit('update:modelValue', created.id);
    emit('select', created);
    query.value = '';
  } finally {
    isCreating.value = false;
  }
}

watch(
  () => props.categoryType,
  () => {
    query.value = '';
  }
);

onMounted(() => {
  loadCategories();
});
</script>
