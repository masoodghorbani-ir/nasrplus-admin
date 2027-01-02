<script setup lang="ts">
import { watch, onMounted, onUnmounted } from 'vue';
import { X } from 'lucide-vue-next';
import { lockBodyScroll, unlockBodyScroll } from '@/utils/scrollLock';

interface Props {
  open: boolean;
  title?: string;
  subtitle?: string;
  width?: string;
}

const props = withDefaults(defineProps<Props>(), {
  open: false,
  width: 'max-w-2xl',
});

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'close'): void;
}>();

function close() {
  emit('update:open', false);
  emit('close');
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && props.open) {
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
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 overflow-hidden"
      dir="rtl"
    >
      <!-- Opaque-tinted M3 Scrim -->
      <Transition
        enter-active-class="transition-opacity duration-200 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition-opacity duration-150 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div
          class="fixed inset-0 m3-scrim"
          @click="close"
        />
      </Transition>

      <div class="fixed inset-y-0 start-0 max-w-full flex pe-0 sm:pe-10 pointer-events-none">
        <!-- Sliding Side Sheet -->
        <Transition
          enter-active-class="transform transition ease-out duration-250"
          enter-from-class="translate-x-full"
          enter-to-class="translate-x-0"
          leave-active-class="transform transition ease-in duration-200"
          leave-from-class="translate-x-0"
          leave-to-class="translate-x-full"
        >
          <div
            :class="[
              'w-screen h-dvh bg-surface-container-lowest dark:bg-surface-container-low m3-elevation-3 border-e border-outline-variant pointer-events-auto flex flex-col',
              width,
            ]"
          >
            <!-- Header -->
            <div class="flex items-center justify-between gap-2 px-4 sm:px-6 pt-[calc(0.875rem+env(safe-area-inset-top))] pb-3.5 sm:py-4 border-b border-outline-variant shrink-0">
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
                type="button"
                class="h-11 w-11 sm:h-9 sm:w-9 shrink-0 inline-flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-high rounded-full m3-transition cursor-pointer"
                aria-label="بستن"
                @click="close"
              >
                <X class="w-5 h-5" />
              </button>
            </div>

            <!-- Body -->
            <div class="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 min-w-0">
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
        </Transition>
      </div>
    </div>
  </Teleport>
</template>
