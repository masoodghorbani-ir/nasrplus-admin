<script setup lang="ts">
import { ref, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { membersApi, companiesApi } from '@/api';
import { useAuthStore, useLookupsStore, useThemeStore } from '@/stores';
import type { DashboardStats, MemberStatus } from '@/types';
import {
  Users,
  UserCheck,
  Building2,
  PlusCircle,
  ArrowUpRight,
  Eye,
  RefreshCw,
  ClipboardCheck,
  Award,
  GraduationCap,
  AlertTriangle,
  CalendarClock,
  TrendingUp,
} from 'lucide-vue-next';
import {
  StatCard,
  Button,
  Badge,
  Skeleton,
  TableActions,
} from '@/components/ui';
import {
  formatPersianDate,
  toPersianDigits,
  statusConfig,
} from '@/utils/formatters';
import { Bar, Doughnut, Line } from 'vue-chartjs';

const router = useRouter();
const authStore = useAuthStore();
const lookupsStore = useLookupsStore();
const themeStore = useThemeStore();

const isLoading = ref(true);
const isRefreshing = ref(false);
const stats = ref<DashboardStats | null>(null);
const lastUpdated = ref<Date | null>(null);

const currentDatePersian = computed(() => formatPersianDate(new Date(), false));

const lastUpdatedTime = computed(() => {
  if (!lastUpdated.value) return '';
  return new Intl.DateTimeFormat('fa-IR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(lastUpdated.value);
});

async function buildFallbackStats(): Promise<DashboardStats> {
  const [membersRes, companiesRes, skillsRes] = await Promise.allSettled([
    membersApi.getMembers({ limit: 1000 }),
    companiesApi.getCompanies({ limit: 100 }),
    membersApi.getAllSkills({ limit: 500 }),
  ]);

  const members = membersRes.status === 'fulfilled' && membersRes.value.success
    ? membersRes.value.data || []
    : [];
  const totalMembersCount = membersRes.status === 'fulfilled' && membersRes.value.success
    ? (membersRes.value.meta?.total ?? members.length)
    : 0;

  const companies = companiesRes.status === 'fulfilled' && companiesRes.value.success
    ? companiesRes.value.data || []
    : [];
  const totalCompaniesCount = companiesRes.status === 'fulfilled' && companiesRes.value.success
    ? (companiesRes.value.meta?.total ?? companies.length)
    : 0;

  const skills = skillsRes.status === 'fulfilled' && skillsRes.value.success
    ? skillsRes.value.data || []
    : [];

  const now = new Date();
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
  const thirtyDaysAhead = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const statusCounts: Record<MemberStatus, number> = {
    ACTIVE: 0,
    PENDING: 0,
    SUSPENDED: 0,
    EXPIRED: 0,
    REJECTED: 0,
  };
  const specMap = new Map<string, { id: string; title: string; count: number }>();
  const typeMap = new Map<string, { id: string; title: string; count: number }>();
  const rankMap = new Map<string, { id: string; title: string; level: number | null; count: number }>();
  const monthMap = new Map<string, number>();

  let newMembersLast30 = 0;
  let prevMembers30 = 0;
  const expiringList: DashboardStats['expiringMembers'] = [];

  for (const m of members) {
    const st = (m.status || 'PENDING') as MemberStatus;
    if (st in statusCounts) statusCounts[st]++;

    if (m.createdAt) {
      const created = new Date(m.createdAt);
      if (created >= thirtyDaysAgo) newMembersLast30++;
      else if (created >= sixtyDaysAgo) prevMembers30++;
      const key = `${created.getFullYear()}-${created.getMonth() + 1}`;
      monthMap.set(key, (monthMap.get(key) || 0) + 1);
    }

    if (m.status === 'ACTIVE' && m.expiryDate) {
      const exp = new Date(m.expiryDate);
      if (exp >= now && exp <= thirtyDaysAhead) {
        expiringList.push({
          _id: m._id,
          memberCode: m.memberCode,
          firstName: m.firstName,
          lastName: m.lastName,
          expiryDate: m.expiryDate,
          membershipTypeId: typeof m.membershipTypeId === 'object' ? { _id: m.membershipTypeId._id, title: m.membershipTypeId.title } : m.membershipTypeId,
        });
      }
    }

    if (m.specializationId) {
      const id = typeof m.specializationId === 'object' ? m.specializationId._id : m.specializationId;
      const title = lookupsStore.getSpecializationTitle(m.specializationId);
      if (id && title !== '—') {
        const cur = specMap.get(id) || { id, title, count: 0 };
        cur.count++;
        specMap.set(id, cur);
      }
    }

    if (m.membershipTypeId) {
      const id = typeof m.membershipTypeId === 'object' ? m.membershipTypeId._id : m.membershipTypeId;
      const title = lookupsStore.getMembershipTypeTitle(m.membershipTypeId);
      if (id && title !== '—') {
        const cur = typeMap.get(id) || { id, title, count: 0 };
        cur.count++;
        typeMap.set(id, cur);
      }
    }

    if (m.rankId) {
      const id = typeof m.rankId === 'object' ? m.rankId._id : m.rankId;
      const title = lookupsStore.getRankTitle(m.rankId);
      const level = typeof m.rankId === 'object' ? (m.rankId.level ?? null) : null;
      if (id && title !== '—') {
        const cur = rankMap.get(id) || { id, title, level, count: 0 };
        cur.count++;
        rankMap.set(id, cur);
      }
    }
  }

  let newCompaniesLast30 = 0;
  let prevCompanies30 = 0;
  for (const c of companies) {
    if (c.createdAt) {
      const created = new Date(c.createdAt);
      if (created >= thirtyDaysAgo) newCompaniesLast30++;
      else if (created >= sixtyDaysAgo) prevCompanies30++;
    }
  }

  const calcGrowth = (cur: number, prev: number): number | null => {
    if (prev === 0) return cur > 0 ? 100 : null;
    return Math.round(((cur - prev) / prev) * 100);
  };

  let pendingSkills = 0;
  let approvedSkills = 0;
  let rejectedSkills = 0;
  for (const sk of skills) {
    if (sk.verificationStatus === 'APPROVED') approvedSkills++;
    else if (sk.verificationStatus === 'REJECTED') rejectedSkills++;
    else pendingSkills++;
  }

  const monthlyRegistrations: Array<{ year: number; month: number; count: number }> = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    monthlyRegistrations.push({ year, month, count: monthMap.get(`${year}-${month}`) || 0 });
  }

  expiringList.sort((a, b) => new Date(a.expiryDate || 0).getTime() - new Date(b.expiryDate || 0).getTime());

  return {
    summary: {
      totalMembers: totalMembersCount,
      activeMembers: statusCounts.ACTIVE,
      pendingMembers: statusCounts.PENDING,
      suspendedMembers: statusCounts.SUSPENDED,
      expiredMembers: statusCounts.EXPIRED,
      rejectedMembers: statusCounts.REJECTED,
      expiringSoonMembers: expiringList.length,
      newMembersLast30Days: newMembersLast30,
      membersGrowthPercent: calcGrowth(newMembersLast30, prevMembers30),
      totalCompanies: totalCompaniesCount,
      newCompaniesLast30Days: newCompaniesLast30,
      companiesGrowthPercent: calcGrowth(newCompaniesLast30, prevCompanies30),
    },
    verifications: {
      skills: {
        total: pendingSkills + approvedSkills + rejectedSkills,
        pending: pendingSkills,
        approved: approvedSkills,
        rejected: rejectedSkills,
      },
      qualifications: { total: 0, pending: 0, approved: 0, rejected: 0 },
      totalPendingReviews: pendingSkills,
    },
    bySpecialization: Array.from(specMap.values()).sort((a, b) => b.count - a.count).slice(0, 8),
    byMembershipType: Array.from(typeMap.values()).sort((a, b) => b.count - a.count),
    byRank: Array.from(rankMap.values()).sort((a, b) => (a.level ?? 99) - (b.level ?? 99)),
    byStatus: (['ACTIVE', 'PENDING', 'SUSPENDED', 'EXPIRED', 'REJECTED'] as MemberStatus[]).map((status) => ({
      status,
      count: statusCounts[status],
    })),
    monthlyRegistrations,
    recentMembers: members.slice(0, 6),
    expiringMembers: expiringList.slice(0, 5),
  };
}

async function loadDashboardData(manual = false) {
  if (manual) {
    isRefreshing.value = true;
  } else {
    isLoading.value = true;
  }

  try {
    const [, statsRes] = await Promise.allSettled([
      lookupsStore.fetchAllLookups(),
      membersApi.getDashboardStats(),
    ]);

    if (statsRes.status === 'fulfilled' && statsRes.value.success && statsRes.value.data) {
      stats.value = statsRes.value.data;
      lastUpdated.value = new Date();
    } else {
      // Fallback to computing stats from existing list endpoints if backend has not been restarted yet
      stats.value = await buildFallbackStats();
      lastUpdated.value = new Date();
    }
  } catch (err) {
    console.error('Failed to load dashboard data:', err);
  } finally {
    isLoading.value = false;
    isRefreshing.value = false;
  }
}

onMounted(() => {
  loadDashboardData();
});

const summary = computed(() => stats.value?.summary ?? {
  totalMembers: 0,
  activeMembers: 0,
  pendingMembers: 0,
  suspendedMembers: 0,
  expiredMembers: 0,
  rejectedMembers: 0,
  expiringSoonMembers: 0,
  newMembersLast30Days: 0,
  membersGrowthPercent: null,
  totalCompanies: 0,
  newCompaniesLast30Days: 0,
  companiesGrowthPercent: null,
});

const verifications = computed(() => stats.value?.verifications ?? {
  skills: { total: 0, pending: 0, approved: 0, rejected: 0 },
  qualifications: { total: 0, pending: 0, approved: 0, rejected: 0 },
  totalPendingReviews: 0,
});

const activeSharePercent = computed(() => {
  if (summary.value.totalMembers === 0) return 0;
  return Math.round((summary.value.activeMembers / summary.value.totalMembers) * 100);
});

const membersTrend = computed(() => {
  const pct = summary.value.membersGrowthPercent;
  if (pct === null || pct === 0) return undefined;
  return {
    value: Math.abs(pct),
    isPositive: pct > 0,
  };
});

const companiesTrend = computed(() => {
  const pct = summary.value.companiesGrowthPercent;
  if (pct === null || pct === 0) return undefined;
  return {
    value: Math.abs(pct),
    isPositive: pct > 0,
  };
});

const recentMembers = computed(() => stats.value?.recentMembers ?? []);
const expiringMembers = computed(() => stats.value?.expiringMembers ?? []);
const byRank = computed(() => stats.value?.byRank ?? []);

const statusBreakdown = computed(() => {
  const total = summary.value.totalMembers || 1;
  const rows = stats.value?.byStatus ?? [];
  return rows.map((row) => ({
    status: row.status as MemberStatus,
    count: row.count,
    percent: summary.value.totalMembers > 0 ? Math.round((row.count / total) * 100) : 0,
    config: statusConfig[row.status as MemberStatus],
  }));
});

function formatMonthLabel(year: number, month: number): string {
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      month: 'short',
      year: 'numeric',
    }).format(new Date(year, month - 1, 15));
  } catch {
    return `${year}/${month}`;
  }
}

// Chart 1: Real Members by Specialization
const hasSpecializationData = computed(() => (stats.value?.bySpecialization?.length ?? 0) > 0);
const specializationChartData = computed(() => {
  const items = stats.value?.bySpecialization ?? [];
  const palette = themeStore.isDark
    ? ['#7cd6a8', '#5ec091', '#45aa7b', '#339366', '#267c54', '#1d6543', '#4da3a9', '#6ab7c9']
    : ['#00643c', '#14774c', '#2b8a5e', '#469e73', '#68b38c', '#91c9aa', '#185fa0', '#3a6472'];

  return {
    labels: items.map((s) => s.title),
    datasets: [
      {
        label: 'تعداد اعضا',
        data: items.map((s) => s.count),
        backgroundColor: items.map((_, i) => palette[i % palette.length]),
        borderRadius: 6,
        maxBarThickness: 38,
      },
    ],
  };
});

// Chart 2: Real Membership Types Breakdown
const hasMembershipTypeData = computed(() => (stats.value?.byMembershipType?.length ?? 0) > 0);
const membershipTypesChartData = computed(() => {
  const items = stats.value?.byMembershipType ?? [];
  const palette = themeStore.isDark
    ? ['#7cd6a8', '#8ec3f8', '#a2cddc', '#f1bf6a', '#c9b3e8', '#f29b9b']
    : ['#00643c', '#185fa0', '#3a6472', '#a86700', '#6d4c9c', '#b83232'];

  return {
    labels: items.map((t) => t.title),
    datasets: [
      {
        data: items.map((t) => t.count),
        backgroundColor: items.map((_, i) => palette[i % palette.length]),
        borderColor: themeStore.isDark ? '#1b221e' : '#ffffff',
        borderWidth: 2,
        hoverOffset: 4,
      },
    ],
  };
});

// Chart 3: Real Monthly Registrations Trend (Last 6 Months)
const monthlyTrendChartData = computed(() => {
  const series = stats.value?.monthlyRegistrations ?? [];
  const primaryColor = themeStore.isDark ? '#7cd6a8' : '#00643c';
  const fillColor = themeStore.isDark ? 'rgba(124, 214, 168, 0.16)' : 'rgba(0, 100, 60, 0.12)';

  return {
    labels: series.map((m) => formatMonthLabel(m.year, m.month)),
    datasets: [
      {
        label: 'عضو ثبت‌شده',
        data: series.map((m) => m.count),
        borderColor: primaryColor,
        backgroundColor: fillColor,
        pointBackgroundColor: primaryColor,
        pointBorderColor: themeStore.isDark ? '#1b221e' : '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
        borderWidth: 2.5,
        tension: 0.35,
        fill: true,
      },
    ],
  };
});

const commonTooltip = computed(() => ({
  rtl: true,
  textDirection: 'rtl',
  backgroundColor: themeStore.isDark ? '#242c28' : '#171d1a',
  titleColor: '#ffffff',
  bodyColor: '#e2e8e4',
  padding: 10,
  cornerRadius: 8,
  bodyFont: { family: 'Vazirmatn' },
  titleFont: { family: 'Vazirmatn' },
}));

const barChartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: commonTooltip.value,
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
      beginAtZero: true,
      ticks: {
        precision: 0,
        font: { family: 'Vazirmatn', size: 11 },
        color: themeStore.isDark ? '#b8c2bc' : '#424b45',
      },
      grid: {
        color: themeStore.isDark ? '#2e3632' : '#eaefec',
      },
    },
  },
}));

const lineChartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: commonTooltip.value,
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
      beginAtZero: true,
      ticks: {
        precision: 0,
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
    tooltip: commonTooltip.value,
  },
}));

function getDaysRemaining(dateStr?: string): number | null {
  if (!dateStr) return null;
  const diff = new Date(dateStr).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}
</script>

<template>
  <div class="space-y-6 text-right select-none" dir="rtl">
    <!-- Header Greeting and Action Bar -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
      <div>
        <h1 class="m3-page-title">
          داشبورد مدیریت نظام صنفی رایانه‌ای
        </h1>
        <p class="mt-1 m3-page-subtitle flex flex-wrap items-center gap-2 tabular-nums">
          <span>خوش آمدید، {{ authStore.user?.fullName }}</span>
          <span class="text-outline-variant">&bull;</span>
          <span>{{ currentDatePersian }}</span>
          <template v-if="lastUpdatedTime">
            <span class="text-outline-variant">&bull;</span>
            <span class="text-[11px]">بروزرسانی: {{ lastUpdatedTime }}</span>
          </template>
        </p>
      </div>

      <!-- Quick Actions -->
      <div class="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          :disabled="isRefreshing || isLoading"
          @click="loadDashboardData(true)"
        >
          <RefreshCw :class="['w-4 h-4 ml-1', isRefreshing ? 'animate-spin' : '']" />
          بروزرسانی
        </Button>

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

    <!-- Row 1: Primary KPI Stat Cards (100% Real Data) -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
      <StatCard
        title="کل پرونده‌های اعضا"
        :value="summary.totalMembers"
        :subtitle="`${toPersianDigits(summary.newMembersLast30Days)} عضو جدید در ۳۰ روز اخیر`"
        :trend="membersTrend"
        :icon="Users"
        :loading="isLoading"
      />

      <StatCard
        title="اعضای فعال صنف"
        :value="summary.activeMembers"
        :subtitle="`${toPersianDigits(activeSharePercent)}٪ از کل پرونده‌ها`"
        :icon="UserCheck"
        icon-bg="bg-success-container"
        icon-color="text-on-success-container"
        :loading="isLoading"
      />

      <StatCard
        title="صف بررسی کارشناسی"
        :value="verifications.totalPendingReviews"
        :subtitle="`${toPersianDigits(verifications.skills.pending)} مهارت • ${toPersianDigits(verifications.qualifications.pending)} مدرک تحصیلی`"
        :icon="ClipboardCheck"
        icon-bg="bg-warning-container"
        icon-color="text-on-warning-container"
        :loading="isLoading"
      />

      <StatCard
        title="شرکت‌های حقوقی عضو"
        :value="summary.totalCompanies"
        :subtitle="`${toPersianDigits(summary.newCompaniesLast30Days)} شرکت جدید در ۳۰ روز اخیر`"
        :trend="companiesTrend"
        :icon="Building2"
        icon-bg="bg-info-container"
        icon-color="text-on-info-container"
        :loading="isLoading"
      />
    </div>

    <!-- Row 2: Operational Workbenches & Expiry Quick Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <!-- Skills Verification Desk Summary -->
      <button
        type="button"
        class="m3-card p-4 text-right flex items-center justify-between gap-3 hover:border-primary/50 m3-transition cursor-pointer group"
        @click="router.push('/admin/desk/skills')"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Award class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
              کارتابل مهارت‌ها و گواهینامه‌ها
            </p>
            <p class="text-[11px] text-on-surface-variant mt-0.5 tabular-nums">
              تاییدشده: {{ toPersianDigits(verifications.skills.approved) }} • ردشده: {{ toPersianDigits(verifications.skills.rejected) }}
            </p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span
            :class="[
              'px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums',
              verifications.skills.pending > 0
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200'
                : 'bg-surface-container text-on-surface-variant',
            ]"
          >
            {{ toPersianDigits(verifications.skills.pending) }} در انتظار
          </span>
          <ArrowUpRight class="w-4 h-4 text-on-surface-variant group-hover:text-primary transition-colors" />
        </div>
      </button>

      <!-- Academic Qualifications Verification Desk Summary -->
      <button
        type="button"
        class="m3-card p-4 text-right flex items-center justify-between gap-3 hover:border-primary/50 m3-transition cursor-pointer group"
        @click="router.push('/admin/desk/qualifications')"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <GraduationCap class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
              کارتابل مدارک تحصیلی
            </p>
            <p class="text-[11px] text-on-surface-variant mt-0.5 tabular-nums">
              تاییدشده: {{ toPersianDigits(verifications.qualifications.approved) }} • ردشده: {{ toPersianDigits(verifications.qualifications.rejected) }}
            </p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span
            :class="[
              'px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums',
              verifications.qualifications.pending > 0
                ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200'
                : 'bg-surface-container text-on-surface-variant',
            ]"
          >
            {{ toPersianDigits(verifications.qualifications.pending) }} در انتظار
          </span>
          <ArrowUpRight class="w-4 h-4 text-on-surface-variant group-hover:text-primary transition-colors" />
        </div>
      </button>

      <!-- Membership Expiry & Pending Accounts -->
      <button
        type="button"
        class="m3-card p-4 text-right flex items-center justify-between gap-3 hover:border-primary/50 m3-transition cursor-pointer group"
        @click="router.push('/admin/members')"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 flex items-center justify-center shrink-0">
            <CalendarClock class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <p class="text-xs font-bold text-on-surface group-hover:text-primary transition-colors">
              پایش اعتبار و وضعیت اعضا
            </p>
            <p class="text-[11px] text-on-surface-variant mt-0.5 tabular-nums">
              منقضی‌شده: {{ toPersianDigits(summary.expiredMembers) }} • در انتظار تایید: {{ toPersianDigits(summary.pendingMembers) }}
            </p>
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          <span
            :class="[
              'px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums',
              summary.expiringSoonMembers > 0
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200'
                : 'bg-surface-container text-on-surface-variant',
            ]"
          >
            {{ toPersianDigits(summary.expiringSoonMembers) }} رو به انقضا
          </span>
          <ArrowUpRight class="w-4 h-4 text-on-surface-variant group-hover:text-primary transition-colors" />
        </div>
      </button>
    </div>

    <!-- Row 3: Primary Analytics Charts (Specialization + Membership Type) -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Specialization Distribution Chart (2 cols) -->
      <div class="lg:col-span-2 min-w-0 m3-card p-4 sm:p-6 flex flex-col justify-between">
        <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-4">
          <div>
            <h3 class="m3-section-title">
              توزیع اعضا بر اساس رسته‌های تخصصی
            </h3>
            <p class="text-xs text-on-surface-variant mt-0.5">
              تعداد واقعی اعضای ثبت‌شده در رسته‌های برتر فاوا
            </p>
          </div>

          <Badge variant="brand" dot>
            آمار واقعی
          </Badge>
        </div>

        <div class="h-64 relative">
          <div v-if="isLoading" class="h-full flex items-center justify-center">
            <Skeleton :rows="5" height="h-8" />
          </div>
          <Bar
            v-else-if="hasSpecializationData"
            :data="specializationChartData"
            :options="barChartOptions"
          />
          <div v-else class="h-full flex items-center justify-center text-xs text-on-surface-variant">
            هنوز داده‌ای برای رسته‌های تخصصی ثبت نشده است.
          </div>
        </div>
      </div>

      <!-- Membership Types Breakdown (1 col) -->
      <div class="min-w-0 m3-card p-4 sm:p-6 flex flex-col justify-between">
        <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-4">
          <div>
            <h3 class="m3-section-title">
              دسته‌بندی نوع عضویت
            </h3>
            <p class="text-xs text-on-surface-variant mt-0.5">
              تفکیک واقعی اعضا بر اساس نوع عضویت
            </p>
          </div>

          <Badge variant="default">
            {{ toPersianDigits(summary.totalMembers) }} عضو
          </Badge>
        </div>

        <div class="h-64 relative flex items-center justify-center">
          <div v-if="isLoading" class="h-full w-full flex items-center justify-center">
            <Skeleton :rows="4" height="h-6" />
          </div>
          <Doughnut
            v-else-if="hasMembershipTypeData"
            :data="membershipTypesChartData"
            :options="doughnutChartOptions"
          />
          <div v-else class="text-xs text-on-surface-variant">
            داده‌ای برای نمایش وجود ندارد.
          </div>
        </div>
      </div>
    </div>

    <!-- Row 4: Monthly Trend + Status & Rank Breakdown -->
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <!-- Monthly Registrations Trend (2 cols) -->
      <div class="lg:col-span-2 min-w-0 m3-card p-4 sm:p-6 flex flex-col justify-between">
        <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-4">
          <div>
            <h3 class="m3-section-title">
              روند ثبت‌نام ماهانه اعضا
            </h3>
            <p class="text-xs text-on-surface-variant mt-0.5">
              تعداد پرونده‌های جدید ثبت‌شده طی ۶ ماه اخیر
            </p>
          </div>

          <span class="inline-flex items-center gap-1 text-xs font-medium text-primary bg-primary-container/60 px-2.5 py-1 rounded-lg">
            <TrendingUp class="w-3.5 h-3.5" />
            ۶ ماه اخیر
          </span>
        </div>

        <div class="h-60 relative">
          <div v-if="isLoading" class="h-full flex items-center justify-center">
            <Skeleton :rows="5" height="h-7" />
          </div>
          <Line
            v-else
            :data="monthlyTrendChartData"
            :options="lineChartOptions"
          />
        </div>
      </div>

      <!-- Status Distribution & NasrPlus Rank Summary (1 col) -->
      <div class="min-w-0 m3-card p-4 sm:p-6 flex flex-col justify-between gap-5">
        <div>
          <h3 class="m3-section-title">
            وضعیت پرونده‌ها و رتبه‌ها
          </h3>
          <p class="text-xs text-on-surface-variant mt-0.5">
            توزیع وضعیت فعلی اعضا و رتبه در نصر پلاس
          </p>

          <div v-if="isLoading" class="mt-4 space-y-3">
            <Skeleton :rows="4" height="h-5" />
          </div>

          <div v-else class="mt-4 space-y-3">
            <div
              v-for="row in statusBreakdown"
              :key="row.status"
              class="space-y-1"
            >
              <div class="flex items-center justify-between text-xs">
                <span class="flex items-center gap-1.5 font-medium text-on-surface">
                  <span :class="['w-2 h-2 rounded-full', row.config?.dotClass]" />
                  {{ row.config?.label || row.status }}
                </span>
                <span class="text-on-surface-variant tabular-nums">
                  {{ toPersianDigits(row.count) }}
                  <span class="text-[11px] opacity-75">({{ toPersianDigits(row.percent) }}٪)</span>
                </span>
              </div>
              <div class="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                <div
                  :class="['h-full rounded-full transition-all duration-500', row.config?.dotClass || 'bg-primary']"
                  :style="{ width: `${row.percent}%` }"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Ranks in NasrPlus -->
        <div v-if="!isLoading && byRank.length > 0" class="pt-4 border-t border-outline-variant/60">
          <p class="text-xs font-semibold text-on-surface-variant mb-2">
            توزیع رتبه در نصر پلاس
          </p>
          <div class="flex flex-wrap gap-1.5">
            <span
              v-for="r in byRank"
              :key="r.id"
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] bg-surface-container text-on-surface tabular-nums"
            >
              <span>{{ r.title }}</span>
              <span class="font-bold text-primary">{{ toPersianDigits(r.count) }}</span>
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- Row 5: Expiring Soon Alert (Only shown when members are expiring within 30 days) -->
    <div
      v-if="!isLoading && expiringMembers.length > 0"
      class="m3-card p-5 border-amber-300/80 dark:border-amber-800/70 bg-amber-50/40 dark:bg-amber-950/20"
    >
      <div class="flex flex-wrap items-center justify-between gap-2 sm:gap-3 mb-3">
        <div class="flex items-center gap-2">
          <AlertTriangle class="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
          <h3 class="text-sm font-bold text-on-surface">
            عضویت‌های در آستانه انقضا (۳۰ روز آینده)
          </h3>
        </div>
        <Button variant="ghost" size="sm" @click="router.push('/admin/members')">
          مشاهده همه
          <ArrowUpRight class="w-4 h-4 mr-1" />
        </Button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
        <button
          v-for="item in expiringMembers"
          :key="item._id"
          type="button"
          class="p-3 rounded-xl bg-white dark:bg-slate-900/70 border border-outline-variant/70 hover:border-amber-400 text-right transition cursor-pointer"
          @click="router.push(`/admin/members?viewId=${item._id}`)"
        >
          <p class="text-xs font-bold text-on-surface truncate">
            {{ `${item.firstName || ''} ${item.lastName || ''}`.trim() || 'بدون نام' }}
          </p>
          <p class="text-[11px] text-on-surface-variant tabular-nums mt-0.5">
            کد: {{ toPersianDigits(item.memberCode) }}
          </p>
          <p class="text-[11px] font-medium text-amber-700 dark:text-amber-300 tabular-nums mt-1.5">
            {{ toPersianDigits(getDaysRemaining(item.expiryDate) ?? 0) }} روز تا انقضا
          </p>
        </button>
      </div>
    </div>

    <!-- Row 6: Recent Members Table -->
    <div class="m3-table-card">
      <div class="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-outline-variant">
        <div>
          <h3 class="m3-section-title">
            آخرین اعضای ثبت‌شده در سامانه
          </h3>
          <p class="text-xs text-on-surface-variant mt-0.5">
            پرونده‌های افزوده‌شده اخیر در دیتابیس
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

      <div class="m3-table-scroll">
        <table class="m3-table">
          <thead>
            <tr>
              <th>کد عضویت</th>
              <th>نام و نام خانوادگی</th>
              <th>نوع عضویت</th>
              <th>رسته تخصصی</th>
              <th>رتبه در نصر پلاس</th>
              <th>وضعیت</th>
              <th class="text-left">عملیات</th>
            </tr>
          </thead>
          <tbody>
            <template v-if="isLoading">
              <tr v-for="i in 3" :key="i">
                <td colspan="7">
                  <Skeleton height="h-6" />
                </td>
              </tr>
            </template>

            <template v-else-if="recentMembers.length === 0">
              <tr>
                <td colspan="7" class="py-10 text-center text-on-surface-variant">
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
                {{ `${member.firstName || ''} ${member.lastName || ''}`.trim() || '—' }}
              </td>
              <td class="text-on-surface-variant">
                {{ lookupsStore.getMembershipTypeTitle(member.membershipTypeId) }}
              </td>
              <td class="text-on-surface-variant">
                {{ lookupsStore.getSpecializationTitle(member.specializationId) }}
              </td>
              <td class="text-on-surface-variant">
                {{ lookupsStore.getRankTitle(member.rankId) }}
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
