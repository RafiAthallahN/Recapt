import { ref, watch } from 'vue';
import { dbRevision } from '../db/client';
import {
  fetchCategories,
  createCategory as repoCreateCategory,
  renameCategory as repoRenameCategory,
  archiveCategory as repoArchiveCategory,
  mergeCategories as repoMergeCategories,
} from '../db/categoriesRepo';
import type { Category, CategoryType } from '../types/database';

const categories = ref<Category[]>([]);
const isLoading = ref(false);
let revisionWatcherRegistered = false;

async function loadCategories(includeDeleted: boolean = false) {
  isLoading.value = true;
  try {
    categories.value = await fetchCategories(undefined, includeDeleted);
  } finally {
    isLoading.value = false;
  }
}

export function useCategories() {
  if (!revisionWatcherRegistered) {
    revisionWatcherRegistered = true;
    watch(dbRevision, () => {
      void loadCategories();
    });
  }

  function getCategoriesByType(type: CategoryType): Category[] {
    return categories.value.filter((c) => c.is_deleted === 0 && c.type === type);
  }

  async function createCategory(name: string, type: CategoryType): Promise<Category> {
    const created = await repoCreateCategory(name, type);
    await loadCategories();
    return created;
  }

  async function renameCategory(id: string, name: string): Promise<void> {
    await repoRenameCategory(id, name);
    await loadCategories();
  }

  async function archiveCategory(id: string): Promise<void> {
    await repoArchiveCategory(id);
    await loadCategories();
  }

  async function mergeCategories(sourceId: string, targetId: string): Promise<void> {
    await repoMergeCategories(sourceId, targetId);
    await loadCategories();
  }

  return {
    categories,
    isLoading,
    loadCategories,
    getCategoriesByType,
    createCategory,
    renameCategory,
    archiveCategory,
    mergeCategories,
  };
}
