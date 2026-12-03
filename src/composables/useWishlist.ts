import { ref, computed, watch } from 'vue';
import { dbRevision } from '../db/client';
import {
  fetchWishlist,
  addWishlistItem as repoAddWishlistItem,
  toggleWishlistBought as repoToggleWishlistBought,
  deleteWishlistItem as repoDeleteWishlistItem,
} from '../db/wishlistRepo';
import { fetchNetIncome } from '../db/analyticsRepo';
import { ensureSystemCategory } from '../db/categoriesRepo';
import { useTransactions } from './useTransactions';
import { getCurrentISOString } from '../utils/date';
import type { WishlistItem } from '../types/database';

const wishlistItems = ref<WishlistItem[]>([]);
const netIncome = ref(0);
const isLoading = ref(false);
let revisionWatcherRegistered = false;

async function loadWishlist() {
  isLoading.value = true;
  try {
    wishlistItems.value = await fetchWishlist();
    netIncome.value = await fetchNetIncome();
  } finally {
    isLoading.value = false;
  }
}

export function useWishlist() {
  const { addQuickTransaction } = useTransactions();

  if (!revisionWatcherRegistered) {
    revisionWatcherRegistered = true;
    watch(dbRevision, () => {
      void loadWishlist();
    });
  }

  const unboughtItems = computed(() => {
    return wishlistItems.value.filter((item) => item.bought === 0);
  });

  const boughtItems = computed(() => {
    return wishlistItems.value.filter((item) => item.bought === 1);
  });

  const totalUnboughtPrice = computed(() => {
    return unboughtItems.value.reduce((acc, item) => acc + item.price, 0);
  });

  const leftoverBudget = computed(() => {
    return netIncome.value - totalUnboughtPrice.value;
  });

  const budgetFeasibility = computed<'affordable' | 'tight' | 'exceeded'>(() => {
    if (leftoverBudget.value >= 0) return 'affordable';
    if (Math.abs(leftoverBudget.value) < 1000000) return 'tight';
    return 'exceeded';
  });

  async function addItem(name: string, price: number) {
    const now = getCurrentISOString();
    const item: Omit<WishlistItem, 'is_deleted'> = {
      id:
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `wish_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      name,
      price,
      bought: 0,
      created_at: now,
      updated_at: now,
    };
    await repoAddWishlistItem(item);
    await loadWishlist();
  }

  async function markAsBought(item: WishlistItem, createTx: boolean = true) {
    await repoToggleWishlistBought(item.id, true);
    if (createTx) {
      const wishlistCategory = await ensureSystemCategory('Wishlist', 'outcome');
      await addQuickTransaction({
        type: 'outcome',
        description: `Beli Wishlist: ${item.name}`,
        amount: item.price,
        category: wishlistCategory.name,
        category_id: wishlistCategory.id,
        wishlist_item_id: item.id,
      });
    }
    await loadWishlist();
  }

  async function markAsUnbought(id: string) {
    await repoToggleWishlistBought(id, false);
    await loadWishlist();
  }

  async function deleteItem(id: string) {
    await repoDeleteWishlistItem(id);
    await loadWishlist();
  }

  return {
    wishlistItems,
    unboughtItems,
    boughtItems,
    netIncome,
    totalUnboughtPrice,
    leftoverBudget,
    budgetFeasibility,
    isLoading,
    loadWishlist,
    addItem,
    markAsBought,
    markAsUnbought,
    deleteItem,
  };
}
