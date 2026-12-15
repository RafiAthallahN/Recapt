<template>
  <div
    v-if="dbError"
    class="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex items-center justify-center p-6"
  >
    <div class="max-w-md w-full receipt-paper receipt-edge-top receipt-edge-bottom p-6 space-y-4">
      <div class="flex items-center space-x-3 text-[var(--ink-outcome)]">
        <AlertTriangle class="w-6 h-6 shrink-0" />
        <h2 class="text-base font-bold uppercase tracking-wider">Gagal Membuka Database SQLite</h2>
      </div>
      <div class="receipt-spacer-dashed"></div>
      <p class="text-xs text-[var(--ink-secondary)] leading-relaxed">
        Recapt menghentikan pemuatan agar data lama tidak tertimpa. Jika terjadi kegagalan migrasi, cadangan v1 tersimpan sebagai
        <code class="px-1.5 py-0.5 rounded-xs bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] text-[var(--ink-amber)] text-xs">recapt.db.v1.bak</code>
        di direktori data aplikasi.
      </p>
      <div class="p-3 rounded-xs bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] text-xs text-[var(--ink-outcome)] break-words">
        {{ dbError }}
      </div>
    </div>
  </div>

  <AppLayout
    v-else
    v-model:active-tab="activeTab"
    @open-quick-add="openQuickAdd()"
  >
    <!-- View Router -->
    <DashboardView
      v-if="activeTab === 'dashboard'"
      @open-quick-add="openQuickAdd()"
      @open-pay-debt="openQuickAdd('debt_payment', $event)"
      @view-track-tab="activeTab = 'track'"
    />

    <TrackView
      v-else-if="activeTab === 'track'"
      @open-quick-add="openQuickAdd()"
    />

    <WishlistView
      v-else-if="activeTab === 'wishlist'"
    />

    <RecurringView
      v-else-if="activeTab === 'recurring'"
    />

    <!-- Quick Add Fast Input Modal / Bottom Sheet -->
    <QuickAddModal
      :is-open="isQuickAddOpen"
      :initial-type="quickAddInitialType"
      :initial-provider-id="quickAddInitialProviderId"
      @close="isQuickAddOpen = false"
      @submit="handleQuickAddSubmit"
    />
  </AppLayout>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { AlertTriangle } from 'lucide-vue-next';
import AppLayout from './components/layout/AppLayout.vue';
import DashboardView from './components/dashboard/DashboardView.vue';
import TrackView from './components/transactions/TrackView.vue';
import WishlistView from './components/wishlist/WishlistView.vue';
import RecurringView from './components/recurring/RecurringView.vue';
import QuickAddModal from './components/transactions/QuickAddModal.vue';
import { useDatabase } from './composables/useDatabase';
import { useTransactions } from './composables/useTransactions';
import { useRecurring } from './composables/useRecurring';
import { useSync } from './composables/useSync';
import { shiftMonth } from './utils/date';
import type { TransactionType } from './types/database';

const activeTab = ref<'dashboard' | 'track' | 'wishlist' | 'recurring'>('dashboard');
const isQuickAddOpen = ref(false);
const quickAddInitialType = ref<TransactionType>('outcome');
const quickAddInitialProviderId = ref<string | null>(null);

const { initDatabase, dbError } = useDatabase();
const { addQuickTransaction } = useTransactions();
const { checkAndGenerateRecurringTransactions, createTemplate } = useRecurring();
const { triggerBackgroundSync } = useSync();

function openQuickAdd(initialType: TransactionType = 'outcome', providerId: string | null = null) {
  quickAddInitialType.value = initialType;
  quickAddInitialProviderId.value = providerId;
  isQuickAddOpen.value = true;
}

async function handleQuickAddSubmit(payload: {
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
}) {
  await addQuickTransaction({
    type: payload.type,
    description: payload.description,
    amount: payload.amount,
    category: payload.category,
    category_id: payload.category_id,
    paylater_provider_id: payload.paylater_provider_id,
    date: payload.date,
  });

  if (
    payload.type === 'paylater_expense' &&
    payload.paylater_provider_id &&
    payload.installmentPlan &&
    payload.installmentPlan.tenor > 0
  ) {
    const nextMonth = shiftMonth(payload.date.substring(0, 7), 1);
    const startDate = `${nextMonth}-${String(payload.installmentPlan.dueDay).padStart(2, '0')}`;
    await createTemplate({
      description: `Cicilan ${payload.description}`,
      amount: Math.round(payload.amount / payload.installmentPlan.tenor),
      type: 'debt_payment',
      paylater_provider_id: payload.paylater_provider_id,
      day_of_month: payload.installmentPlan.dueDay,
      start_date: startDate,
      total_installments: payload.installmentPlan.tenor,
    });
  }

  isQuickAddOpen.value = false;
  triggerBackgroundSync();
}

onMounted(async () => {
  await initDatabase();
  if (!dbError.value) {
    await checkAndGenerateRecurringTransactions();
    triggerBackgroundSync();
  }
});
</script>
