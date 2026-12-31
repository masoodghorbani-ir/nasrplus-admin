<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue';
import { publicProfileApi } from '@/api';
import { useNotificationStore, useDeskStore } from '@/stores';
import { resolvePhotoUrl } from '@/services/member-photo.service';
import { extractErrorMessage } from '@/utils/errors';
import { toPersianDigits, formatPersianDate } from '@/utils/formatters';
import {
  RESUME_CATEGORY_META,
  type IMemberPublicProfile,
  type IResumeItem,
  type Member,
  type ResumeItemCategory,
} from '@/types';
import { Button, Input, Select, Modal } from '@/components/ui';
import {
  Globe,
  Image as ImageIcon,
  Upload,
  Trash2,
  Plus,
  ChevronUp,
  ChevronDown,
  CheckCircle2,
  Clock,
  XCircle,
  ExternalLink,
  Copy,
  Check,
  Briefcase,
  Sparkles,
  Link2,
  Save,
  AlertCircle,
  Power,
} from 'lucide-vue-next';

interface Props {
  memberId: string;
  member?: Member | null;
  isAdminMode?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  member: null,
  isAdminMode: false,
});

const emit = defineEmits<{
  (e: 'updated'): void;
}>();

const notificationStore = useNotificationStore();
const deskStore = useDeskStore();

const isLoading = ref(false);
const isSaving = ref(false);
const isUploadingBanner = ref(false);
const isUploadingLogo = ref(false);
const isVerifying = ref(false);
const copiedLink = ref(false);
const mediaTimestamp = ref(Date.now());

const profile = ref<IMemberPublicProfile | null>(null);

// Form fields
const activityTitle = ref('');
const shortDescription = ref('');
const fullDescription = ref('');
const slug = ref('');
const city = ref('');
const contactEmail = ref('');
const website = ref('');
const isActive = ref(true);
const resumeItems = ref<IResumeItem[]>([]);

// Pending local media files (used when profile hasn't been created yet)
const pendingBannerFile = ref<File | null>(null);
const pendingBannerPreview = ref<string>('');
const pendingLogoFile = ref<File | null>(null);
const pendingLogoPreview = ref<string>('');

const bannerInputRef = ref<HTMLInputElement | null>(null);
const logoInputRef = ref<HTMLInputElement | null>(null);

// Admin quick reject modal
const isRejectModalOpen = ref(false);
const rejectReasonInput = ref('');

// Member submission success confirmation modal
const isSubmitSuccessModalOpen = ref(false);

const categoryOptions = (Object.keys(RESUME_CATEGORY_META) as ResumeItemCategory[]).map(
  (key) => ({
    label: RESUME_CATEGORY_META[key].label,
    value: key,
  })
);

const bannerDisplayUrl = computed(() => {
  if (pendingBannerPreview.value) return pendingBannerPreview.value;
  if (profile.value?.bannerImage) {
    return resolvePhotoUrl(profile.value.bannerImage, mediaTimestamp.value);
  }
  return '';
});

const logoDisplayUrl = computed(() => {
  if (pendingLogoPreview.value) return pendingLogoPreview.value;
  if (profile.value?.logoImage) {
    return resolvePhotoUrl(profile.value.logoImage, mediaTimestamp.value);
  }
  return '';
});

const publicIdentifier = computed(() => {
  const cleanSlug = slug.value.trim().toLowerCase();
  if (cleanSlug) return cleanSlug;
  if (profile.value?.slug) return profile.value.slug;
  return props.member?.memberCode || props.memberId;
});

const publicProfilePath = computed(() => `/p/${publicIdentifier.value}`);

const publicProfileFullUrl = computed(() => {
  if (typeof window === 'undefined') return publicProfilePath.value;
  return `${window.location.origin}${publicProfilePath.value}`;
});

const isPubliclyLive = computed(
  () =>
    profile.value?.verificationStatus === 'APPROVED' &&
    profile.value?.isActive !== false
);

function populateForm(data: IMemberPublicProfile | null) {
  profile.value = data;
  if (data) {
    activityTitle.value = data.activityTitle || '';
    shortDescription.value = data.shortDescription || '';
    fullDescription.value = data.fullDescription || '';
    slug.value = data.slug || '';
    city.value = data.city || '';
    contactEmail.value = data.contactEmail || '';
    website.value = data.website || '';
    isActive.value = data.isActive !== false;
    resumeItems.value = Array.isArray(data.resumeItems)
      ? data.resumeItems.map((item, idx) => ({
          _id: item._id,
          title: item.title || '',
          organization: item.organization || '',
          category: item.category || 'WORK',
          startDate: item.startDate || '',
          endDate: item.endDate || '',
          isCurrent: Boolean(item.isCurrent),
          description: item.description || '',
          order: item.order ?? idx,
        }))
      : [];
  } else {
    activityTitle.value = '';
    shortDescription.value = '';
    fullDescription.value = '';
    slug.value = '';
    city.value = '';
    contactEmail.value = (props.member as any)?.email || '';
    website.value = '';
    isActive.value = true;
    resumeItems.value = [];
  }
}

async function fetchPublicProfile() {
  if (!props.memberId) return;
  isLoading.value = true;
  try {
    const res = await publicProfileApi.getMemberPublicProfile(props.memberId);
    populateForm(res.data || null);
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در دریافت اطلاعات پروفایل عمومی'));
  } finally {
    isLoading.value = false;
  }
}

function validateImageFile(file: File): boolean {
  const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!validTypes.includes(file.type)) {
    notificationStore.error('فقط فرمت‌های تصویری JPG، PNG و WebP مجاز هستند');
    return false;
  }
  if (file.size > 5 * 1024 * 1024) {
    notificationStore.error('حداکثر حجم مجاز تصویر ۵ مگابایت است');
    return false;
  }
  return true;
}

async function handleBannerSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || !validateImageFile(file)) return;

  if (!profile.value) {
    if (pendingBannerPreview.value) URL.revokeObjectURL(pendingBannerPreview.value);
    pendingBannerFile.value = file;
    pendingBannerPreview.value = URL.createObjectURL(file);
    return;
  }

  isUploadingBanner.value = true;
  try {
    const res = await publicProfileApi.uploadBanner(props.memberId, file);
    if (res.data) {
      profile.value = res.data;
      mediaTimestamp.value = Date.now();
    }
    notificationStore.success('تصویر بنر هدر با موفقیت بارگذاری شد');
    emit('updated');
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در بارگذاری بنر هدر'));
  } finally {
    isUploadingBanner.value = false;
  }
}

async function handleRemoveBanner() {
  if (pendingBannerFile.value) {
    if (pendingBannerPreview.value) URL.revokeObjectURL(pendingBannerPreview.value);
    pendingBannerFile.value = null;
    pendingBannerPreview.value = '';
    return;
  }
  if (!profile.value?.bannerImage) return;

  isUploadingBanner.value = true;
  try {
    const res = await publicProfileApi.deleteBanner(props.memberId);
    if (res.data) {
      profile.value = res.data;
      mediaTimestamp.value = Date.now();
    }
    notificationStore.success('تصویر بنر هدر حذف شد');
    emit('updated');
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در حذف بنر هدر'));
  } finally {
    isUploadingBanner.value = false;
  }
}

async function handleLogoSelected(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file || !validateImageFile(file)) return;

  if (!profile.value) {
    if (pendingLogoPreview.value) URL.revokeObjectURL(pendingLogoPreview.value);
    pendingLogoFile.value = file;
    pendingLogoPreview.value = URL.createObjectURL(file);
    return;
  }

  isUploadingLogo.value = true;
  try {
    const res = await publicProfileApi.uploadLogo(props.memberId, file);
    if (res.data) {
      profile.value = res.data;
      mediaTimestamp.value = Date.now();
    }
    notificationStore.success('تصویر لوگو با موفقیت بارگذاری شد');
    emit('updated');
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در بارگذاری لوگو'));
  } finally {
    isUploadingLogo.value = false;
  }
}

async function handleRemoveLogo() {
  if (pendingLogoFile.value) {
    if (pendingLogoPreview.value) URL.revokeObjectURL(pendingLogoPreview.value);
    pendingLogoFile.value = null;
    pendingLogoPreview.value = '';
    return;
  }
  if (!profile.value?.logoImage) return;

  isUploadingLogo.value = true;
  try {
    const res = await publicProfileApi.deleteLogo(props.memberId);
    if (res.data) {
      profile.value = res.data;
      mediaTimestamp.value = Date.now();
    }
    notificationStore.success('تصویر لوگو حذف شد');
    emit('updated');
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در حذف لوگو'));
  } finally {
    isUploadingLogo.value = false;
  }
}

function addResumeItem() {
  resumeItems.value.push({
    title: '',
    organization: '',
    category: 'WORK',
    startDate: '',
    endDate: '',
    isCurrent: false,
    description: '',
    order: resumeItems.value.length,
  });
}

function removeResumeItem(index: number) {
  resumeItems.value.splice(index, 1);
}

function moveResumeItem(index: number, direction: -1 | 1) {
  const target = index + direction;
  if (target < 0 || target >= resumeItems.value.length) return;
  const arr = [...resumeItems.value];
  const temp = arr[index]!;
  arr[index] = arr[target]!;
  arr[target] = temp;
  resumeItems.value = arr;
}

async function handleSave() {
  if (!activityTitle.value.trim()) {
    notificationStore.error('وارد کردن عنوان فعالیت الزامی است');
    return;
  }

  const invalidResumeIdx = resumeItems.value.findIndex((item) => !item.title.trim());
  if (invalidResumeIdx !== -1) {
    notificationStore.error(
      `عنوان آیتم رزومه شماره ${toPersianDigits(invalidResumeIdx + 1)} الزامی است`
    );
    return;
  }

  isSaving.value = true;
  try {
    const cleanedItems: IResumeItem[] = resumeItems.value.map((item, idx) => ({
      title: item.title.trim(),
      organization: item.organization?.trim() || '',
      category: item.category || 'WORK',
      startDate: item.startDate?.trim() || '',
      endDate: item.isCurrent ? '' : (item.endDate?.trim() || ''),
      isCurrent: Boolean(item.isCurrent),
      description: item.description?.trim() || '',
      order: idx,
    }));

    const res = await publicProfileApi.upsertMemberPublicProfile(props.memberId, {
      activityTitle: activityTitle.value.trim(),
      shortDescription: shortDescription.value.trim(),
      fullDescription: fullDescription.value.trim(),
      slug: slug.value.trim().toLowerCase(),
      city: city.value.trim(),
      contactEmail: contactEmail.value.trim(),
      website: website.value.trim(),
      resumeItems: cleanedItems,
      ...(props.isAdminMode ? { isActive: isActive.value } : {}),
    });

    if (res.data) {
      populateForm(res.data);
    }

    // Upload any locally staged banner/logo files on initial creation
    if (pendingBannerFile.value) {
      const bRes = await publicProfileApi.uploadBanner(props.memberId, pendingBannerFile.value);
      if (bRes.data) populateForm(bRes.data);
      if (pendingBannerPreview.value) URL.revokeObjectURL(pendingBannerPreview.value);
      pendingBannerFile.value = null;
      pendingBannerPreview.value = '';
      mediaTimestamp.value = Date.now();
    }

    if (pendingLogoFile.value) {
      const lRes = await publicProfileApi.uploadLogo(props.memberId, pendingLogoFile.value);
      if (lRes.data) populateForm(lRes.data);
      if (pendingLogoPreview.value) URL.revokeObjectURL(pendingLogoPreview.value);
      pendingLogoFile.value = null;
      pendingLogoPreview.value = '';
      mediaTimestamp.value = Date.now();
    }

    notificationStore.success(
      props.isAdminMode
        ? 'پروفایل عمومی عضو با موفقیت ذخیره شد'
        : 'اطلاعات پروفایل عمومی ثبت شد و جهت بررسی و تائید به کارتابل کارشناس ارسال گردید'
    );
    if (props.isAdminMode) {
      deskStore.fetchPendingCounts(true);
    } else {
      isSubmitSuccessModalOpen.value = true;
    }
    emit('updated');
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در ذخیره پروفایل عمومی'));
  } finally {
    isSaving.value = false;
  }
}

async function handleAdminVerify(status: 'APPROVED' | 'REJECTED') {
  if (status === 'REJECTED' && !rejectReasonInput.value.trim()) {
    notificationStore.error('ذکر دلیل رد پروفایل عمومی الزامی است');
    return;
  }

  isVerifying.value = true;
  try {
    const res = await publicProfileApi.verifyMemberPublicProfile(props.memberId, {
      status,
      rejectionReason: status === 'REJECTED' ? rejectReasonInput.value.trim() : undefined,
    });
    if (res.data) {
      populateForm(res.data);
    }
    isRejectModalOpen.value = false;
    rejectReasonInput.value = '';
    notificationStore.success(
      status === 'APPROVED'
        ? 'پروفایل عمومی تائید شد و اکنون در دسترس عموم قرار دارد'
        : 'پروفایل عمومی رد شد و دلیل آن برای عضو ثبت گردید'
    );
    deskStore.fetchPendingCounts(true);
    emit('updated');
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در ثبت وضعیت بررسی'));
  } finally {
    isVerifying.value = false;
  }
}

async function copyPublicLink() {
  try {
    await navigator.clipboard.writeText(publicProfileFullUrl.value);
    copiedLink.value = true;
    notificationStore.success('لینک پروفایل عمومی کپی شد');
    setTimeout(() => {
      copiedLink.value = false;
    }, 2000);
  } catch {
    notificationStore.error('کپی لینک امکان‌پذیر نشد');
  }
}

function openPublicPage() {
  window.open(publicProfilePath.value, '_blank', 'noopener,noreferrer');
}

function closeSuccessModal() {
  isSubmitSuccessModalOpen.value = false;
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

watch(
  () => props.memberId,
  () => {
    fetchPublicProfile();
  }
);

onMounted(() => {
  fetchPublicProfile();
});

onBeforeUnmount(() => {
  if (pendingBannerPreview.value) URL.revokeObjectURL(pendingBannerPreview.value);
  if (pendingLogoPreview.value) URL.revokeObjectURL(pendingLogoPreview.value);
});
</script>

<template>
  <div class="space-y-6" dir="rtl">
    <!-- Loading State -->
    <div v-if="isLoading" class="space-y-4 py-8">
      <div class="h-40 w-full animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800"></div>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div class="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"></div>
        <div class="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"></div>
      </div>
    </div>

    <template v-else>
      <!-- Status Banner -->
      <div
        v-if="!profile"
        class="flex flex-col gap-3 rounded-2xl border border-blue-200/80 bg-gradient-to-l from-blue-50/90 to-indigo-50/50 p-4 dark:border-blue-800/60 dark:from-blue-950/40 dark:to-indigo-950/20 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex items-start gap-3">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
            <Globe class="h-5 w-5" />
          </div>
          <div class="space-y-1">
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">
              ساخت صفحه شخصی و رزومه عمومی
            </h3>
            <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              با تکمیل فرم زیر، یک صفحه اختصاصی شامل بنر، لوگو، معرفی کسب‌وکار و رزومه برای شما ایجاد می‌شود.
              <span v-if="!isAdminMode">
                پس از ثبت، اطلاعات توسط کارشناس بررسی و پس از تائید، برای عموم بدون نیاز به ورود قابل مشاهده خواهد بود.
              </span>
            </p>
          </div>
        </div>
      </div>

      <div
        v-else-if="profile.verificationStatus === 'APPROVED'"
        class="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 dark:border-emerald-800/60 dark:bg-emerald-950/30 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex items-start gap-3">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <CheckCircle2 class="h-5 w-5" />
          </div>
          <div class="space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                پروفایل عمومی تائید شده است
              </h3>
              <span
                v-if="!profile.isActive"
                class="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-700 dark:text-slate-200"
              >
                نمایش عمومی غیرفعال است
              </span>
            </div>
            <p class="text-xs text-emerald-800/90 dark:text-emerald-300/90">
              <span v-if="isPubliclyLive">
                این صفحه هم‌اکنون بدون نیاز به ورود برای عموم قابل مشاهده است.
              </span>
              <span v-else>
                این پروفایل تائید شده اما نمایش عمومی آن توسط مدیر غیرفعال شده است.
              </span>
              <span v-if="!isAdminMode" class="block mt-0.5 text-[11px] opacity-80">
                توجه: در صورت ویرایش مجدد اطلاعات، پروفایل جهت بررسی مجدد به کارتابل کارشناس ارسال می‌شود.
              </span>
            </p>
          </div>
        </div>

        <div v-if="isPubliclyLive" class="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200"
            @click="copyPublicLink"
          >
            <Check v-if="copiedLink" class="h-3.5 w-3.5" />
            <Copy v-else class="h-3.5 w-3.5" />
            <span>{{ copiedLink ? 'کپی شد' : 'کپی لینک' }}</span>
          </button>
          <button
            type="button"
            class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            @click="openPublicPage"
          >
            <ExternalLink class="h-3.5 w-3.5" />
            <span>مشاهده صفحه عمومی</span>
          </button>
        </div>
      </div>

      <div
        v-else-if="profile.verificationStatus === 'PENDING'"
        class="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-800/60 dark:bg-amber-950/30 sm:flex-row sm:items-center sm:justify-between"
      >
        <div class="flex items-start gap-3">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white">
            <Clock class="h-5 w-5" />
          </div>
          <div class="space-y-1">
            <h3 class="text-sm font-bold text-amber-900 dark:text-amber-200">
              در انتظار بررسی و تائید کارشناس
            </h3>
            <p class="text-xs leading-relaxed text-amber-800/90 dark:text-amber-300/90">
              اطلاعات پروفایل عمومی در تاریخ {{ formatPersianDate(profile.updatedAt) }} ثبت شده و در کارتابل کارشناس قرار دارد. پس از تائید، صفحه عمومی فعال خواهد شد.
            </p>
          </div>
        </div>

        <div v-if="isAdminMode" class="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            variant="primary"
            :loading="isVerifying"
            @click="handleAdminVerify('APPROVED')"
          >
            <CheckCircle2 class="h-4 w-4 ml-1" />
            تائید و انتشار
          </Button>
          <Button
            size="sm"
            variant="danger"
            :disabled="isVerifying"
            @click="isRejectModalOpen = true"
          >
            <XCircle class="h-4 w-4 ml-1" />
            رد کردن
          </Button>
        </div>
      </div>

      <div
        v-else-if="profile.verificationStatus === 'REJECTED'"
        class="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50/80 p-4 dark:border-rose-800/60 dark:bg-rose-950/30 sm:flex-row sm:items-start sm:justify-between"
      >
        <div class="flex items-start gap-3">
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white">
            <XCircle class="h-5 w-5" />
          </div>
          <div class="space-y-1">
            <h3 class="text-sm font-bold text-rose-900 dark:text-rose-200">
              پروفایل عمومی نیاز به اصلاح دارد (رد شده توسط کارشناس)
            </h3>
            <p class="text-xs leading-relaxed text-rose-800 dark:text-rose-300">
              <span class="font-semibold">دلیل کارشناس: </span>
              {{ profile.rejectionReason || 'موارد نیازمند بازبینی است.' }}
            </p>
            <p v-if="!isAdminMode" class="text-[11px] text-rose-700/80 dark:text-rose-400">
              لطفاً موارد فوق را اصلاح کرده و مجدداً ذخیره نمایید تا برای بررسی ارسال شود.
            </p>
          </div>
        </div>

        <div v-if="isAdminMode" class="shrink-0">
          <Button
            size="sm"
            variant="primary"
            :loading="isVerifying"
            @click="handleAdminVerify('APPROVED')"
          >
            <CheckCircle2 class="h-4 w-4 ml-1" />
            تائید و انتشار
          </Button>
        </div>
      </div>

      <!-- Visual Header Builder (Banner + Logo) -->
      <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-700/80 dark:bg-slate-900">
        <!-- Hidden file inputs -->
        <input
          ref="bannerInputRef"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="hidden"
          @change="handleBannerSelected"
        />
        <input
          ref="logoInputRef"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          class="hidden"
          @change="handleLogoSelected"
        />

        <!-- Banner Area -->
        <div class="relative h-44 w-full bg-gradient-to-l from-slate-800 via-blue-900 to-indigo-900 sm:h-52">
          <img
            v-if="bannerDisplayUrl"
            :src="bannerDisplayUrl"
            alt="بنر هدر پروفایل عمومی"
            class="h-full w-full object-cover"
          />
          <div
            v-else
            class="flex h-full w-full flex-col items-center justify-center gap-2 text-white/75"
          >
            <ImageIcon class="h-8 w-8 opacity-70" />
            <span class="text-xs font-medium">تصویر بنر هدر (پیشنهاد: ۱۶۰۰×۴۵۰ پیکسل)</span>
          </div>

          <!-- Banner overlay actions -->
          <div class="absolute top-3 left-3 flex items-center gap-2">
            <button
              type="button"
              :disabled="isUploadingBanner"
              class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900/75 px-3 text-xs font-medium text-white backdrop-blur-xs transition hover:bg-slate-900 disabled:opacity-50"
              @click="bannerInputRef?.click()"
            >
              <Upload class="h-3.5 w-3.5" />
              <span>{{ bannerDisplayUrl ? 'تغییر بنر' : 'بارگذاری بنر هدر' }}</span>
            </button>
            <button
              v-if="bannerDisplayUrl"
              type="button"
              :disabled="isUploadingBanner"
              class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-rose-600/85 text-white backdrop-blur-xs transition hover:bg-rose-700 disabled:opacity-50"
              title="حذف بنر"
              @click="handleRemoveBanner"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <!-- Logo & Live Header Preview Strip -->
        <div class="relative px-4 pt-3 pb-5 sm:px-6 sm:pt-4">
          <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start min-w-0 flex-1">
              <!-- Logo Box (only logo overlaps banner) -->
              <div class="relative -mt-14 sm:-mt-16 shrink-0 z-10">
                <div
                  class="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-slate-100 shadow-md dark:border-slate-900 dark:bg-slate-800 sm:h-28 sm:w-28"
                >
                  <img
                    v-if="logoDisplayUrl"
                    :src="logoDisplayUrl"
                    alt="لوگو کسب‌وکار"
                    class="h-full w-full object-cover"
                  />
                  <div
                    v-else
                    class="flex flex-col items-center justify-center gap-1 text-slate-400"
                  >
                    <Sparkles class="h-6 w-6" />
                    <span class="text-[10px] font-medium">لوگو</span>
                  </div>
                </div>

                <div class="mt-2 flex items-center justify-center gap-1.5">
                  <button
                    type="button"
                    :disabled="isUploadingLogo"
                    class="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    @click="logoInputRef?.click()"
                  >
                    <Upload class="h-3 w-3" />
                    <span>{{ logoDisplayUrl ? 'تغییر' : 'بارگذاری لوگو' }}</span>
                  </button>
                  <button
                    v-if="logoDisplayUrl"
                    type="button"
                    :disabled="isUploadingLogo"
                    class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400"
                    title="حذف لوگو"
                    @click="handleRemoveLogo"
                  >
                    <Trash2 class="h-3 w-3" />
                  </button>
                </div>
              </div>

              <!-- Live Title & Short Description Preview (cleanly below banner) -->
              <div class="min-w-0 flex-1 pt-0.5">
                <h4 class="truncate text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                  {{ activityTitle.trim() || 'عنوان فعالیت یا کسب‌وکار شما' }}
                </h4>
                <p class="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400 sm:text-sm">
                  {{ shortDescription.trim() || 'توضیحات کوتاه فعالیت شما در این قسمت زیر عنوان نمایش داده می‌شود...' }}
                </p>
              </div>
            </div>

            <!-- Admin Active Switch -->
            <div v-if="isAdminMode" class="flex items-center gap-2 self-start shrink-0">
              <button
                type="button"
                :class="[
                  'inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition',
                  isActive
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                    : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
                ]"
                @click="isActive = !isActive"
              >
                <Power class="h-3.5 w-3.5" />
                <span>{{ isActive ? 'نمایش عمومی فعال' : 'نمایش عمومی غیرفعال' }}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <!-- Core Information Form -->
      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700/80 dark:bg-slate-900 sm:p-6 space-y-5">
        <div class="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <Briefcase class="h-4.5 w-4.5 text-primary" />
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">
            مشخصات و معرفی فعالیت
          </h3>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            v-model="activityTitle"
            label="عنوان فعالیت / کسب‌وکار *"
            placeholder="مثلاً: استودیو طراحی و توسعه نرم‌افزار آواتک"
            required
          />

          <div class="space-y-1.5">
            <Input
              v-model="slug"
              label="آدرس اختصاصی صفحه (اختیاری - حروف انگلیسی)"
              placeholder="مثلاً: avatech-studio"
              dir="ltr"
            />
            <p class="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400" dir="ltr">
              <Link2 class="h-3 w-3 shrink-0" />
              <span class="truncate">{{ publicProfilePath }}</span>
            </p>
          </div>
        </div>

        <!-- Short description -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              توضیحات کوتاه فعالیت (نمایش زیر عنوان کسب‌وکار)
            </label>
            <span class="text-[11px] tabular-nums text-slate-400">
              {{ toPersianDigits(shortDescription.length) }} / {{ toPersianDigits(350) }}
            </span>
          </div>
          <textarea
            v-model="shortDescription"
            rows="2"
            maxlength="350"
            placeholder="خلاصه‌ای جذاب از حوزه فعالیت، تخصص اصلی یا شعار کسب‌وکار شما..."
            class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
          ></textarea>
        </div>

        <!-- Full description -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              توضیحات کامل فعالیت
            </label>
            <span class="text-[11px] tabular-nums text-slate-400">
              {{ toPersianDigits(fullDescription.length) }} / {{ toPersianDigits(10000) }}
            </span>
          </div>
          <textarea
            v-model="fullDescription"
            rows="5"
            maxlength="10000"
            placeholder="معرفی کامل خدمات، سوابق، توانمندی‌ها، حوزه‌های تخصصی و چشم‌انداز فعالیت خود را اینجا بنویسید..."
            class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-800/70 dark:text-white"
          ></textarea>
        </div>

        <!-- Optional public contact info -->
        <div class="border-t border-slate-100 pt-4 dark:border-slate-800">
          <p class="mb-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
            اطلاعات تماس عمومی (اختیاری - برای نمایش در صفحه عمومی)
          </p>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input v-model="city" label="شهر / موقعیت" placeholder="مثلاً: اردبیل" />
            <Input v-model="contactEmail" label="ایمیل عمومی" placeholder="info@example.com" dir="ltr" />
            <Input v-model="website" label="وب‌سایت" placeholder="https://example.com" dir="ltr" />
          </div>
        </div>
      </section>

      <!-- Resume Items Section -->
      <section class="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-700/80 dark:bg-slate-900 sm:p-6 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div class="flex items-center gap-2">
            <Sparkles class="h-4.5 w-4.5 text-primary" />
            <div>
              <h3 class="text-sm font-bold text-slate-900 dark:text-white">
                آیتم‌های رزومه و سوابق
              </h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">
                سوابق کاری، پروژه‌های شاخص، دوره‌ها، افتخارات و دستاوردهای خود را اضافه کنید
              </p>
            </div>
          </div>

          <Button size="sm" variant="secondary" @click="addResumeItem">
            <Plus class="h-4 w-4 ml-1" />
            افزودن آیتم رزومه
          </Button>
        </div>

        <div
          v-if="resumeItems.length === 0"
          class="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 py-10 text-center dark:border-slate-700 dark:bg-slate-800/40"
        >
          <Briefcase class="mb-2 h-8 w-8 text-slate-400" />
          <p class="text-sm font-medium text-slate-700 dark:text-slate-200">
            هنوز آیتمی به رزومه اضافه نشده است
          </p>
          <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
            با افزودن سوابق کاری و پروژه‌ها، صفحه عمومی شما بسیار حرفه‌ای‌تر نمایش داده می‌شود.
          </p>
          <Button size="sm" variant="primary" class="mt-4" @click="addResumeItem">
            <Plus class="h-4 w-4 ml-1" />
            افزودن اولین آیتم رزومه
          </Button>
        </div>

        <div v-else class="space-y-4">
          <div
            v-for="(item, idx) in resumeItems"
            :key="item._id || idx"
            class="rounded-xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-slate-300 dark:border-slate-700/80 dark:bg-slate-800/40"
          >
            <div class="mb-3 flex items-center justify-between gap-2">
              <div class="flex items-center gap-2">
                <span class="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/10 text-xs font-bold text-primary">
                  {{ toPersianDigits(idx + 1) }}
                </span>
                <span class="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ item.title.trim() || 'آیتم رزومه جدید' }}
                </span>
              </div>

              <div class="flex items-center gap-1">
                <button
                  type="button"
                  :disabled="idx === 0"
                  class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200/70 disabled:opacity-30 dark:hover:bg-slate-700"
                  title="انتقال به بالا"
                  @click="moveResumeItem(idx, -1)"
                >
                  <ChevronUp class="h-4 w-4" />
                </button>
                <button
                  type="button"
                  :disabled="idx === resumeItems.length - 1"
                  class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200/70 disabled:opacity-30 dark:hover:bg-slate-700"
                  title="انتقال به پایین"
                  @click="moveResumeItem(idx, 1)"
                >
                  <ChevronDown class="h-4 w-4" />
                </button>
                <button
                  type="button"
                  class="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-rose-500 transition hover:bg-rose-100 dark:hover:bg-rose-950/60"
                  title="حذف آیتم"
                  @click="removeResumeItem(idx)"
                >
                  <Trash2 class="h-4 w-4" />
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
              <Input
                v-model="item.title"
                label="عنوان (سمت / پروژه / افتخار) *"
                placeholder="مثلاً: مدیر فنی و توسعه‌دهنده ارشد"
                required
              />
              <Input
                v-model="item.organization"
                label="سازمان / شرکت / کارفرما"
                placeholder="مثلاً: شرکت فناوری اطلاعات ..."
              />
              <Select
                v-model="item.category"
                label="دسته‌بندی"
                :options="categoryOptions"
              />
            </div>

            <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-end">
              <Input
                v-model="item.startDate"
                label="تاریخ شروع"
                placeholder="مثلاً: ۱۳۹۹/۰۱ یا ۱۳۹۹"
              />
              <Input
                v-model="item.endDate"
                label="تاریخ پایان"
                placeholder="مثلاً: ۱۴۰۲/۱۲"
                :disabled="item.isCurrent"
              />
              <label class="flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <input
                  v-model="item.isCurrent"
                  type="checkbox"
                  class="h-4 w-4 rounded border-slate-300 text-primary focus:ring-primary"
                />
                <span>همچنان ادامه دارد (فعلی)</span>
              </label>
            </div>

            <div class="mt-3">
              <label class="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                توضیحات و دستاوردها
              </label>
              <textarea
                v-model="item.description"
                rows="2"
                maxlength="2000"
                placeholder="شرح مختصر مسئولیت‌ها، فناوری‌های استفاده‌شده یا نتایج..."
                class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs leading-relaxed text-slate-900 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-white"
              ></textarea>
            </div>
          </div>
        </div>
      </section>

      <!-- Submit Bar -->
      <div class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-700/80 dark:bg-slate-900/80 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <AlertCircle class="h-4 w-4 shrink-0 text-primary" />
          <span v-if="!isAdminMode">
            پس از ذخیره، درخواست شما به کارتابل کارشناس ارسال شده و پس از تائید منتشر می‌شود.
          </span>
          <span v-else>
            تغییرات مدیریتی به صورت مستقیم ذخیره و در تاریخچه ثبت می‌شود.
          </span>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <Button
            variant="primary"
            :loading="isSaving"
            @click="handleSave"
          >
            <Save class="h-4 w-4 ml-1.5" />
            {{ isAdminMode ? 'ذخیره پروفایل عمومی' : 'ثبت و ارسال جهت تائید کارشناس' }}
          </Button>
        </div>
      </div>
    </template>

    <!-- Submission Success Confirmation Modal -->
    <Modal
      :open="isSubmitSuccessModalOpen"
      title="ثبت موفق پروفایل عمومی"
      size="md"
      @update:open="isSubmitSuccessModalOpen = $event"
    >
      <div class="space-y-5 py-2 text-center" dir="rtl">
        <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
          <CheckCircle2 class="h-9 w-9" />
        </div>

        <div class="space-y-2">
          <h4 class="text-base font-extrabold text-slate-900 dark:text-white">
            پروفایل عمومی شما با موفقیت ثبت شد
          </h4>
          <p class="text-sm leading-7 text-slate-600 dark:text-slate-300">
            اطلاعات شما ثبت و جهت بررسی به کارشناسان ارجاع داده شد. پس از بررسی و تائید کارشناس، صفحه شخصی شما بدون نیاز به ورود در دسترس عموم قرار خواهد گرفت.
          </p>
        </div>

        <div class="rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3 text-xs text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-300">
          <span class="font-semibold">وضعیت فعلی:</span>
          در انتظار بررسی و تائید کارشناس
          <div class="mt-1.5 text-[11px] opacity-90" dir="ltr">
            {{ publicProfilePath }}
          </div>
        </div>

        <div class="flex justify-center pt-1">
          <Button variant="primary" size="md" @click="closeSuccessModal">
            متوجه شدم
          </Button>
        </div>
      </div>
    </Modal>

    <!-- Admin Reject Modal -->
    <Modal
      :open="isRejectModalOpen"
      title="رد پروفایل عمومی عضو"
      size="md"
      @update:open="isRejectModalOpen = $event"
    >
      <div class="space-y-4" dir="rtl">
        <p class="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          لطفاً دلیل رد پروفایل عمومی را به صورت شفاف وارد کنید تا عضو بتواند موارد را اصلاح و مجدداً ارسال نماید.
        </p>
        <textarea
          v-model="rejectReasonInput"
          rows="4"
          placeholder="دلیل رد یا موارد نیازمند اصلاح..."
          class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        ></textarea>
        <div class="flex items-center justify-end gap-2">
          <Button variant="secondary" @click="isRejectModalOpen = false">
            انصراف
          </Button>
          <Button
            variant="danger"
            :loading="isVerifying"
            @click="handleAdminVerify('REJECTED')"
          >
            ثبت رد پروفایل
          </Button>
        </div>
      </div>
    </Modal>
  </div>
</template>
