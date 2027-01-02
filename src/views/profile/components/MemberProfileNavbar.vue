<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useMemberAuthStore, useThemeStore } from '@/stores';
import { MemberAvatar, AppLogo } from '@/components/ui';
import { Sun, Moon, LogOut } from 'lucide-vue-next';
import { toPersianDigits } from '@/utils/formatters';

const router = useRouter();
const memberAuthStore = useMemberAuthStore();
const themeStore = useThemeStore();

function handleLogout() {
  memberAuthStore.logout();
  router.push('/profile');
}

function goToProfile() {
  router.push('/profile');
}
</script>

<template>
  <header
    class="sticky top-0 z-30 w-full border-b border-outline-variant bg-surface-container-lowest dark:bg-surface-container pt-[env(safe-area-inset-top)]"
  >
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
      <button
        type="button"
        class="min-w-0 cursor-pointer text-right rounded-lg"
        title="صفحه اصلی پروفایل عضو"
        @click="goToProfile"
      >
        <AppLogo size="md" />
      </button>

      <div class="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <button
          type="button"
          class="inline-flex h-11 w-11 sm:h-9 sm:w-9 cursor-pointer items-center justify-center rounded-full text-on-surface-variant m3-transition hover:bg-surface-container dark:hover:bg-surface-container-high hover:text-on-surface"
          :title="themeStore.isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'"
          :aria-label="themeStore.isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'"
          @click="themeStore.toggleTheme"
        >
          <Sun v-if="themeStore.isDark" class="h-4 w-4 text-warning" />
          <Moon v-else class="h-4 w-4" />
        </button>

        <div
          v-if="memberAuthStore.member"
          class="hidden items-center gap-2.5 border-r border-outline-variant pr-3 sm:flex"
        >
          <div class="text-right leading-tight">
            <p class="max-w-[160px] truncate text-xs font-semibold text-on-surface">
              {{ memberAuthStore.memberFullName }}
            </p>
            <p class="mt-0.5 text-[11px] tabular-nums text-on-surface-variant">
              کد {{ toPersianDigits(memberAuthStore.memberCode) }}
            </p>
          </div>
          <MemberAvatar
            :profile-image="memberAuthStore.member.profileImage"
            :full-name="memberAuthStore.memberFullName"
            size="sm"
            shape="circle"
            :timestamp="memberAuthStore.photoTimestamp"
          />
        </div>

        <button
          type="button"
          class="inline-flex h-11 sm:h-9 cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-xs font-medium text-on-surface-variant m3-transition hover:bg-error-container hover:text-on-error-container"
          title="خروج از حساب عضویت"
          @click="handleLogout"
        >
          <LogOut class="h-4 w-4" />
          <span class="hidden md:inline">خروج</span>
        </button>
      </div>
    </div>
  </header>
</template>
