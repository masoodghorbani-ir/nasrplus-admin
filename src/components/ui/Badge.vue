<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  variant?: 'default' | 'brand' | 'emerald' | 'amber' | 'rose' | 'blue' | 'purple';
  size?: 'sm' | 'md';
  dot?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'default',
  size: 'sm',
  dot: false,
});

const variantClasses = computed(() => {
  switch (props.variant) {
    case 'brand':
      return 'bg-primary-container text-on-primary-container border-primary/15';
    case 'emerald':
      return 'bg-success-container text-on-success-container border-success/15';
    case 'amber':
      return 'bg-warning-container text-on-warning-container border-warning/15';
    case 'rose':
      return 'bg-error-container text-on-error-container border-error/15';
    case 'blue':
      return 'bg-info-container text-on-info-container border-info/15';
    case 'purple':
      return 'bg-tertiary-container text-on-tertiary-container border-tertiary/15';
    default:
      return 'bg-surface-container-high text-on-surface-variant border-outline-variant/70';
  }
});

const dotColorClass = computed(() => {
  switch (props.variant) {
    case 'brand':
      return 'bg-primary';
    case 'emerald':
      return 'bg-success';
    case 'amber':
      return 'bg-warning';
    case 'rose':
      return 'bg-error';
    case 'blue':
      return 'bg-info';
    case 'purple':
      return 'bg-tertiary';
    default:
      return 'bg-outline';
  }
});
</script>

<template>
  <span
    :class="[
      'inline-flex items-center gap-1.5 font-medium border rounded-lg select-none whitespace-nowrap',
      size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs',
      variantClasses,
    ]"
  >
    <span v-if="dot" :class="['w-1.5 h-1.5 rounded-full shrink-0', dotColorClass]" />
    <slot />
  </span>
</template>
