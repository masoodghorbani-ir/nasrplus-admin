<script setup lang="ts">
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore, useNotificationStore } from '@/stores';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-vue-next';
import { Button, Input } from '@/components/ui';

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const notificationStore = useNotificationStore();

const username = ref('');
const password = ref('');
const showPassword = ref(false);
const rememberMe = ref(true);

const usernameError = ref('');
const passwordError = ref('');

async function handleLogin() {
  usernameError.value = '';
  passwordError.value = '';

  let valid = true;
  if (!username.value.trim()) {
    usernameError.value = 'لطفاً نام کاربری یا ایمیل را وارد کنید';
    valid = false;
  }
  if (!password.value) {
    passwordError.value = 'لطفاً کلمه عبور را وارد کنید';
    valid = false;
  }

  if (!valid) return;

  const success = await authStore.login({
    username: username.value.trim(),
    password: password.value,
  });

  if (success) {
    notificationStore.success(
      `خوش آمدید، ${authStore.user?.fullName || 'مدیر گرامی'}`,
      'ورود موفقیت‌آمیز'
    );
    let redirect = (route.query.redirect as string) || '/admin/dashboard';
    if (redirect === '/dashboard') {
      redirect = '/admin/dashboard';
    }
    router.push(redirect);
  } else {
    notificationStore.error(authStore.error || 'اطلاعات ورود نامعتبر است');
  }
}
</script>

<template>
  <div class="w-full max-w-md mx-auto" dir="rtl">
    <!-- Card Container -->
    <div class="m3-card-elevated rounded-3xl p-6 sm:p-8">
      <!-- Header with public logos -->
      <div class="text-center mb-7">
        <div class="w-18 h-18 mx-auto rounded-2xl bg-surface-container-low p-2.5 border border-outline-variant mb-4 flex items-center justify-center">
          <img
            src="/logo.png"
            alt="لوگوی نظام صنفی رایانه‌ای"
            class="w-full h-full object-contain"
          />
        </div>

        <h1 class="text-lg sm:text-xl font-bold text-on-surface">
          ورود به پنل مدیریت نصر پلاس
        </h1>
        <p class="mt-1 text-xs text-on-surface-variant">
          سامانه اختصاصی مدیران و کارشناسان دبیرخانه
        </p>
      </div>

      <!-- Login Form -->
      <form class="space-y-4" @submit.prevent="handleLogin">
        <!-- Username / Email -->
        <Input
          v-model="username"
          label="نام کاربری یا ایمیل مدیر"
          placeholder="نام کاربری یا ایمیل خود را وارد نمایید"
          :error="usernameError"
          required
        >
          <template #prefix>
            <Mail class="w-4 h-4" />
          </template>
        </Input>

        <!-- Password -->
        <Input
          v-model="password"
          label="رمز عبور"
          :type="showPassword ? 'text' : 'password'"
          placeholder="رمز عبور خود را وارد نمایید"
          :error="passwordError"
          required
        >
          <template #prefix>
            <Lock class="w-4 h-4" />
          </template>
          <template #suffix>
            <button
              type="button"
              class="text-on-surface-variant hover:text-on-surface cursor-pointer"
              tabindex="-1"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" class="w-4 h-4" />
              <Eye v-else class="w-4 h-4" />
            </button>
          </template>
        </Input>

        <!-- Options: Remember me -->
        <div class="flex items-center text-xs pt-1">
          <label class="flex items-center gap-2 cursor-pointer select-none text-on-surface">
            <input
              v-model="rememberMe"
              type="checkbox"
              class="rounded border-outline text-primary focus:ring-primary w-4 h-4 cursor-pointer"
            />
            مرا به خاطر بسپار
          </label>
        </div>

        <!-- Submit Button -->
        <div class="pt-2">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            block
            :loading="authStore.isLoading"
          >
            ورود به پنل مدیریت
          </Button>
        </div>
      </form>

      <!-- Link to Home -->
      <div class="mt-6 pt-5 border-t border-outline-variant/60 text-center">
        <router-link
          to="/"
          class="text-xs font-medium text-on-surface-variant hover:text-primary m3-transition inline-flex items-center gap-1"
        >
          <span>بازگشت به صفحه اصلی درگاه</span>
          <span dir="ltr">&larr;</span>
        </router-link>
      </div>
    </div>
  </div>
</template>
