<script setup lang="ts">
interface Props {
  rows?: number;
  height?: string;
  width?: string;
  rounded?: string;
}

withDefaults(defineProps<Props>(), {
  rows: 1,
  height: 'h-4',
  width: 'w-full',
  rounded: 'rounded-lg',
});
</script>

<template>
  <div class="space-y-2" aria-busy="true">
    <div
      v-for="i in rows"
      :key="i"
      :class="[
        'bg-surface-container-highest animate-pulse',
        height,
        width,
        rounded,
      ]"
    />
  </div>
</template>
