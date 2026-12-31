<script setup lang="ts">
import { computed, type Component } from 'vue';
import { ArrowLeft } from 'lucide-vue-next';
import { toPersianDigits } from '@/utils/formatters';

export type CategoryColor =
  | 'emerald'
  | 'cyan'
  | 'amber'
  | 'purple'
  | 'blue'
  | 'indigo'
  | 'rose'
  | 'orange'
  | 'teal';

interface Props {
  title: string;
  description: string;
  icon: Component;
  count?: number | string;
  countLabel?: string;
  color?: CategoryColor;
  badge?: string;
  clickable?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  count: undefined,
  countLabel: 'رکورد تعریف شده',
  color: 'emerald',
  badge: undefined,
  clickable: true,
});

defineEmits<{
  (e: 'click'): void;
}>();

const colorStyles = computed(() => {
  switch (props.color) {
    case 'cyan':
    case 'teal':
      return {
        iconBg: 'bg-tertiary-container text-on-tertiary-container',
      };
    case 'amber':
    case 'orange':
      return {
        iconBg: 'bg-warning-container text-on-warning-container',
      };
    case 'purple':
    case 'indigo':
    case 'blue':
      return {
        iconBg: 'bg-info-container text-on-info-container',
      };
    case 'rose':
      return {
        iconBg: 'bg-error-container text-on-error-container',
      };
    case 'emerald':
    default:
      return {
        iconBg: 'bg-primary-container text-on-primary-container',
      };
  }
});
</script>

<template>
  <div
    :class="[
      'group relative m3-card p-5 m3-transition select-none flex flex-col justify-between text-right',
      clickable
        ? 'cursor-pointer hover:border-outline hover:bg-surface-container-low dark:hover:bg-surface-container-high'
        : '',
    ]"
    @click="clickable && $emit('click')"
  >
    <div>
      <!-- Top Row: Icon (right in RTL) and Arrow (left in RTL) -->
      <div class="flex items-start justify-between gap-3">
        <div
          :class="[
            'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
            colorStyles.iconBg,
          ]"
        >
          <component :is="icon" class="w-5 h-5" />
        </div>

        <div
          v-if="clickable"
          class="w-8 h-8 rounded-full flex items-center justify-center text-on-surface-variant group-hover:text-primary group-hover:bg-surface-container-high m3-transition group-hover:-translate-x-0.5 shrink-0"
        >
          <ArrowLeft class="w-4 h-4" />
        </div>
      </div>

      <!-- Title & Description -->
      <div class="mt-4">
        <div class="flex items-center gap-2">
          <h3 class="text-sm sm:text-base font-semibold text-on-surface group-hover:text-primary m3-transition">
            {{ title }}
          </h3>
          <span
            v-if="badge"
            class="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-primary-container text-on-primary-container"
          >
            {{ badge }}
          </span>
        </div>

        <p class="text-xs text-on-surface-variant mt-1.5 leading-relaxed line-clamp-2">
          {{ description }}
        </p>
      </div>
    </div>

    <!-- Bottom Row: Count & Action -->
    <div class="mt-5 pt-3 border-t border-outline-variant/60 flex items-center justify-between text-xs">
      <div v-if="count !== undefined" class="text-on-surface-variant text-xs tabular-nums">
        <span class="font-semibold text-on-surface">
          {{ toPersianDigits(count) }}
        </span>
        <span class="mr-1 text-[11px] text-on-surface-variant">{{ countLabel }}</span>
      </div>
      <div v-else />

      <div
        v-if="clickable"
        class="inline-flex items-center gap-1 text-xs font-semibold text-primary opacity-85 group-hover:opacity-100 m3-transition"
      >
        <span>مدیریت</span>
        <ArrowLeft class="w-3.5 h-3.5 group-hover:-translate-x-0.5 m3-transition" />
      </div>
    </div>
  </div>
</template>
