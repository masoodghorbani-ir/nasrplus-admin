<script setup lang="ts">
import { computed } from 'vue';
import { ChevronRight, ChevronLeft } from 'lucide-vue-next';
import { toPersianDigits } from '@/utils/formatters';

interface Props {
  page: number;
  limit: number;
  total: number;
  totalPages?: number;
}

const props = withDefaults(defineProps<Props>(), {
  totalPages: 1,
});

const emit = defineEmits<{
  (e: 'update:page', page: number): void;
  (e: 'update:limit', limit: number): void;
  (e: 'change', page: number): void;
}>();

const calculatedTotalPages = computed(() => {
  if (props.totalPages && props.totalPages > 0) return props.totalPages;
  return Math.max(1, Math.ceil(props.total / props.limit));
});

const fromRecord = computed(() => {
  if (props.total === 0) return 0;
  return (props.page - 1) * props.limit + 1;
});

const toRecord = computed(() => {
  return Math.min(props.page * props.limit, props.total);
});

function goToPage(p: number) {
  if (p < 1 || p > calculatedTotalPages.value || p === props.page) return;
  emit('update:page', p);
  emit('change', p);
}

function handleLimitChange(e: Event) {
  const target = e.target as HTMLSelectElement;
  const newLimit = parseInt(target.value, 10);
  emit('update:limit', newLimit);
  emit('update:page', 1);
  emit('change', 1);
}

const displayedPages = computed(() => {
  const total = calculatedTotalPages.value;
  const current = props.page;
  const delta = 2;
  const range: (number | string)[] = [];

  for (let i = Math.max(2, current - delta); i <= Math.min(total - 1, current + delta); i++) {
    range.push(i);
  }

  if (current - delta > 2) {
    range.unshift('...');
  }
  range.unshift(1);

  if (current + delta < total - 1) {
    range.push('...');
  }
  if (total > 1) {
    range.push(total);
  }

  return range;
});
</script>

<template>
  <div
    class="flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 px-3 sm:px-4 py-3 bg-surface-container-low dark:bg-surface-container border-t border-outline-variant text-xs text-on-surface-variant"
    dir="rtl"
  >
    <!-- Record count info & limit selector -->
    <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 sm:gap-3 tabular-nums">
      <span>
        نمایش
        <strong class="font-semibold text-on-surface">
          {{ toPersianDigits(fromRecord) }}
        </strong>
        تا
        <strong class="font-semibold text-on-surface">
          {{ toPersianDigits(toRecord) }}
        </strong>
        از مجموع
        <strong class="font-semibold text-on-surface">
          {{ toPersianDigits(total) }}
        </strong>
        مورد
      </span>

      <div class="flex items-center gap-1.5 mr-1">
        <label for="limit-select" class="text-xs text-on-surface-variant">تعداد در صفحه:</label>
        <select
          id="limit-select"
          :value="limit"
          class="h-8 px-2.5 bg-surface-container-lowest dark:bg-surface-container-high border border-outline-variant rounded-lg text-on-surface text-xs focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 tabular-nums"
          @change="handleLimitChange"
        >
          <option :value="10">{{ toPersianDigits(10) }}</option>
          <option :value="20">{{ toPersianDigits(20) }}</option>
          <option :value="50">{{ toPersianDigits(50) }}</option>
          <option :value="100">{{ toPersianDigits(100) }}</option>
        </select>
      </div>
    </div>

    <!-- Page navigation buttons -->
    <div class="flex flex-wrap items-center justify-center gap-1 tabular-nums">
      <button
        type="button"
        :disabled="page <= 1"
        class="h-9 w-9 sm:h-8 sm:w-8 flex items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high text-on-surface hover:bg-surface-container-high dark:hover:bg-surface-container-highest disabled:opacity-40 disabled:cursor-not-allowed m3-transition cursor-pointer"
        title="صفحه قبل"
        aria-label="صفحه قبل"
        @click="goToPage(page - 1)"
      >
        <ChevronRight class="w-4 h-4" />
      </button>

      <template v-for="(p, idx) in displayedPages" :key="idx">
        <span
          v-if="p === '...'"
          class="px-1.5 sm:px-2 py-1 text-on-surface-variant select-none"
        >
          ...
        </span>
        <button
          v-else
          type="button"
          :class="[
            'h-9 min-w-9 sm:h-8 sm:min-w-8 px-2 flex items-center justify-center rounded-full text-xs font-medium m3-transition cursor-pointer',
            page === p
              ? 'bg-primary text-on-primary font-semibold'
              : 'border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high hover:bg-surface-container-high dark:hover:bg-surface-container-highest text-on-surface',
          ]"
          @click="goToPage(Number(p))"
        >
          {{ toPersianDigits(p) }}
        </button>
      </template>

      <button
        type="button"
        :disabled="page >= calculatedTotalPages"
        class="h-9 w-9 sm:h-8 sm:w-8 flex items-center justify-center rounded-full border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-high text-on-surface hover:bg-surface-container-high dark:hover:bg-surface-container-highest disabled:opacity-40 disabled:cursor-not-allowed m3-transition cursor-pointer"
        title="صفحه بعد"
        aria-label="صفحه بعد"
        @click="goToPage(page + 1)"
      >
        <ChevronLeft class="w-4 h-4" />
      </button>
    </div>
  </div>
</template>
