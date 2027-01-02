<script setup lang="ts">
import { useNotificationStore } from '@/stores';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  X,
} from 'lucide-vue-next';

const notificationStore = useNotificationStore();

function getIcon(type: string) {
  switch (type) {
    case 'success':
      return CheckCircle2;
    case 'error':
      return AlertCircle;
    case 'warning':
      return AlertTriangle;
    case 'info':
    default:
      return Info;
  }
}

function getStyles(type: string) {
  switch (type) {
    case 'success':
      return {
        border: 'border-success/25',
        bg: 'bg-success-container text-on-success-container',
        icon: 'text-success',
      };
    case 'error':
      return {
        border: 'border-error/25',
        bg: 'bg-error-container text-on-error-container',
        icon: 'text-error',
      };
    case 'warning':
      return {
        border: 'border-warning/25',
        bg: 'bg-warning-container text-on-warning-container',
        icon: 'text-warning',
      };
    case 'info':
    default:
      return {
        border: 'border-info/25',
        bg: 'bg-info-container text-on-info-container',
        icon: 'text-info',
      };
  }
}
</script>

<template>
  <Teleport to="body">
    <div
      class="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:end-4 z-[100] flex flex-col gap-2 sm:max-w-sm sm:w-full pb-[env(safe-area-inset-bottom)] pointer-events-none"
      dir="rtl"
    >
      <TransitionGroup
        enter-active-class="transition duration-200 ease-out transform"
        enter-from-class="opacity-0 translate-y-2 scale-95"
        enter-to-class="opacity-100 translate-y-0 scale-100"
        leave-active-class="transition duration-150 ease-in transform"
        leave-from-class="opacity-100 scale-100"
        leave-to-class="opacity-0 scale-95"
      >
        <div
          v-for="toast in notificationStore.notifications"
          :key="toast.id"
          :class="[
            'pointer-events-auto flex items-start gap-3 p-4 rounded-2xl m3-elevation-2 border m3-transition',
            getStyles(toast.type).bg,
            getStyles(toast.type).border,
          ]"
        >
          <component
            :is="getIcon(toast.type)"
            :class="['w-5 h-5 shrink-0 mt-0.5', getStyles(toast.type).icon]"
          />

          <div class="flex-1 text-right text-xs">
            <h4 v-if="toast.title" class="font-semibold text-sm mb-0.5">
              {{ toast.title }}
            </h4>
            <p class="leading-relaxed opacity-90">
              {{ toast.message }}
            </p>
          </div>

          <button
            type="button"
            class="p-1 rounded-full opacity-70 hover:opacity-100 m3-transition cursor-pointer"
            aria-label="بستن پیام"
            @click="notificationStore.remove(toast.id)"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>
