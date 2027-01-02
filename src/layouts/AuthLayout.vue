<script setup lang="ts">
import { useThemeStore } from '@/stores';
import { Sun, Moon } from 'lucide-vue-next';
import { ToastContainer, AppLogo } from '@/components/ui';

const themeStore = useThemeStore();
</script>

<template>
  <div
    class="min-h-dvh flex flex-col justify-between bg-surface text-on-surface font-sans relative overflow-x-clip"
    dir="rtl"
  >
    <!-- Top Bar with Theme Toggle -->
    <header class="w-full px-4 sm:px-6 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 sm:py-4 flex items-center justify-between gap-3 border-b border-outline-variant/60 bg-surface-container-lowest dark:bg-surface-container z-10">
      <router-link to="/" class="group flex items-center" title="رفتن به درگاه اصلی">
        <AppLogo size="sm" />
      </router-link>

      <div class="flex items-center gap-3">
        <router-link
          to="/"
          class="text-xs font-semibold text-on-surface-variant hover:text-primary m3-transition hidden sm:inline"
        >
          بازگشت به صفحه اصلی &larr;
        </router-link>

        <button
          type="button"
          class="h-11 w-11 sm:h-10 sm:w-10 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface m3-transition cursor-pointer"
          :title="themeStore.isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'"
          :aria-label="themeStore.isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'"
          @click="themeStore.toggleTheme"
        >
          <Sun v-if="themeStore.isDark" class="w-5 h-5 text-warning" />
          <Moon v-else class="w-5 h-5" />
        </button>
      </div>
    </header>

    <!-- Main Content Area -->
    <main class="flex-1 flex items-center justify-center p-4 sm:p-6 z-10">
      <router-view />
    </main>

    <!-- Footer -->
    <footer class="w-full px-4 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-center text-xs text-on-surface-variant border-t border-outline-variant/60 bg-surface-container-low z-10 space-y-1">
      <div>سازمان نظام صنفی رایانه‌ای کشور &bull; سامانه جامع مدیریت اعضا (نصر پلاس)</div>
      <div class="font-medium text-on-surface">کاری از متخصصان کمسیون نرم افزار استان اردبیل</div>
    </footer>

    <!-- Global Toast Container -->
    <ToastContainer />
  </div>
</template>
