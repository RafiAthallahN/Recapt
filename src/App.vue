<template>
  <div
    v-if="dbError"
    class="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6"
  >
    <div class="max-w-md w-full rounded-2xl bg-slate-900 border border-rose-500/40 p-6 space-y-4 shadow-2xl">
      <div class="flex items-center space-x-3 text-rose-400">
        <AlertTriangle class="w-6 h-6 shrink-0" />
        <h2 class="text-lg font-bold">Gagal Membuka Database SQLite</h2>
      </div>
      <p class="text-sm text-slate-300 leading-relaxed">
        Recapt menghentikan pemuatan agar data lama tidak tertimpa. Jika terjadi kegagalan migrasi, cadangan v1 tersimpan sebagai
        <code class="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-mono text-xs">recapt.db.v1.bak</code>
        di direktori data aplikasi.
      </p>
      <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-rose-300 break-words">
        {{ dbError }}
      </div>
    </div>
  </div>

  <AppLayout
    v-else
    v-model:active-tab="activeTab"
    @open-quick-add="isQuickAddOpen = true"
  >
    <!-- View Router -->
    <DashboardView
      v-if="activeTab === 'dashboard'"
      @open-quick-add="isQuickAddOpen = true"
      @view-track-tab="activeTab = 'track'"
    />

    <TrackView
      v-else-if="activeTab === 'track'"
      @open-quick-add="isQuickAddOpen = true"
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
import type { TransactionType } from './types/database';

const activeTab = ref<'dashboard' | 'track' | 'wishlist' | 'recurring'>('dashboard');
const isQuickAddOpen = ref(false);

const { initDatabase, dbError } = useDatabase();
const { addQuickTransaction } = useTransactions();
const { checkAndGenerateRecurringTransactions } = useRecurring();
const { triggerBackgroundSync } = useSync();

async function handleQuickAddSubmit(payload: {
  type: TransactionType;
  description: string;
  amount: number;
  category?: string | null;
  category_id?: string | null;
  date: string;
}) {
  await addQuickTransaction(payload);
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
