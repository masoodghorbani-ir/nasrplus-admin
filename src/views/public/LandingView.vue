<script setup lang="ts">
import { ref } from 'vue';
import { Search, ShieldCheck } from 'lucide-vue-next';
import LandingNavbar from './LandingNavbar.vue';
import LandingFooter from './LandingFooter.vue';
import RegistrationWizard from './RegistrationWizard.vue';
import TrackingModal from './TrackingModal.vue';

const isTrackingModalOpen = ref(false);
const activeTrackingCode = ref('');

function openTrackingModal(code?: string) {
  if (code) activeTrackingCode.value = code;
  isTrackingModalOpen.value = true;
}

function handleRegistrationCompleted(code: string) {
  activeTrackingCode.value = code;
}
</script>

<template>
  <div class="min-h-dvh flex flex-col justify-between bg-surface font-sans text-on-surface antialiased selection:bg-primary selection:text-on-primary relative overflow-x-clip" dir="rtl">
    <!-- Navbar -->
    <LandingNavbar
      @open-tracking="openTrackingModal"
    />

    <!-- Main Container -->
    <main class="flex-1 py-6 sm:py-10 px-3.5 sm:px-6 relative z-10 flex flex-col items-center">
      <div class="w-full max-w-3xl space-y-5 sm:space-y-8">
        <!-- Compact Page Header -->
        <div class="text-center space-y-2">
          <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-surface-container border border-outline-variant">
            <ShieldCheck class="w-3.5 h-3.5 text-primary shrink-0" />
            <span class="text-xs font-medium text-on-surface-variant">
              سازمان نظام صنفی رایانه‌ای اردبیل
            </span>
          </div>

          <h1 class="text-xl sm:text-3xl font-bold text-on-surface">
            ثبت‌نام آنلاین متقاضیان عضویت
          </h1>

          <p class="text-xs sm:text-sm text-on-surface-variant max-w-lg mx-auto leading-relaxed px-1">
            جهت استفاده از خدمات نصر پلاس (اشخاص حقیقی و حقوقی)، مشخصات خود را در فرم زیر وارد نمایید.
          </p>
        </div>

        <!-- Registration Wizard Card -->
        <RegistrationWizard
          @completed="handleRegistrationCompleted"
        />

        <!-- Secondary Tracking Box -->
        <div class="p-4 rounded-2xl m3-card-tonal flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-right">
          <div>
            <h4 class="text-xs font-semibold text-on-surface">
              قبلاً ثبت‌نام کرده‌اید و قصد پیگیری پرونده را دارید؟
            </h4>
            <p class="text-xs text-on-surface-variant mt-0.5">
              با وارد کردن کد رهگیری یا کد ملی، وضعیت بررسی پرونده خود را استعلام نمایید.
            </p>
          </div>

          <button
            type="button"
            class="w-full sm:w-auto h-9 px-4 rounded-xl bg-secondary-container text-on-secondary-container hover:brightness-95 dark:hover:brightness-110 text-xs font-medium flex items-center justify-center gap-1.5 m3-transition cursor-pointer shrink-0"
            @click="openTrackingModal()"
          >
            <Search class="w-3.5 h-3.5" />
            <span>پیگیری وضعیت پرونده</span>
          </button>
        </div>
      </div>
    </main>

    <!-- Clean Minimal Footer -->
    <LandingFooter />

    <!-- Tracking Modal -->
    <TrackingModal
      v-model:open="isTrackingModalOpen"
      :initial-code="activeTrackingCode"
    />
  </div>
</template>
