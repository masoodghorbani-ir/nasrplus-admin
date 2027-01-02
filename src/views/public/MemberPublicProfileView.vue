<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { publicProfileApi } from '@/api';
import { useThemeStore, useNotificationStore } from '@/stores';
import { resolvePhotoUrl } from '@/services/member-photo.service';
import { toPersianDigits, formatPersianDate } from '@/utils/formatters';
import {
  RESUME_CATEGORY_META,
  type IMemberPublicProfile,
  type IPublicProfileMemberSummary,
  type ResumeItemCategory,
} from '@/types';
import { AppLogo, MemberAvatar, ToastContainer } from '@/components/ui';
import {
  Sun,
  Moon,
  Share2,
  Check,
  ShieldCheck,
  MapPin,
  Mail,
  Globe,
  Briefcase,
  Award,
  Sparkles,
  Calendar,
  Building2,
  UserCheck,
  FileText,
  ExternalLink,
  ArrowRight,
  Search,
  Layers,
} from 'lucide-vue-next';

const route = useRoute();
const router = useRouter();
const themeStore = useThemeStore();
const notificationStore = useNotificationStore();

const isLoading = ref(true);
const notFound = ref(false);
const errorMessage = ref('');
const profile = ref<IMemberPublicProfile | null>(null);
const selectedCategory = ref<'ALL' | ResumeItemCategory>('ALL');
const copied = ref(false);

const memberInfo = computed<IPublicProfileMemberSummary | null>(() => {
  if (!profile.value?.memberId || typeof profile.value.memberId === 'string') return null;
  return profile.value.memberId;
});

const memberFullName = computed(() => {
  const m = memberInfo.value;
  if (!m) return '';
  return `${m.firstName || ''} ${m.lastName || ''}`.trim() || m.fullName || '';
});

const bannerUrl = computed(() =>
  profile.value?.bannerImage ? resolvePhotoUrl(profile.value.bannerImage) : ''
);

const logoUrl = computed(() => {
  if (profile.value?.logoImage) return resolvePhotoUrl(profile.value.logoImage);
  if (memberInfo.value?.profileImage) return resolvePhotoUrl(memberInfo.value.profileImage);
  return '';
});

const specializationTitle = computed(() => {
  const sp = memberInfo.value?.specializationId;
  return sp && typeof sp === 'object' ? sp.title : '';
});

const rankTitle = computed(() => {
  const rk = memberInfo.value?.rankId;
  return rk && typeof rk === 'object' ? rk.title : '';
});

const membershipTypeTitle = computed(() => {
  const mt = memberInfo.value?.membershipTypeId;
  return mt && typeof mt === 'object' ? mt.title : '';
});

const natureTitle = computed(() => {
  const nt = memberInfo.value?.natureOfMembership;
  return nt && typeof nt === 'object' ? nt.title : '';
});

const companyName = computed(() => {
  const cp = memberInfo.value?.companyInformation;
  if (!cp || typeof cp !== 'object') return '';
  return cp.brandName || cp.companyName || '';
});

const availableCategories = computed<ResumeItemCategory[]>(() => {
  const items = profile.value?.resumeItems || [];
  const set = new Set<ResumeItemCategory>();
  for (const item of items) {
    if (item.category) set.add(item.category);
  }
  return Array.from(set);
});

const filteredResumeItems = computed(() => {
  const items = [...(profile.value?.resumeItems || [])].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );
  if (selectedCategory.value === 'ALL') return items;
  return items.filter((i) => i.category === selectedCategory.value);
});

const hasContactInfo = computed(() => {
  if (!profile.value) return false;
  return Boolean(
    profile.value.contactEmail ||
      profile.value.website ||
      profile.value.city
  );
});

const normalizedWebsite = computed(() => {
  const w = profile.value?.website?.trim();
  if (!w) return '';
  if (w.startsWith('http://') || w.startsWith('https://')) return w;
  return `https://${w}`;
});

async function loadProfile() {
  const identifier = String(route.params.identifier || '').trim();
  if (!identifier) {
    notFound.value = true;
    isLoading.value = false;
    return;
  }

  isLoading.value = true;
  notFound.value = false;
  errorMessage.value = '';
  selectedCategory.value = 'ALL';

  try {
    const res = await publicProfileApi.getPublicProfileByIdentifier(identifier);
    if (res.success && res.data) {
      profile.value = res.data;
      document.title = `${res.data.activityTitle} | پروفایل عمومی نصر پلاس`;
    } else {
      notFound.value = true;
    }
  } catch (err: any) {
    notFound.value = true;
    errorMessage.value =
      err?.response?.data?.message ||
      'پروفایل عمومی مورد نظر یافت نشد یا هنوز به تائید کارشناس نرسیده است.';
  } finally {
    isLoading.value = false;
  }
}

async function handleShare() {
  const url = window.location.href;
  try {
    if (navigator.share && profile.value) {
      await navigator.share({
        title: profile.value.activityTitle,
        text: profile.value.shortDescription || profile.value.activityTitle,
        url,
      });
      return;
    }
  } catch {
    // Fallback to clipboard
  }

  try {
    await navigator.clipboard.writeText(url);
    copied.value = true;
    notificationStore.success('لینک صفحه پروفایل عمومی کپی شد');
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  } catch {
    notificationStore.error('کپی لینک امکان‌پذیر نشد');
  }
}

watch(
  () => route.params.identifier,
  () => {
    loadProfile();
  }
);

onMounted(() => {
  loadProfile();
});
</script>

<template>
  <div
    class="min-h-dvh flex flex-col bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100 font-sans selection:bg-blue-600 selection:text-white overflow-x-clip"
    dir="rtl"
  >
    <!-- Top Public Header -->
    <header class="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/85">
      <div class="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <button
          type="button"
          class="cursor-pointer text-right"
          title="صفحه اصلی نصر پلاس"
          @click="router.push('/')"
        >
          <AppLogo size="md" />
        </button>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            @click="router.push('/inquiry')"
          >
            <Search class="h-3.5 w-3.5" />
            <span class="hidden sm:inline">استعلام اصالت اعضا</span>
          </button>

          <button
            v-if="profile && !notFound"
            type="button"
            class="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-blue-700"
            @click="handleShare"
          >
            <Check v-if="copied" class="h-3.5 w-3.5" />
            <Share2 v-else class="h-3.5 w-3.5" />
            <span>{{ copied ? 'کپی شد' : 'اشتراک‌گذاری' }}</span>
          </button>

          <button
            type="button"
            class="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-slate-600 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
            :title="themeStore.isDark ? 'حالت روشن' : 'حالت تاریک'"
            @click="themeStore.toggleTheme"
          >
            <Sun v-if="themeStore.isDark" class="h-4 w-4 text-amber-400" />
            <Moon v-else class="h-4 w-4" />
          </button>
        </div>
      </div>
    </header>

    <!-- Loading Skeleton -->
    <main v-if="isLoading" class="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 space-y-6">
      <div class="overflow-hidden rounded-3xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div class="h-56 w-full animate-pulse bg-slate-200 dark:bg-slate-800"></div>
        <div class="p-6 space-y-3">
          <div class="h-7 w-1/3 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800"></div>
          <div class="h-4 w-2/3 animate-pulse rounded-lg bg-slate-100 dark:bg-slate-800/70"></div>
        </div>
      </div>
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div class="lg:col-span-8 h-64 animate-pulse rounded-3xl bg-white dark:bg-slate-900"></div>
        <div class="lg:col-span-4 h-64 animate-pulse rounded-3xl bg-white dark:bg-slate-900"></div>
      </div>
    </main>

    <!-- Not Found / Pending Approval State -->
    <main
      v-else-if="notFound || !profile"
      class="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-16 text-center"
    >
      <div class="mb-5 flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100 text-slate-400 dark:bg-slate-800/80 dark:text-slate-500">
        <Globe class="h-10 w-10" />
      </div>
      <h1 class="text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">
        پروفایل عمومی در دسترس نیست
      </h1>
      <p class="mt-3 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {{ errorMessage || 'صفحه مورد نظر یافت نشد یا اطلاعات آن هنوز در انتظار بررسی و تائید کارشناس سازمان است.' }}
      </p>
      <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700"
          @click="router.push('/')"
        >
          <ArrowRight class="h-4 w-4" />
          <span>بازگشت به صفحه اصلی</span>
        </button>
        <button
          type="button"
          class="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          @click="router.push('/inquiry')"
        >
          <Search class="h-4 w-4" />
          <span>استعلام اعضا</span>
        </button>
      </div>
    </main>

    <!-- Main Public Profile Content -->
    <main v-else class="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      <!-- Hero Banner & Identity Card -->
      <section class="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <!-- Header Banner -->
        <div class="relative h-48 w-full overflow-hidden sm:h-64 md:h-72">
          <img
            v-if="bannerUrl"
            :src="bannerUrl"
            :alt="profile.activityTitle"
            class="h-full w-full object-cover"
          />
          <div
            v-else
            class="h-full w-full bg-gradient-to-l from-blue-900 via-indigo-900 to-slate-900 relative"
          >
            <div
              class="absolute inset-0 opacity-20"
              style="background-image: radial-gradient(circle at 2px 2px, rgba(255,255,255,0.45) 1px, transparent 0); background-size: 24px 24px;"
            ></div>
          </div>
          <!-- Subtle bottom gradient for polish -->
          <div class="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 to-transparent"></div>
        </div>

        <!-- Identity Header Body -->
        <div class="relative px-5 pt-4 pb-6 sm:px-8 sm:pt-5 sm:pb-8">
          <div class="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
            <div class="flex flex-col gap-4 sm:flex-row sm:items-start min-w-0 flex-1">
              <!-- Logo (only the logo overlaps the banner) -->
              <div class="-mt-16 sm:-mt-20 flex h-28 w-28 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-white shadow-lg dark:border-slate-900 dark:bg-slate-800 sm:h-32 sm:w-32 relative z-10">
                <img
                  v-if="logoUrl"
                  :src="logoUrl"
                  :alt="profile.activityTitle"
                  class="h-full w-full object-cover"
                />
                <div
                  v-else
                  class="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-600 to-indigo-600 text-3xl font-black text-white"
                >
                  {{ profile.activityTitle.charAt(0) }}
                </div>
              </div>

              <!-- Title & Short Description (always cleanly inside the white card below banner) -->
              <div class="space-y-2.5 min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2.5">
                  <h1 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl md:text-3xl">
                    {{ profile.activityTitle }}
                  </h1>
                </div>

                <!-- Short description right under business title -->
                <p
                  v-if="profile.shortDescription"
                  class="max-w-3xl text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base"
                >
                  {{ profile.shortDescription }}
                </p>

                <!-- Quick Meta Chips -->
                <div class="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-600 dark:text-slate-400">
                  <span
                    v-if="memberInfo?.memberCode"
                    class="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <UserCheck class="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                    کد عضویت: {{ toPersianDigits(memberInfo.memberCode) }}
                  </span>

                  <span
                    v-if="specializationTitle"
                    class="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 font-medium text-blue-700 dark:bg-blue-950/50 dark:text-blue-300"
                  >
                    <Layers class="h-3.5 w-3.5" />
                    {{ specializationTitle }}
                  </span>

                  <span
                    v-if="rankTitle"
                    class="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 font-medium text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                  >
                    <Award class="h-3.5 w-3.5" />
                    رتبه: {{ rankTitle }}
                  </span>

                  <span
                    v-if="profile.city"
                    class="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    <MapPin class="h-3.5 w-3.5 text-slate-500" />
                    {{ profile.city }}
                  </span>
                </div>
              </div>
            </div>

            <!-- Primary Quick Contact CTA -->
            <div v-if="normalizedWebsite" class="flex flex-wrap items-center gap-2 shrink-0">
              <a
                :href="normalizedWebsite"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Globe class="h-4 w-4" />
                <span>وب‌سایت</span>
                <ExternalLink class="h-3.5 w-3.5 opacity-70" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- Main Grid -->
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <!-- Main Content Column -->
        <div class="space-y-6 lg:col-span-8">
          <!-- Full Activity Description -->
          <section
            v-if="profile.fullDescription"
            class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-7"
          >
            <div class="mb-4 flex items-center gap-2.5">
              <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
                <FileText class="h-5 w-5" />
              </div>
              <h2 class="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                معرفی و شرح فعالیت
              </h2>
            </div>
            <div class="whitespace-pre-line text-sm leading-8 text-slate-700 dark:text-slate-300">
              {{ profile.fullDescription }}
            </div>
          </section>

          <!-- Resume & Experience Timeline -->
          <section class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-7">
            <div class="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div class="flex items-center gap-2.5">
                <div class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Briefcase class="h-5 w-5" />
                </div>
                <div>
                  <h2 class="text-base font-bold text-slate-900 dark:text-white sm:text-lg">
                    رزومه و سوابق
                  </h2>
                  <p class="text-xs text-slate-500 dark:text-slate-400">
                    {{ toPersianDigits((profile.resumeItems || []).length) }} مورد ثبت شده
                  </p>
                </div>
              </div>

              <!-- Category Filter Pills -->
              <div v-if="availableCategories.length > 1" class="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  :class="[
                    'cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition',
                    selectedCategory === 'ALL'
                      ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300',
                  ]"
                  @click="selectedCategory = 'ALL'"
                >
                  همه
                </button>
                <button
                  v-for="cat in availableCategories"
                  :key="cat"
                  type="button"
                  :class="[
                    'cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition',
                    selectedCategory === cat
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300',
                  ]"
                  @click="selectedCategory = cat"
                >
                  {{ RESUME_CATEGORY_META[cat]?.label || cat }}
                </button>
              </div>
            </div>

            <div
              v-if="filteredResumeItems.length === 0"
              class="rounded-2xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400"
            >
              موردی برای نمایش در این بخش ثبت نشده است.
            </div>

            <!-- Timeline -->
            <div v-else class="relative space-y-5 pr-5 before:absolute before:top-2 before:bottom-2 before:right-1.5 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
              <article
                v-for="(item, idx) in filteredResumeItems"
                :key="item._id || idx"
                class="relative rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 transition hover:border-blue-200 hover:bg-white hover:shadow-xs dark:border-slate-800 dark:bg-slate-800/40 dark:hover:border-blue-800/60 dark:hover:bg-slate-800/70 sm:p-5"
              >
                <!-- Timeline dot -->
                <span class="absolute top-6 -right-[23px] h-3.5 w-3.5 rounded-full border-2 border-white bg-blue-600 shadow-xs dark:border-slate-900"></span>

                <div class="flex flex-wrap items-start justify-between gap-2">
                  <div class="space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <h3 class="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
                        {{ item.title }}
                      </h3>
                      <span
                        :class="[
                          'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                          RESUME_CATEGORY_META[item.category]?.colorClass || RESUME_CATEGORY_META.OTHER.colorClass,
                        ]"
                      >
                        {{ RESUME_CATEGORY_META[item.category]?.label || 'سابقه' }}
                      </span>
                    </div>

                    <p
                      v-if="item.organization"
                      class="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                    >
                      <Building2 class="h-3.5 w-3.5 text-slate-400" />
                      <span>{{ item.organization }}</span>
                    </p>
                  </div>

                  <div
                    v-if="item.startDate || item.endDate || item.isCurrent"
                    class="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 ring-1 ring-slate-200/80 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700"
                  >
                    <Calendar class="h-3 w-3 text-slate-400" />
                    <span>
                      {{ toPersianDigits(item.startDate || '') }}
                      <template v-if="item.startDate && (item.endDate || item.isCurrent)"> تا </template>
                      <span v-if="item.isCurrent" class="font-bold text-emerald-600 dark:text-emerald-400">
                        اکنون
                      </span>
                      <template v-else>{{ toPersianDigits(item.endDate || '') }}</template>
                    </span>
                  </div>
                </div>

                <p
                  v-if="item.description"
                  class="mt-3 whitespace-pre-line text-xs leading-7 text-slate-600 dark:text-slate-300 sm:text-sm"
                >
                  {{ item.description }}
                </p>
              </article>
            </div>
          </section>
        </div>

        <!-- Sidebar Column -->
        <aside class="space-y-6 lg:col-span-4">
          <!-- Official Guild Membership Card -->
          <section
            v-if="memberInfo"
            class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
          >
            <div class="flex items-center gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <MemberAvatar
                :profile-image="memberInfo.profileImage"
                :full-name="memberFullName || profile.activityTitle"
                size="md"
                shape="circle"
              />
              <div class="min-w-0">
                <p class="truncate text-sm font-bold text-slate-900 dark:text-white">
                  {{ memberFullName || profile.activityTitle }}
                </p>
                <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  عضو سازمان نظام صنفی رایانه‌ای
                </p>
              </div>
            </div>

            <dl class="space-y-2.5 text-xs">
              <div v-if="memberInfo.memberCode" class="flex items-center justify-between gap-2">
                <dt class="text-slate-500 dark:text-slate-400">کد عضویت</dt>
                <dd class="font-bold tabular-nums text-slate-800 dark:text-slate-200">
                  {{ toPersianDigits(memberInfo.memberCode) }}
                </dd>
              </div>
              <div v-if="membershipTypeTitle" class="flex items-center justify-between gap-2">
                <dt class="text-slate-500 dark:text-slate-400">نوع عضویت</dt>
                <dd class="font-semibold text-slate-800 dark:text-slate-200">
                  {{ membershipTypeTitle }}
                </dd>
              </div>
              <div v-if="natureTitle" class="flex items-center justify-between gap-2">
                <dt class="text-slate-500 dark:text-slate-400">ماهیت</dt>
                <dd class="font-semibold text-slate-800 dark:text-slate-200">
                  {{ natureTitle }}
                </dd>
              </div>
              <div v-if="companyName" class="flex items-center justify-between gap-2">
                <dt class="text-slate-500 dark:text-slate-400">شرکت / مجموعه</dt>
                <dd class="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[180px]">
                  {{ companyName }}
                </dd>
              </div>
              <div v-if="memberInfo.membershipDate" class="flex items-center justify-between gap-2">
                <dt class="text-slate-500 dark:text-slate-400">تاریخ عضویت</dt>
                <dd class="font-semibold text-slate-800 dark:text-slate-200">
                  {{ formatPersianDate(memberInfo.membershipDate) }}
                </dd>
              </div>
            </dl>

            <button
              type="button"
              class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 py-2.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
              @click="router.push('/inquiry')"
            >
              <ShieldCheck class="h-4 w-4" />
              <span>استعلام رسمی اصالت عضویت</span>
            </button>
          </section>

          <!-- Public Contact Card -->
          <section
            v-if="hasContactInfo"
            class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-3.5"
          >
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">
              راه‌های ارتباطی
            </h3>
            <div class="space-y-2.5 text-xs">
              <a
                v-if="profile.contactEmail"
                :href="`mailto:${profile.contactEmail}`"
                class="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-blue-950/40"
              >
                <span class="flex items-center gap-2 font-medium shrink-0">
                  <Mail class="h-4 w-4 text-blue-600" />
                  ایمیل
                </span>
                <span dir="ltr" class="truncate font-semibold">
                  {{ profile.contactEmail }}
                </span>
              </a>

              <a
                v-if="normalizedWebsite"
                :href="normalizedWebsite"
                target="_blank"
                rel="noopener noreferrer"
                class="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-slate-700 transition hover:bg-blue-50 hover:text-blue-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-blue-950/40"
              >
                <span class="flex items-center gap-2 font-medium shrink-0">
                  <Globe class="h-4 w-4 text-blue-600" />
                  وب‌سایت
                </span>
                <span dir="ltr" class="truncate font-semibold">
                  {{ profile.website }}
                </span>
              </a>

              <div
                v-if="profile.city"
                class="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-slate-700 dark:bg-slate-800/70 dark:text-slate-200"
              >
                <span class="flex items-center gap-2 font-medium">
                  <MapPin class="h-4 w-4 text-blue-600" />
                  موقعیت
                </span>
                <span class="font-semibold">{{ profile.city }}</span>
              </div>
            </div>
          </section>

          <!-- Verified Skills Card (from Member's Approved Skills) -->
          <section
            v-if="profile.approvedSkills && profile.approvedSkills.length > 0"
            class="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4"
          >
            <div class="flex items-center gap-2">
              <Sparkles class="h-4.5 w-4.5 text-amber-500" />
              <h3 class="text-sm font-bold text-slate-900 dark:text-white">
                مهارت‌ها و تخصص‌های تائید شده
              </h3>
            </div>

            <div class="space-y-3">
              <div
                v-for="skill in profile.approvedSkills"
                :key="skill._id"
                class="space-y-1.5"
              >
                <div class="flex items-center justify-between text-xs">
                  <span class="font-semibold text-slate-800 dark:text-slate-200">
                    {{
                      skill.specializationId && typeof skill.specializationId === 'object'
                        ? skill.specializationId.title
                        : 'تخصص'
                    }}
                  </span>
                  <span class="tabular-nums text-[11px] font-bold text-blue-600 dark:text-blue-400">
                    {{ toPersianDigits(skill.selfAssessmentPercentage || 0) }}٪
                  </span>
                </div>
                <div class="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    class="h-full rounded-full bg-gradient-to-l from-blue-600 to-indigo-500"
                    :style="{ width: `${Math.min(100, Math.max(5, skill.selfAssessmentPercentage || 0))}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </main>

    <!-- Footer -->
    <footer class="mt-10 border-t border-slate-200/80 bg-white py-5 px-4 dark:border-slate-800 dark:bg-slate-900 sm:px-6">
      <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-center text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:text-right">
        <div class="flex items-center gap-2">
          <span class="font-semibold text-slate-800 dark:text-slate-200">سامانه نصر پلاس</span>
          <span aria-hidden="true">·</span>
          <span>پروفایل رسمی اعضای سازمان نظام صنفی رایانه‌ای</span>
        </div>
        <div>سازمان نظام صنفی رایانه‌ای استان اردبیل</div>
      </div>
    </footer>

    <ToastContainer />
  </div>
</template>
