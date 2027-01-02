<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore, useThemeStore, useLookupsStore, useDeskStore } from '@/stores';
import { AppLogo } from '@/components/ui';
import { toPersianDigits } from '@/utils/formatters';
import {
  LayoutDashboard,
  Users,
  Building2,
  Database,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X,
  GraduationCap,
  Award,
  ClipboardCheck,
  Layers,
  Bookmark,
  BookOpen,
  LayoutGrid,
  Settings,
  Globe,
} from 'lucide-vue-next';

interface NavItem {
  name: string;
  label: string;
  path: string;
  icon: any;
  permission?: string;
  superAdminOnly?: boolean;
  badge?: string;
}

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const themeStore = useThemeStore();
const lookupsStore = useLookupsStore();
const deskStore = useDeskStore();

const navItems: NavItem[] = [
  {
    name: 'dashboard',
    label: 'داشبورد',
    path: '/admin/dashboard',
    icon: LayoutDashboard,
  },
  {
    name: 'members',
    label: 'مدیریت اعضا',
    path: '/admin/members',
    icon: Users,
    permission: 'members:read',
  },
  {
    name: 'desk',
    label: 'کارتابل',
    path: '/admin/desk/qualifications',
    icon: ClipboardCheck,
    permission: 'members:read',
  },
  {
    name: 'companies',
    label: 'مدیریت شرکت‌ها',
    path: '/admin/companies',
    icon: Building2,
    permission: 'companies:read',
  },
  {
    name: 'lookups',
    label: 'اطلاعات پایه و دسته‌بندی‌ها',
    path: '/admin/lookups',
    icon: Database,
    superAdminOnly: true,
  },
  {
    name: 'admins',
    label: 'مدیران و کارشناسان',
    path: '/admin/admins',
    icon: ShieldCheck,
    superAdminOnly: true,
  },
  {
    name: 'settings',
    label: 'تنظیمات مدیریتی',
    path: '/admin/settings',
    icon: Settings,
    superAdminOnly: true,
  },
];

const filteredNavItems = computed(() => {
  return navItems.filter((item) => {
    if (item.superAdminOnly && !authStore.isSuperAdmin) {
      return false;
    }
    if (!item.permission) return true;
    return authStore.hasPermission(item.permission);
  });
});

function isItemActive(path: string): boolean {
  if (path === '/admin/dashboard') {
    return route.path === '/admin/dashboard' || route.path === '/admin';
  }
  return route.path.startsWith(path);
}

const isDeskSectionActive = computed(() => {
  return (
    route.path.startsWith('/admin/desk') ||
    route.path.startsWith('/desk') ||
    route.path.startsWith('/admin/members/qualifications') ||
    route.path.startsWith('/admin/members/skills') ||
    route.path.startsWith('/members/qualifications') ||
    route.path.startsWith('/members/skills')
  );
});

const isMembersSectionActive = computed(() => {
  if (isDeskSectionActive.value) return false;
  return route.path.startsWith('/admin/members') || route.path.startsWith('/members');
});

const isAllMembersActive = computed(() => {
  return (
    (route.path === '/admin/members' || route.path === '/members') &&
    !route.query.membershipTypeId &&
    !route.query.type
  );
});

const isSubMembersPageActive = computed(() => {
  return route.path.startsWith('/admin/members/sub-members');
});

const isQualificationsDeskActive = computed(() => {
  return (
    route.path.startsWith('/admin/desk/qualifications') ||
    route.path.startsWith('/desk/qualifications') ||
    route.path.startsWith('/admin/members/qualifications') ||
    route.path.startsWith('/admin/members/academic-qualifications') ||
    route.path.startsWith('/members/qualifications')
  );
});

const isSkillsDeskActive = computed(() => {
  return (
    route.path.startsWith('/admin/desk/skills') ||
    route.path.startsWith('/desk/skills') ||
    route.path.startsWith('/admin/members/skills') ||
    route.path.startsWith('/members/skills')
  );
});

const isPublicProfilesDeskActive = computed(() => {
  return (
    route.path.startsWith('/admin/desk/public-profiles') ||
    route.path.startsWith('/desk/public-profiles')
  );
});

const isLookupsSectionActive = computed(() => {
  return route.path.startsWith('/admin/lookups') || route.path.startsWith('/lookups');
});

const isAllLookupsActive = computed(() => {
  return (
    isLookupsSectionActive.value &&
    !route.query.tab &&
    !route.params.tab
  );
});

const isSpecializationsLookupActive = computed(() => {
  if (!isLookupsSectionActive.value) return false;
  const tab = (route.query.tab || route.params.tab) ? String(route.query.tab || route.params.tab) : '';
  return tab === 'specializations';
});

function isLookupTabActive(tabId: string): boolean {
  if (!isLookupsSectionActive.value) return false;
  const tab = (route.query.tab || route.params.tab) ? String(route.query.tab || route.params.tab) : '';
  return tab === tabId;
}

const isMembersSubmenuOpen = ref(isMembersSectionActive.value);
const isDeskSubmenuOpen = ref(isDeskSectionActive.value);
const isLookupsSubmenuOpen = ref(isLookupsSectionActive.value);

watch(
  () => route.path,
  () => {
    if (isMembersSectionActive.value) {
      isMembersSubmenuOpen.value = true;
    }
    if (isDeskSectionActive.value) {
      isDeskSubmenuOpen.value = true;
    }
    if (isLookupsSectionActive.value) {
      isLookupsSubmenuOpen.value = true;
    }
  }
);

onMounted(() => {
  lookupsStore.fetchAllLookups();
  deskStore.fetchPendingCounts();
});

function isMembershipTypeActive(id: string, title?: string): boolean {
  if (route.path !== '/admin/members' && route.path !== '/members') return false;
  const current = (route.query.membershipTypeId || route.query.type)
    ? String(route.query.membershipTypeId || route.query.type)
    : '';
  if (!current) return false;
  return current === id || (!!title && current === title);
}

function navigateTo(path: string) {
  router.push(path);
  themeStore.toggleMobileSidebar(false);
}

function handleMembersParentClick() {
  if (themeStore.sidebarCollapsed) {
    themeStore.toggleSidebar();
    isMembersSubmenuOpen.value = true;
    navigateToMembers(undefined);
  } else {
    isMembersSubmenuOpen.value = !isMembersSubmenuOpen.value;
    if (isMembersSubmenuOpen.value && !isMembersSectionActive.value) {
      navigateToMembers(undefined);
    }
  }
}

function handleDeskParentClick() {
  if (themeStore.sidebarCollapsed) {
    themeStore.toggleSidebar();
    isDeskSubmenuOpen.value = true;
    navigateTo('/admin/desk/qualifications');
  } else {
    isDeskSubmenuOpen.value = !isDeskSubmenuOpen.value;
    if (isDeskSubmenuOpen.value && !isDeskSectionActive.value) {
      navigateTo('/admin/desk/qualifications');
    }
  }
}

function navigateToMembers(typeId?: string) {
  const currentQueryTypeId = (route.query.membershipTypeId || route.query.type)
    ? String(route.query.membershipTypeId || route.query.type)
    : '';
  if ((route.path === '/admin/members' || route.path === '/members') && (typeId ? currentQueryTypeId === typeId : !currentQueryTypeId)) {
    themeStore.toggleMobileSidebar(false);
    return;
  }

  if (typeId) {
    router.push({
      path: '/admin/members',
      query: { membershipTypeId: typeId },
    });
  } else {
    router.push({
      path: '/admin/members',
    });
  }
  themeStore.toggleMobileSidebar(false);
}

function handleLookupsParentClick() {
  if (themeStore.sidebarCollapsed) {
    themeStore.toggleSidebar();
    isLookupsSubmenuOpen.value = true;
    navigateToLookups(undefined);
  } else {
    isLookupsSubmenuOpen.value = !isLookupsSubmenuOpen.value;
    if (isLookupsSubmenuOpen.value && !isLookupsSectionActive.value) {
      navigateToLookups(undefined);
    }
  }
}

function navigateToLookups(tab?: string) {
  const currentTab = (route.query.tab || route.params.tab) ? String(route.query.tab || route.params.tab) : '';
  if (isLookupsSectionActive.value && (tab ? currentTab === tab : !currentTab)) {
    themeStore.toggleMobileSidebar(false);
    return;
  }

  if (tab) {
    router.push({
      path: '/admin/lookups',
      query: { tab },
    });
  } else {
    router.push({
      path: '/admin/lookups',
    });
  }
  themeStore.toggleMobileSidebar(false);
}
</script>

<template>
  <aside
    :class="[
      'h-full flex flex-col bg-surface-container-low border-e border-outline-variant transition-all duration-200 select-none z-30',
      themeStore.sidebarCollapsed ? 'w-20' : 'w-64',
    ]"
    dir="rtl"
  >
    <!-- Brand Header -->
    <div
      :class="[
        'h-16 flex items-center px-4 border-b border-outline-variant shrink-0',
        themeStore.sidebarCollapsed ? 'justify-center' : 'justify-between',
      ]"
    >
      <div
        class="flex items-center cursor-pointer overflow-hidden min-w-0"
        @click="navigateTo('/admin/dashboard')"
      >
        <AppLogo
          size="sm"
          :hide-text="themeStore.sidebarCollapsed"
        />
      </div>

      <!-- Close Mobile Sidebar Button -->
      <button
        type="button"
        class="lg:hidden h-11 w-11 inline-flex items-center justify-center rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high m3-transition cursor-pointer shrink-0"
        aria-label="بستن منو"
        @click="themeStore.toggleMobileSidebar(false)"
      >
        <X class="w-5 h-5" />
      </button>
    </div>

    <!-- Navigation Links -->
    <div class="flex-1 overflow-y-auto overscroll-contain px-3 py-4 space-y-1.5">
      <div
        v-if="!themeStore.sidebarCollapsed"
        class="px-3 pb-2 text-[11px] font-semibold text-on-surface-variant"
      >
        منوی اصلی
      </div>

      <nav class="space-y-1">
        <template v-for="item in filteredNavItems" :key="item.name">
          <!-- Special Members Item with Submenu -->
          <div v-if="item.name === 'members'" class="space-y-1">
            <!-- Collapsed Mode: Single Icon Button -->
            <button
              v-if="themeStore.sidebarCollapsed"
              type="button"
              :title="item.label"
              :class="[
                'w-full flex items-center justify-center px-0 py-2.5 rounded-full text-sm font-medium m3-transition cursor-pointer',
                isMembersSectionActive
                  ? 'bg-secondary-container text-on-secondary-container font-semibold'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
              ]"
              @click="handleMembersParentClick"
            >
              <component
                :is="item.icon"
                class="w-5 h-5 shrink-0"
              />
            </button>

            <!-- Expanded Mode: Accordion Header & Submenu -->
            <div v-else>
              <button
                type="button"
                :class="[
                  'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium m3-transition cursor-pointer',
                  isMembersSectionActive
                    ? 'bg-surface-container-high text-on-surface font-semibold'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
                ]"
                @click="handleMembersParentClick"
              >
                <div class="flex items-center gap-3 truncate min-w-0">
                  <component
                    :is="item.icon"
                    :class="[
                      'w-5 h-5 shrink-0',
                      isMembersSectionActive ? 'text-primary' : 'text-on-surface-variant',
                    ]"
                  />
                  <span class="truncate text-right">{{ item.label }}</span>
                </div>

                <ChevronDown
                  :class="[
                    'w-4 h-4 shrink-0 text-on-surface-variant m3-transition',
                    isMembersSubmenuOpen ? 'rotate-180' : '',
                  ]"
                />
              </button>

              <!-- Collapsible Submenu -->
              <div
                v-show="isMembersSubmenuOpen"
                class="pr-3 mr-4 border-r border-outline-variant space-y-1 mt-1"
              >
                <!-- 1. All Members Option -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isAllMembersActive
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateToMembers(undefined)"
                >
                  <span
                    :class="[
                      'w-1.5 h-1.5 rounded-full shrink-0',
                      isAllMembersActive ? 'bg-primary' : 'bg-outline',
                    ]"
                  ></span>
                  <span class="truncate">مشاهده همه اعضا</span>
                </button>

                <!-- Membership Types -->
                <button
                  v-for="mType in lookupsStore.membershipTypes"
                  :key="mType._id"
                  type="button"
                  :class="[
                    'w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isMembershipTypeActive(mType._id, mType.title)
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateToMembers(mType._id)"
                >
                  <span
                    :class="[
                      'w-1.5 h-1.5 rounded-full shrink-0',
                      isMembershipTypeActive(mType._id, mType.title) ? 'bg-primary' : 'bg-outline',
                    ]"
                  ></span>
                  <span class="truncate">{{ mType.title }}</span>
                </button>

                <!-- Sub-Members Directory & Lookup -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isSubMembersPageActive
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateTo('/admin/members/sub-members')"
                >
                  <span
                    :class="[
                      'w-1.5 h-1.5 rounded-full shrink-0',
                      isSubMembersPageActive ? 'bg-primary' : 'bg-outline',
                    ]"
                  ></span>
                  <span class="truncate">اعضای زیرمجموعه</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Special Desk Item with Submenu -->
          <div v-else-if="item.name === 'desk'" class="space-y-1">
            <!-- Collapsed Mode: Single Icon Button with Badge -->
            <button
              v-if="themeStore.sidebarCollapsed"
              type="button"
              :title="item.label"
              :class="[
                'w-full flex items-center justify-center px-0 py-2.5 rounded-full text-sm font-medium m3-transition cursor-pointer relative',
                isDeskSectionActive
                  ? 'bg-secondary-container text-on-secondary-container font-semibold'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
              ]"
              @click="handleDeskParentClick"
            >
              <div class="relative">
                <component
                  :is="item.icon"
                  class="w-5 h-5 shrink-0"
                />
                <!-- Collapsed numeric badge indicator -->
                <span
                  v-if="deskStore.totalPendingCount > 0"
                  class="absolute -top-1.5 -left-2 min-w-[16px] h-4 px-1 rounded-full bg-warning-container text-on-warning-container text-[10px] font-bold leading-none inline-flex items-center justify-center tabular-nums"
                >
                  {{ toPersianDigits(deskStore.totalPendingCount) }}
                </span>
              </div>
            </button>

            <!-- Expanded Mode: Accordion Header & Submenu -->
            <div v-else>
              <button
                type="button"
                :class="[
                  'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium m3-transition cursor-pointer',
                  isDeskSectionActive
                    ? 'bg-surface-container-high text-on-surface font-semibold'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
                ]"
                @click="handleDeskParentClick"
              >
                <div class="flex items-center gap-3 truncate min-w-0">
                  <component
                    :is="item.icon"
                    :class="[
                      'w-5 h-5 shrink-0',
                      isDeskSectionActive ? 'text-primary' : 'text-on-surface-variant',
                    ]"
                  />
                  <span class="truncate text-right">{{ item.label }}</span>
                </div>

                <div class="flex items-center gap-1.5 shrink-0">
                  <!-- Total Pending Badge on Parent Desk -->
                  <span
                    v-if="deskStore.totalPendingCount > 0"
                    class="h-5 min-w-[20px] px-1.5 text-[10px] font-semibold leading-none rounded-full inline-flex items-center justify-center tabular-nums bg-warning-container text-on-warning-container"
                    :title="`${toPersianDigits(deskStore.totalPendingCount)} پرونده در انتظار بررسی`"
                  >
                    {{ toPersianDigits(deskStore.totalPendingCount) }}
                  </span>

                  <ChevronDown
                    :class="[
                      'w-4 h-4 shrink-0 text-on-surface-variant m3-transition',
                      isDeskSubmenuOpen ? 'rotate-180' : '',
                    ]"
                  />
                </div>
              </button>

              <!-- Collapsible Submenu -->
              <div
                v-show="isDeskSubmenuOpen"
                class="pr-3 mr-4 border-r border-outline-variant space-y-1 mt-1"
              >
                <!-- 1. Academic Qualifications Verification Desk -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isQualificationsDeskActive
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateTo('/admin/desk/qualifications')"
                >
                  <div class="flex items-center gap-2 truncate min-w-0">
                    <GraduationCap class="w-3.5 h-3.5 shrink-0" />
                    <span class="truncate">بررسی مدارک تحصیلی</span>
                  </div>

                  <!-- Qualifications Pending Badge -->
                  <span
                    v-if="deskStore.pendingQualificationsCount > 0"
                    class="h-4.5 min-w-[18px] px-1.5 text-[10px] font-semibold leading-none rounded-full inline-flex items-center justify-center tabular-nums shrink-0 bg-warning-container text-on-warning-container"
                    :title="`${toPersianDigits(deskStore.pendingQualificationsCount)} مدرک در انتظار بررسی`"
                  >
                    {{ toPersianDigits(deskStore.pendingQualificationsCount) }}
                  </span>
                </button>

                <!-- 2. Member Skills & Specializations Verification Desk -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isSkillsDeskActive
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateTo('/admin/desk/skills')"
                >
                  <div class="flex items-center gap-2 truncate min-w-0">
                    <Award class="w-3.5 h-3.5 shrink-0" />
                    <span class="truncate">بررسی مهارت‌ها و گواهی‌ها</span>
                  </div>

                  <!-- Skills Pending Badge -->
                  <span
                    v-if="deskStore.pendingSkillsCount > 0"
                    class="h-4.5 min-w-[18px] px-1.5 text-[10px] font-semibold leading-none rounded-full inline-flex items-center justify-center tabular-nums shrink-0 bg-warning-container text-on-warning-container"
                    :title="`${toPersianDigits(deskStore.pendingSkillsCount)} مهارت در انتظار بررسی`"
                  >
                    {{ toPersianDigits(deskStore.pendingSkillsCount) }}
                  </span>
                </button>

                <!-- 3. Member Public Profiles Verification Desk -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isPublicProfilesDeskActive
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateTo('/admin/desk/public-profiles')"
                >
                  <div class="flex items-center gap-2 truncate min-w-0">
                    <Globe class="w-3.5 h-3.5 shrink-0" />
                    <span class="truncate">بررسی پروفایل‌های عمومی</span>
                  </div>

                  <!-- Public Profiles Pending Badge -->
                  <span
                    v-if="deskStore.pendingPublicProfilesCount > 0"
                    class="h-4.5 min-w-[18px] px-1.5 text-[10px] font-semibold leading-none rounded-full inline-flex items-center justify-center tabular-nums shrink-0 bg-warning-container text-on-warning-container"
                    :title="`${toPersianDigits(deskStore.pendingPublicProfilesCount)} پروفایل عمومی در انتظار بررسی`"
                  >
                    {{ toPersianDigits(deskStore.pendingPublicProfilesCount) }}
                  </span>
                </button>
              </div>
            </div>
          </div>

          <!-- Special Lookups Item with Submenu -->
          <div v-else-if="item.name === 'lookups'" class="space-y-1">
            <!-- Collapsed Mode: Single Icon Button -->
            <button
              v-if="themeStore.sidebarCollapsed"
              type="button"
              :title="item.label"
              :class="[
                'w-full flex items-center justify-center px-0 py-2.5 rounded-full text-sm font-medium m3-transition cursor-pointer',
                isLookupsSectionActive
                  ? 'bg-secondary-container text-on-secondary-container font-semibold'
                  : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
              ]"
              @click="handleLookupsParentClick"
            >
              <component
                :is="item.icon"
                class="w-5 h-5 shrink-0"
              />
            </button>

            <!-- Expanded Mode: Accordion Header & Submenu -->
            <div v-else>
              <button
                type="button"
                :class="[
                  'w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium m3-transition cursor-pointer',
                  isLookupsSectionActive
                    ? 'bg-surface-container-high text-on-surface font-semibold'
                    : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
                ]"
                @click="handleLookupsParentClick"
              >
                <div class="flex items-center gap-3 truncate min-w-0">
                  <component
                    :is="item.icon"
                    :class="[
                      'w-5 h-5 shrink-0',
                      isLookupsSectionActive ? 'text-primary' : 'text-on-surface-variant',
                    ]"
                  />
                  <span class="truncate text-right">{{ item.label }}</span>
                </div>

                <div class="flex items-center gap-1.5 shrink-0">
                  <ChevronDown
                    :class="[
                      'w-4 h-4 shrink-0 text-on-surface-variant m3-transition',
                      isLookupsSubmenuOpen ? 'rotate-180' : '',
                    ]"
                  />
                </div>
              </button>

              <!-- Collapsible Submenu -->
              <div
                v-show="isLookupsSubmenuOpen"
                class="pr-3 mr-4 border-r border-outline-variant space-y-1 mt-1"
              >
                <!-- 1. All Lookups / Hub -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isAllLookupsActive
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateToLookups(undefined)"
                >
                  <LayoutGrid class="w-3.5 h-3.5 shrink-0" />
                  <span class="truncate">پیشخوان اطلاعات پایه</span>
                </button>

                <!-- 2. Specializations -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isSpecializationsLookupActive
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateToLookups('specializations')"
                >
                  <div class="flex items-center gap-2 truncate min-w-0">
                    <Layers class="w-3.5 h-3.5 shrink-0" />
                    <span class="truncate">رسته‌های تخصصی فاوا</span>
                  </div>

                  <span
                    v-if="lookupsStore.specializations.length > 0"
                    class="h-4.5 min-w-[18px] px-1.5 text-[10px] font-semibold leading-none rounded-full inline-flex items-center justify-center tabular-nums shrink-0 bg-surface-container-highest text-on-surface-variant"
                  >
                    {{ toPersianDigits(lookupsStore.specializations.length) }}
                  </span>
                </button>

                <!-- 3. Membership Types -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isLookupTabActive('membership-types')
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateToLookups('membership-types')"
                >
                  <Bookmark class="w-3.5 h-3.5 shrink-0" />
                  <span class="truncate">انواع عضویت در صنف</span>
                </button>

                <!-- 4. Ranks -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isLookupTabActive('ranks')
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateToLookups('ranks')"
                >
                  <Award class="w-3.5 h-3.5 shrink-0" />
                  <span class="truncate">رتبه‌ها و درجات صنفی</span>
                </button>

                <!-- 5. Nature of Memberships -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isLookupTabActive('nature-of-memberships')
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateToLookups('nature-of-memberships')"
                >
                  <Database class="w-3.5 h-3.5 shrink-0" />
                  <span class="truncate">ماهیت عضویت</span>
                </button>

                <!-- 6. Academic Fields -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isLookupTabActive('academic-fields')
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateToLookups('academic-fields')"
                >
                  <BookOpen class="w-3.5 h-3.5 shrink-0" />
                  <span class="truncate">رشته‌های تحصیلی</span>
                </button>

                <!-- 7. Degree Levels -->
                <button
                  type="button"
                  :class="[
                    'w-full flex items-center gap-2 px-3 py-2 rounded-full text-xs m3-transition cursor-pointer text-right',
                    isLookupTabActive('degree-levels')
                      ? 'bg-secondary-container text-on-secondary-container font-semibold'
                      : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface font-medium',
                  ]"
                  @click="navigateToLookups('degree-levels')"
                >
                  <GraduationCap class="w-3.5 h-3.5 shrink-0" />
                  <span class="truncate">مقاطع تحصیلی</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Standard Nav Item -->
          <button
            v-else
            type="button"
            :title="themeStore.sidebarCollapsed ? item.label : undefined"
            :class="[
              'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-sm font-medium m3-transition cursor-pointer',
              isItemActive(item.path)
                ? 'bg-secondary-container text-on-secondary-container font-semibold'
                : 'text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface',
              themeStore.sidebarCollapsed ? 'justify-center px-0' : '',
            ]"
            @click="navigateTo(item.path)"
          >
            <component
              :is="item.icon"
              :class="[
                'w-5 h-5 shrink-0',
                isItemActive(item.path) ? 'text-primary' : 'text-on-surface-variant',
              ]"
            />

            <span v-if="!themeStore.sidebarCollapsed" class="truncate text-right flex-1">
              {{ item.label }}
            </span>

            <span
              v-if="!themeStore.sidebarCollapsed && item.badge"
              class="text-[11px] px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-semibold"
            >
              {{ item.badge }}
            </span>
          </button>
        </template>
      </nav>
    </div>

    <!-- Sidebar Footer / Collapse Toggle on Desktop -->
    <div
      class="p-3 border-t border-outline-variant shrink-0 hidden lg:flex items-center justify-between"
    >
      <button
        type="button"
        class="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-full text-xs font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high m3-transition cursor-pointer"
        @click="themeStore.toggleSidebar"
      >
        <component
          :is="themeStore.sidebarCollapsed ? ChevronLeft : ChevronRight"
          class="w-4 h-4"
        />
        <span v-if="!themeStore.sidebarCollapsed">جمع کردن منو</span>
      </button>
    </div>
  </aside>
</template>
