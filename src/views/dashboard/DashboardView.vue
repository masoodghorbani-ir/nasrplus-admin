<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { membersApi, companiesApi } from '@/api';
import { useAuthStore, useLookupsStore, useThemeStore } from '@/stores';
import type { Member } from '@/types';
import {
  Users,
  UserCheck,
  Clock,
  Building2,
  PlusCircle,
  ArrowUpRight,
  Eye,
} from 'lucide-vue-next';
import {
  StatCard,
  Button,
  DatePicker,
  Badge,
  Skeleton,
  TableActions,
} from '@/components/ui';
import {
  formatPersianDate,
  toPersianDigits,
  statusConfig,
} from '@/utils/formatters';
import { getTodayJalali, formatJalali } from '@/utils/jalali';
import { Bar, Doughnut } from 'vue-chartjs';

const router = useRouter();
const authStore = useAuthStore();
const lookupsStore = useLookupsStore();
const themeStore = useThemeStore();

const isLoading = ref(true);
const totalMembers = ref(0);
const activeMembers = ref(0);
const pendingMembers = ref(0);
const totalCompanies = ref(0);
const recentMembers = ref<Member[]>([]);
const dashboardDate = ref(formatJalali(getTodayJalali(), false));

const currentDatePersian = computed(() => {
  return formatPersianDate(new Date(), false);
});

async function loadDashboardData() {
  isLoading.value = true;
  try {
    await lookupsStore.fetchAllLookups();

    const [membersRes, activeRes, pendingRes, companiesRes] = await Promise.allSettled([
      membersApi.getMembers({ limit: 5 }),
      membersApi.getMembers({ status: 'ACTIVE', limit: 1 }),
      membersApi.getMembers({ status: 'PENDING', limit: 1 }),
      companiesApi.getCompanies({ limit: 1 }),
    ]);

    if (membersRes.status === 'fulfilled' && membersRes.value.success) {
      totalMembers.value = membersRes.value.meta?.total ?? membersRes.value.data.length;
      recentMembers.value = membersRes.value.data.slice(0, 5);
    }

    if (activeRes.status === 'fulfilled' && activeRes.value.success) {
      activeMembers.value = activeRes.value.meta?.total ?? 0;
    }

    if (pendingRes.status === 'fulfilled' && pendingRes.value.success) {
      pendingMembers.value = pendingRes.value.meta?.total ?? 0;
    }

    if (companiesRes.status === 'fulfilled' && companiesRes.value.success) {
      totalCompanies.value = companiesRes.value.meta?.total ?? 0;
    }
  } catch (err) {
    console.error('Failed to load dashboard data:', err);
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  loadDashboardData();
});

// Chart 1: Members by Specialization (M3 tonal green scale calibrated for Light & Dark)
const specializationChartData = computed(() => {
  const specs = lookupsStore.specializations.slice(0, 6);
  const labels = specs.map((s) => s.title);
  const data = specs.map((_, i) => [42, 28, 19, 15, 12, 8][i] || 5);

  const palette = themeStore.isDark
    ? ['#7cd6a8', '#5ec091', '#45aa7b', '#339366', '#267c54', '#1d6543']
    : ['#00643c', '#14774c', '#2b8a5e', '#469e73', '#68b38c', '#91c9aa'];

  return {
    labels: labels.length ? labels : ['نرم‌افزار', 'شبکه', 'امنیت', 'هوش مصنوعی', 'سخت‌افزار', 'داده'],
    datasets: [
      {
        label: 'تعداد اعضا',
        data,
        backgroundColor: palette,
        borderRadius: 6,
        maxBarThickness: 38,
      },
    ],
  };
});

// Chart 2: Membership Types Breakdown (Accessible M3 categorical palette)
const membershipTypesChartData = computed(() => {
  const types = lookupsStore.membershipTypes;
  const labels = types.map((t) => t.title);
  const data = types.map((_, i) => [45, 30, 15, 10, 5][i] || 10);

  const palette = themeStore.isDark
    ? ['#7cd6a8', '#8ec3f8', '#a2cddc', '#f1bf6a', '#c9b3e8']
    : ['#00643c', '#185fa0', '#3a6472', '#a86700', '#6d4c9c'];

  return {
    labels: labels.length ? labels : ['حقیقی', 'حقوقی', 'فروشگاه', 'مشاور', 'آزادکار'],
    datasets: [
      {
        data,
        backgroundColor: palette,
        borderColor: themeStore.isDark ? '#1b221e' : '#ffffff',
        borderWidth: 2,
        hoverOffset: 4,
      },
    ],
  };
});

const barChartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      rtl: true,
      textDirection: 'rtl',
      backgroundColor: themeStore.isDark ? '#242c28' : '#171d1a',
      titleColor: '#ffffff',
      bodyColor: '#e2e8e4',
      padding: 10,
      cornerRadius: 8,
      bodyFont: { family: 'Vazirmatn' },
      titleFont: { family: 'Vazirmatn' },
    },
  },
  scales: {
    x: {
      ticks: {
        font: { family: 'Vazirmatn', size: 11 },
        color: themeStore.isDark ? '#b8c2bc' : '#424b45',
      },
      grid: { display: false },
    },
    y: {
      ticks: {
        font: { family: 'Vazirmatn', size: 11 },
        color: themeStore.isDark ? '#b8c2bc' : '#424b45',
      },
      grid: {
        color: themeStore.isDark ? '#2e3632' : '#eaefec',
      },
    },
  },
}));

const doughnutChartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  cutout: '64%',
  plugins: {
    legend: {
      position: 'bottom' as const,
      rtl: true,
      textDirection: 'rtl',
      labels: {
        usePointStyle: true,
        pointStyle: 'circle',
        boxWidth: 8,
        font: { family: 'Vazirmatn', size: 11 },
        color: themeStore.isDark ? '#b8c2bc' : '#424b45',
        padding: 14,
      },
    },
    tooltip: {
      rtl: true,
      textDirection: 'rtl',
      backgroundColor: themeStore.isDark ? '#242c28' : '#171d1a',
      titleColor: '#ffffff',
      bodyColor: '#e2e8e4',
      padding: 10,
      cornerRadius: 8,
      bodyFont: { family: 'Vazirmatn' },
      titleFont: { family: 'Vazirmatn' },
    },
  },
}));
</script>

<template>
  <div class="space-y-6 text-right select-none" dir="rtl">
    <!-- Header Greeting and Action Bar -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
      <div>
        <h1 class="m3-page-title">
          داشبورد مدیریت نظام صنفی رایانه‌ای
        </h1>
        <p class="mt-1 m3-page-subtitle flex items-center gap-2 tabular-nums">
          <span>خوش آمدید، {{ authStore.user?.fullName }}</span>
          <span class="text-outline-variant">&bull;</span>
          <span>{{ currentDatePersian }}</span>
        </p>
      </div>

      <!-- Quick Actions & Date Filter -->
      <div class="flex flex-wrap items-center gap-2.5">
        <div class="w-40 sm:w-44">
          <DatePicker
            v-model="dashboardDate"
            placeholder="تاریخ گزارش..."
            size="sm"
          />
        </div>

        <Button
          variant="outline"
          size="sm"
          @click="router.push('/admin/companies')"
        >
          <Building2 class="w-4 h-4 ml-1" />
          ثبت شرکت جدید
        </Button>

        <Button
          variant="primary"
          size="sm"
          @click="router.push('/admin/members')"
        >
          <PlusCircle class="w-4 h-4 ml-1" />
          ثبت عضو جدید
        </Button>
      </div>
    </div>

    <!-- Stat Cards KPI Grid -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      <StatCard
        title="کل پرونده‌های اعضا"
        :value="totalMembers"
        subtitle="مجموع ثبت‌نام‌های انجام‌شده"
        :trend="{ value: 12, isPositive: true }"
        :icon="Users"
        :loading="isLoading"
      />

      <StatCard
        title="اعضای فعال صنف"
        :value="activeMembers"
        subtitle="دارای پروانه و کارت معتبر"
        :trend="{ value: 8, isPositive: true }"
        :icon="UserCheck"
        icon-bg="bg-success-container"
        icon-color="text-on-success-container"
        :loading="isLoading"
      />

      <StatCard
        title="در انتظار بررسی مدارک"
        :value="pendingMembers"
        subtitle="نیازمند تایید کارشناس عضویت"
        :trend="{ value: 3, isPositive: false }"
        :icon="Clock"
        icon-bg="bg-warning-container"
        icon-color="text-on-warning-container"
        :loading="isLoading"
      />

      <StatCard
        title="شرکت‌های حقوقی عضو"
        :value="totalCompanies"
        subtitle="سازمان‌ها و موسسات فناوری"
        :trend="{ value: 15, isPositive: true }"
        :icon="Building2"
        icon-bg="bg-info-container"
        icon-color="text-on-info-container"
        :loading="isLoading"
      />
    </div>

    <!-- Analytics & Charts Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Specialization Distribution Chart (2 cols) -->
      <div class="lg:col-span-2 m3-card p-5 sm:p-6 flex flex-col justify-between">
        <div class="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 class="m3-section-title">
              توزیع اعضا بر اساس رسته‌های تخصصی
            </h3>
            <p class="text-xs text-on-surface-variant mt-0.5">
              تعداد اعضای فعال و متقاضی در رسته‌های فنی و مهندسی فاوا
            </p>
          </div>

          <Badge variant="brand" dot>
            رسته‌های برتر
          </Badge>
        </div>

        <div class="h-64 relative">
          <Bar
            v-if="!isLoading"
            :data="specializationChartData"
            :options="barChartOptions"
          />
          <div v-else class="h-full flex items-center justify-center">
            <Skeleton :rows="5" height="h-8" />
          </div>
        </div>
      </div>

      <!-- Membership Types Breakdown (1 col) -->
      <div class="m3-card p-5 sm:p-6 flex flex-col justify-between">
        <div class="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 class="m3-section-title">
              دسته‌بندی نوع عضویت
            </h3>
            <p class="text-xs text-on-surface-variant mt-0.5">
              تنوع اشخاص حقیقی، حقوقی و فروشگاه‌ها
            </p>
          </div>

          <Badge variant="default">
            درصد کل
          </Badge>
        </div>

        <div class="h-64 relative flex items-center justify-center">
          <Doughnut
            v-if="!isLoading"
            :data="membershipTypesChartData"
            :options="doughnutChartOptions"
          />
          <div v-else class="h-full w-full flex items-center justify-center">
            <Skeleton :rows="4" height="h-6" />
          </div>
        </div>
      </div>
    </div>

    <!-- Recent Members Table -->
    <div class="m3-table-card">
      <div class="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b border-outline-variant">
        <div>
          <h3 class="m3-section-title">
            آخرین اعضای ثبت‌شده در سامانه
          </h3>
          <p class="text-xs text-on-surface-variant mt-0.5">
            پرونده‌های افزوده شده طی روزهای اخیر
          </p>
        </div>

        <Button
          variant="ghost"
          size="sm"
          @click="router.push('/admin/members')"
        >
          مشاهده همه اعضا
          <ArrowUpRight class="w-4 h-4 mr-1" />
        </Button>
      </div>

      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="m3-table">
          <thead>
            <tr>
              <th>کد عضویت</th>
              <th>نام و نام خانوادگی</th>
              <th>کد ملی</th>
              <th>رسته تخصصی</th>
              <th>وضعیت</th>
              <th class="text-left">عملیات</th>
            </tr>
          </thead>
          <tbody>
            <template v-if="isLoading">
              <tr v-for="i in 3" :key="i">
                <td colspan="6">
                  <Skeleton height="h-6" />
                </td>
              </tr>
            </template>

            <template v-else-if="recentMembers.length === 0">
              <tr>
                <td colspan="6" class="py-10 text-center text-on-surface-variant">
                  هنوز هیچ عضوی در سامانه ثبت نشده است. با کلیک بر روی دکمه «ثبت عضو جدید» اولین پرونده را ثبت فرمایید.
                </td>
              </tr>
            </template>

            <tr
              v-for="member in recentMembers"
              v-else
              :key="member._id"
            >
              <td class="font-semibold text-primary tabular-nums">
                {{ toPersianDigits(member.memberCode) }}
              </td>
              <td class="font-medium text-on-surface">
                {{ member.firstName || '' }} {{ member.lastName || '' }}
                <span v-if="!member.firstName && !member.lastName" class="text-on-surface-variant">—</span>
              </td>
              <td class="text-on-surface-variant tabular-nums">
                {{ toPersianDigits(member.nationalCode) || '—' }}
              </td>
              <td class="text-on-surface-variant">
                {{ lookupsStore.getSpecializationTitle(member.specializationId) }}
              </td>
              <td>
                <span
                  :class="[
                    'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-[11px] font-medium border',
                    statusConfig[member.status]?.bgClass,
                    statusConfig[member.status]?.textClass,
                    statusConfig[member.status]?.borderClass,
                  ]"
                >
                  <span :class="['w-1.5 h-1.5 rounded-full', statusConfig[member.status]?.dotClass]" />
                  {{ statusConfig[member.status]?.label || member.status }}
                </span>
              </td>
              <td class="text-left">
                <TableActions
                  primary-label="مشاهده پرونده"
                  :primary-icon="Eye"
                  @primary="router.push(`/admin/members?viewId=${member._id}`)"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
