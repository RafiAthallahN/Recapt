import { ref, computed, watch } from 'vue';
import { dbRevision } from '../db/client';
import {
  fetchTransactions,
  addTransaction as repoAdd,
  updateTransaction as repoUpdate,
  deleteTransaction as repoDelete,
} from '../db/transactionsRepo';
import { getCurrentISOString, getTodayISO } from '../utils/date';
import type { Transaction, TransactionType } from '../types/database';

const transactions = ref<Transaction[]>([]);
const isLoading = ref(false);
let revisionWatcherRegistered = false;

async function loadTransactions() {
  isLoading.value = true;
  try {
    transactions.value = await fetchTransactions();
  } finally {
    isLoading.value = false;
  }
}

export function useTransactions() {
  const searchQuery = ref('');
  const selectedTypeFilter = ref<TransactionType | 'all'>('all');

  if (!revisionWatcherRegistered) {
    revisionWatcherRegistered = true;
    watch(dbRevision, () => {
      void loadTransactions();
    });
  }

  const filteredTransactions = computed(() => {
    return transactions.value.filter((t) => {
      const matchesType =
        selectedTypeFilter.value === 'all' || t.type === selectedTypeFilter.value;
      const q = searchQuery.value.trim().toLowerCase();
      const catLabel = (t.category_name || t.category || '').toLowerCase();
      const provLabel = (t.paylater_provider_name || '').toLowerCase();
      const matchesSearch =
        !q ||
        t.description.toLowerCase().includes(q) ||
        catLabel.includes(q) ||
        provLabel.includes(q) ||
        t.amount.toString().includes(q);
      return matchesType && matchesSearch;
    });
  });

  const groupedTransactionsByDate = computed(() => {
    const map: Record<string, Transaction[]> = {};
    for (const t of filteredTransactions.value) {
      if (!map[t.date]) map[t.date] = [];
      map[t.date].push(t);
    }
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  });

  async function addQuickTransaction(payload: {
    type: TransactionType;
    description: string;
    amount: number;
    category?: string | null;
    category_id?: string | null;
    paylater_provider_id?: string | null;
    date?: string;
    recurring_template_id?: string;
    wishlist_item_id?: string;
  }) {
    const now = getCurrentISOString();
    const newTx: Omit<Transaction, 'is_deleted'> = {
      id:
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      date: payload.date || getTodayISO(),
      type: payload.type,
      description: payload.description,
      amount: payload.amount,
      category: payload.category ?? null,
      category_id: payload.category_id ?? null,
      paylater_provider_id: payload.paylater_provider_id ?? null,
      recurring_template_id: payload.recurring_template_id ?? null,
      wishlist_item_id: payload.wishlist_item_id ?? null,
      created_at: now,
      updated_at: now,
    };

    await repoAdd(newTx);
    await loadTransactions();
  }

  async function deleteTransaction(id: string) {
    await repoDelete(id);
    await loadTransactions();
  }

  async function updateTransaction(tx: Partial<Transaction> & { id: string }) {
    await repoUpdate(tx);
    await loadTransactions();
  }

  return {
    transactions,
    isLoading,
    searchQuery,
    selectedTypeFilter,
    filteredTransactions,
    groupedTransactionsByDate,
    loadTransactions,
    addQuickTransaction,
    deleteTransaction,
    updateTransaction,
  };
}
