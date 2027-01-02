<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useThemeStore } from '@/stores';
import { AppLogo } from '@/components/ui';
import {
  Sun,
  Moon,
  Search,
  LogIn,
  ShieldCheck,
} from 'lucide-vue-next';

const emit = defineEmits<{
  (e: 'open-tracking'): void;
}>();

const router = useRouter();
const themeStore = useThemeStore();

function goToLogin() {
  router.push('/admin');
}

function goToHome() {
  router.push('/');
}

function goToInquiry() {
  router.push('/inquiry');
}
</script>

<template>
  <header
    class="w-full bg-surface-container-lowest dark:bg-surface-container border-b border-outline-variant m3-transition sticky top-0 z-40 pt-[env(safe-area-inset-top)]"
    dir="rtl"
  >
    <div class="max-w-6xl mx-auto px-3 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-2">
      <!-- Logo & Title -->
      <div class="flex items-center shrink-0 cursor-pointer group" @click="goToHome" title="رفتن به صفحه اصلی">
        <AppLogo size="md" />
      </div>

      <!-- Left Quick Actions -->
      <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <!-- Member Inquiry button -->
        <button
          type="button"
          class="h-11 sm:h-9 min-w-11 sm:min-w-0 px-2.5 sm:px-3 rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container hover:border-outline hover:bg-surface-container-low dark:hover:bg-surface-container-high text-on-surface text-xs font-medium flex items-center justify-center gap-1.5 m3-transition cursor-pointer"
          title="استعلام اصالت و پروانه عضویت اعضا"
          @click="goToInquiry"
        >
          <ShieldCheck class="w-4 h-4 text-primary shrink-0" />
          <span class="hidden md:inline">استعلام اعضا</span>
        </button>

        <!-- Tracking button -->
        <button
          type="button"
          class="h-11 sm:h-9 min-w-11 sm:min-w-0 px-2.5 sm:px-3 rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container hover:border-outline hover:bg-surface-container-low dark:hover:bg-surface-container-high text-on-surface text-xs font-medium flex items-center justify-center gap-1.5 m3-transition cursor-pointer"
          title="پیگیری پرونده با کد رهگیری یا کد ملی"
          @click="emit('open-tracking')"
        >
          <Search class="w-4 h-4 text-primary shrink-0" />
          <span class="hidden md:inline">پیگیری پرونده</span>
        </button>

        <!-- Admin Login link -->
        <button
          type="button"
          class="h-11 sm:h-9 min-w-11 sm:min-w-0 px-2.5 sm:px-3 rounded-xl bg-secondary-container text-on-secondary-container hover:brightness-95 dark:hover:brightness-110 text-xs font-medium flex items-center justify-center gap-1.5 m3-transition cursor-pointer"
          title="ورود مدیران و کارشناسان صنف"
          @click="goToLogin"
        >
          <LogIn class="w-4 h-4 shrink-0" />
          <span class="hidden md:inline">ورود مدیران</span>
        </button>

        <!-- Theme Toggle -->
        <button
          type="button"
          class="h-11 w-11 sm:h-9 sm:w-9 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-high m3-transition cursor-pointer"
          :title="themeStore.isDark ? 'حالت روشن' : 'حالت تاریک'"
          :aria-label="themeStore.isDark ? 'حالت روشن' : 'حالت تاریک'"
          @click="themeStore.toggleTheme"
        >
          <Sun v-if="themeStore.isDark" class="w-4 h-4 text-warning" />
          <Moon v-else class="w-4 h-4" />
        </button>
      </div>
    </div>
  </header>
</template>
