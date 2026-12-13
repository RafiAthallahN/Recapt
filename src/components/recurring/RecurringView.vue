<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-dashed border-[var(--border-rule)]">
      <div>
        <h2 class="text-xl sm:text-2xl font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">Tagihan & Cicilan</h2>
        <p class="text-xs text-[var(--ink-secondary)]">Kelola auto-debit, UKT, dan langganan bulanan</p>
      </div>

      <button
        @click="showAddModal = true"
        class="inline-flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] font-bold text-xs uppercase tracking-[0.1em] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
      >
        <Plus class="w-4 h-4 stroke-[2.5]" />
        <span>Tambah Tagihan</span>
      </button>
    </div>

    <!-- Monthly Commitment Summary Card -->
    <div class="receipt-paper receipt-grain rounded-xs p-5 sm:p-6 flex items-center justify-between">
      <div class="space-y-1">
        <span class="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--ink-secondary)] block">
          Total Komitmen Bulanan
        </span>
        <h3 class="text-2xl font-bold text-[var(--ink-amber)] tracking-tight">
          {{ formatIDR(totalMonthlyCommitments) }}
        </h3>
      </div>
      <div class="w-11 h-11 rounded-xs bg-[var(--bg-amber-tint)] border border-[var(--border-rule)] text-[var(--ink-amber)] flex items-center justify-center shrink-0">
        <Repeat class="w-5 h-5" />
      </div>
    </div>

    <!-- Active Templates List -->
    <div class="space-y-3">
      <h3 class="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
        -- Aturan Rutin Aktif ({{ activeTemplates.length }}) --
      </h3>

      <div v-if="activeTemplates.length === 0" class="receipt-paper receipt-grain rounded-xs p-8 text-center text-xs text-[var(--ink-muted)]">
        Belum ada tagihan atau cicilan rutin. Tambahkan seperti Cicilan UKT, PayLater, atau Subscriptions!
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <RecurringCard
          v-for="tpl in activeTemplates"
          :key="tpl.id"
          :template="tpl"
          @delete="deleteTemplate"
        />
      </div>
    </div>

    <!-- Completed / Inactive Templates -->
    <div v-if="inactiveTemplates.length > 0" class="space-y-3 pt-4 border-t border-dashed border-[var(--border-rule)]">
      <h3 class="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
        -- Selesai / Lunas ({{ inactiveTemplates.length }}) --
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <RecurringCard
          v-for="tpl in inactiveTemplates"
          :key="tpl.id"
          :template="tpl"
          @delete="deleteTemplate"
        />
      </div>
    </div>

    <!-- Add Modal -->
    <Teleport to="body">
      <div v-if="showAddModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" @click.self="showAddModal = false">
        <div class="w-full max-w-md bg-[var(--bg-paper)] rounded-xs border border-[var(--border-rule)] shadow-2xl p-6 space-y-4 max-h-[88vh] overflow-y-auto">
          <div class="flex items-center justify-between pb-3 border-b border-[var(--border-strong)]">
            <h3 class="font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)] text-sm">Tambah Tagihan Rutin</h3>
            <button @click="showAddModal = false" class="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer">
              <X class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="handleCreateTemplate" class="space-y-3">
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Keterangan / Tagihan</label>
              <input
                v-model="description"
                type="text"
                placeholder="Contoh: Cicilan UKT, Google One, Kos"
                required
                class="w-full px-3.5 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs font-medium text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--border-strong)]"
              />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Jumlah (Rp)</label>
                <input
                  v-model.number="amount"
                  type="number"
                  min="1"
                  placeholder="0"
                  required
                  class="w-full px-3.5 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs font-bold text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Tgl Jatuh Tempo</label>
                <input
                  v-model.number="dayOfMonth"
                  type="number"
                  min="1"
                  max="31"
                  required
                  class="w-full px-3.5 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs font-bold text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Jenis</label>
                <select
                  v-model="type"
                  @change="categoryId = null; categoryName = null"
                  class="w-full px-3.5 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs font-medium text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)]"
                >
                  <option value="outcome">Pengeluaran</option>
                  <option value="income">Pemasukan</option>
                  <option value="saving">Tabungan</option>
                </select>
              </div>

              <div>
                <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Total Cicilan</label>
                <input
                  v-model.number="totalInstallments"
                  type="number"
                  min="1"
                  placeholder="Langganan"
                  class="w-full px-3.5 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--border-strong)]"
                />
              </div>
            </div>

            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Kategori (Opsional)</label>
              <CategoryPicker
                v-model="categoryId"
                :category-type="type"
                @select="categoryName = $event ? $event.name : null"
              />
            </div>

            <div class="pt-2 flex items-center space-x-2 border-t border-dashed border-[var(--border-rule)]">
              <button
                type="button"
                @click="showAddModal = false"
                class="flex-1 py-2.5 rounded-xs border border-[var(--border-rule)] text-xs font-bold uppercase tracking-wider text-[var(--ink-secondary)] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                class="flex-1 py-2.5 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Simpan
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Plus, X, Repeat } from 'lucide-vue-next';
import RecurringCard from './RecurringCard.vue';
import CategoryPicker from '../transactions/CategoryPicker.vue';
import { useRecurring } from '../../composables/useRecurring';
import { formatIDR } from '../../utils/currency';
import type { CategoryType } from '../../types/database';

const {
  activeTemplates,
  inactiveTemplates,
  totalMonthlyCommitments,
  loadTemplates,
  checkAndGenerateRecurringTransactions,
  createTemplate,
  deleteTemplate,
} = useRecurring();

const showAddModal = ref(false);
const description = ref('');
const amount = ref<number | ''>('');
const dayOfMonth = ref<number>(1);
const type = ref<CategoryType>('outcome');
const totalInstallments = ref<number | ''>('');
const categoryId = ref<string | null>(null);
const categoryName = ref<string | null>(null);

async function handleCreateTemplate() {
  if (!description.value || typeof amount.value !== 'number' || amount.value <= 0) return;

  await createTemplate({
    description: description.value,
    amount: amount.value,
    day_of_month: dayOfMonth.value,
    type: type.value,
    category: categoryName.value,
    category_id: categoryId.value,
    total_installments: typeof totalInstallments.value === 'number' ? totalInstallments.value : null,
  });

  description.value = '';
  amount.value = '';
  dayOfMonth.value = 1;
  totalInstallments.value = '';
  categoryId.value = null;
  categoryName.value = null;
  showAddModal.value = false;
}

onMounted(async () => {
  await loadTemplates();
  await checkAndGenerateRecurringTransactions();
});
</script>
