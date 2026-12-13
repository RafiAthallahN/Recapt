<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-dashed border-[var(--border-rule)]">
      <div>
        <h2 class="text-xl sm:text-2xl font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">Wishlist & Budget</h2>
        <p class="text-xs text-[var(--ink-secondary)]">Target barang impian vs sisa anggaran bersih</p>
      </div>

      <button
        @click="showAddModal = true"
        class="inline-flex items-center justify-center space-x-2 py-2.5 px-4 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] font-bold text-xs uppercase tracking-[0.1em] hover:opacity-90 active:scale-[0.98] transition-all cursor-pointer"
      >
        <Plus class="w-4 h-4 stroke-[2.5]" />
        <span>Tambah Wishlist</span>
      </button>
    </div>

    <!-- Leftover Budget Summary Card -->
    <div class="receipt-paper receipt-grain rounded-xs p-5 sm:p-6 space-y-4">
      <div class="flex items-center justify-between pb-2.5 border-b border-[var(--border-strong)]">
        <span class="text-xs font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)]">
          Sisa Anggaran Setelah Wishlist
        </span>
        <span
          class="px-2.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider border border-[var(--border-rule)]"
          :class="{
            'bg-[var(--bg-income-tint)] text-[var(--ink-income)]': budgetFeasibility === 'affordable',
            'bg-[var(--bg-amber-tint)] text-[var(--ink-amber)]': budgetFeasibility === 'tight',
            'bg-[var(--bg-outcome-tint)] text-[var(--ink-outcome)]': budgetFeasibility === 'exceeded',
          }"
        >
          {{ budgetFeasibility === 'affordable' ? 'Aman' : budgetFeasibility === 'tight' ? 'Hemat' : 'Melebihi' }}
        </span>
      </div>

      <div class="space-y-2 text-xs sm:text-sm">
        <div class="flex items-baseline">
          <span class="uppercase tracking-wider text-[var(--ink-secondary)] shrink-0">Net Income</span>
          <span class="receipt-leader"></span>
          <span class="font-bold text-[var(--ink-primary)] shrink-0">{{ formatIDR(netIncome) }}</span>
        </div>
        <div class="flex items-baseline">
          <span class="uppercase tracking-wider text-[var(--ink-secondary)] shrink-0">Wishlist Belum Beli</span>
          <span class="receipt-leader"></span>
          <span class="font-bold text-[var(--ink-amber)] shrink-0">- {{ formatIDR(totalUnboughtPrice) }}</span>
        </div>
      </div>

      <div class="receipt-spacer-dashed"></div>

      <div class="flex items-baseline justify-between">
        <span class="text-xs font-bold uppercase tracking-[0.14em] text-[var(--ink-primary)]">Sisa Bersih</span>
        <span
          class="text-lg sm:text-xl font-bold tracking-tight"
          :class="leftoverBudget >= 0 ? 'text-[var(--ink-income)]' : 'text-[var(--ink-outcome)]'"
        >
          {{ formatIDR(leftoverBudget) }}
        </span>
      </div>
    </div>

    <!-- Wishlist Items List -->
    <div class="space-y-3">
      <h3 class="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink-secondary)]">
        -- Daftar Impian ({{ unboughtItems.length }}) --
      </h3>

      <div v-if="unboughtItems.length === 0" class="receipt-paper receipt-grain rounded-xs p-8 text-center text-xs text-[var(--ink-muted)]">
        Belum ada barang di wishlist. Klik "+ Tambah Wishlist" untuk mencatat impianmu!
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <WishlistItem
          v-for="item in unboughtItems"
          :key="item.id"
          :item="item"
          @toggle-bought="handleToggleBought"
          @delete="deleteItem"
        />
      </div>
    </div>

    <!-- Bought Items List (Completed) -->
    <div v-if="boughtItems.length > 0" class="space-y-3 pt-4 border-t border-dashed border-[var(--border-rule)]">
      <h3 class="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--ink-muted)]">
        -- Sudah Dibeli ({{ boughtItems.length }}) --
      </h3>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <WishlistItem
          v-for="item in boughtItems"
          :key="item.id"
          :item="item"
          @toggle-bought="handleToggleBought"
          @delete="deleteItem"
        />
      </div>
    </div>

    <!-- Add Wishlist Modal -->
    <Teleport to="body">
      <div v-if="showAddModal" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" @click.self="showAddModal = false">
        <div class="w-full max-w-md bg-[var(--bg-paper)] rounded-xs border border-[var(--border-rule)] shadow-2xl p-6 space-y-4 max-h-[88vh] overflow-y-auto">
          <div class="flex items-center justify-between pb-3 border-b border-[var(--border-strong)]">
            <h3 class="font-bold uppercase tracking-[0.12em] text-[var(--ink-primary)] text-sm">Tambah Item Wishlist</h3>
            <button @click="showAddModal = false" class="text-[var(--ink-muted)] hover:text-[var(--ink-primary)] cursor-pointer">
              <X class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="handleAddItem" class="space-y-3">
            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Nama Barang</label>
              <input
                v-model="newItemName"
                type="text"
                placeholder="Contoh: Sepatu Lari, Headphone"
                required
                class="w-full px-3.5 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs font-medium text-[var(--ink-primary)] placeholder-[var(--ink-muted)] focus:outline-none focus:border-[var(--border-strong)]"
              />
            </div>

            <div>
              <label class="block text-[11px] font-bold uppercase tracking-wider text-[var(--ink-secondary)] mb-1">Estimasi Harga (Rp)</label>
              <input
                v-model.number="newItemPrice"
                type="number"
                min="1"
                placeholder="0"
                required
                class="w-full px-3.5 py-2 bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] rounded-xs text-xs font-bold text-[var(--ink-primary)] focus:outline-none focus:border-[var(--border-strong)]"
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

    <!-- Confirmation Modal for Auto Transaction -->
    <Teleport to="body">
      <div v-if="pendingBoughtItem" class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
        <div class="w-full max-w-sm bg-[var(--bg-paper)] rounded-xs border border-[var(--border-rule)] shadow-2xl p-6 space-y-4 text-center">
          <div class="w-11 h-11 rounded-xs bg-[var(--bg-income-tint)] text-[var(--ink-income)] border border-[var(--border-rule)] flex items-center justify-center mx-auto">
            <Gift class="w-5 h-5" />
          </div>
          <h3 class="font-bold uppercase tracking-wider text-[var(--ink-primary)] text-sm">Tercatat Dibeli!</h3>
          <p class="text-xs text-[var(--ink-secondary)]">
            Apakah kamu ingin membuat transaksi pengeluaran otomatis sebesar <strong>{{ formatIDR(pendingBoughtItem.price) }}</strong> untuk {{ pendingBoughtItem.name }}?
          </p>

          <div class="flex items-center space-x-2 pt-2 border-t border-dashed border-[var(--border-rule)]">
            <button
              @click="confirmBought(false)"
              class="flex-1 py-2.5 rounded-xs border border-[var(--border-rule)] text-[11px] font-bold uppercase text-[var(--ink-secondary)] cursor-pointer"
            >
              Hanya Tandai
            </button>
            <button
              @click="confirmBought(true)"
              class="flex-1 py-2.5 rounded-xs bg-[var(--ink-income)] text-white text-[11px] font-bold uppercase cursor-pointer"
            >
              + Catat Keluar
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Plus, X, Gift } from 'lucide-vue-next';
import WishlistItem from './WishlistItem.vue';
import { useWishlist } from '../../composables/useWishlist';
import { formatIDR } from '../../utils/currency';
import type { WishlistItem as IWishlistItem } from '../../types/database';

const {
  unboughtItems,
  boughtItems,
  netIncome,
  totalUnboughtPrice,
  leftoverBudget,
  budgetFeasibility,
  loadWishlist,
  addItem,
  markAsBought,
  markAsUnbought,
  deleteItem,
} = useWishlist();

const showAddModal = ref(false);
const newItemName = ref('');
const newItemPrice = ref<number | ''>('');
const pendingBoughtItem = ref<IWishlistItem | null>(null);

async function handleAddItem() {
  if (!newItemName.value || typeof newItemPrice.value !== 'number' || newItemPrice.value <= 0) return;
  await addItem(newItemName.value, newItemPrice.value);
  newItemName.value = '';
  newItemPrice.value = '';
  showAddModal.value = false;
}

function handleToggleBought(item: IWishlistItem) {
  if (item.bought === 0) {
    pendingBoughtItem.value = item;
  } else {
    markAsUnbought(item.id);
  }
}

async function confirmBought(createTx: boolean) {
  if (pendingBoughtItem.value) {
    await markAsBought(pendingBoughtItem.value, createTx);
    pendingBoughtItem.value = null;
  }
}

onMounted(() => {
  loadWishlist();
});
</script>
