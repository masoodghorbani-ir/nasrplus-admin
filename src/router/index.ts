import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router';
import { useAuthStore } from '@/stores';
import AppLayout from '@/layouts/AppLayout.vue';
import AuthLayout from '@/layouts/AuthLayout.vue';

const routes: RouteRecordRaw[] = [
  // 1. Root Landing Page: Two main options (Admin vs Member Profile)
  {
    path: '/',
    name: 'HomeLanding',
    component: () => import('@/views/home/HomeLandingView.vue'),
    meta: {
      requiresAuth: false,
      title: 'درگاه خدمات الکترونیک نصر پلاس',
    },
  },

  // 2. Member Profile Portal
  {
    path: '/profile',
    name: 'MemberProfile',
    component: () => import('@/views/profile/ProfileView.vue'),
    meta: {
      requiresAuth: false,
      title: 'پروفایل و پرتال اعضای صنف',
    },
  },
  {
    path: '/profile/login',
    redirect: '/profile',
  },

  // 3. Public Member Registration & Landing
  {
    path: '/register',
    name: 'MemberRegister',
    component: () => import('@/views/public/LandingView.vue'),
    meta: {
      requiresAuth: false,
      title: 'سامانه ثبت‌نام آنلاین اعضای صنف',
    },
  },
  {
    path: '/landing',
    name: 'PublicLanding',
    component: () => import('@/views/public/LandingView.vue'),
    meta: {
      requiresAuth: false,
      title: 'پورتال جامع عضویت الکترونیک نظام صنفی رایانه‌ای',
    },
  },
  {
    path: '/portal',
    redirect: '/register',
  },
  {
    path: '/join',
    redirect: '/register',
  },

  // 3.1 Independent Member Inquiry (استعلام مستقل اعضا)
  {
    path: '/inquiry',
    name: 'MemberInquiry',
    component: () => import('@/views/public/MemberInquiryView.vue'),
    meta: {
      requiresAuth: false,
      title: 'سامانه استعلام اصالت و مجوز اعضا',
    },
  },
  {
    path: '/member-inquiry',
    redirect: '/inquiry',
  },
  {
    path: '/estelam',
    redirect: '/inquiry',
  },

  // 3.2 Public Member Personal Profile / Resume Page (صفحه شخصی پروفایل عمومی اعضا)
  {
    path: '/p/:identifier',
    name: 'MemberPublicProfile',
    component: () => import('@/views/public/MemberPublicProfileView.vue'),
    meta: {
      requiresAuth: false,
      title: 'پروفایل عمومی عضو',
    },
  },
  {
    path: '/cv/:identifier',
    redirect: (to) => `/p/${to.params.identifier}`,
  },

  // 4. Admin Authentication
  {
    path: '/admin/login',
    component: AuthLayout,
    children: [
      {
        path: '',
        name: 'Login',
        component: () => import('@/views/auth/LoginView.vue'),
        meta: {
          requiresAuth: false,
          title: 'ورود به سامانه مدیریت',
        },
      },
    ],
  },
  {
    path: '/login',
    redirect: '/admin/login',
  },

  // 5. Complete Admin Management System (/admin)
  {
    path: '/admin',
    component: AppLayout,
    redirect: '/admin/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/dashboard/DashboardView.vue'),
        meta: {
          requiresAuth: true,
          title: 'داشبورد مدیریت',
        },
      },
      {
        path: 'members',
        name: 'Members',
        component: () => import('@/views/members/MembersView.vue'),
        meta: {
          requiresAuth: true,
          title: 'مدیریت اعضا',
          permission: 'members:read',
        },
      },
      {
        path: 'members/import',
        name: 'MemberImport',
        component: () => import('@/views/members/MemberImportView.vue'),
        meta: {
          requiresAuth: true,
          title: 'ورود اعضا از اکسل',
          permission: 'members:read',
        },
      },
      {
        path: 'members/sub-members',
        name: 'MemberSubMembers',
        component: () => import('@/views/members/SubMembersView.vue'),
        meta: {
          requiresAuth: true,
          title: 'اعضای زیرمجموعه (کارکنان و خانواده)',
          permission: 'members:read',
        },
      },
      {
        path: 'desk',
        name: 'Desk',
        redirect: '/admin/desk/qualifications',
      },
      {
        path: 'desk/qualifications',
        name: 'MemberQualificationsDesk',
        component: () => import('@/views/members/MemberQualificationsDeskView.vue'),
        meta: {
          requiresAuth: true,
          title: 'کارتابل بررسی مدارک تحصیلی اعضا',
          permission: 'members:read',
        },
      },
      {
        path: 'desk/skills',
        name: 'MemberSkillsDesk',
        component: () => import('@/views/members/MemberSkillsDeskView.vue'),
        meta: {
          requiresAuth: true,
          title: 'کارتابل بررسی مهارت‌ها و گواهینامه‌های اعضا',
          permission: 'members:read',
        },
      },
      {
        path: 'desk/public-profiles',
        name: 'MemberPublicProfilesDesk',
        component: () => import('@/views/members/MemberPublicProfilesDeskView.vue'),
        meta: {
          requiresAuth: true,
          title: 'کارتابل بررسی پروفایل‌های عمومی اعضا',
          permission: 'members:read',
        },
      },
      {
        path: 'members/qualifications',
        redirect: '/admin/desk/qualifications',
      },
      {
        path: 'members/skills',
        redirect: '/admin/desk/skills',
      },
      {
        path: 'members/academic-qualifications',
        redirect: '/admin/desk/qualifications',
      },
      {
        path: 'companies',
        name: 'Companies',
        component: () => import('@/views/companies/CompaniesView.vue'),
        meta: {
          requiresAuth: true,
          title: 'مدیریت شرکت‌ها و اشخاص حقوقی',
          permission: 'companies:read',
        },
      },
      {
        path: 'lookups',
        name: 'Lookups',
        component: () => import('@/views/lookups/LookupsView.vue'),
        meta: {
          requiresAuth: true,
          requiresSuperAdmin: true,
          title: 'اطلاعات پایه و دسته‌بندی‌ها',
          permission: 'lookups:read',
        },
      },
      {
        path: 'lookups/:tab',
        name: 'LookupTab',
        component: () => import('@/views/lookups/LookupsView.vue'),
        meta: {
          requiresAuth: true,
          requiresSuperAdmin: true,
          title: 'اطلاعات پایه و دسته‌بندی‌ها',
          permission: 'lookups:read',
        },
      },
      {
        path: 'admins',
        name: 'Admins',
        component: () => import('@/views/admins/AdminsView.vue'),
        meta: {
          requiresAuth: true,
          requiresSuperAdmin: true,
          title: 'مدیران، کارشناسان و سطوح دسترسی',
          permission: 'admins:manage',
        },
      },
      {
        path: 'users',
        redirect: '/admin/admins',
      },
      {
        path: 'settings',
        name: 'ManagementSettings',
        component: () => import('@/views/settings/ManagementSettingsView.vue'),
        meta: {
          requiresAuth: true,
          requiresSuperAdmin: true,
          title: 'تنظیمات مدیریتی',
          permission: 'admins:manage',
        },
      },
      {
        path: 'settings/:tab',
        name: 'ManagementSettingsTab',
        component: () => import('@/views/settings/ManagementSettingsView.vue'),
        meta: {
          requiresAuth: true,
          requiresSuperAdmin: true,
          title: 'تنظیمات مدیریتی',
          permission: 'admins:manage',
        },
      },
      {
        path: 'login-logs',
        redirect: '/admin/settings/login-logs',
      },
    ],
  },

  // 6. Legacy Route Redirects to /admin
  {
    path: '/expert/reviews',
    redirect: '/admin/desk/skills',
  },
  {
    path: '/dashboard',
    redirect: '/admin/dashboard',
  },
  {
    path: '/desk',
    redirect: '/admin/desk/qualifications',
  },
  {
    path: '/desk/qualifications',
    redirect: '/admin/desk/qualifications',
  },
  {
    path: '/desk/skills',
    redirect: '/admin/desk/skills',
  },
  {
    path: '/members',
    redirect: '/admin/members',
  },
  {
    path: '/members/skills',
    redirect: '/admin/desk/skills',
  },
  {
    path: '/members/qualifications',
    redirect: '/admin/desk/qualifications',
  },
  {
    path: '/companies',
    redirect: '/admin/companies',
  },
  {
    path: '/lookups',
    redirect: '/admin/lookups',
  },
  {
    path: '/lookups/:tab',
    redirect: (to) => `/admin/lookups/${to.params.tab}`,
  },
  {
    path: '/admin/specializations',
    redirect: '/admin/lookups?tab=specializations',
  },
  {
    path: '/specializations',
    redirect: '/admin/lookups?tab=specializations',
  },
  {
    path: '/admins',
    redirect: '/admin/admins',
  },
  {
    path: '/users',
    redirect: '/admin/admins',
  },
  {
    path: '/settings',
    redirect: '/admin/settings',
  },
  {
    path: '/settings/:tab',
    redirect: (to) => `/admin/settings/${to.params.tab}`,
  },
  {
    path: '/login-logs',
    redirect: '/admin/settings/login-logs',
  },

  // 7. Fallback Catch-all Route
  {
    path: '/:pathMatch(.*)*',
    redirect: (to) => {
      if (to.path.startsWith('/admin')) {
        return '/admin/dashboard';
      }
      return '/';
    },
  },
];

export const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

router.beforeEach((to, _from, next) => {
  const authStore = useAuthStore();

  // Update dynamic Persian document title
  const pageTitle = (to.meta?.title as string) || '';
  document.title = pageTitle
    ? `${pageTitle} | سامانه نصر پلاس`
    : 'سامانه نصر پلاس | سازمان نظام صنفی رایانه‌ای اردبیل';

  const requiresAuth = to.meta?.requiresAuth !== false;
  const token = localStorage.getItem('nasrplus_token');

  if (requiresAuth && !token) {
    next({
      path: '/admin/login',
      query: { redirect: to.fullPath },
    });
  } else if ((to.path === '/login' || to.path === '/admin/login') && token) {
    next('/admin/dashboard');
  } else if (to.meta?.requiresSuperAdmin && !authStore.isSuperAdmin) {
    // If not superadmin, deny access to superadmin-only management sections
    next('/admin/dashboard');
  } else if (to.meta?.permission && !authStore.hasPermission(to.meta.permission as string)) {
    // If lacks permission, redirect to admin dashboard
    next('/admin/dashboard');
  } else {
    next();
  }
});

export default router;
