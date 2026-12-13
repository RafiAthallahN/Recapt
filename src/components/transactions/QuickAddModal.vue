<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      class="fixed inset-0 z-50 flex items-end lg:items-center justify-center p-0 lg:p-4 bg-black/50 backdrop-blur-xs transition-opacity duration-300"
      @click.self="close"
    >
      <div
        class="w-full max-w-lg bg-[var(--bg-paper)] border border-[var(--border-rule)] shadow-2xl p-5 sm:p-6 space-y-4 sm:space-y-5 max-h-[88vh] overflow-y-auto rounded-t-sm lg:rounded-xs"
      >
        <!-- Header -->
        <div class="flex items-center justify-between pb-3 border-b border-[var(--border-strong)]">
          <div>
            <h3 class="text-sm sm:text-base font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">Catat Transaksi</h3>
            <p class="text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">Slip Entri Baru</p>
          </div>
          <button
            @click="close"
            class="p-2 rounded-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-paper-recessed)] transition-colors cursor-pointer"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <form @submit.prevent="submitForm" class="space-y-4">
          <!-- Type Selection Pills -->
          <div class="grid grid-cols-3 gap-1.5 p-1 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs">
            <button
              type="button"
              @click="selectMainType('outcome')"
              class="py-2 px-2 sm:px-3 rounded-xs text-[11px] font-bold uppercase tracking-wider flex items-center justify-center space-x-1 transition-all cursor-pointer"
              :class="type === 'outcome' ? 'bg-[var(--ink-outcome)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'"
            >
              <ArrowDownRight class="w-3.5 h-3.5 shrink-0" />
              <span class="truncate">Keluar</span>
            </button>

            <button
              type="button"
              @click="selectMainType('income')"
              class="py-2 px-2 sm:px-3 rounded-xs text-[11px] font-bold uppercase tracking-wider flex items-center justify-center space-x-1 transition-all cursor-pointer"
              :class="type === 'income' ? 'bg-[var(--ink-income)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'"
            >
              <ArrowUpRight class="w-3.5 h-3.5 shrink-0" />
              <span class="truncate">Masuk</span>
            </button>

            <button
              type="button"
              @click="selectMainType('saving')"
              class="py-2 px-2 sm:px-3 rounded-xs text-[11px] font-bold uppercase tracking-wider flex items-center justify-center space-x-1 transition-all cursor-pointer"
              :class="isSavingMode ? 'bg-[var(--ink-saving)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'"
            >
              <PiggyBank class="w-3.5 h-3.5 shrink-0" />
              <span class="truncate">Tabung</span>
            </button>
          </div>

          <!-- Saving Sub-Toggle: Setor / Tarik -->
          <div
            v-if="isSavingMode"
            class="grid grid-cols-2 gap-1.5 p-1 bg-[var(--bg-saving-tint)] border border-[var(--border-rule)] rounded-xs"
          >
            <button
              type="button"
              @click="type = 'saving'"
              class="py-1.5 px-3 rounded-xs text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              :class="type === 'saving' ? 'bg-[var(--ink-saving)] text-white' : 'text-[var(--ink-saving)]'"
            >
              Setor Tabungan
            </button>
            <button
              type="button"
              @click="type = 'saving_withdrawal'"
              class="py-1.5 px-3 rounded-xs text-[11px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              :class="type === 'saving_withdrawal' ? 'bg-[var(--ink-amber)] text-white' : 'text-[var(--ink-amber)]'"
            >
              Tarik ke Cash
            </button>
          </div>

          <!-- Massive Amount Input -->
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Jumlah (Rp)</label>
            <div class="relative">
              <span class="absolute left-3.5 top-1/2 -translate-y-1/2 text-xl font-bold text-[var(--ink-muted)]">Rp</span>
              <input
                ref="amountInputRef"
                v-model.number="amount"
                type="number"
                min="1"
                step="1"
                placeholder="0"
                required
                class="w-full pl-12 pr-4 py-3 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)] transition-all"
              />
            </div>

            <!-- Quick Amount Modifiers -->
            <div class="flex flex-wrap items-center gap-1.5 mt-2">
              <button
                type="button"
                @click="appendZeros(1000)"
                class="px-2.5 py-1 text-[11px] font-bold receipt-stamp rounded-xs hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                +000
              </button>
              <button
                type="button"
                @click="appendZeros(10000)"
                class="px-2.5 py-1 text-[11px] font-bold receipt-stamp rounded-xs hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                +0.000
              </button>
              <button
                type="button"
                @click="amount = 50000"
                class="px-2.5 py-1 text-[11px] font-bold receipt-stamp rounded-xs hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                50k
              </button>
              <button
                type="button"
                @click="amount = 100000"
                class="px-2.5 py-1 text-[11px] font-bold receipt-stamp rounded-xs hover:text-[var(--ink-primary)] transition-colors cursor-pointer"
              >
                100k
              </button>
            </div>
          </div>

          <div class="receipt-spacer-dashed"></div>

          <!-- Description Input -->
          <div>
            <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Keterangan</label>
            <input
              v-model="description"
              type="text"
              :placeholder="type === 'saving_withdrawal' ? 'Contoh: Tarik Dana Darurat' : 'Contoh: Makan Siang, Gaji, RDPU'"
              required
              class="w-full px-3.5 py-2.5 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs font-medium text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--border-strong)] transition-all"
            />
          </div>

          <!-- Category Picker & Date -->
          <div class="space-y-3">
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">
                Kategori (Opsional)
              </label>
              <CategoryPicker
                v-model="categoryId"
                :category-type="pickerCategoryType"
                @select="handleCategorySelect"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Tanggal</label>
              <input
                v-model="date"
                type="date"
                required
                class="w-full px-3.5 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)] transition-all"
              />
            </div>
          </div>

          <!-- Submit Button -->
          <div class="pt-2 border-t border-dashed border-[var(--border-rule)]">
            <button
              type="submit"
              :disabled="!amount || amount <= 0 || !description"
              class="w-full py-3 px-4 rounded-xs font-bold text-xs uppercase tracking-[0.12em] text-[var(--bg-paper)] bg-[var(--ink-primary)] hover:opacity-90 active:scale-[0.99] disabled:opacity-40 disabled:pointer-events-none transition-all flex items-center justify-center space-x-2 cursor-pointer"
            >
              <Check class="w-4 h-4 stroke-[3]" />
              <span>Simpan Transaksi</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick } from 'vue';
import { X, ArrowDownRight, ArrowUpRight, PiggyBank, Check } from 'lucide-vue-next';
import CategoryPicker from './CategoryPicker.vue';
import { getTodayISO } from '../../utils/date';
import type { Category, CategoryType, TransactionType } from '../../types/database';

const props = defineProps<{
  isOpen: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit', payload: {
    type: TransactionType;
    description: string;
    amount: number;
    category?: string | null;
    category_id?: string | null;
    date: string;
  }): void;
}>();

const type = ref<TransactionType>('outcome');
const amount = ref<number | ''>('');
const description = ref('');
const categoryId = ref<string | null>(null);
const categoryName = ref<string | null>(null);
const date = ref(getTodayISO());
const amountInputRef = ref<HTMLInputElement | null>(null);

const isSavingMode = computed(() => type.value === 'saving' || type.value === 'saving_withdrawal');
const pickerCategoryType = computed<CategoryType>(() =>
  type.value === 'saving_withdrawal' ? 'saving' : type.value
);

function selectMainType(nextType: CategoryType) {
  if (nextType === 'saving' && isSavingMode.value) return;
  const prevCatType = pickerCategoryType.value;
  type.value = nextType;
  if (prevCatType !== nextType) {
    categoryId.value = null;
    categoryName.value = null;
  }
}

function handleCategorySelect(cat: Category | null) {
  categoryName.value = cat ? cat.name : null;
}

watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) {
      type.value = 'outcome';
      amount.value = '';
      description.value = '';
      categoryId.value = null;
      categoryName.value = null;
      date.value = getTodayISO();

      nextTick(() => {
        amountInputRef.value?.focus();
      });
    }
  }
);

function appendZeros(multiplier: number) {
  const current = typeof amount.value === 'number' ? amount.value : 0;
  if (current === 0) {
    amount.value = multiplier;
  } else {
    amount.value = current * multiplier;
  }
}

function close() {
  emit('close');
}

function submitForm() {
  if (typeof amount.value !== 'number' || amount.value <= 0 || !description.value) return;

  emit('submit', {
    type: type.value,
    description: description.value,
    amount: amount.value,
    category: categoryName.value,
    category_id: categoryId.value,
    date: date.value,
  });

  close();
}
</script>
