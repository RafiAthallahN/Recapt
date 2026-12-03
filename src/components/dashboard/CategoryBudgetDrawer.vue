<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end bg-slate-950/60 backdrop-blur-xs transition-opacity"
      @click.self="$emit('close')"
    >
      <div
        class="w-full lg:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl lg:rounded-t-none lg:rounded-l-2xl border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col max-h-[90vh] lg:max-h-full lg:h-full"
      >
        <!-- Header -->
        <div class="flex items-center justify-between p-5 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h3 class="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
              Kategori & Budget
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Periode aktif: {{ monthLabel }}
            </p>
          </div>
          <button
            type="button"
            @click="$emit('close')"
            class="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- Type Filter Tabs -->
        <div class="px-5 pt-4 shrink-0">
          <div class="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-xl">
            <button
              type="button"
              @click="activeType = 'outcome'"
              class="py-1.5 rounded-lg text-xs font-semibold transition-all"
              :class="activeType === 'outcome' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500 dark:text-slate-400'"
            >
              Pengeluaran
            </button>
            <button
              type="button"
              @click="activeType = 'saving'"
              class="py-1.5 rounded-lg text-xs font-semibold transition-all"
              :class="activeType === 'saving' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500 dark:text-slate-400'"
            >
              Tabungan
            </button>
            <button
              type="button"
              @click="activeType = 'income'"
              class="py-1.5 rounded-lg text-xs font-semibold transition-all"
              :class="activeType === 'income' ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs' : 'text-slate-500 dark:text-slate-400'"
            >
              Pemasukan
            </button>
          </div>
        </div>

        <!-- New Category Form -->
        <form @submit.prevent="handleCreateCategory" class="px-5 pt-3 flex items-center gap-2 shrink-0">
          <input
            v-model="newCategoryName"
            type="text"
            placeholder="Tambah kategori baru..."
            class="flex-1 px-3.5 py-2 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 dark:focus:ring-white"
          />
          <button
            type="submit"
            :disabled="!newCategoryName.trim()"
            class="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold disabled:opacity-40 transition-opacity shrink-0"
          >
            + Tambah
          </button>
        </form>

        <!-- Category List -->
        <div class="flex-1 overflow-y-auto p-5 space-y-3">
          <div
            v-if="typeCategories.length === 0"
            class="py-8 text-center text-xs text-slate-400"
          >
            Belum ada kategori pada tipe ini.
          </div>

          <div
            v-for="cat in typeCategories"
            :key="cat.id"
            class="p-3.5 rounded-2xl border transition-colors space-y-3"
            :class="
              expandedId === cat.id
                ? 'bg-slate-50 dark:bg-slate-800/40 border-slate-300 dark:border-slate-700'
                : 'bg-white dark:bg-slate-900/40 border-slate-200 dark:border-slate-800'
            "
          >
            <!-- Row Header -->
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="font-semibold text-sm text-slate-900 dark:text-white truncate">
                  {{ cat.name }}
                </p>
                <p v-if="activeType !== 'income'" class="text-[11px] text-slate-500 dark:text-slate-400">
                  {{ getBudgetSummary(cat.id) }}
                </p>
              </div>

              <button
                type="button"
                @click="toggleExpand(cat)"
                class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
              >
                {{ expandedId === cat.id ? 'Tutup' : 'Edit' }}
              </button>
            </div>

            <!-- Expanded Editor -->
            <div v-if="expandedId === cat.id" class="pt-3 border-t border-slate-200 dark:border-slate-700/60 space-y-4">
              <!-- Effective-Dated Budget Editor (outcome & saving) -->
              <div v-if="activeType !== 'income'" class="space-y-2.5">
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {{ activeType === 'saving' ? 'Target Tabungan Bulanan (Rp)' : 'Batas Pengeluaran Bulanan (Rp)' }}
                </label>
                <input
                  v-model.number="budgetAmountInput"
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="Kosongkan = Tanpa batas"
                  class="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold text-slate-900 dark:text-white"
                />

                <!-- Scope Selector -->
                <div class="grid grid-cols-2 gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-900 rounded-xl">
                  <button
                    type="button"
                    @click="budgetScope = 'from_month'"
                    class="py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all"
                    :class="budgetScope === 'from_month' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs' : 'text-slate-500 dark:text-slate-400'"
                  >
                    Mulai {{ monthLabel }} &amp; seterusnya
                  </button>
                  <button
                    type="button"
                    @click="budgetScope = 'single_month'"
                    class="py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all"
                    :class="budgetScope === 'single_month' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-2xs' : 'text-slate-500 dark:text-slate-400'"
                  >
                    {{ monthLabel }} saja
                  </button>
                </div>

                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    @click="handleSaveBudget(cat.id)"
                    class="flex-1 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
                  >
                    Simpan Budget
                  </button>
                  <button
                    type="button"
                    @click="handleClearBudget(cat.id)"
                    class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    Hapus Batas
                  </button>
                </div>
              </div>

              <!-- Rename Category -->
              <div class="space-y-1.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/40">
                <label class="block text-xs font-semibold text-slate-600 dark:text-slate-400">Ubah Nama</label>
                <div class="flex items-center gap-2">
                  <input
                    v-model="renameInput"
                    type="text"
                    class="flex-1 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    @click="handleRename(cat.id)"
                    class="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white text-xs font-semibold"
                  >
                    Ubah
                  </button>
                </div>
              </div>

              <!-- Merge & Archive -->
              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/40">
                <div v-if="mergeTargets(cat.id).length > 0" class="flex items-center gap-1.5">
                  <select
                    v-model="mergeTargetId"
                    class="px-2 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300"
                  >
                    <option value="">Gabung ke...</option>
                    <option v-for="t in mergeTargets(cat.id)" :key="t.id" :value="t.id">
                      {{ t.name }}
                    </option>
                  </select>
                  <button
                    v-if="mergeTargetId"
                    type="button"
                    @click="handleMerge(cat.id)"
                    class="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300 text-[11px] font-semibold"
                  >
                    Gabung
                  </button>
                </div>

                <button
                  type="button"
                  @click="handleArchive(cat.id)"
                  class="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors ml-auto"
                >
                  Arsipkan
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { X } from 'lucide-vue-next';
import { useCategories } from '../../composables/useCategories';
import { useBudgets } from '../../composables/useBudgets';
import { formatIDR } from '../../utils/currency';
import { formatMonthLabel } from '../../utils/date';
import type { Category, CategoryType } from '../../types/database';

const props = defineProps<{
  isOpen: boolean;
  month: string;
  focusCategoryId?: string | null;
}>();

defineEmits<{
  (e: 'close'): void;
}>();

const {
  categories,
  loadCategories,
  getCategoriesByType,
  createCategory,
  renameCategory,
  archiveCategory,
  mergeCategories,
} = useCategories();
const { budgetProgress, saveBudget } = useBudgets();

const activeType = ref<CategoryType>('outcome');
const newCategoryName = ref('');
const expandedId = ref<string | null>(null);
const budgetAmountInput = ref<number | ''>('');
const budgetScope = ref<'from_month' | 'single_month'>('from_month');
const renameInput = ref('');
const mergeTargetId = ref('');

const monthLabel = computed(() => formatMonthLabel(props.month, true));
const typeCategories = computed(() => getCategoriesByType(activeType.value));

function getBudgetSummary(categoryId: string): string {
  const row = budgetProgress.value.find((b) => b.category_id === categoryId);
  if (!row || !row.budget_amount) return 'Tanpa batas';
  return `Budget: ${formatIDR(row.budget_amount)}`;
}

function mergeTargets(sourceId: string): Category[] {
  return typeCategories.value.filter((c) => c.id !== sourceId);
}

function toggleExpand(cat: Category) {
  if (expandedId.value === cat.id) {
    expandedId.value = null;
    return;
  }
  expandedId.value = cat.id;
  renameInput.value = cat.name;
  mergeTargetId.value = '';
  budgetScope.value = 'from_month';
  const row = budgetProgress.value.find((b) => b.category_id === cat.id);
  budgetAmountInput.value = row?.budget_amount ?? '';
}

async function handleCreateCategory() {
  const name = newCategoryName.value.trim();
  if (!name) return;
  await createCategory(name, activeType.value);
  newCategoryName.value = '';
}

async function handleSaveBudget(categoryId: string) {
  const amount =
    typeof budgetAmountInput.value === 'number' && budgetAmountInput.value > 0
      ? budgetAmountInput.value
      : null;
  await saveBudget(categoryId, props.month, amount, budgetScope.value);
  expandedId.value = null;
}

async function handleClearBudget(categoryId: string) {
  await saveBudget(categoryId, props.month, null, budgetScope.value);
  budgetAmountInput.value = '';
  expandedId.value = null;
}

async function handleRename(categoryId: string) {
  const name = renameInput.value.trim();
  if (!name) return;
  await renameCategory(categoryId, name);
}

async function handleMerge(sourceId: string) {
  if (!mergeTargetId.value) return;
  await mergeCategories(sourceId, mergeTargetId.value);
  expandedId.value = null;
  mergeTargetId.value = '';
}

async function handleArchive(categoryId: string) {
  await archiveCategory(categoryId);
  expandedId.value = null;
}

watch(
  () => props.isOpen,
  async (open) => {
    if (open) {
      await loadCategories();
      if (props.focusCategoryId) {
        const target = categories.value.find((c) => c.id === props.focusCategoryId);
        if (target) {
          activeType.value = target.type;
          toggleExpand(target);
        }
      } else {
        expandedId.value = null;
      }
    }
  }
);
</script>
