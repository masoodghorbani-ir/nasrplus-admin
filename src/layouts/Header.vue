<script setup lang="ts">
import { ref, computed } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore, useThemeStore, useNotificationStore } from '@/stores';
import {
  Menu,
  Sun,
  Moon,
  LogOut,
  User,
  Shield,
  ShieldCheck,
  ChevronDown,
  KeyRound,
} from 'lucide-vue-next';
import { Modal, Button, ConfirmDialog, Badge } from '@/components/ui';
import ChangePasswordForm from '@/components/auth/ChangePasswordForm.vue';
import { authApi } from '@/api';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const themeStore = useThemeStore();
const notificationStore = useNotificationStore();

const isUserMenuOpen = ref(false);
const isProfileModalOpen = ref(false);
const isPasswordModalOpen = ref(false);
const isLogoutModalOpen = ref(false);

const breadcrumbTitle = computed(() => {
  return (route.meta?.title as string) || 'داشبورد';
});

function toggleUserMenu() {
  isUserMenuOpen.value = !isUserMenuOpen.value;
}

function closeUserMenu() {
  isUserMenuOpen.value = false;
}

function openProfile() {
  closeUserMenu();
  isProfileModalOpen.value = true;
}

function openPassword() {
  closeUserMenu();
  isPasswordModalOpen.value = true;
}

function promptLogout() {
  closeUserMenu();
  isLogoutModalOpen.value = true;
}

function handleLogout() {
  authStore.logout();
  notificationStore.info('شما با موفقیت از سامانه خارج شدید.');
  router.push('/admin/login');
}
</script>

<template>
  <header
    class="min-h-16 pt-[env(safe-area-inset-top)] px-3 sm:px-5 lg:px-6 xl:px-8 2xl:px-10 bg-surface-container-lowest dark:bg-surface-container border-b border-outline-variant sticky top-0 z-20 shrink-0 select-none"
    dir="rtl"
  >
    <div class="w-full max-w-[1920px] mx-auto h-16 flex items-center justify-between gap-2">
      <!-- Right side (RTL): Sidebar toggle & Breadcrumbs -->
      <div class="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        <!-- Mobile sidebar hamburger button -->
        <button
          type="button"
          class="lg:hidden h-11 w-11 shrink-0 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface m3-transition cursor-pointer"
          aria-label="باز کردن منو"
          @click="themeStore.toggleMobileSidebar(true)"
        >
          <Menu class="w-5 h-5" />
        </button>

        <!-- Desktop collapse/expand toggle button -->
        <button
          type="button"
          class="hidden lg:inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container hover:text-on-surface m3-transition cursor-pointer"
          :title="themeStore.sidebarCollapsed ? 'باز کردن منوی کناری' : 'جمع کردن منوی کناری'"
          :aria-label="themeStore.sidebarCollapsed ? 'باز کردن منوی کناری' : 'جمع کردن منوی کناری'"
          @click="themeStore.toggleSidebar"
        >
          <Menu class="w-5 h-5" />
        </button>

        <!-- Breadcrumbs -->
        <div class="flex items-center gap-2 text-sm font-medium text-on-surface min-w-0">
          <span class="text-on-surface-variant hidden sm:inline shrink-0">سامانه نصر پلاس</span>
          <span class="text-outline-variant hidden sm:inline shrink-0">/</span>
          <h2 class="font-semibold text-on-surface text-sm sm:text-base truncate">
            {{ breadcrumbTitle }}
          </h2>
        </div>
      </div>

      <!-- Actions: Theme Switcher, User Menu -->
      <div class="flex items-center gap-1 sm:gap-2.5 shrink-0">
        <!-- Dark / Light Mode Switcher -->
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

        <!-- User Profile Dropdown -->
        <div class="relative">
          <!-- Backdrop for click outside -->
          <div
            v-if="isUserMenuOpen"
            class="fixed inset-0 z-30"
            @click="closeUserMenu"
          />

          <button
            type="button"
            class="flex items-center gap-2.5 py-1.5 px-2.5 rounded-full hover:bg-surface-container m3-transition cursor-pointer border border-transparent z-30 relative group"
            :class="{ 'bg-surface-container border-outline-variant': isUserMenuOpen }"
            @click="toggleUserMenu"
          >
            <!-- Tonal M3 Avatar -->
            <div class="relative shrink-0">
              <div class="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
                <ShieldCheck v-if="authStore.isSuperAdmin" class="w-4 h-4" />
                <User v-else class="w-4 h-4" />
              </div>
              <span class="absolute -bottom-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-success ring-2 ring-surface-container-lowest dark:ring-surface-container" />
            </div>

            <div class="hidden sm:flex flex-col text-right leading-tight">
              <span class="text-xs font-semibold text-on-surface group-hover:text-primary m3-transition">
                {{ authStore.user?.fullName || authStore.user?.username || 'مدیر سیستم' }}
              </span>
              <span class="text-[11px] text-on-surface-variant font-normal mt-0.5">
                {{ authStore.isSuperAdmin ? 'مدیر ارشد سامانه' : 'مدیر سامانه' }}
              </span>
            </div>

            <ChevronDown
              class="w-3.5 h-3.5 text-on-surface-variant m3-transition mr-0.5"
              :class="{ 'rotate-180': isUserMenuOpen }"
            />
          </button>

          <!-- Dropdown Menu (Opaque M3 Elevated Surface) -->
          <Transition
            enter-active-class="transition duration-150 ease-out"
            enter-from-class="opacity-0 scale-95 -translate-y-1"
            enter-to-class="opacity-100 scale-100 translate-y-0"
            leave-active-class="transition duration-100 ease-in"
            leave-from-class="opacity-100 scale-100 translate-y-0"
            leave-to-class="opacity-0 scale-95 -translate-y-1"
          >
            <div
              v-if="isUserMenuOpen"
              class="absolute end-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] bg-surface-container-lowest dark:bg-surface-container-high rounded-2xl m3-elevation-3 border border-outline-variant p-2 z-40 text-start"
              dir="rtl"
            >
              <!-- User Info Summary Header Card -->
              <div class="p-3 rounded-xl bg-surface-container-low dark:bg-surface-container border border-outline-variant/70 mb-1.5">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                    <ShieldCheck v-if="authStore.isSuperAdmin" class="w-5 h-5" />
                    <User v-else class="w-5 h-5" />
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="text-xs font-bold text-on-surface truncate">
                      {{ authStore.user?.fullName || 'کاربر مدیر' }}
                    </p>
                    <p class="text-[11px] text-on-surface-variant truncate mt-0.5 font-mono" dir="ltr">
                      {{ authStore.user?.username }}
                    </p>
                  </div>
                </div>

                <div class="mt-2.5 pt-2 border-t border-outline-variant/60 flex items-center justify-between">
                  <span class="text-[11px] text-on-surface-variant font-medium">سطح دسترسی:</span>
                  <span
                    class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-semibold"
                    :class="[
                      authStore.isSuperAdmin
                        ? 'bg-primary-container text-on-primary-container'
                        : 'bg-surface-container-high text-on-surface-variant',
                    ]"
                  >
                    <span class="w-1.5 h-1.5 rounded-full" :class="authStore.isSuperAdmin ? 'bg-primary' : 'bg-outline'" />
                    <span>{{ authStore.isSuperAdmin ? 'مدیر ارشد سامانه' : 'مدیر سامانه' }}</span>
                  </span>
                </div>
              </div>

              <!-- Menu actions -->
              <div class="space-y-0.5">
                <button
                  type="button"
                  class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-highest m3-transition cursor-pointer group"
                  @click="openProfile"
                >
                  <User class="w-4 h-4 text-on-surface-variant group-hover:text-primary m3-transition shrink-0" />
                  <span class="truncate">اطلاعات حساب و دسترسی‌ها</span>
                </button>

                <button
                  type="button"
                  class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-highest m3-transition cursor-pointer group"
                  @click="openPassword"
                >
                  <KeyRound class="w-4 h-4 text-on-surface-variant group-hover:text-primary m3-transition shrink-0" />
                  <span class="truncate">تغییر رمز عبور</span>
                </button>

                <div class="my-1 border-t border-outline-variant/60" />

                <button
                  type="button"
                  class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-error hover:bg-error-container hover:text-on-error-container m3-transition cursor-pointer group"
                  @click="promptLogout"
                >
                  <LogOut class="w-4 h-4 shrink-0" />
                  <span class="truncate">خروج از حساب کاربری</span>
                </button>
              </div>
            </div>
          </Transition>
        </div>
      </div>
    </div>
  </header>

  <!-- User Profile Details Modal -->
  <Modal
    :open="isProfileModalOpen"
    title="اطلاعات حساب کاربری مدیر"
    subtitle="جزییات هویت و مجوزهای دسترسی فعال در سامانه نصر پلاس"
    size="md"
    @close="isProfileModalOpen = false"
  >
    <div class="space-y-4 text-right">
      <div class="p-4 bg-surface-container-low rounded-2xl border border-outline-variant flex items-center gap-4">
        <div class="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
          <ShieldCheck v-if="authStore.isSuperAdmin" class="w-6 h-6" />
          <User v-else class="w-6 h-6" />
        </div>
        <div>
          <h4 class="text-sm font-bold text-on-surface">
            {{ authStore.user?.fullName }}
          </h4>
          <p class="text-xs text-on-surface-variant mt-0.5 font-mono" dir="ltr">
            {{ authStore.user?.username }}
          </p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div class="p-3 bg-surface-container-low rounded-xl border border-outline-variant">
          <span class="text-on-surface-variant block mb-1">نوع کاربری:</span>
          <span class="font-semibold text-on-surface">
            {{ authStore.user?.type }}
          </span>
        </div>
        <div class="p-3 bg-surface-container-low rounded-xl border border-outline-variant">
          <span class="text-on-surface-variant block mb-1">وضعیت حساب:</span>
          <span class="font-semibold text-success flex items-center gap-1.5">
            <span class="w-2 h-2 rounded-full bg-success inline-block" />
            فعال
          </span>
        </div>
      </div>

      <div>
        <h5 class="text-xs font-semibold text-on-surface mb-2 flex items-center gap-1.5">
          <Shield class="w-4 h-4 text-primary" />
          مجوزهای دسترسی تخصیص‌یافته
        </h5>

        <div v-if="authStore.isSuperAdmin" class="p-3.5 bg-success-container text-on-success-container rounded-xl text-xs leading-relaxed">
          به عنوان <strong>مدیر ارشد (SUPERADMIN)</strong>، دسترسی کامل به تمامی بخش‌های سامانه، تعاریف پایه، مدیریت اعضا، شرکت‌ها و حساب‌های مدیران برای شما فعال است.
        </div>

        <div v-else-if="Array.isArray(authStore.user?.permissions) && authStore.user.permissions.length > 0" class="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto p-1">
          <Badge
            v-for="(p, idx) in authStore.user.permissions"
            :key="idx"
            variant="brand"
          >
            {{ typeof p === 'string' ? p : p.name }}
          </Badge>
        </div>

        <div v-else class="text-xs text-on-surface-variant py-3 text-center">
          هیچ مجوز مجزایی ثبت نشده است.
        </div>
      </div>
    </div>

    <template #footer>
      <Button variant="outline" size="md" @click="isProfileModalOpen = false">
        بستن پنجره
      </Button>
    </template>
  </Modal>

  <Modal
    :open="isPasswordModalOpen"
    title="تغییر رمز عبور"
    subtitle="رمز فعلی را تأیید کنید و رمز جدید حساب مدیریت را ثبت نمایید"
    size="sm"
    @close="isPasswordModalOpen = false"
  >
    <ChangePasswordForm
      v-if="isPasswordModalOpen"
      :submit="authApi.changePassword"
      @success="isPasswordModalOpen = false"
    />
  </Modal>

  <!-- Logout Confirmation Dialog -->
  <ConfirmDialog
    :open="isLogoutModalOpen"
    title="خروج از حساب کاربری"
    description="آیا می‌خواهید از سامانه نصر پلاس خارج شوید؟ برای دسترسی مجدد نیاز به ورود با نام کاربری و رمز عبور خواهید داشت."
    confirm-text="خروج از حساب"
    variant="danger"
    @confirm="handleLogout"
    @cancel="isLogoutModalOpen = false"
  />
</template>
