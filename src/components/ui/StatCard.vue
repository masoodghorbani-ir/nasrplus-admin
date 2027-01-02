<script setup lang="ts">
import type { Component } from 'vue';
import { TrendingUp, TrendingDown } from 'lucide-vue-next';
import { toPersianDigits } from '@/utils/formatters';

interface Props {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: {
    value: string | number;
    isPositive: boolean;
  };
  icon?: Component;
  iconBg?: string;
  iconColor?: string;
  loading?: boolean;
}

withDefaults(defineProps<Props>(), {
  iconBg: 'bg-primary-container',
  iconColor: 'text-on-primary-container',
  loading: false,
});
</script>

<template>
  <div
    class="relative p-4 sm:p-5 m3-card flex flex-col justify-between m3-transition hover:border-outline min-w-0"
    dir="rtl"
  >
    <div class="flex items-start justify-between gap-3">
      <div class="text-right min-w-0">
        <span class="text-xs font-medium text-on-surface-variant">
          {{ title }}
        </span>

        <div class="mt-2 flex items-baseline gap-2">
          <div v-if="loading" class="h-8 w-24 bg-surface-container-highest animate-pulse rounded-lg" />
          <h3 v-else class="text-2xl font-bold text-on-surface tabular-nums leading-tight">
            {{ toPersianDigits(value) }}
          </h3>
        </div>
      </div>

      <div
        v-if="icon"
        :class="['h-11 w-11 rounded-xl flex items-center justify-center shrink-0', iconBg, iconColor]"
      >
        <component :is="icon" class="w-5 h-5" />
      </div>
    </div>

    <!-- Trend / Subtitle footer -->
    <div
      v-if="trend || subtitle"
      class="mt-4 pt-3 border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-2 text-xs"
    >
      <div v-if="trend" class="flex items-center gap-1 font-medium tabular-nums">
        <span
          :class="[
            'inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md font-semibold text-[11px]',
            trend.isPositive
              ? 'bg-success-container text-on-success-container'
              : 'bg-error-container text-on-error-container',
          ]"
        >
          <component
            :is="trend.isPositive ? TrendingUp : TrendingDown"
            class="w-3 h-3"
          />
          {{ toPersianDigits(trend.value) }}%
        </span>
        <span class="text-on-surface-variant mr-1">نسبت به ماه قبل</span>
      </div>

      <span v-if="subtitle" class="text-on-surface-variant mr-auto">
        {{ subtitle }}
      </span>
    </div>
  </div>
</template>
