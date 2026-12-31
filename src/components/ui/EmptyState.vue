<script setup lang="ts">
import type { Component } from 'vue';
import { Inbox } from 'lucide-vue-next';

interface Props {
  title?: string;
  description?: string;
  icon?: Component;
}

withDefaults(defineProps<Props>(), {
  title: 'هیچ داده‌ای یافت نشد',
  description: 'موردی برای نمایش در این بخش وجود ندارد.',
});
</script>

<template>
  <div
    class="flex flex-col items-center justify-center p-8 sm:p-12 text-center"
    dir="rtl"
  >
    <div class="h-14 w-14 flex items-center justify-center bg-surface-container-high text-on-surface-variant rounded-2xl mb-4">
      <component :is="icon || Inbox" class="w-7 h-7" />
    </div>

    <h4 class="text-sm font-semibold text-on-surface">
      {{ title }}
    </h4>

    <p class="mt-1.5 text-xs text-on-surface-variant max-w-sm leading-relaxed">
      {{ description }}
    </p>

    <div v-if="$slots.action || $slots.actions" class="mt-5">
      <slot name="action" />
      <slot name="actions" />
    </div>
  </div>
</template>
