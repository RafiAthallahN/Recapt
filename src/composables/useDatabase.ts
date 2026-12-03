import { ref } from 'vue';
import { getDb, dbError, dbRevision, isTauriEnv, bumpDbRevision } from '../db/client';
import * as transactionsRepo from '../db/transactionsRepo';
import * as categoriesRepo from '../db/categoriesRepo';
import * as budgetsRepo from '../db/budgetsRepo';
import * as analyticsRepo from '../db/analyticsRepo';
import * as recurringRepo from '../db/recurringRepo';
import * as wishlistRepo from '../db/wishlistRepo';

export { getDb, dbError, dbRevision, isTauriEnv, bumpDbRevision };

export function useDatabase() {
  const isReady = ref(false);

  async function initDatabase() {
    try {
      await getDb();
      isReady.value = true;
    } catch {
      isReady.value = false;
    }
  }

  return {
    isReady,
    isTauriEnv,
    dbError,
    dbRevision,
    initDatabase,
    ...transactionsRepo,
    ...categoriesRepo,
    ...budgetsRepo,
    ...analyticsRepo,
    ...recurringRepo,
    ...wishlistRepo,
  };
}
