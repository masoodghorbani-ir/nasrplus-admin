<script setup lang="ts">
import { watch, onMounted, onUnmounted, computed } from 'vue';
import { X } from 'lucide-vue-next';
import { lockBodyScroll, unlockBodyScroll } from '@/utils/scrollLock';

interface Props {
  open: boolean;
  title?: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl' | 'full';
  closable?: boolean;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  zIndex?: string;
}

const props = withDefaults(defineProps<Props>(), {
  open: false,
  size: 'lg',
  closable: true,
  closeOnBackdrop: false,
  closeOnEscape: false,
  zIndex: 'z-[60]',
});

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'close'): void;
}>();

function close() {
  if (props.closable) {
    emit('update:open', false);
    emit('close');
  }
}

function handleBackdropClick() {
  if (props.closeOnBackdrop && props.closable) {
    close();
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open && props.closable && props.closeOnEscape) {
    close();
  }
}

watch(
  () => props.open,
  (val, oldVal) => {
    if (val && !oldVal) {
      lockBodyScroll();
    } else if (!val && oldVal) {
      unlockBodyScroll();
    }
  }
);

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
  if (props.open) {
    lockBodyScroll();
  }
});

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  if (props.open) {
    unlockBodyScroll();
  }
});

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'sm':
      return 'max-w-md';
    case 'md':
      return 'max-w-lg';
    case 'lg':
      return 'max-w-2xl';
    case 'xl':
      return 'max-w-4xl';
    case '2xl':
      return 'max-w-5xl';
    case '3xl':
      return 'max-w-6xl';
    case 'full':
      return 'max-w-full sm:max-w-[95vw] min-h-[92dvh] sm:min-h-[85dvh]';
    default:
      return 'max-w-2xl';
  }
});
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        :class="['fixed inset-0 flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-y-auto', zIndex]"
        dir="rtl"
      >
        <!-- Opaque-tinted M3 Scrim -->
        <div
          class="fixed inset-0 m3-scrim transition-opacity"
          @click="handleBackdropClick"
        />

        <!-- M3 Dialog Panel -->
        <div
          :class="[
            'relative w-full my-0 sm:my-8 bg-surface-container-lowest dark:bg-surface-container-high rounded-t-[24px] sm:rounded-[24px] m3-elevation-3 border border-b-0 sm:border-b border-outline-variant flex flex-col max-h-[92dvh] sm:max-h-[90dvh] overflow-hidden transform transition-all',
            sizeClasses,
          ]"
          @click.stop
        >
          <!-- Header -->
          <div
            v-if="title || $slots.header"
            class="flex items-center justify-between gap-2 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-outline-variant shrink-0"
          >
            <slot name="header">
              <div class="min-w-0">
                <h3 class="text-sm sm:text-base font-semibold text-on-surface truncate">
                  {{ title }}
                </h3>
                <p v-if="subtitle" class="mt-0.5 text-xs text-on-surface-variant line-clamp-2">
                  {{ subtitle }}
                </p>
              </div>
            </slot>

            <button
              v-if="closable"
              type="button"
              class="h-11 w-11 sm:h-9 sm:w-9 shrink-0 inline-flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-highest rounded-full m3-transition cursor-pointer"
              aria-label="بستن"
              @click="close"
            >
              <X class="w-5 h-5" />
            </button>
          </div>

          <!-- Body -->
          <div class="px-4 sm:px-6 py-4 sm:py-5 overflow-y-auto overscroll-contain flex-1 text-on-surface text-sm min-w-0">
            <slot />
          </div>

          <!-- Footer -->
          <div
            v-if="$slots.footer"
            class="flex flex-wrap items-center justify-end gap-2 sm:gap-2.5 px-4 sm:px-6 pt-3.5 pb-[calc(0.875rem+env(safe-area-inset-bottom))] sm:py-4 bg-surface-container-low dark:bg-surface-container border-t border-outline-variant shrink-0"
          >
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
