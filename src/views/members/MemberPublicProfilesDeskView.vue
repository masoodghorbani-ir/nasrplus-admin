<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { publicProfileApi } from '@/api';
import { useNotificationStore, useDeskStore } from '@/stores';
import { resolvePhotoUrl } from '@/services/member-photo.service';
import { toPersianDigits, formatPersianDate } from '@/utils/formatters';
import { extractErrorMessage } from '@/utils/errors';
import {
  RESUME_CATEGORY_META,
  type IMemberPublicProfile,
  type IPublicProfileMemberSummary,
  type PublicProfileVerificationStatus,
} from '@/types';
import {
  Button,
  Input,
  Select,
  EmptyState,
  ConfirmDialog,
  MemberAvatar,
  Modal,
  Pagination,
  TableActions,
  type ActionItem,
} from '@/components/ui';
import MemberDetailDrawer from './MemberDetailDrawer.vue';
import {
  Globe,
  Search,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Edit2,
  Trash2,
  ExternalLink,
  History,
  ShieldCheck,
  Briefcase,
  Building2,
  Power,
  Calendar,
  FileDiff,
  Plus,
  Minus,
  Sparkles,
} from 'lucide-vue-next';

const notificationStore = useNotificationStore();
const deskStore = useDeskStore();

const profilesList = ref<IMemberPublicProfile[]>([]);
const isLoading = ref(false);

// Filters
const selectedStatus = ref<string>('PENDING');
const selectedActive = ref<string>('');
const search = ref('');

// Pagination
const currentPage = ref(1);
const pageSize = ref(10);

// Review / Preview Modal
const isPreviewModalOpen = ref(false);
const activeProfile = ref<IMemberPublicProfile | null>(null);
const isVerifying = ref(false);
const showRejectBox = ref(false);
const rejectionReason = ref('');
const approvalComment = ref('');

// History Modal
const isHistoryModalOpen = ref(false);
const historyProfile = ref<IMemberPublicProfile | null>(null);

// Member Detail Drawer (opens directly on public-profile tab for full admin editing)
const isMemberDrawerOpen = ref(false);
const selectedMemberIdForDrawer = ref<string | null>(null);

// Delete Confirmation
const profileToDelete = ref<IMemberPublicProfile | null>(null);
const isDeleting = ref(false);

const statusFilterOptions = [
  { label: 'همه وضعیت‌ها', value: '' },
  { label: 'در انتظار تائید کارشناس (پیش‌فرض)', value: 'PENDING' },
  { label: 'تائید شده', value: 'APPROVED' },
  { label: 'رد شده', value: 'REJECTED' },
];

const activeFilterOptions = [
  { label: 'همه (فعال و غیرفعال)', value: '' },
  { label: 'فقط فعال', value: 'true' },
  { label: 'فقط غیرفعال', value: 'false' },
];

function getMemberSummary(profile: IMemberPublicProfile): IPublicProfileMemberSummary | null {
  if (!profile.memberId || typeof profile.memberId === 'string') return null;
  return profile.memberId;
}

function getMemberName(profile: IMemberPublicProfile): string {
  const m = getMemberSummary(profile);
  if (!m) return 'عضو نامشخص';
  const name = `${m.firstName || ''} ${m.lastName || ''}`.trim();
  return name || m.memberCode || 'عضو';
}

function getMemberIdStr(profile: IMemberPublicProfile): string {
  if (typeof profile.memberId === 'string') return profile.memberId;
  return profile.memberId?._id || '';
}

function getStatusBadge(status: PublicProfileVerificationStatus) {
  if (status === 'APPROVED') {
    return {
      label: 'تائید شده',
      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    };
  }
  if (status === 'REJECTED') {
    return {
      label: 'رد شده',
      classes: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
    };
  }
  return {
    label: 'در انتظار تائید',
    classes: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  };
}

function getPublicUrl(profile: IMemberPublicProfile): string {
  const m = getMemberSummary(profile);
  const identifier = profile.slug || m?.memberCode || getMemberIdStr(profile);
  return `/p/${identifier}`;
}

async function loadProfiles() {
  isLoading.value = true;
  try {
    const res = await publicProfileApi.getAllPublicProfiles();
    if (res.success && Array.isArray(res.data)) {
      profilesList.value = res.data;
      const pendingCount = res.data.filter((p) => p.verificationStatus === 'PENDING').length;
      deskStore.setPendingPublicProfilesCount(pendingCount);
    }
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در دریافت لیست پروفایل‌های عمومی'));
  } finally {
    isLoading.value = false;
  }
}

const stats = computed(() => {
  const all = profilesList.value;
  return {
    total: all.length,
    pending: all.filter((p) => p.verificationStatus === 'PENDING').length,
    approved: all.filter((p) => p.verificationStatus === 'APPROVED').length,
    rejected: all.filter((p) => p.verificationStatus === 'REJECTED').length,
  };
});

const filteredProfiles = computed(() => {
  const q = search.value.trim().toLowerCase();
  return profilesList.value.filter((p) => {
    if (selectedStatus.value && p.verificationStatus !== selectedStatus.value) {
      return false;
    }
    if (selectedActive.value === 'true' && !p.isActive) return false;
    if (selectedActive.value === 'false' && p.isActive) return false;

    if (q) {
      const m = getMemberSummary(p);
      const haystack = [
        p.activityTitle,
        p.shortDescription,
        p.slug,
        m?.firstName,
        m?.lastName,
        m?.memberCode,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
});

const totalPages = computed(() => Math.max(1, Math.ceil(filteredProfiles.value.length / pageSize.value)));

const paginatedProfiles = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value;
  return filteredProfiles.value.slice(start, start + pageSize.value);
});

watch([selectedStatus, selectedActive, search], () => {
  currentPage.value = 1;
});

const activeChangedFields = computed<Set<string>>(() => {
  const list = activeProfile.value?.pendingChanges || [];
  return new Set(list.map((c) => c.field));
});

function isFieldChanged(field: string): boolean {
  return activeChangedFields.value.has(field);
}

function openReviewModal(profile: IMemberPublicProfile) {
  activeProfile.value = profile;
  showRejectBox.value = false;
  rejectionReason.value = profile.rejectionReason || '';
  approvalComment.value = '';
  isPreviewModalOpen.value = true;
}

function openHistoryModal(profile: IMemberPublicProfile) {
  historyProfile.value = profile;
  isHistoryModalOpen.value = true;
}

function openEditInDrawer(profile: IMemberPublicProfile) {
  const memberId = getMemberIdStr(profile);
  if (!memberId) return;
  selectedMemberIdForDrawer.value = memberId;
  isMemberDrawerOpen.value = true;
}

async function handleVerify(status: 'APPROVED' | 'REJECTED') {
  if (!activeProfile.value) return;
  if (status === 'REJECTED' && !rejectionReason.value.trim()) {
    notificationStore.error('وارد کردن دلیل رد پروفایل عمومی الزامی است');
    return;
  }

  isVerifying.value = true;
  try {
    await publicProfileApi.verifyPublicProfileGlobal(activeProfile.value._id, {
      status,
      rejectionReason: status === 'REJECTED' ? rejectionReason.value.trim() : undefined,
      comment: approvalComment.value.trim() || undefined,
    });
    notificationStore.success(
      status === 'APPROVED'
        ? 'پروفایل عمومی با موفقیت تائید و منتشر شد'
        : 'پروفایل عمومی رد شد و دلیل آن ثبت گردید'
    );
    isPreviewModalOpen.value = false;
    await loadProfiles();
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در ثبت وضعیت بررسی'));
  } finally {
    isVerifying.value = false;
  }
}

async function handleToggleActive(profile: IMemberPublicProfile) {
  try {
    await publicProfileApi.updatePublicProfileGlobal(profile._id, {
      activityTitle: profile.activityTitle,
      shortDescription: profile.shortDescription,
      fullDescription: profile.fullDescription,
      slug: profile.slug,
      city: profile.city,
      contactEmail: profile.contactEmail,
      website: profile.website,
      resumeItems: profile.resumeItems || [],
      isActive: !profile.isActive,
    });
    notificationStore.success(
      !profile.isActive ? 'نمایش عمومی پروفایل فعال شد' : 'نمایش عمومی پروفایل غیرفعال شد'
    );
    await loadProfiles();
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در تغییر وضعیت نمایش'));
  }
}

async function confirmDelete() {
  if (!profileToDelete.value) return;
  isDeleting.value = true;
  try {
    await publicProfileApi.deletePublicProfileGlobal(profileToDelete.value._id);
    notificationStore.success('پروفایل عمومی با موفقیت حذف شد');
    profileToDelete.value = null;
    await loadProfiles();
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در حذف پروفایل عمومی'));
  } finally {
    isDeleting.value = false;
  }
}

function getRowActions(profile: IMemberPublicProfile): ActionItem[] {
  const actions: ActionItem[] = [
    {
      label: 'ویرایش کامل پروفایل',
      icon: Edit2,
      onClick: () => openEditInDrawer(profile),
    },
    {
      label: 'تاریخچه بررسی',
      icon: History,
      onClick: () => openHistoryModal(profile),
    },
    {
      label: profile.isActive ? 'غیرفعال کردن نمایش عمومی' : 'فعال کردن نمایش عمومی',
      icon: Power,
      onClick: () => handleToggleActive(profile),
    },
  ];

  if (profile.verificationStatus === 'APPROVED' && profile.isActive) {
    actions.push({
      label: 'مشاهده صفحه عمومی',
      icon: ExternalLink,
      onClick: () => window.open(getPublicUrl(profile), '_blank', 'noopener,noreferrer'),
    });
  }

  actions.push({
    label: 'حذف پروفایل عمومی',
    icon: Trash2,
    danger: true,
    divider: true,
    onClick: () => {
      profileToDelete.value = profile;
    },
  });

  return actions;
}

onMounted(() => {
  loadProfiles();
});
</script>

<template>
  <div class="space-y-6" dir="rtl">
    <!-- Header -->
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex items-center gap-3">
        <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Globe class="h-6 w-6" />
        </div>
        <div>
          <h1 class="text-lg font-extrabold text-on-surface sm:text-xl">
            کارتابل بررسی پروفایل‌های عمومی اعضا
          </h1>
          <p class="mt-0.5 text-xs text-on-surface-variant">
            بررسی، تائید، رد و مدیریت صفحات شخصی و رزومه عمومی اعضای سازمان
          </p>
        </div>
      </div>

      <Button variant="outline" size="sm" :loading="isLoading" @click="loadProfiles">
        <RefreshCw class="h-4 w-4 ml-1.5" />
        بروزرسانی لیست
      </Button>
    </div>

    <!-- Summary KPI Strip -->
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <button
        type="button"
        :class="[
          'cursor-pointer rounded-2xl border p-4 text-right transition',
          selectedStatus === 'PENDING'
            ? 'border-amber-400 bg-amber-50/70 dark:border-amber-600 dark:bg-amber-950/30'
            : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low dark:bg-surface-container',
        ]"
        @click="selectedStatus = 'PENDING'"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-amber-700 dark:text-amber-300">در انتظار بررسی</span>
          <Clock class="h-4 w-4 text-amber-500" />
        </div>
        <p class="mt-2 text-2xl font-black tabular-nums text-on-surface">
          {{ toPersianDigits(stats.pending) }}
        </p>
      </button>

      <button
        type="button"
        :class="[
          'cursor-pointer rounded-2xl border p-4 text-right transition',
          selectedStatus === 'APPROVED'
            ? 'border-emerald-400 bg-emerald-50/70 dark:border-emerald-600 dark:bg-emerald-950/30'
            : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low dark:bg-surface-container',
        ]"
        @click="selectedStatus = 'APPROVED'"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-emerald-700 dark:text-emerald-300">تائید و منتشر شده</span>
          <CheckCircle2 class="h-4 w-4 text-emerald-500" />
        </div>
        <p class="mt-2 text-2xl font-black tabular-nums text-on-surface">
          {{ toPersianDigits(stats.approved) }}
        </p>
      </button>

      <button
        type="button"
        :class="[
          'cursor-pointer rounded-2xl border p-4 text-right transition',
          selectedStatus === 'REJECTED'
            ? 'border-rose-400 bg-rose-50/70 dark:border-rose-600 dark:bg-rose-950/30'
            : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low dark:bg-surface-container',
        ]"
        @click="selectedStatus = 'REJECTED'"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-rose-700 dark:text-rose-300">رد شده</span>
          <XCircle class="h-4 w-4 text-rose-500" />
        </div>
        <p class="mt-2 text-2xl font-black tabular-nums text-on-surface">
          {{ toPersianDigits(stats.rejected) }}
        </p>
      </button>

      <button
        type="button"
        :class="[
          'cursor-pointer rounded-2xl border p-4 text-right transition',
          selectedStatus === ''
            ? 'border-primary bg-primary/5'
            : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low dark:bg-surface-container',
        ]"
        @click="selectedStatus = ''"
      >
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-on-surface-variant">کل پروفایل‌ها</span>
          <Globe class="h-4 w-4 text-primary" />
        </div>
        <p class="mt-2 text-2xl font-black tabular-nums text-on-surface">
          {{ toPersianDigits(stats.total) }}
        </p>
      </button>
    </div>

    <!-- Filters Bar -->
    <div class="grid grid-cols-1 gap-3 rounded-2xl border border-outline-variant bg-surface-container-lowest p-4 dark:bg-surface-container md:grid-cols-4">
      <div class="md:col-span-2">
        <Input
          v-model="search"
          placeholder="جستجو بر اساس نام عضو، کد عضویت، عنوان فعالیت یا آدرس..."
        >
          <template #prefix>
            <Search class="h-4 w-4 text-slate-400" />
          </template>
        </Input>
      </div>
      <Select v-model="selectedStatus" :options="statusFilterOptions" />
      <Select v-model="selectedActive" :options="activeFilterOptions" />
    </div>

    <!-- Table -->
    <div class="overflow-hidden rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container">
      <div v-if="isLoading" class="p-8 space-y-3">
        <div v-for="i in 5" :key="i" class="h-14 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"></div>
      </div>

      <EmptyState
        v-else-if="filteredProfiles.length === 0"
        title="موردی یافت نشد"
        description="پروفایل عمومی مطابق با فیلترهای انتخابی شما وجود ندارد."
      />

      <div v-else class="overflow-x-auto">
        <table class="w-full text-right text-sm">
          <thead class="border-b border-outline-variant bg-surface-container-low text-xs font-bold text-on-surface-variant">
            <tr>
              <th class="px-4 py-3.5">عضو</th>
              <th class="px-4 py-3.5">عنوان فعالیت و توضیحات کوتاه</th>
              <th class="px-4 py-3.5 text-center">آیتم رزومه</th>
              <th class="px-4 py-3.5 text-center">وضعیت بررسی</th>
              <th class="px-4 py-3.5 text-center">آخرین بروزرسانی</th>
              <th class="px-4 py-3.5 text-left">عملیات</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-outline-variant/60">
            <tr
              v-for="item in paginatedProfiles"
              :key="item._id"
              class="transition hover:bg-surface-container-low/60"
            >
              <!-- Member -->
              <td class="px-4 py-3.5">
                <div class="flex items-center gap-3">
                  <MemberAvatar
                    :profile-image="getMemberSummary(item)?.profileImage"
                    :full-name="getMemberName(item)"
                    size="sm"
                    shape="rounded"
                  />
                  <div class="min-w-0">
                    <p class="truncate font-bold text-on-surface">
                      {{ getMemberName(item) }}
                    </p>
                    <p class="text-[11px] tabular-nums text-on-surface-variant">
                      کد: {{ toPersianDigits(getMemberSummary(item)?.memberCode || '-') }}
                    </p>
                  </div>
                </div>
              </td>

              <!-- Activity Title & Short Description -->
              <td class="px-4 py-3.5 max-w-xs">
                <div class="flex items-center gap-2.5">
                  <img
                    v-if="item.logoImage"
                    :src="resolvePhotoUrl(item.logoImage)"
                    :alt="item.activityTitle"
                    class="h-9 w-9 shrink-0 rounded-lg border border-outline-variant object-cover"
                  />
                  <div class="min-w-0">
                    <p class="truncate font-bold text-on-surface">
                      {{ item.activityTitle }}
                    </p>
                    <p class="truncate text-xs text-on-surface-variant">
                      {{ item.shortDescription || 'بدون توضیحات کوتاه' }}
                    </p>
                  </div>
                </div>
              </td>

              <!-- Resume count -->
              <td class="px-4 py-3.5 text-center">
                <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold tabular-nums text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Briefcase class="h-3 w-3" />
                  {{ toPersianDigits((item.resumeItems || []).length) }}
                </span>
              </td>

              <!-- Verification Status -->
              <td class="px-4 py-3.5 text-center">
                <div class="inline-flex flex-col items-center gap-1">
                  <span
                    :class="[
                      'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                      getStatusBadge(item.verificationStatus).classes,
                    ]"
                  >
                    {{ getStatusBadge(item.verificationStatus).label }}
                  </span>
                  <span
                    v-if="item.pendingChanges && item.pendingChanges.length > 0"
                    class="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:ring-indigo-800"
                  >
                    <FileDiff class="h-3 w-3" />
                    {{ toPersianDigits(item.pendingChanges.length) }} مورد ویرایش‌شده
                  </span>
                  <span
                    v-else-if="item.verificationStatus === 'PENDING' && !item.lastApprovedSnapshot"
                    class="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:bg-sky-950/50 dark:text-sky-300"
                  >
                    <Sparkles class="h-3 w-3" />
                    ثبت اولیه
                  </span>
                  <span
                    v-if="!item.isActive"
                    class="text-[10px] font-semibold text-slate-400"
                  >
                    (غیرفعال)
                  </span>
                </div>
              </td>

              <!-- Updated At -->
              <td class="px-4 py-3.5 text-center text-xs tabular-nums text-on-surface-variant">
                {{ formatPersianDate(item.updatedAt) }}
              </td>

              <!-- Actions -->
              <td class="px-4 py-3.5">
                <div class="flex items-center justify-end">
                  <TableActions
                    primary-label="بررسی و تائید"
                    :primary-icon="Eye"
                    primary-variant="primary"
                    :items="getRowActions(item)"
                    @primary="openReviewModal(item)"
                  />
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="totalPages > 1"
        class="border-t border-outline-variant px-4 py-3"
      >
        <Pagination
          :page="currentPage"
          :total-pages="totalPages"
          :total="filteredProfiles.length"
          :limit="pageSize"
          @update:page="currentPage = $event"
        />
      </div>
    </div>

    <!-- Review & Preview Modal -->
    <Modal
      :open="isPreviewModalOpen"
      title="بررسی و پیش‌نمایش پروفایل عمومی عضو"
      size="xl"
      @update:open="isPreviewModalOpen = $event"
    >
      <div v-if="activeProfile" class="space-y-5" dir="rtl">
        <!-- Diff / Changes Summary Panel for Expert Review -->
        <div
          v-if="activeProfile.pendingChanges && activeProfile.pendingChanges.length > 0"
          class="rounded-2xl border-2 border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-800/70 dark:bg-indigo-950/25 space-y-3.5"
        >
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 pb-3 dark:border-indigo-800/60">
            <div class="flex items-center gap-2">
              <div class="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <FileDiff class="h-4 w-4" />
              </div>
              <div>
                <h4 class="text-xs font-extrabold text-indigo-950 dark:text-indigo-200 sm:text-sm">
                  موارد ویرایش‌شده توسط عضو ({{ toPersianDigits(activeProfile.pendingChanges.length) }} مورد)
                </h4>
                <p class="text-[11px] text-indigo-700/90 dark:text-indigo-300/80">
                  مقایسه تغییرات جدید با نسخه قبلی برای بررسی سریع‌تر کارشناس
                </p>
              </div>
            </div>

            <div class="flex flex-wrap items-center gap-1.5">
              <span
                v-for="ch in activeProfile.pendingChanges"
                :key="ch.field"
                class="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-200 dark:bg-indigo-950 dark:text-indigo-200 dark:ring-indigo-700"
              >
                {{ ch.label }}
              </span>
            </div>
          </div>

          <div class="max-h-72 space-y-3 overflow-y-auto pl-1">
            <div
              v-for="change in activeProfile.pendingChanges"
              :key="change.field"
              class="rounded-xl border border-slate-200/90 bg-white p-3.5 shadow-2xs dark:border-slate-700 dark:bg-slate-900"
            >
              <div class="mb-2 flex items-center justify-between gap-2">
                <span class="text-xs font-bold text-slate-900 dark:text-white">
                  {{ change.label }}
                </span>
                <span class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  ویرایش شده
                </span>
              </div>

              <!-- Text Field Diff -->
              <div
                v-if="change.type === 'text'"
                class="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
              >
                <div class="rounded-lg border border-rose-200/80 bg-rose-50/70 p-2.5 dark:border-rose-900/60 dark:bg-rose-950/30">
                  <p class="mb-1 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                    قبل از ویرایش:
                  </p>
                  <p class="whitespace-pre-line text-xs leading-relaxed text-rose-950/85 line-through decoration-rose-400/70 dark:text-rose-200/85">
                    {{ change.oldValue || '(خالی)' }}
                  </p>
                </div>

                <div class="rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
                  <p class="mb-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    مقدار جدید:
                  </p>
                  <p class="whitespace-pre-line text-xs leading-relaxed font-medium text-emerald-950 dark:text-emerald-100">
                    {{ change.newValue || '(حذف شده)' }}
                  </p>
                </div>
              </div>

              <!-- Image Field Diff -->
              <div
                v-else-if="change.type === 'image'"
                class="grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                <div class="rounded-lg border border-rose-200/80 bg-rose-50/50 p-2.5 dark:border-rose-900/60 dark:bg-rose-950/20">
                  <p class="mb-1.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                    تصویر قبلی:
                  </p>
                  <img
                    v-if="change.oldValue"
                    :src="resolvePhotoUrl(change.oldValue)"
                    :alt="change.label"
                    class="h-24 w-full rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                  />
                  <div v-else class="flex h-24 items-center justify-center rounded-lg border border-dashed border-rose-200 text-[11px] text-rose-400">
                    تصویری ثبت نشده بود
                  </div>
                </div>

                <div class="rounded-lg border border-emerald-200/80 bg-emerald-50/50 p-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/20">
                  <p class="mb-1.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    تصویر جدید:
                  </p>
                  <img
                    v-if="change.newValue"
                    :src="resolvePhotoUrl(change.newValue)"
                    :alt="change.label"
                    class="h-24 w-full rounded-lg border border-emerald-300 object-cover dark:border-emerald-700"
                  />
                  <div v-else class="flex h-24 items-center justify-center rounded-lg border border-dashed border-emerald-200 text-[11px] text-rose-500">
                    تصویر حذف شده است
                  </div>
                </div>
              </div>

              <!-- Resume Items Diff -->
              <div
                v-else-if="change.type === 'resume' && change.resumeDiff"
                class="space-y-2.5 text-xs"
              >
                <!-- Added resume items -->
                <div
                  v-for="(addedItem, aIdx) in change.resumeDiff.added"
                  :key="`add-${aIdx}`"
                  class="rounded-lg border border-emerald-200 bg-emerald-50/70 p-2.5 dark:border-emerald-800/70 dark:bg-emerald-950/30"
                >
                  <div class="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-200">
                    <Plus class="h-3.5 w-3.5 shrink-0" />
                    <span>افزوده شد: {{ addedItem.title }}</span>
                    <span v-if="addedItem.organization" class="font-normal opacity-80">({{ addedItem.organization }})</span>
                  </div>
                  <p v-if="addedItem.description" class="mt-1 text-[11px] text-emerald-900/80 dark:text-emerald-200/80">
                    {{ addedItem.description }}
                  </p>
                </div>

                <!-- Modified resume items -->
                <div
                  v-for="(mod, mIdx) in change.resumeDiff.modified"
                  :key="`mod-${mIdx}`"
                  class="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5 dark:border-amber-800/70 dark:bg-amber-950/30 space-y-1.5"
                >
                  <p class="font-bold text-amber-900 dark:text-amber-200">
                    ویرایش آیتم رزومه:
                  </p>
                  <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 text-[11px]">
                    <div class="rounded bg-white/80 p-2 text-rose-800 dark:bg-slate-900/70 dark:text-rose-300">
                      <span class="font-bold block mb-0.5">قبل:</span>
                      <div class="font-semibold">{{ mod.before.title }}</div>
                      <div v-if="mod.before.organization">{{ mod.before.organization }}</div>
                      <div v-if="mod.before.description" class="mt-0.5 opacity-85">{{ mod.before.description }}</div>
                    </div>
                    <div class="rounded bg-white/80 p-2 text-emerald-800 dark:bg-slate-900/70 dark:text-emerald-300">
                      <span class="font-bold block mb-0.5">بعد:</span>
                      <div class="font-semibold">{{ mod.after.title }}</div>
                      <div v-if="mod.after.organization">{{ mod.after.organization }}</div>
                      <div v-if="mod.after.description" class="mt-0.5 opacity-85">{{ mod.after.description }}</div>
                    </div>
                  </div>
                </div>

                <!-- Removed resume items -->
                <div
                  v-for="(remItem, rIdx) in change.resumeDiff.removed"
                  :key="`rem-${rIdx}`"
                  class="rounded-lg border border-rose-200 bg-rose-50/70 p-2.5 dark:border-rose-800/70 dark:bg-rose-950/30"
                >
                  <div class="flex items-center gap-1.5 font-bold text-rose-800 line-through dark:text-rose-200">
                    <Minus class="h-3.5 w-3.5 shrink-0" />
                    <span>حذف شد: {{ remItem.title }}</span>
                    <span v-if="remItem.organization" class="font-normal opacity-80">({{ remItem.organization }})</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          v-else-if="activeProfile.verificationStatus === 'PENDING' && !activeProfile.lastApprovedSnapshot"
          class="flex items-center gap-2.5 rounded-xl border border-sky-200 bg-sky-50/70 px-4 py-2.5 text-xs font-medium text-sky-800 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-300"
        >
          <Sparkles class="h-4 w-4 shrink-0" />
          <span>ثبت اولیه: این پروفایل برای اولین بار توسط عضو ثبت شده است.</span>
        </div>

        <!-- Preview Banner + Logo -->
        <div class="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
          <div class="relative h-36 w-full bg-gradient-to-l from-blue-900 via-indigo-900 to-slate-900">
            <img
              v-if="activeProfile.bannerImage"
              :src="resolvePhotoUrl(activeProfile.bannerImage)"
              alt="بنر هدر"
              class="h-full w-full object-cover"
            />
            <span
              v-if="isFieldChanged('bannerImage')"
              class="absolute top-2.5 left-2.5 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm"
            >
              بنر ویرایش شده
            </span>
          </div>
          <div class="flex flex-col gap-3 bg-white p-4 dark:bg-slate-900 sm:flex-row sm:items-end">
            <div class="relative -mt-12 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-md dark:border-slate-900 dark:bg-slate-800">
              <img
                v-if="activeProfile.logoImage"
                :src="resolvePhotoUrl(activeProfile.logoImage)"
                alt="لوگو"
                class="h-full w-full object-cover"
              />
              <Globe v-else class="h-8 w-8 text-slate-400" />
              <span
                v-if="isFieldChanged('logoImage')"
                class="absolute bottom-0 inset-x-0 bg-amber-500/95 text-center text-[9px] font-bold text-white py-0.5"
              >
                جدید
              </span>
            </div>
            <div class="min-w-0 flex-1">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="text-base font-extrabold text-slate-900 dark:text-white">
                  {{ activeProfile.activityTitle }}
                </h3>
                <span
                  v-if="isFieldChanged('activityTitle')"
                  class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                >
                  عنوان ویرایش شده
                </span>
                <span
                  :class="[
                    'rounded-full border px-2.5 py-0.5 text-[11px] font-bold',
                    getStatusBadge(activeProfile.verificationStatus).classes,
                  ]"
                >
                  {{ getStatusBadge(activeProfile.verificationStatus).label }}
                </span>
              </div>
              <p class="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {{ activeProfile.shortDescription || 'بدون توضیحات کوتاه' }}
                <span
                  v-if="isFieldChanged('shortDescription')"
                  class="mr-1.5 inline-block rounded-full bg-amber-100 px-2 py-0.2 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                >
                  ویرایش شده
                </span>
              </p>
              <p class="mt-1 text-[11px] text-slate-400">
                عضو: {{ getMemberName(activeProfile) }} (کد {{ toPersianDigits(getMemberSummary(activeProfile)?.memberCode || '-') }})
                <span v-if="activeProfile.slug"> · آدرس: /p/{{ activeProfile.slug }}</span>
              </p>
            </div>
          </div>
        </div>

        <!-- Full Description -->
        <div
          :class="[
            'rounded-xl border p-4',
            isFieldChanged('fullDescription')
              ? 'border-amber-300 bg-amber-50/40 dark:border-amber-700/70 dark:bg-amber-950/20'
              : 'border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-800/40',
          ]"
        >
          <div class="mb-2 flex items-center gap-2">
            <h4 class="text-xs font-bold text-slate-700 dark:text-slate-200">
              توضیحات کامل فعالیت
            </h4>
            <span
              v-if="isFieldChanged('fullDescription')"
              class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
            >
              ویرایش شده
            </span>
          </div>
          <p class="whitespace-pre-line text-xs leading-7 text-slate-700 dark:text-slate-300">
            {{ activeProfile.fullDescription || 'توضیحات کاملی ثبت نشده است.' }}
          </p>
        </div>

        <!-- Resume Items -->
        <div class="space-y-2.5">
          <div class="flex items-center gap-2">
            <h4 class="text-xs font-bold text-slate-700 dark:text-slate-200">
              آیتم‌های رزومه ({{ toPersianDigits((activeProfile.resumeItems || []).length) }})
            </h4>
            <span
              v-if="isFieldChanged('resumeItems')"
              class="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
            >
              تغییر یافته
            </span>
          </div>
          <div
            v-if="!activeProfile.resumeItems || activeProfile.resumeItems.length === 0"
            class="rounded-xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-400 dark:border-slate-700"
          >
            آیتم رزومه‌ای ثبت نشده است.
          </div>
          <div v-else class="max-h-60 space-y-2 overflow-y-auto pl-1">
            <div
              v-for="(r, idx) in activeProfile.resumeItems"
              :key="r._id || idx"
              class="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/60"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span class="text-xs font-bold text-slate-900 dark:text-white">{{ r.title }}</span>
                  <span
                    :class="[
                      'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                      RESUME_CATEGORY_META[r.category]?.colorClass || RESUME_CATEGORY_META.OTHER.colorClass,
                    ]"
                  >
                    {{ RESUME_CATEGORY_META[r.category]?.label || r.category }}
                  </span>
                </div>
                <span v-if="r.startDate || r.endDate || r.isCurrent" class="flex items-center gap-1 text-[11px] text-slate-500">
                  <Calendar class="h-3 w-3" />
                  {{ toPersianDigits(r.startDate || '') }}
                  <template v-if="r.startDate && (r.endDate || r.isCurrent)"> تا </template>
                  {{ r.isCurrent ? 'اکنون' : toPersianDigits(r.endDate || '') }}
                </span>
              </div>
              <p v-if="r.organization" class="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
                <Building2 class="h-3 w-3" />
                {{ r.organization }}
              </p>
              <p v-if="r.description" class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {{ r.description }}
              </p>
            </div>
          </div>
        </div>

        <!-- Reject Reason Box (toggleable) -->
        <div
          v-if="showRejectBox"
          class="rounded-xl border border-rose-200 bg-rose-50/70 p-4 dark:border-rose-800/60 dark:bg-rose-950/30 space-y-2.5"
        >
          <label class="block text-xs font-bold text-rose-800 dark:text-rose-200">
            دلیل رد پروفایل عمومی (الزامی - برای عضو نمایش داده می‌شود)
          </label>
          <textarea
            v-model="rejectionReason"
            rows="3"
            placeholder="موارد نیازمند اصلاح را بنویسید..."
            class="w-full rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-rose-500 focus:outline-none dark:border-rose-800 dark:bg-slate-900 dark:text-white"
          ></textarea>
          <div class="flex items-center justify-end gap-2">
            <Button size="sm" variant="secondary" @click="showRejectBox = false">انصراف</Button>
            <Button size="sm" variant="danger" :loading="isVerifying" @click="handleVerify('REJECTED')">
              ثبت رد پروفایل
            </Button>
          </div>
        </div>

        <!-- Modal Action Footer -->
        <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <Button
            size="sm"
            variant="outline"
            @click="isPreviewModalOpen = false; openEditInDrawer(activeProfile);"
          >
            <Edit2 class="h-3.5 w-3.5 ml-1" />
            ویرایش کامل توسط مدیر
          </Button>

          <div class="flex flex-wrap items-center gap-2">
            <Button
              v-if="!showRejectBox"
              size="sm"
              variant="danger"
              :disabled="isVerifying"
              @click="showRejectBox = true"
            >
              <XCircle class="h-4 w-4 ml-1" />
              رد کردن
            </Button>
            <Button
              size="sm"
              variant="primary"
              :loading="isVerifying"
              @click="handleVerify('APPROVED')"
            >
              <ShieldCheck class="h-4 w-4 ml-1" />
              تائید و انتشار عمومی
            </Button>
          </div>
        </div>
      </div>
    </Modal>

    <!-- Verification History Modal -->
    <Modal
      :open="isHistoryModalOpen"
      title="تاریخچه بررسی پروفایل عمومی"
      size="md"
      @update:open="isHistoryModalOpen = $event"
    >
      <div v-if="historyProfile" class="space-y-3" dir="rtl">
        <div
          v-if="!historyProfile.verificationLogs || historyProfile.verificationLogs.length === 0"
          class="py-6 text-center text-xs text-slate-400"
        >
          تاریخچه‌ای ثبت نشده است.
        </div>
        <div
          v-for="(log, idx) in [...(historyProfile.verificationLogs || [])].reverse()"
          :key="log._id || idx"
          class="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/40"
        >
          <div class="flex items-center justify-between gap-2">
            <span
              :class="[
                'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                getStatusBadge(log.toStatus).classes,
              ]"
            >
              {{ getStatusBadge(log.toStatus).label }}
            </span>
            <span class="text-[11px] tabular-nums text-slate-500">
              {{ formatPersianDate(log.changedAt) }}
            </span>
          </div>
          <p v-if="log.comment" class="mt-2 leading-relaxed text-slate-700 dark:text-slate-300">
            {{ log.comment }}
          </p>
          <p
            v-if="log.changedBy && typeof log.changedBy === 'object'"
            class="mt-1 text-[10px] text-slate-400"
          >
            توسط: {{ log.changedBy.firstName }} {{ log.changedBy.lastName }}
          </p>
        </div>
      </div>
    </Modal>

    <!-- Member Detail Drawer (Full Admin Edit on Public Profile Tab) -->
    <MemberDetailDrawer
      :open="isMemberDrawerOpen"
      :member-id="selectedMemberIdForDrawer"
      initial-tab="public-profile"
      @update:open="isMemberDrawerOpen = $event"
      @updated="loadProfiles"
    />

    <!-- Delete Confirm Dialog -->
    <ConfirmDialog
      :open="Boolean(profileToDelete)"
      title="حذف پروفایل عمومی"
      description="آیا از حذف کامل پروفایل عمومی این عضو اطمینان دارید؟ تصاویر بنر و لوگو نیز حذف خواهند شد."
      confirm-text="حذف پروفایل"
      variant="danger"
      :loading="isDeleting"
      @confirm="confirmDelete"
      @cancel="profileToDelete = null"
    />
  </div>
</template>
