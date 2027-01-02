<script setup lang="ts">
import { computed } from 'vue';
import { Loader2 } from 'lucide-vue-next';

interface Props {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm' | 'icon-xs';
  loading?: boolean;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  block?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary',
  size: 'md',
  loading: false,
  disabled: false,
  type: 'button',
  block: false,
});

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'primary':
      return 'bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-active';
    case 'secondary':
      return 'bg-secondary-container text-on-secondary-container hover:brightness-95 dark:hover:brightness-110';
    case 'outline':
      return 'border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high hover:border-outline';
    case 'ghost':
      return 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-high';
    case 'danger':
      return 'bg-error text-on-error hover:opacity-92 active:opacity-85';
    default:
      return '';
  }
});

const sizeClasses = computed(() => {
  switch (props.size) {
    case 'xs':
      return 'min-h-9 sm:min-h-0 h-8 px-2.5 text-xs gap-1.5 rounded-lg';
    case 'sm':
      return 'min-h-10 sm:min-h-0 h-9 px-3.5 text-xs gap-1.5 rounded-xl';
    case 'md':
      return 'h-11 sm:h-10 px-4 text-sm gap-2 rounded-xl';
    case 'lg':
      return 'h-11 px-5 text-sm gap-2 rounded-xl';
    case 'icon':
      return 'h-11 w-11 sm:h-10 sm:w-10 p-0 rounded-full justify-center shrink-0';
    case 'icon-sm':
      return 'h-10 w-10 sm:h-8 sm:w-8 p-0 rounded-full justify-center shrink-0';
    case 'icon-xs':
      return 'h-9 w-9 sm:h-7 sm:w-7 p-0 rounded-lg justify-center shrink-0';
    default:
      return '';
  }
});
</script>

<template>
  <button
    :type="type"
    :disabled="disabled || loading"
    :class="[
      'inline-flex items-center justify-center font-medium m3-transition active:scale-[0.98] cursor-pointer select-none',
      'disabled:opacity-45 disabled:cursor-not-allowed disabled:pointer-events-none',
      variantClasses,
      sizeClasses,
      block ? 'w-full' : '',
    ]"
  >
    <Loader2 v-if="loading" class="w-4 h-4 animate-spin shrink-0" />
    <slot />
  </button>
</template>
