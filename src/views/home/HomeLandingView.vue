<script setup lang="ts">
import { useRouter } from 'vue-router';
import { useThemeStore } from '@/stores';
import { AppLogo } from '@/components/ui';
import {
  ShieldCheck,
  UserCheck,
  Sun,
  Moon,
  ArrowLeft,
  Building2,
  Search,
} from 'lucide-vue-next';

const router = useRouter();
const themeStore = useThemeStore();

function goToAdmin() {
  router.push('/admin');
}

function goToProfile() {
  router.push('/profile');
}

function goToInquiry() {
  router.push('/inquiry');
}
</script>

<template>
  <div
    class="min-h-screen flex flex-col justify-between bg-surface font-sans text-on-surface relative overflow-x-hidden m3-transition selection:bg-primary selection:text-on-primary"
    dir="rtl"
  >
    <!-- Top Navigation Header (Opaque M3 Surface) -->
    <header
      class="w-full bg-surface-container-lowest dark:bg-surface-container border-b border-outline-variant sticky top-0 z-30 m3-transition"
    >
      <div class="max-w-6xl mx-auto px-4 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-4">
        <AppLogo size="md" />

        <div class="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            class="h-10 w-10 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-high m3-transition cursor-pointer"
            :title="themeStore.isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'"
            :aria-label="themeStore.isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'"
            @click="themeStore.toggleTheme"
          >
            <Sun v-if="themeStore.isDark" class="w-5 h-5 text-warning" />
            <Moon v-else class="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>

    <!-- Main Hero & Selection Area -->
    <main class="flex-1 flex flex-col justify-center max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 sm:py-18 z-10">
      <!-- Welcome Intro -->
      <div class="text-center max-w-2xl mx-auto mb-10 sm:mb-12">
        <div
          class="inline-flex items-center gap-2 px-3 py-1 rounded-lg text-xs font-medium bg-surface-container text-on-surface-variant border border-outline-variant mb-4"
        >
          <Building2 class="w-3.5 h-3.5 text-primary" />
          <span>پورتال خدمات الکترونیک نظام صنفی رایانه‌ای</span>
        </div>

        <h1 class="text-2xl sm:text-4xl font-bold text-on-surface leading-snug sm:leading-tight">
          سامانه هوشمند <span class="text-primary">نصر پلاس</span>
        </h1>

        <p class="mt-3 text-sm sm:text-base text-on-surface-variant leading-relaxed">
          لطفاً برای ورود به بخش مورد نظر، یکی از درگاه‌های زیر را انتخاب فرمایید:
        </p>
      </div>

      <!-- Action Cards: Admin vs Member Profile -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 max-w-4xl mx-auto w-full">
        <!-- 1. Admin System Portal -->
        <div
          class="group m3-card rounded-3xl p-6 sm:p-7 hover:border-primary/60 hover:bg-surface-container-low dark:hover:bg-surface-container-high m3-transition flex flex-col justify-between cursor-pointer"
          @click="goToAdmin"
        >
          <div>
            <div class="flex items-center justify-between gap-3 mb-5">
              <div
                class="w-12 h-12 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0"
              >
                <ShieldCheck class="w-6 h-6" />
              </div>

              <span
                class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-surface-container text-on-surface-variant border border-outline-variant/70"
              >
                ویژه مدیران و دبیرخانه
              </span>
            </div>

            <h2 class="text-lg sm:text-xl font-bold text-on-surface group-hover:text-primary m3-transition">
              ورود به سیستم مدیریت
            </h2>

            <p class="mt-2 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              دسترسی به داشبورد جامع، مدیریت و بایگانی اعضای حقیقی و حقوقی، پایش پروانه‌ها، تعاریف پایه صنف و کنترل دسترسی مدیران.
            </p>
          </div>

          <div class="mt-7 pt-4 border-t border-outline-variant/60">
            <button
              type="button"
              class="w-full flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-medium text-sm m3-transition active:scale-[0.98] cursor-pointer"
              @click.stop="goToAdmin"
            >
              <span>ورود به سیستم مدیریت</span>
              <ArrowLeft class="w-4 h-4 m3-transition group-hover:-translate-x-0.5" />
            </button>
          </div>
        </div>

        <!-- 2. Members Profile Portal -->
        <div
          class="group m3-card rounded-3xl p-6 sm:p-7 hover:border-primary/60 hover:bg-surface-container-low dark:hover:bg-surface-container-high m3-transition flex flex-col justify-between cursor-pointer"
          @click="goToProfile"
        >
          <div>
            <div class="flex items-center justify-between gap-3 mb-5">
              <div
                class="w-12 h-12 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0"
              >
                <UserCheck class="w-6 h-6" />
              </div>

              <span
                class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-surface-container text-on-surface-variant border border-outline-variant/70"
              >
                ویژه اعضای صنف
              </span>
            </div>

            <h2 class="text-lg sm:text-xl font-bold text-on-surface group-hover:text-primary m3-transition">
              ورود به پروفایل اعضا
            </h2>

            <p class="mt-2 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              مشاهده وضعیت عضویت، اعتبار پروانه فعالیت، استعلام صلاحیت‌ها، دریافت گواهی الکترونیک و رهگیری پرونده‌های ثبتی.
            </p>
          </div>

          <div class="mt-7 pt-4 border-t border-outline-variant/60">
            <button
              type="button"
              class="w-full flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-secondary-container text-on-secondary-container hover:brightness-95 dark:hover:brightness-110 font-medium text-sm m3-transition active:scale-[0.98] cursor-pointer"
              @click.stop="goToProfile"
            >
              <span>ورود به پروفایل اعضا</span>
              <ArrowLeft class="w-4 h-4 m3-transition group-hover:-translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>

      <!-- 3. Independent Member Inquiry Quick Action -->
      <div class="mt-6 max-w-4xl mx-auto w-full">
        <div
          class="group m3-card-tonal rounded-2xl p-5 sm:p-6 hover:border-outline m3-transition flex flex-col sm:flex-row items-center justify-between gap-4 cursor-pointer"
          @click="goToInquiry"
        >
          <div class="flex items-center gap-4 text-center sm:text-right">
            <div
              class="w-11 h-11 rounded-xl bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0"
            >
              <Search class="w-5 h-5" />
            </div>
            <div>
              <div class="flex items-center justify-center sm:justify-start gap-2">
                <h3 class="font-semibold text-sm sm:text-base text-on-surface group-hover:text-primary m3-transition">
                  استعلام اصالت و مجوز اعضای صنف
                </h3>
                <span class="inline-flex px-2 py-0.5 rounded-md text-[10px] font-medium bg-surface-container-high text-on-surface-variant">
                  عمومی
                </span>
              </div>
              <p class="text-xs text-on-surface-variant mt-1 leading-relaxed">
                استعلام برخط اعتبار پروانه، رسته تخصصی، رتبه و وضعیت عضویت با شناسه عضویت و کد ملی
              </p>
            </div>
          </div>

          <button
            type="button"
            class="h-10 px-4 rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:border-primary hover:text-primary text-xs sm:text-sm font-medium flex items-center gap-2 m3-transition shrink-0 cursor-pointer"
            @click.stop="goToInquiry"
          >
            <span>ورود به سامانه استعلام</span>
            <ArrowLeft class="w-4 h-4 m3-transition group-hover:-translate-x-0.5" />
          </button>
        </div>
      </div>
    </main>

    <!-- Footer (Opaque M3 Surface) -->
    <footer
      class="w-full border-t border-outline-variant bg-surface-container-low py-4 px-4 sm:px-6 z-10"
    >
      <div
        class="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-on-surface-variant text-center sm:text-right"
      >
        <div class="flex items-center gap-2">
          <span class="font-semibold text-on-surface">سامانه نصر پلاس</span>
          <span class="text-outline-variant">&bull;</span>
          <span>سازمان نظام صنفی رایانه‌ای اردبیل</span>
        </div>
        <div class="font-medium text-on-surface-variant">
          کاری از متخصصان کمیسیون نرم‌افزار استان اردبیل
        </div>
      </div>
    </footer>
  </div>
</template>
