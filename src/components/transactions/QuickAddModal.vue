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
          <!-- Main Type Selection Pills -->
          <div class="grid grid-cols-3 gap-1.5 p-1 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs">
            <button
              type="button"
              @click="selectMainType('outcome')"
              class="py-2 px-2 sm:px-3 rounded-xs text-[11px] font-bold uppercase tracking-wider flex items-center justify-center space-x-1 transition-all cursor-pointer"
              :class="isOutcomeMode ? 'bg-[var(--ink-outcome)] text-white' : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'"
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

          <!-- Outcome Sub-Toggle: Cash / PayLater / Bayar Hutang -->
          <div
            v-if="isOutcomeMode"
            class="grid grid-cols-3 gap-1 p-1 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs"
          >
            <button
              type="button"
              @click="type = 'outcome'"
              class="py-1.5 px-2 rounded-xs text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              :class="type === 'outcome' ? 'bg-[var(--ink-primary)] text-[var(--bg-paper)]' : 'text-[var(--ink-secondary)]'"
            >
              Cash
            </button>
            <button
              type="button"
              @click="type = 'paylater_expense'"
              class="py-1.5 px-2 rounded-xs text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              :class="type === 'paylater_expense' ? 'bg-[var(--ink-amber)] text-white' : 'text-[var(--ink-amber)]'"
            >
              PayLater
            </button>
            <button
              type="button"
              @click="type = 'debt_payment'"
              class="py-1.5 px-2 rounded-xs text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer"
              :class="type === 'debt_payment' ? 'bg-[var(--ink-outcome)] text-white' : 'text-[var(--ink-secondary)]'"
            >
              Bayar Hutang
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

          <!-- PayLater Provider Picker (when PayLater or Bayar Hutang) -->
          <div v-if="isPaylaterFlow" class="space-y-1.5">
            <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)]">
              Provider PayLater <span class="text-[var(--ink-outcome)]">*</span>
            </label>
            <PaylaterProviderPicker
              v-model="paylaterProviderId"
              :show-balances="type === 'debt_payment'"
              @select="handleProviderSelect"
            />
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
              :placeholder="descriptionPlaceholder"
              required
              class="w-full px-3.5 py-2.5 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs font-medium text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--border-strong)] transition-all"
            />
          </div>

          <!-- Optional Installment Plan (for PayLater Expense) -->
          <div
            v-if="type === 'paylater_expense'"
            class="p-3 rounded-xs bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] space-y-2.5"
          >
            <label class="flex items-center space-x-2.5 cursor-pointer select-none">
              <input
                v-model="createInstallmentPlan"
                type="checkbox"
                class="w-4 h-4 accent-[var(--ink-primary)] rounded-xs cursor-pointer"
              />
              <span class="text-[11px] font-bold uppercase tracking-wider text-[var(--ink-primary)]">
                Jadikan Cicilan Rutin (Tagihan Otomatis)
              </span>
            </label>

            <div v-if="createInstallmentPlan" class="grid grid-cols-2 gap-2.5 pt-1 border-t border-dashed border-[var(--border-rule)]">
              <div>
                <label class="block text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                  Tenor (Bulan)
                </label>
                <input
                  v-model.number="installmentTenor"
                  type="number"
                  min="1"
                  max="60"
                  required
                  class="w-full px-2.5 py-1.5 bg-[var(--bg-paper)] border border-[var(--border-rule)] rounded-xs text-xs font-bold text-[var(--ink-primary)]"
                />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase tracking-wider text-[var(--ink-muted)] mb-1">
                  Tgl Jatuh Tempo
                </label>
                <input
                  v-model.number="installmentDueDay"
                  type="number"
                  min="1"
                  max="31"
                  required
                  class="w-full px-2.5 py-1.5 bg-[var(--bg-paper)] border border-[var(--border-rule)] rounded-xs text-xs font-bold text-[var(--ink-primary)]"
                />
              </div>
              <p
                v-if="typeof amount === 'number' && amount > 0 && installmentTenor > 0"
                class="col-span-2 text-[10px] text-[var(--ink-amber)] font-bold"
              >
                Estimasi cicilan: {{ formatIDR(Math.round(amount / installmentTenor)) }} / bulan ({{ installmentTenor }}x)
              </p>
            </div>
          </div>

          <!-- Category Picker & Date -->
          <div class="space-y-3">
            <div v-if="type !== 'debt_payment'">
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
              :disabled="!canSubmit"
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
import PaylaterProviderPicker from './PaylaterProviderPicker.vue';
import { formatIDR } from '../../utils/currency';
import { getTodayISO } from '../../utils/date';
import type { Category, CategoryType, PaylaterProvider, TransactionType } from '../../types/database';

const props = defineProps<{
  isOpen: boolean;
  initialType?: TransactionType;
  initialProviderId?: string | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'submit', payload: {
    type: TransactionType;
    description: string;
    amount: number;
    category?: string | null;
    category_id?: string | null;
    paylater_provider_id?: string | null;
    date: string;
    installmentPlan?: {
      tenor: number;
      dueDay: number;
    } | null;
  }): void;
}>();

const type = ref<TransactionType>('outcome');
const amount = ref<number | ''>('');
const description = ref('');
const categoryId = ref<string | null>(null);
const categoryName = ref<string | null>(null);
const paylaterProviderId = ref<string | null>(null);
const createInstallmentPlan = ref(false);
const installmentTenor = ref(3);
const installmentDueDay = ref(new Date().getDate());
const date = ref(getTodayISO());
const amountInputRef = ref<HTMLInputElement | null>(null);

const isOutcomeMode = computed(
  () => type.value === 'outcome' || type.value === 'paylater_expense' || type.value === 'debt_payment'
);
const isSavingMode = computed(() => type.value === 'saving' || type.value === 'saving_withdrawal');
const isPaylaterFlow = computed(() => type.value === 'paylater_expense' || type.value === 'debt_payment');

const pickerCategoryType = computed<CategoryType>(() => {
  if (type.value === 'saving_withdrawal' || type.value === 'saving') return 'saving';
  if (type.value === 'income') return 'income';
  return 'outcome';
});

const descriptionPlaceholder = computed(() => {
  if (type.value === 'saving_withdrawal') return 'Contoh: Tarik Dana Darurat';
  if (type.value === 'paylater_expense') return 'Contoh: Belanja Shopee, Tiket Pesawat';
  if (type.value === 'debt_payment') return 'Contoh: Bayar Tagihan SPayLater';
  return 'Contoh: Makan Siang, Gaji, RDPU';
});

const canSubmit = computed(() => {
  if (typeof amount.value !== 'number' || amount.value <= 0 || !description.value.trim()) return false;
  if (isPaylaterFlow.value && !paylaterProviderId.value) return false;
  return true;
});

function selectMainType(nextType: CategoryType) {
  if (nextType === 'saving' && isSavingMode.value) return;
  if (nextType === 'outcome' && isOutcomeMode.value) return;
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

function handleProviderSelect(prov: PaylaterProvider | null) {
  if (prov?.default_due_day) {
    installmentDueDay.value = prov.default_due_day;
  }
  if (type.value === 'debt_payment' && prov && !description.value.trim()) {
    description.value = `Bayar ${prov.name}`;
  }
}

watch(
  () => props.isOpen,
  (newVal) => {
    if (newVal) {
      type.value = props.initialType ?? 'outcome';
      amount.value = '';
      description.value = '';
      categoryId.value = null;
      categoryName.value = null;
      paylaterProviderId.value = props.initialProviderId ?? null;
      createInstallmentPlan.value = false;
      installmentTenor.value = 3;
      installmentDueDay.value = new Date().getDate();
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
  if (!canSubmit.value || typeof amount.value !== 'number') return;

  emit('submit', {
    type: type.value,
    description: description.value.trim(),
    amount: amount.value,
    category: type.value === 'debt_payment' ? null : categoryName.value,
    category_id: type.value === 'debt_payment' ? null : categoryId.value,
    paylater_provider_id: isPaylaterFlow.value ? paylaterProviderId.value : null,
    date: date.value,
    installmentPlan:
      type.value === 'paylater_expense' && createInstallmentPlan.value && installmentTenor.value > 0
        ? {
            tenor: Math.max(1, Math.round(installmentTenor.value)),
            dueDay: Math.min(31, Math.max(1, Math.round(installmentDueDay.value))),
          }
        : null,
  });

  close();
}
</script>
