import { ref, computed, watch } from 'vue';
import { dbRevision } from '../db/client';
import {
  fetchPaylaterProviders,
  fetchPaylaterBalances,
  createPaylaterProvider as repoCreateProvider,
  archivePaylaterProvider as repoArchiveProvider,
} from '../db/paylaterRepo';
import type { PaylaterProvider, PaylaterProviderBalance } from '../types/database';

const providers = ref<PaylaterProvider[]>([]);
const balances = ref<PaylaterProviderBalance[]>([]);
const isLoading = ref(false);
let revisionWatcherRegistered = false;

async function loadPaylaterData() {
  isLoading.value = true;
  try {
    const [p, b] = await Promise.all([fetchPaylaterProviders(), fetchPaylaterBalances()]);
    providers.value = p;
    balances.value = b;
  } finally {
    isLoading.value = false;
  }
}

export function usePaylater() {
  if (!revisionWatcherRegistered) {
    revisionWatcherRegistered = true;
    watch(dbRevision, () => {
      void loadPaylaterData();
    });
  }

  const totalDebt = computed(() =>
    balances.value.reduce((acc, b) => acc + Math.max(0, b.remaining_debt), 0)
  );

  const activeDebtBalances = computed(() =>
    balances.value.filter((b) => b.remaining_debt > 0)
  );

  async function createProvider(name: string, defaultDueDay?: number | null): Promise<PaylaterProvider> {
    const created = await repoCreateProvider(name, defaultDueDay);
    await loadPaylaterData();
    return created;
  }

  async function archiveProvider(id: string): Promise<void> {
    await repoArchiveProvider(id);
    await loadPaylaterData();
  }

  return {
    providers,
    balances,
    totalDebt,
    activeDebtBalances,
    isLoading,
    loadPaylaterData,
    createProvider,
    archiveProvider,
  };
}
