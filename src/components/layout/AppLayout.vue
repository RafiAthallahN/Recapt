<template>
  <div class="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors duration-200 font-mono">
    <!-- Top Receipt Header -->
    <header class="sticky top-0 z-30 bg-[var(--bg-paper)]/95 backdrop-blur-sm border-b border-dashed border-[var(--border-rule)]">
      <div class="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
        <div class="flex items-center space-x-3">
          <div class="w-8 h-8 rounded-xs bg-[var(--ink-primary)] text-[var(--bg-paper)] flex items-center justify-center font-bold text-base">
            R
          </div>
          <div>
            <div class="flex items-center space-x-2">
              <span class="font-bold text-sm tracking-[0.18em] uppercase text-[var(--ink-primary)]">recapt</span>
              <span class="hidden sm:inline text-[10px] text-[var(--ink-muted)] uppercase tracking-[0.12em]">· Personal Ledger</span>
            </div>
          </div>
        </div>

        <div class="flex items-center space-x-3">
          <div class="hidden sm:flex items-center space-x-2 px-2.5 py-1 rounded-xs bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] text-[10px] text-[var(--ink-secondary)] uppercase tracking-wider">
            <span class="w-1.5 h-1.5 rounded-full bg-[var(--ink-income)] inline-block"></span>
            <span>SQLite Local</span>
          </div>

          <button
            @click="toggleDarkMode"
            class="p-2 rounded-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] bg-[var(--bg-paper-recessed)] border border-[var(--border-rule)] transition-colors cursor-pointer"
            :title="isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
            aria-label="Toggle Dark Mode"
          >
            <Sun v-if="isDark" class="w-4 h-4" />
            <Moon v-else class="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="min-h-screen pb-28 sm:pb-32 pt-4 sm:pt-6 lg:pt-8 px-4 sm:px-6 lg:px-8">
      <div class="max-w-5xl mx-auto">
        <slot />
      </div>
    </main>

    <!-- Floating Pill Navigation -->
    <BottomNav
      :active-tab="activeTab"
      @update:active-tab="$emit('update:activeTab', $event)"
      @open-quick-add="$emit('openQuickAdd')"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { Sun, Moon } from 'lucide-vue-next';
import BottomNav from './BottomNav.vue';

defineProps<{
  activeTab: string;
}>();

defineEmits<{
  (e: 'update:activeTab', tab: string): void;
  (e: 'openQuickAdd'): void;
}>();

const isDark = ref(false);

function toggleDarkMode() {
  isDark.value = !isDark.value;
  if (isDark.value) {
    document.documentElement.classList.add('dark');
    localStorage.setItem('theme', 'dark');
  } else {
    document.documentElement.classList.remove('dark');
    localStorage.setItem('theme', 'light');
  }
}

onMounted(() => {
  const savedTheme = localStorage.getItem('theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  if (savedTheme === 'dark' || (!savedTheme && prefersDark)) {
    isDark.value = true;
    document.documentElement.classList.add('dark');
  } else {
    isDark.value = false;
    document.documentElement.classList.remove('dark');
  }
});
</script>
