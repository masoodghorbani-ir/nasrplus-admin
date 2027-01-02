<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import { useThemeStore } from '@/stores';
import { publicApi, type PublicLandingStats } from '@/api/public.api';
import { formatNumber, toPersianDigits } from '@/utils/formatters';
import { AppLogo } from '@/components/ui';
import {
  UserCheck,
  Sun,
  Moon,
  ArrowLeft,
  Building2,
  Search,
  Users,
  HeartHandshake,
  Briefcase,
  ShieldCheck,
  Award,
  Store,
  BadgeCheck,
  Laptop,
  Layers,
  FileCheck2,
  CheckCircle2,
  Smartphone,
  Menu,
  X,
} from 'lucide-vue-next';

const router = useRouter();
const themeStore = useThemeStore();
const isMobileNavOpen = ref(false);

const isLoadingStats = ref(true);
const stats = ref<PublicLandingStats | null>(null);

// Scroll reveal states
const statsSectionRef = ref<HTMLElement | null>(null);
const servicesSectionRef = ref<HTMLElement | null>(null);
const inquirySectionRef = ref<HTMLElement | null>(null);

const statsVisible = ref(false);
const servicesVisible = ref(false);
const inquiryVisible = ref(false);
const hasAnimatedStatsSection = ref(false);

// Animated display values for Hero strip (runs immediately on load)
const heroAnimated = ref({
  totalMembers: 0,
  families: 0,
  employees: 0,
});

// Animated display values for Stats section (runs smoothly when visible)
const animatedTotals = ref({
  totalMembers: 0,
  activeMembers: 0,
  families: 0,
  employees: 0,
  totalCoveredPeople: 0,
  verifiedSkills: 0,
  totalSpecializations: 0,
});
const animatedTypeCounts = ref<Record<string, number>>({});
const progressReady = ref(false);

let heroFrameId: number | null = null;
let statsFrameId: number | null = null;
let observer: IntersectionObserver | null = null;

function easeOutExpo(t: number): number {
  return t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function runHeroCountUp(data: PublicLandingStats) {
  if (prefersReducedMotion()) {
    heroAnimated.value = {
      totalMembers: data.totalMembers,
      families: data.subMembers.families,
      employees: data.subMembers.employees,
    };
    return;
  }

  const duration = 1200;
  const startTime = performance.now();

  const step = (now: number) => {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = easeOutExpo(progress);

    heroAnimated.value = {
      totalMembers: Math.round(data.totalMembers * eased),
      families: Math.round(data.subMembers.families * eased),
      employees: Math.round(data.subMembers.employees * eased),
    };

    if (progress < 1) {
      heroFrameId = requestAnimationFrame(step);
    }
  };

  heroFrameId = requestAnimationFrame(step);
}

function runStatsCountUp(data: PublicLandingStats) {
  if (hasAnimatedStatsSection.value) return;
  hasAnimatedStatsSection.value = true;

  if (prefersReducedMotion()) {
    animatedTotals.value = {
      totalMembers: data.totalMembers,
      activeMembers: data.activeMembers,
      families: data.subMembers.families,
      employees: data.subMembers.employees,
      totalCoveredPeople: data.totalCoveredPeople,
      verifiedSkills: data.verifiedSkills,
      totalSpecializations: data.totalSpecializations,
    };
    const finalMap: Record<string, number> = {};
    for (const t of data.membersByType) {
      finalMap[t.id] = t.count;
    }
    animatedTypeCounts.value = finalMap;
    progressReady.value = true;
    return;
  }

  // Trigger progress bars slightly after section reveals
  setTimeout(() => {
    progressReady.value = true;
  }, 120);

  const duration = 1450;
  const startTime = performance.now();

  const step = (now: number) => {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = easeOutExpo(progress);

    animatedTotals.value = {
      totalMembers: Math.round(data.totalMembers * eased),
      activeMembers: Math.round(data.activeMembers * eased),
      families: Math.round(data.subMembers.families * eased),
      employees: Math.round(data.subMembers.employees * eased),
      totalCoveredPeople: Math.round(data.totalCoveredPeople * eased),
      verifiedSkills: Math.round(data.verifiedSkills * eased),
      totalSpecializations: Math.round(data.totalSpecializations * eased),
    };

    const nextMap: Record<string, number> = {};
    for (const t of data.membersByType) {
      nextMap[t.id] = Math.round(t.count * eased);
    }
    animatedTypeCounts.value = nextMap;

    if (progress < 1) {
      statsFrameId = requestAnimationFrame(step);
    }
  };

  statsFrameId = requestAnimationFrame(step);
}

onMounted(async () => {
  // Set up scroll-reveal observer
  if (typeof IntersectionObserver !== 'undefined') {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === statsSectionRef.value) {
            statsVisible.value = true;
            if (stats.value) {
              runStatsCountUp(stats.value);
            }
          } else if (entry.target === servicesSectionRef.value) {
            servicesVisible.value = true;
          } else if (entry.target === inquirySectionRef.value) {
            inquiryVisible.value = true;
          }
        }
      },
      { threshold: 0.12 }
    );

    if (statsSectionRef.value) observer.observe(statsSectionRef.value);
    if (servicesSectionRef.value) observer.observe(servicesSectionRef.value);
    if (inquirySectionRef.value) observer.observe(inquirySectionRef.value);
  } else {
    statsVisible.value = true;
    servicesVisible.value = true;
    inquiryVisible.value = true;
  }

  try {
    const data = await publicApi.getPublicStats();
    if (data) {
      stats.value = data;
      runHeroCountUp(data);
      if (statsVisible.value) {
        runStatsCountUp(data);
      }
    }
  } finally {
    isLoadingStats.value = false;
  }
});

onUnmounted(() => {
  if (heroFrameId !== null) cancelAnimationFrame(heroFrameId);
  if (statsFrameId !== null) cancelAnimationFrame(statsFrameId);
  if (observer) observer.disconnect();
});

function goToProfile() {
  router.push('/profile');
}

function goToInquiry() {
  router.push('/inquiry');
}

function scrollToSection(id: string) {
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

const totalMembersBase = computed(() => Math.max(stats.value?.totalMembers || 0, 1));

function getTypeSharePercent(count: number): number {
  if (!stats.value || stats.value.totalMembers <= 0) return 0;
  return Math.round((count / totalMembersBase.value) * 100);
}

function getTypeIcon(code: string) {
  switch (code?.toUpperCase()) {
    case 'COMPANY':
      return Building2;
    case 'CONSULTANT':
      return Award;
    case 'STORE':
      return Store;
    case 'EXPERT':
      return BadgeCheck;
    case 'FREELANCER':
      return Laptop;
    default:
      return Layers;
  }
}

const features = [
  {
    icon: UserCheck,
    tone: 'primary',
    title: 'پروفایل اختصاصی اعضای صنف',
    description:
      'دسترسی مستقیم اعضای حقیقی و حقوقی به وضعیت عضویت، اعتبار پروانه فعالیت، رتبه، رسته تخصصی و اطلاعات پرونده.',
  },
  {
    icon: HeartHandshake,
    tone: 'secondary',
    title: 'ثبت خانواده و کارکنان زیرمجموعه',
    description:
      'امکان معرفی اعضای خانواده و پرسنل شرکت‌ها و واحدهای صنفی با کد عضویت اختصاصی جهت بهره‌مندی از خدمات صنفی.',
  },
  {
    icon: Search,
    tone: 'tertiary',
    title: 'استعلام برخط و رسمی اصالت',
    description:
      'تأیید آنی اعتبار پروانه عضویت اعضای اصلی و زیرمجموعه برای سازمان‌ها، کارفرمایان و شهروندان با کد عضویت و کد ملی.',
  },
  {
    icon: FileCheck2,
    tone: 'primary',
    title: 'ارزیابی مدارک و مهارت‌های تخصصی',
    description:
      'بارگذاری مدارک تحصیلی و گواهینامه‌های تخصصی و بررسی کارشناسی آن‌ها در کارتابل تخصصی نظام صنفی استان.',
  },
  {
    icon: Building2,
    tone: 'secondary',
    title: 'شفافیت و اعتبار شبکه صنفی',
    description:
      'گردهم‌آوردن شرکت‌ها، مشاوران، فروشگاه‌ها، کارشناسان و آزادکاران حوزه فناوری اطلاعات در یک بستر رسمی و یکپارچه.',
  },
  {
    icon: Smartphone,
    tone: 'tertiary',
    title: 'ساده، سریع و همیشه در دسترس',
    description:
      'طراحی استاندارد و واکنش‌گرا با پشتیبانی از حالت روشن و تاریک برای استفاده راحت در موبایل، تبلت و دسکتاپ.',
  },
];
</script>

<template>
  <div
    class="min-h-dvh flex flex-col bg-surface font-sans text-on-surface relative overflow-x-clip m3-transition selection:bg-primary selection:text-on-primary"
    dir="rtl"
  >
    <!-- Top Navigation Header (Opaque M3 Surface) -->
    <header
      class="w-full bg-surface-container-lowest dark:bg-surface-container border-b border-outline-variant sticky top-0 z-30 pt-[env(safe-area-inset-top)] m3-transition"
    >
      <div class="max-w-6xl mx-auto px-3 sm:px-6 h-16 sm:h-18 flex items-center justify-between gap-2 sm:gap-4">
        <AppLogo size="md" />

        <!-- Desktop Navigation Links -->
        <nav class="hidden md:flex items-center gap-1" aria-label="ناوبری صفحه اصلی">
          <button
            type="button"
            class="px-3.5 py-2 rounded-xl text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high m3-transition cursor-pointer"
            @click="scrollToSection('about')"
          >
            معرفی سامانه
          </button>
          <button
            type="button"
            class="px-3.5 py-2 rounded-xl text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high m3-transition cursor-pointer"
            @click="scrollToSection('stats')"
          >
            آمار جامعه صنفی
          </button>
          <button
            type="button"
            class="px-3.5 py-2 rounded-xl text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high m3-transition cursor-pointer"
            @click="scrollToSection('services')"
          >
            امکانات
          </button>
          <button
            type="button"
            class="px-3.5 py-2 rounded-xl text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high m3-transition cursor-pointer"
            @click="goToInquiry"
          >
            استعلام اعضا
          </button>
        </nav>

        <!-- Header Actions: Profile Login + Theme Toggle + Mobile Menu -->
        <div class="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            class="h-11 sm:h-10 px-3 sm:px-4 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-xs sm:text-sm font-medium flex items-center gap-1.5 sm:gap-2 m3-transition active:scale-[0.98] cursor-pointer shrink-0"
            @click="goToProfile"
          >
            <UserCheck class="w-4 h-4 shrink-0" />
            <span>ورود به پروفایل</span>
          </button>

          <button
            type="button"
            class="h-11 w-11 sm:h-10 sm:w-10 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-high m3-transition cursor-pointer shrink-0"
            :title="themeStore.isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'"
            :aria-label="themeStore.isDark ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'"
            @click="themeStore.toggleTheme"
          >
            <Sun v-if="themeStore.isDark" class="w-5 h-5 text-warning" />
            <Moon v-else class="w-5 h-5" />
          </button>

          <button
            type="button"
            class="md:hidden h-11 w-11 rounded-full flex items-center justify-center text-on-surface-variant hover:text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-high m3-transition cursor-pointer shrink-0"
            :aria-expanded="isMobileNavOpen"
            aria-label="منوی صفحه اصلی"
            @click="isMobileNavOpen = !isMobileNavOpen"
          >
            <X v-if="isMobileNavOpen" class="w-5 h-5" />
            <Menu v-else class="w-5 h-5" />
          </button>
        </div>
      </div>

      <!-- Mobile Navigation Drawer Strip -->
      <Transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="opacity-0 -translate-y-1"
        enter-to-class="opacity-100 translate-y-0"
        leave-active-class="transition duration-100 ease-in"
        leave-from-class="opacity-100 translate-y-0"
        leave-to-class="opacity-0 -translate-y-1"
      >
        <nav
          v-if="isMobileNavOpen"
          class="md:hidden border-t border-outline-variant bg-surface-container-low dark:bg-surface-container px-4 py-3 grid grid-cols-2 gap-2"
          aria-label="ناوبری موبایل"
        >
          <button
            type="button"
            class="h-11 px-3 rounded-xl text-xs font-medium text-on-surface bg-surface-container-lowest dark:bg-surface-container-high border border-outline-variant/70 text-start cursor-pointer"
            @click="isMobileNavOpen = false; scrollToSection('about')"
          >
            معرفی سامانه
          </button>
          <button
            type="button"
            class="h-11 px-3 rounded-xl text-xs font-medium text-on-surface bg-surface-container-lowest dark:bg-surface-container-high border border-outline-variant/70 text-start cursor-pointer"
            @click="isMobileNavOpen = false; scrollToSection('stats')"
          >
            آمار جامعه صنفی
          </button>
          <button
            type="button"
            class="h-11 px-3 rounded-xl text-xs font-medium text-on-surface bg-surface-container-lowest dark:bg-surface-container-high border border-outline-variant/70 text-start cursor-pointer"
            @click="isMobileNavOpen = false; scrollToSection('services')"
          >
            امکانات
          </button>
          <button
            type="button"
            class="h-11 px-3 rounded-xl text-xs font-medium text-primary bg-primary-container/50 border border-primary/25 text-start cursor-pointer"
            @click="isMobileNavOpen = false; goToInquiry()"
          >
            استعلام اعضا
          </button>
        </nav>
      </Transition>
    </header>

    <main class="flex-1">
      <!-- 1. Hero Showcase Section -->
      <section id="about" class="border-b border-outline-variant/60 bg-surface-container-lowest dark:bg-surface">
        <div class="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-16 lg:py-20">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <!-- Hero Text Content -->
            <div class="lg:col-span-7 text-center lg:text-right">
              <div
                class="hero-fade-up inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium bg-surface-container text-on-surface-variant border border-outline-variant mb-5"
                style="--delay: 0ms"
              >
                <Building2 class="w-3.5 h-3.5 text-primary shrink-0" />
                <span>سازمان نظام صنفی رایانه‌ای استان اردبیل</span>
              </div>

              <h1
                class="hero-fade-up text-xl sm:text-2xl lg:text-3xl font-bold text-on-surface leading-snug lg:whitespace-nowrap"
                style="--delay: 90ms"
              >
                پلتفرم یکپارچه و هوشمند
                <span class="text-primary">نصر پلاس</span>
              </h1>

              <p
                class="hero-fade-up mt-4 sm:mt-5 text-sm sm:text-base text-on-surface-variant leading-relaxed max-w-2xl mx-auto lg:mx-0"
                style="--delay: 170ms"
              >
                سامانه رسمی خدمات الکترونیک نظام صنفی رایانه‌ای استان اردبیل؛ بستری ساده، شفاف و مطمئن برای مدیریت پروفایل اعضای حقیقی و حقوقی، ثبت خانواده و کارکنان، ارزیابی مهارت‌ها و استعلام برخط اصالت پروانه عضویت.
              </p>

              <!-- Primary Actions -->
              <div
                class="hero-fade-up mt-7 sm:mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3"
                style="--delay: 250ms"
              >
                <button
                  type="button"
                  class="group w-full sm:w-auto h-12 px-6 rounded-xl bg-primary text-on-primary hover:bg-primary-hover font-medium text-sm flex items-center justify-center gap-2 m3-transition active:scale-[0.98] cursor-pointer"
                  @click="goToProfile"
                >
                  <UserCheck class="w-4 h-4 shrink-0" />
                  <span>ورود به پروفایل اعضا</span>
                  <ArrowLeft class="w-4 h-4 shrink-0 m3-transition group-hover:-translate-x-1" />
                </button>

                <button
                  type="button"
                  class="group w-full sm:w-auto h-12 px-6 rounded-xl bg-secondary-container text-on-secondary-container hover:brightness-95 dark:hover:brightness-110 font-medium text-sm flex items-center justify-center gap-2 m3-transition active:scale-[0.98] cursor-pointer"
                  @click="goToInquiry"
                >
                  <Search class="w-4 h-4 shrink-0" />
                  <span>استعلام اصالت و مجوز اعضا</span>
                </button>
              </div>

              <!-- Subtle Trust Highlights -->
              <div
                class="hero-fade-up mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-x-5 gap-y-2 text-xs text-on-surface-variant"
                style="--delay: 330ms"
              >
                <div class="inline-flex items-center gap-1.5">
                  <CheckCircle2 class="w-4 h-4 text-primary shrink-0" />
                  <span>ویژه اعضای حقیقی و حقوقی</span>
                </div>
                <div class="inline-flex items-center gap-1.5">
                  <CheckCircle2 class="w-4 h-4 text-primary shrink-0" />
                  <span>پوشش خانواده و کارکنان</span>
                </div>
                <div class="inline-flex items-center gap-1.5">
                  <CheckCircle2 class="w-4 h-4 text-primary shrink-0" />
                  <span>استعلام آنی و رسمی</span>
                </div>
              </div>
            </div>

            <!-- Hero Brand Visual Card -->
            <div class="lg:col-span-5 hero-fade-up" style="--delay: 180ms">
              <div class="m3-card-elevated rounded-3xl p-5 sm:p-6 hover:border-primary/40 m3-transition">
                <!-- Clean white brand surface so the NasrPlus logo renders crisp in both light & dark modes -->
                <div
                  class="rounded-2xl bg-white border border-outline-variant/60 px-6 py-8 sm:px-8 sm:py-10 flex items-center justify-center"
                >
                  <img
                    src="/nasrplus-logo.jpg"
                    alt="نشان رسمی سامانه نصرپلاس - NASRPLUS.IR"
                    class="w-full max-w-[300px] h-auto object-contain select-none"
                  />
                </div>

                <!-- Quick Live Summary Strip inside Brand Card -->
                <div class="mt-4 grid grid-cols-3 gap-2 sm:gap-2.5 text-center">
                  <div class="rounded-xl bg-surface-container-low dark:bg-surface-container p-2.5 sm:p-3.5 border border-outline-variant/60 hover:border-primary/40 m3-transition min-w-0">
                    <div class="text-xl sm:text-3xl font-extrabold text-primary tabular-nums leading-none">
                      <span v-if="isLoadingStats || !stats">—</span>
                      <span v-else>{{ formatNumber(heroAnimated.totalMembers) }}</span>
                    </div>
                    <div class="text-[10px] sm:text-[11px] font-medium text-on-surface-variant mt-1.5 truncate">عضو صنفی</div>
                  </div>

                  <div class="rounded-xl bg-surface-container-low dark:bg-surface-container p-2.5 sm:p-3.5 border border-outline-variant/60 hover:border-primary/40 m3-transition min-w-0">
                    <div class="text-xl sm:text-3xl font-extrabold text-primary tabular-nums leading-none">
                      <span v-if="isLoadingStats || !stats">—</span>
                      <span v-else>{{ formatNumber(heroAnimated.families) }}</span>
                    </div>
                    <div class="text-[10px] sm:text-[11px] font-medium text-on-surface-variant mt-1.5 truncate">عضو خانواده</div>
                  </div>

                  <div class="rounded-xl bg-surface-container-low dark:bg-surface-container p-2.5 sm:p-3.5 border border-outline-variant/60 hover:border-primary/40 m3-transition min-w-0">
                    <div class="text-xl sm:text-3xl font-extrabold text-primary tabular-nums leading-none">
                      <span v-if="isLoadingStats || !stats">—</span>
                      <span v-else>{{ formatNumber(heroAnimated.employees) }}</span>
                    </div>
                    <div class="text-[10px] sm:text-[11px] font-medium text-on-surface-variant mt-1.5 truncate">کارکنان</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. Live Counters & Community Breakdown Section -->
      <section id="stats" ref="statsSectionRef" class="py-12 sm:py-16">
        <div class="max-w-6xl mx-auto px-4 sm:px-6">
          <!-- Section Heading -->
          <div
            :class="[
              'flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 reveal-block',
              statsVisible ? 'is-visible' : '',
            ]"
          >
            <div>
              <div class="inline-flex items-center gap-2 text-xs font-semibold text-primary mb-2">
                <span class="relative flex h-2.5 w-2.5">
                  <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
                  <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
                </span>
                <span>آمار زنده و برخط سامانه</span>
              </div>
              <h2 class="text-xl sm:text-2xl font-bold text-on-surface">
                جامعه بزرگ نصر پلاس در یک نگاه
              </h2>
              <p class="mt-1.5 text-xs sm:text-sm text-on-surface-variant">
                آمار تجمیعی اعضای صنف، خانواده‌های تحت پوشش و کارکنان شرکت‌ها به تفکیک نوع عضویت
              </p>
            </div>

            <div
              v-if="stats && (stats.totalSpecializations > 0 || stats.verifiedSkills > 0)"
              class="flex flex-wrap items-center gap-2"
            >
              <span
                v-if="stats.totalSpecializations > 0"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface-container text-on-surface border border-outline-variant/70 tabular-nums"
              >
                <Layers class="w-4 h-4 text-primary" />
                <span class="text-sm font-bold text-primary">{{ formatNumber(animatedTotals.totalSpecializations) }}</span>
                <span class="text-on-surface-variant">رسته تخصصی</span>
              </span>
              <span
                v-if="stats.verifiedSkills > 0"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface-container text-on-surface border border-outline-variant/70 tabular-nums"
              >
                <BadgeCheck class="w-4 h-4 text-primary" />
                <span class="text-sm font-bold text-primary">{{ formatNumber(animatedTotals.verifiedSkills) }}</span>
                <span class="text-on-surface-variant">مهارت تاییدشده</span>
              </span>
            </div>
          </div>

          <!-- Primary 4 Counter Cards -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            <!-- Counter 1: Total Guild Members -->
            <div
              :class="[
                'group m3-card rounded-2xl p-6 flex flex-col justify-between hover:-translate-y-1 hover:border-primary/50 hover:shadow-md m3-transition-emphasized reveal-block',
                statsVisible ? 'is-visible' : '',
              ]"
              style="--delay: 60ms"
            >
              <div class="flex items-center justify-between gap-3">
                <div class="w-12 h-12 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0 m3-transition group-hover:scale-105">
                  <Users class="w-6 h-6" />
                </div>
                <span
                  v-if="!isLoadingStats && stats && stats.activeMembers > 0"
                  class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-success-container text-on-success-container tabular-nums"
                >
                  {{ formatNumber(animatedTotals.activeMembers) }} فعال
                </span>
              </div>

              <div class="mt-6">
                <div
                  v-if="isLoadingStats"
                  class="h-12 w-28 rounded-xl bg-surface-container-high animate-pulse"
                />
                <div v-else class="text-4xl sm:text-5xl font-extrabold text-on-surface tabular-nums leading-none">
                  {{ stats ? formatNumber(animatedTotals.totalMembers) : '—' }}
                </div>
                <div class="mt-3 text-sm sm:text-base font-bold text-on-surface">کل اعضای اصلی صنف</div>
                <p class="mt-1 text-xs text-on-surface-variant">
                  اعضای حقیقی و حقوقی ثبت‌شده در سامانه
                </p>
              </div>
            </div>

            <!-- Counter 2: Families -->
            <div
              :class="[
                'group m3-card rounded-2xl p-6 flex flex-col justify-between hover:-translate-y-1 hover:border-primary/50 hover:shadow-md m3-transition-emphasized reveal-block',
                statsVisible ? 'is-visible' : '',
              ]"
              style="--delay: 140ms"
            >
              <div class="flex items-center justify-between gap-3">
                <div class="w-12 h-12 rounded-2xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 m3-transition group-hover:scale-105">
                  <HeartHandshake class="w-6 h-6" />
                </div>
                <span
                  class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-surface-container text-on-surface-variant"
                >
                  زیرمجموعه
                </span>
              </div>

              <div class="mt-6">
                <div
                  v-if="isLoadingStats"
                  class="h-12 w-28 rounded-xl bg-surface-container-high animate-pulse"
                />
                <div v-else class="text-4xl sm:text-5xl font-extrabold text-on-surface tabular-nums leading-none">
                  {{ stats ? formatNumber(animatedTotals.families) : '—' }}
                </div>
                <div class="mt-3 text-sm sm:text-base font-bold text-on-surface">اعضای خانواده‌ها</div>
                <p class="mt-1 text-xs text-on-surface-variant">
                  افراد خانواده تحت پوشش اعضای صنف
                </p>
              </div>
            </div>

            <!-- Counter 3: Employees -->
            <div
              :class="[
                'group m3-card rounded-2xl p-6 flex flex-col justify-between hover:-translate-y-1 hover:border-primary/50 hover:shadow-md m3-transition-emphasized reveal-block',
                statsVisible ? 'is-visible' : '',
              ]"
              style="--delay: 220ms"
            >
              <div class="flex items-center justify-between gap-3">
                <div class="w-12 h-12 rounded-2xl bg-tertiary-container text-on-tertiary-container flex items-center justify-center shrink-0 m3-transition group-hover:scale-105">
                  <Briefcase class="w-6 h-6" />
                </div>
                <span
                  class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium bg-surface-container text-on-surface-variant"
                >
                  پرسنل
                </span>
              </div>

              <div class="mt-6">
                <div
                  v-if="isLoadingStats"
                  class="h-12 w-28 rounded-xl bg-surface-container-high animate-pulse"
                />
                <div v-else class="text-4xl sm:text-5xl font-extrabold text-on-surface tabular-nums leading-none">
                  {{ stats ? formatNumber(animatedTotals.employees) : '—' }}
                </div>
                <div class="mt-3 text-sm sm:text-base font-bold text-on-surface">کارکنان شرکت‌ها و واحدها</div>
                <p class="mt-1 text-xs text-on-surface-variant">
                  نیروهای متخصص معرفی‌شده توسط شرکت‌ها و فروشگاه‌ها
                </p>
              </div>
            </div>

            <!-- Counter 4: Total Covered People -->
            <div
              :class="[
                'group m3-card rounded-2xl p-6 flex flex-col justify-between border-primary/40 hover:-translate-y-1 hover:border-primary hover:shadow-md m3-transition-emphasized reveal-block',
                statsVisible ? 'is-visible' : '',
              ]"
              style="--delay: 300ms"
            >
              <div class="flex items-center justify-between gap-3">
                <div class="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center shrink-0 m3-transition group-hover:scale-105">
                  <ShieldCheck class="w-6 h-6" />
                </div>
                <span
                  class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-primary-container text-on-primary-container"
                >
                  مجموع کل
                </span>
              </div>

              <div class="mt-6">
                <div
                  v-if="isLoadingStats"
                  class="h-12 w-28 rounded-xl bg-surface-container-high animate-pulse"
                />
                <div v-else class="text-4xl sm:text-5xl font-extrabold text-primary tabular-nums leading-none">
                  {{ stats ? formatNumber(animatedTotals.totalCoveredPeople) : '—' }}
                </div>
                <div class="mt-3 text-sm sm:text-base font-bold text-on-surface">کل افراد تحت پوشش</div>
                <p class="mt-1 text-xs text-on-surface-variant">
                  مجموع اعضای اصلی، کارکنان و خانواده‌های ثبت‌شده
                </p>
              </div>
            </div>
          </div>

          <!-- Breakdown by Membership Type -->
          <div
            :class="[
              'mt-6 m3-card-tonal rounded-3xl p-5 sm:p-6 reveal-block',
              statsVisible ? 'is-visible' : '',
            ]"
            style="--delay: 360ms"
          >
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div>
                <h3 class="text-sm sm:text-base font-bold text-on-surface">
                  تفکیک اعضا بر اساس نوع عضویت
                </h3>
                <p class="text-xs text-on-surface-variant mt-0.5">
                  تعداد اعضای ثبت‌شده در هر یک از رده‌های عضویت نظام صنفی رایانه‌ای
                </p>
              </div>
              <span
                v-if="!isLoadingStats && stats"
                class="text-xs font-medium text-on-surface-variant tabular-nums"
              >
                {{ toPersianDigits(stats.membersByType.length) }} رده عضویت فعال
              </span>
            </div>

            <!-- Loading Skeleton -->
            <div
              v-if="isLoadingStats"
              class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5"
            >
              <div
                v-for="n in 5"
                :key="n"
                class="rounded-2xl bg-surface-container-lowest dark:bg-surface-container border border-outline-variant/70 p-5 space-y-3"
              >
                <div class="h-10 w-10 rounded-xl bg-surface-container-high animate-pulse" />
                <div class="h-9 w-20 rounded-lg bg-surface-container-high animate-pulse" />
                <div class="h-3.5 w-24 rounded-md bg-surface-container-high animate-pulse" />
                <div class="h-2 w-full rounded-full bg-surface-container-high animate-pulse" />
              </div>
            </div>

            <!-- Populated Type Breakdown -->
            <div
              v-else-if="stats && stats.membersByType.length > 0"
              class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5"
            >
              <div
                v-for="(typeItem, idx) in stats.membersByType"
                :key="typeItem.id"
                class="group rounded-2xl bg-surface-container-lowest dark:bg-surface-container border border-outline-variant/80 hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-sm p-5 m3-transition-emphasized flex flex-col justify-between"
                :style="{ transitionDelay: `${idx * 40}ms` }"
              >
                <div class="flex items-center justify-between gap-2">
                  <div
                    class="w-10 h-10 rounded-xl bg-surface-container text-primary flex items-center justify-center shrink-0 m3-transition group-hover:scale-105 group-hover:bg-primary-container group-hover:text-on-primary-container"
                  >
                    <component :is="getTypeIcon(typeItem.code)" class="w-5 h-5" />
                  </div>
                  <span class="text-xs font-semibold text-on-surface-variant tabular-nums">
                    {{ toPersianDigits(getTypeSharePercent(typeItem.count)) }}٪
                  </span>
                </div>

                <div class="mt-5">
                  <div class="text-3xl sm:text-4xl font-extrabold text-on-surface tabular-nums leading-none">
                    {{ formatNumber(animatedTypeCounts[typeItem.id] ?? typeItem.count) }}
                  </div>
                  <div class="text-sm font-semibold text-on-surface-variant mt-2 truncate" :title="typeItem.title">
                    {{ typeItem.title }}
                  </div>
                </div>

                <!-- Tonal Share Bar -->
                <div class="mt-4 h-2 w-full rounded-full bg-surface-container-high overflow-hidden">
                  <div
                    class="h-full rounded-full bg-primary transition-all duration-1000 ease-out"
                    :style="{
                      width: progressReady
                        ? `${Math.max(getTypeSharePercent(typeItem.count), typeItem.count > 0 ? 6 : 0)}%`
                        : '0%',
                    }"
                  />
                </div>
              </div>
            </div>

            <!-- Graceful Fallback when backend is unreachable -->
            <div
              v-else
              class="rounded-2xl bg-surface-container-lowest dark:bg-surface-container border border-outline-variant/70 p-6 text-center text-xs sm:text-sm text-on-surface-variant"
            >
              آمار تفکیکی اعضا به‌صورت خودکار پس از اتصال به سرور نمایش داده می‌شود.
            </div>
          </div>
        </div>
      </section>

      <!-- 3. Services & Capabilities Section -->
      <section
        id="services"
        ref="servicesSectionRef"
        class="py-12 sm:py-16 border-t border-outline-variant/60 bg-surface-container-lowest dark:bg-surface-container-low/40"
      >
        <div class="max-w-6xl mx-auto px-4 sm:px-6">
          <div
            :class="[
              'text-center max-w-2xl mx-auto mb-10 reveal-block',
              servicesVisible ? 'is-visible' : '',
            ]"
          >
            <h2 class="text-xl sm:text-2xl font-bold text-on-surface">
              امکانات و خدمات سامانه نصر پلاس
            </h2>
            <p class="mt-2 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              مجموعه‌ای از ابزارهای کاربردی برای تسهیل امور عضویت، شفافیت صنفی و ارائه خدمات دیجیتال به اعضای نظام صنفی رایانه‌ای اردبیل
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            <div
              v-for="(item, index) in features"
              :key="item.title"
              :class="[
                'group m3-card rounded-2xl p-5 sm:p-6 hover:-translate-y-1 hover:border-primary/45 hover:shadow-md m3-transition-emphasized flex flex-col reveal-block',
                servicesVisible ? 'is-visible' : '',
              ]"
              :style="{ '--delay': `${index * 75}ms` }"
            >
              <div
                :class="[
                  'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 mb-4 m3-transition group-hover:scale-105',
                  item.tone === 'primary'
                    ? 'bg-primary-container text-on-primary-container'
                    : item.tone === 'secondary'
                      ? 'bg-secondary-container text-on-secondary-container'
                      : 'bg-tertiary-container text-on-tertiary-container',
                ]"
              >
                <component :is="item.icon" class="w-5 h-5" />
              </div>

              <h3 class="text-sm sm:text-base font-bold text-on-surface group-hover:text-primary m3-transition">
                {{ item.title }}
              </h3>

              <p class="mt-2 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                {{ item.description }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 4. Public Inquiry & Member Profile Callout -->
      <section
        id="inquiry"
        ref="inquirySectionRef"
        class="py-12 sm:py-16 border-t border-outline-variant/60"
      >
        <div class="max-w-6xl mx-auto px-4 sm:px-6">
          <div
            :class="[
              'm3-card-tonal rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row items-center justify-between gap-6 reveal-block',
              inquiryVisible ? 'is-visible' : '',
            ]"
          >
            <div class="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-right">
              <div
                class="w-12 h-12 rounded-2xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0"
              >
                <Search class="w-6 h-6" />
              </div>

              <div class="max-w-xl">
                <div class="flex items-center justify-center sm:justify-start gap-2">
                  <h2 class="text-base sm:text-lg font-bold text-on-surface">
                    استعلام اصالت و مجوز اعضای صنف
                  </h2>
                  <span
                    class="inline-flex px-2 py-0.5 rounded-md text-[10px] font-medium bg-surface-container-high text-on-surface-variant"
                  >
                    عمومی و رایگان
                  </span>
                </div>
                <p class="mt-1.5 text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                  سازمان‌ها، کارفرمایان و شهروندان می‌توانند اعتبار پروانه عضویت، رسته تخصصی، رتبه و وضعیت اعضای اصلی و زیرمجموعه را با شناسه عضویت و کد ملی به‌صورت برخط استعلام کنند.
                </p>
              </div>
            </div>

            <div class="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto shrink-0">
              <button
                type="button"
                class="group w-full sm:w-auto h-11 px-5 rounded-xl bg-primary text-on-primary hover:bg-primary-hover text-sm font-medium flex items-center justify-center gap-2 m3-transition active:scale-[0.98] cursor-pointer"
                @click="goToInquiry"
              >
                <span>ورود به سامانه استعلام</span>
                <ArrowLeft class="w-4 h-4 m3-transition group-hover:-translate-x-1" />
              </button>

              <button
                type="button"
                class="w-full sm:w-auto h-11 px-5 rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:border-primary hover:text-primary text-sm font-medium flex items-center justify-center gap-2 m3-transition cursor-pointer"
                @click="goToProfile"
              >
                <UserCheck class="w-4 h-4" />
                <span>ورود به پروفایل اعضا</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </main>

    <!-- Clean Minimal Footer (Opaque M3 Surface) -->
    <footer
      class="w-full border-t border-outline-variant bg-surface-container-low py-6 px-4 sm:px-6 z-10"
    >
      <div
        class="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant text-center sm:text-right"
      >
        <div class="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span class="font-semibold text-on-surface">سامانه نصر پلاس</span>
          <span class="text-outline-variant">&bull;</span>
          <span>سازمان نظام صنفی رایانه‌ای استان اردبیل</span>
        </div>

        <div class="flex items-center gap-4">
          <button
            type="button"
            class="hover:text-primary m3-transition cursor-pointer"
            @click="goToProfile"
          >
            پروفایل اعضا
          </button>
          <span class="text-outline-variant">&bull;</span>
          <button
            type="button"
            class="hover:text-primary m3-transition cursor-pointer"
            @click="goToInquiry"
          >
            استعلام اصالت
          </button>
          <span class="text-outline-variant hidden sm:inline">&bull;</span>
          <span class="hidden sm:inline font-medium text-on-surface-variant">
            کاری از متخصصان کمیسیون نرم‌افزار استان اردبیل
          </span>
        </div>
      </div>

      <div class="sm:hidden text-center text-[11px] text-on-surface-variant mt-3 pt-3 border-t border-outline-variant/60">
        کاری از متخصصان کمیسیون نرم‌افزار استان اردبیل
      </div>
    </footer>
  </div>
</template>

<style scoped>
@keyframes heroFadeUp {
  from {
    opacity: 0;
    transform: translateY(18px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.hero-fade-up {
  opacity: 0;
  animation: heroFadeUp 620ms cubic-bezier(0.05, 0.7, 0.1, 1) forwards;
  animation-delay: var(--delay, 0ms);
}

.reveal-block {
  opacity: 0;
  transform: translateY(22px);
  transition:
    opacity 640ms cubic-bezier(0.05, 0.7, 0.1, 1),
    transform 640ms cubic-bezier(0.05, 0.7, 0.1, 1);
  transition-delay: var(--delay, 0ms);
}

.reveal-block.is-visible {
  opacity: 1;
  transform: translateY(0);
}

@media (prefers-reduced-motion: reduce) {
  .hero-fade-up,
  .reveal-block {
    opacity: 1;
    transform: none;
    animation: none;
    transition: none;
  }
}
</style>
