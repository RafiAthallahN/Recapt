<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-end lg:items-stretch lg:justify-end bg-black/50 backdrop-blur-xs transition-opacity"
      @click.self="$emit('close')"
    >
      <div
        class="w-full lg:max-w-md bg-[var(--bg-paper)] border-t lg:border-t-0 lg:border-l border-[var(--border-rule)] shadow-2xl flex flex-col max-h-[90vh] lg:max-h-full lg:h-full"
      >
        <!-- Header -->
        <div class="flex items-center justify-between p-5 border-b border-[var(--border-strong)] shrink-0">
          <div>
            <h3 class="text-sm sm:text-base font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">
              Kategori & Budget
            </h3>
            <p class="text-[11px] text-[var(--ink-muted)] uppercase tracking-wider">
              Periode: {{ monthLabel }}
            </p>
          </div>
          <button
            type="button"
            @click="$emit('close')"
            class="p-2 rounded-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-paper-recessed)] transition-colors cursor-pointer"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- Type Filter Tabs -->
        <div class="px-5 pt-4 shrink-0">
          <div class="grid grid-cols-3 gap-1 p-1 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs">
            <button
              type="button"
              @click="activeType = 'outcome'"
              class="py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              :class="activeType === 'outcome' ? 'bg-[var(--bg-paper-elevated)] text-[var(--ink-primary)] border border-[var(--border-rule)]' : 'text-[var(--ink-muted)]'"
            >
              Keluar
            </button>
            <button
              type="button"
              @click="activeType = 'saving'"
              class="py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              :class="activeType === 'saving' ? 'bg-[var(--bg-paper-elevated)] text-[var(--ink-primary)] border border-[var(--border-rule)]' : 'text-[var(--ink-muted)]'"
            >
              Tabung
            </button>
            <button
              type="button"
              @click="activeType = 'income'"
              class="py-1.5 rounded-xs text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              :class="activeType === 'income' ? 'bg-[var(--bg-paper-elevated)] text-[var(--ink-primary)] border border-[var(--border-rule)]' : 'text-[var(--ink-muted)]'"
            >
              Masuk
            </button>
          </div>
        </div>

        <!-- New Category Form -->
        <form @submit.prevent="handleCreateCategory" class="px-5 pt-3 flex items-center gap-2 shrink-0">
          <input
            v-model="newCategoryName"
            type="text"
            placeholder="Tambah kategori baru..."
            class="flex-1 px-3 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--border-strong)]"
          />
          <button
            type="submit"
            :disabled="!newCategoryName.trim()"
            class="px-3.5 py-2 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] text-[11px] font-bold uppercase tracking-wider disabled:opacity-40 transition-opacity shrink-0 cursor-pointer"
          >
            + Tambah
          </button>
        </form>

        <!-- Category List -->
        <div class="flex-1 overflow-y-auto p-5 space-y-2.5">
          <div
            v-if="typeCategories.length === 0"
            class="py-8 text-center text-xs text-[var(--ink-muted)]"
          >
            Belum ada kategori pada tipe ini.
          </div>

          <div
            v-for="cat in typeCategories"
            :key="cat.id"
            class="p-3.5 rounded-xs border transition-colors space-y-3"
            :class="
              expandedId === cat.id
                ? 'bg-[var(--bg-paper-recessed)] border-[var(--border-strong)]'
                : 'bg-[var(--bg-paper-elevated)] border-[var(--border-rule)]'
            "
          >
            <!-- Row Header -->
            <div class="flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="font-bold text-xs text-[var(--ink-primary)] truncate">
                  {{ cat.name }}
                </p>
                <p v-if="activeType !== 'income'" class="text-[11px] text-[var(--ink-muted)]">
                  {{ getBudgetSummary(cat.id) }}
                </p>
              </div>

              <button
                type="button"
                @click="toggleExpand(cat)"
                class="px-2.5 py-1 rounded-xs text-[10px] font-bold uppercase tracking-wider receipt-stamp hover:text-[var(--ink-primary)] transition-colors shrink-0 cursor-pointer"
              >
                {{ expandedId === cat.id ? 'Tutup' : 'Edit' }}
              </button>
            </div>

            <!-- Expanded Editor -->
            <div v-if="expandedId === cat.id" class="pt-3 border-t border-dashed border-[var(--border-rule)] space-y-4">
              <!-- Effective-Dated Budget Editor (outcome & saving) -->
              <div v-if="activeType !== 'income'" class="space-y-2.5">
                <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
                  {{ activeType === 'saving' ? 'Target Tabungan Bulanan (Rp)' : 'Batas Pengeluaran Bulanan (Rp)' }}
                </label>
                <input
                  v-model.number="budgetAmountInput"
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="Kosongkan = Tanpa batas"
                  class="w-full px-3 py-2 bg-[var(--bg-paper)] border border-[var(--border-rule)] rounded-xs text-xs font-bold text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                />

                <!-- Scope Selector -->
                <div class="grid grid-cols-2 gap-1 p-1 bg-[var(--bg-paper)] border border-[var(--border-rule)] rounded-xs">
                  <button
                    type="button"
                    @click="budgetScope = 'from_month'"
                    class="py-1.5 px-2 rounded-xs text-[10px] font-bold uppercase transition-all cursor-pointer"
                    :class="budgetScope === 'from_month' ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]' : 'text-[var(--ink-muted)]'"
                  >
                    Mulai {{ monthLabel }}
                  </button>
                  <button
                    type="button"
                    @click="budgetScope = 'single_month'"
                    class="py-1.5 px-2 rounded-xs text-[10px] font-bold uppercase transition-all cursor-pointer"
                    :class="budgetScope === 'single_month' ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]' : 'text-[var(--ink-muted)]'"
                  >
                    {{ monthLabel }} saja
                  </button>
                </div>

                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    @click="handleSaveBudget(cat.id)"
                    class="flex-1 py-2 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                  >
                    Simpan Budget
                  </button>
                  <button
                    type="button"
                    @click="handleClearBudget(cat.id)"
                    class="px-3 py-2 rounded-xs border border-[var(--border-rule)] text-[11px] font-bold uppercase text-[var(--ink-secondary)] cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              </div>

              <!-- Rename Category -->
              <div class="space-y-1.5 pt-2 border-t border-dashed border-[var(--border-rule)]">
                <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">Ubah Nama</label>
                <div class="flex items-center gap-2">
                  <input
                    v-model="renameInput"
                    type="text"
                    class="flex-1 px-3 py-1.5 bg-[var(--bg-paper)] border border-[var(--border-rule)] rounded-xs text-xs font-medium text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                  />
                  <button
                    type="button"
                    @click="handleRename(cat.id)"
                    class="px-3 py-1.5 rounded-xs receipt-stamp text-[11px] font-bold uppercase cursor-pointer"
                  >
                    Ubah
                  </button>
                </div>
              </div>

              <!-- Merge & Archive -->
              <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-dashed border-[var(--border-rule)]">
                <div v-if="mergeTargets(cat.id).length > 0" class="flex items-center gap-1.5">
                  <select
                    v-model="mergeTargetId"
                    class="px-2 py-1 rounded-xs bg-[var(--bg-paper)] border border-[var(--border-rule)] text-[11px] text-[var(--ink-primary)]"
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
                    class="px-2.5 py-1 rounded-xs bg-[var(--bg-amber-tint)] text-[var(--ink-amber)] text-[11px] font-bold uppercase cursor-pointer"
                  >
                    Gabung
                  </button>
                </div>

                <button
                  type="button"
                  @click="handleArchive(cat.id)"
                  class="px-2.5 py-1 rounded-xs text-[11px] font-bold uppercase text-[var(--ink-outcome)] hover:bg-[var(--bg-outcome-tint)] transition-colors ml-auto cursor-pointer"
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
