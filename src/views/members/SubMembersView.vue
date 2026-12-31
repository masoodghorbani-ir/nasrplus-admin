<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { membersApi } from '@/api';
import { useLookupsStore, useNotificationStore } from '@/stores';
import {
  type Member,
  type SubMember,
  type SubMemberType,
  subMemberTypeConfig,
  canMemberAddEmployees,
} from '@/types';
import {
  Badge,
  Pagination,
  EmptyState,
  ConfirmDialog,
} from '@/components/ui';
import MemberDetailDrawer from './MemberDetailDrawer.vue';
import SubMemberFormModal from './components/SubMemberFormModal.vue';
import { resolvePhotoUrl } from '@/services/member-photo.service';
import {
  toPersianDigits,
  formatPersianDate,
} from '@/utils/formatters';
import { extractErrorMessage } from '@/utils/errors';
import {
  Users,
  Briefcase,
  Search,
  Copy,
  Check,
  User,
  ExternalLink,
  Edit2,
  Trash2,
  Calendar,
} from 'lucide-vue-next';

const lookupsStore = useLookupsStore();
const notificationStore = useNotificationStore();

// --- Global List State ---
const items = ref<SubMember[]>([]);
const isLoading = ref(false);
const page = ref(1);
const limit = ref(20);
const total = ref(0);
const totalPages = ref(1);
const searchQuery = ref('');
const typeFilter = ref<'' | SubMemberType>('');

// --- Drawer & Modals ---
const drawerOpen = ref(false);
const selectedParentMemberId = ref<string | null>(null);
const drawerInitialTab = ref<'info' | 'sub-members'>('info');

const isEditModalOpen = ref(false);
const editingSubMember = ref<SubMember | null>(null);
const editingParentMember = ref<Member | null>(null);

const itemToDelete = ref<SubMember | null>(null);
const isDeleting = ref(false);
const copiedId = ref<string | null>(null);

let searchDebounce: ReturnType<typeof setTimeout> | null = null;

function getParentMember(item: SubMember): Member | null {
  return item.memberId && typeof item.memberId === 'object'
    ? (item.memberId as Member)
    : null;
}

function getParentDisplayName(parent: Member | null): string {
  if (!parent) return '—';
  const fullName = `${parent.firstName || ''} ${parent.lastName || ''}`.trim();
  if (fullName) return fullName;
  if (parent.companyInformation && typeof parent.companyInformation === 'object') {
    return (parent.companyInformation as any).title || parent.memberCode;
  }
  return parent.memberCode;
}

async function fetchSubMembers() {
  isLoading.value = true;
  try {
    const res = await membersApi.getAllSubMembers({
      page: page.value,
      limit: limit.value,
      search: searchQuery.value.trim() || undefined,
      type: typeFilter.value || undefined,
    });
    if (res.success) {
      items.value = res.data || [];
      total.value = res.meta?.total ?? items.value.length;
      totalPages.value = res.meta?.totalPages ?? 1;
    }
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در دریافت لیست اعضای زیرمجموعه'));
  } finally {
    isLoading.value = false;
  }
}

function openParentDrawer(parentId: string, tab: 'info' | 'sub-members' = 'info') {
  selectedParentMemberId.value = parentId;
  drawerInitialTab.value = tab;
  drawerOpen.value = true;
}

function openEditSubMember(item: SubMember) {
  const parent = getParentMember(item);
  if (!parent?._id) return;
  editingParentMember.value = parent;
  editingSubMember.value = item;
  isEditModalOpen.value = true;
}

async function handleConfirmDelete() {
  if (!itemToDelete.value) return;
  const parent = getParentMember(itemToDelete.value);
  const parentId = parent?._id || (typeof itemToDelete.value.memberId === 'string' ? itemToDelete.value.memberId : '');
  if (!parentId) return;

  isDeleting.value = true;
  try {
    const res = await membersApi.deleteMemberSubMember(parentId, itemToDelete.value._id);
    if (res.success) {
      notificationStore.success('عضو زیرمجموعه با موفقیت حذف شد.');
      fetchSubMembers();
    }
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در حذف عضو زیرمجموعه'));
  } finally {
    isDeleting.value = false;
    itemToDelete.value = null;
  }
}

function copyCode(code: string, id: string) {
  navigator.clipboard.writeText(code);
  copiedId.value = id;
  notificationStore.success('کد عضویت زیرمجموعه کپی شد.');
  setTimeout(() => {
    if (copiedId.value === id) copiedId.value = null;
  }, 1800);
}

watch(searchQuery, () => {
  if (searchDebounce) clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    page.value = 1;
    fetchSubMembers();
  }, 350);
});

watch(typeFilter, () => {
  page.value = 1;
  fetchSubMembers();
});

function handlePageChange(newPage: number) {
  page.value = newPage;
  fetchSubMembers();
}

onMounted(() => {
  lookupsStore.fetchAllLookups();
  fetchSubMembers();
});
</script>

<template>
  <div class="space-y-6 text-right" dir="rtl">
    <!-- Page Header -->
    <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-xl font-black text-slate-900 dark:text-slate-100">
          اعضای زیرمجموعه (کارکنان و خانواده)
        </h1>
        <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
          مدیریت، جستجو و شناسایی کد عضویت زیرمجموعه‌های ثبت‌شده توسط اعضای صنف
        </p>
      </div>
      <div class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 font-semibold dark:border-slate-700 dark:bg-slate-900">
          کل زیرمجموعه‌ها: <strong class="tabular-nums text-slate-900 dark:text-slate-100">{{ toPersianDigits(total) }}</strong>
        </span>
      </div>
    </div>

    <!-- Filters & Search Bar -->
    <div class="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
      <div class="relative flex-1 max-w-md">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="جستجو با کد عضویت زیرمجموعه، کد ملی، نام یا کد عضو اصلی..."
          class="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-3 text-xs text-slate-800 transition focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        <Search class="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          :class="[
            'rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
            typeFilter === ''
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300',
          ]"
          @click="typeFilter = ''"
        >
          همه
        </button>
        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
            typeFilter === 'EMPLOYEE'
              ? 'bg-brand-600 text-white'
              : 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300',
          ]"
          @click="typeFilter = 'EMPLOYEE'"
        >
          <Briefcase class="h-3.5 w-3.5" />
          <span>کارکنان</span>
        </button>
        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
            typeFilter === 'FAMILY'
              ? 'bg-purple-600 text-white'
              : 'bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-950/40 dark:text-purple-300',
          ]"
          @click="typeFilter = 'FAMILY'"
        >
          <Users class="h-3.5 w-3.5" />
          <span>خانواده</span>
        </button>
      </div>
    </div>

    <!-- Sub-Members Table -->
    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <div v-if="isLoading" class="p-6 space-y-3">
        <div
          v-for="n in 5"
          :key="n"
          class="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800"
        />
      </div>

      <div v-else-if="items.length === 0" class="p-8">
        <EmptyState
          title="عضو زیرمجموعه‌ای یافت نشد"
          description="هنوز زیرمجموعه‌ای با فیلترهای انتخاب‌شده ثبت نشده است."
        >
          <template #icon>
            <Users class="h-7 w-7 text-slate-400" />
          </template>
        </EmptyState>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="w-full text-right text-xs">
          <thead class="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
            <tr>
              <th class="px-4 py-3 font-semibold">عضو زیرمجموعه</th>
              <th class="px-4 py-3 font-semibold">نوع</th>
              <th class="px-4 py-3 font-semibold">کد ملی</th>
              <th class="px-4 py-3 font-semibold">کد عضویت زیرمجموعه</th>
              <th class="px-4 py-3 font-semibold">عضو اصلی (بالادستی)</th>
              <th class="px-4 py-3 font-semibold">تاریخ ثبت</th>
              <th class="px-4 py-3 font-semibold text-left">عملیات</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
            <tr
              v-for="item in items"
              :key="item._id"
              class="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
            >
              <!-- Sub-Member Identity -->
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div class="h-10 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center dark:border-slate-700 dark:bg-slate-800">
                    <img
                      v-if="item.profileImage"
                      :src="resolvePhotoUrl(item.profileImage)"
                      :alt="`${item.firstName} ${item.lastName}`"
                      class="h-full w-full object-cover"
                    />
                    <User v-else class="h-4 w-4 text-slate-400" />
                  </div>
                  <div class="min-w-0">
                    <p class="font-bold text-slate-900 dark:text-slate-100">
                      {{ item.firstName }} {{ item.lastName }}
                    </p>
                    <p class="text-[11px] text-slate-400 flex items-center gap-2">
                      <span v-if="item.fatherName">فرزند {{ item.fatherName }}</span>
                      <span v-if="item.birthDate" class="inline-flex items-center gap-0.5 tabular-nums">
                        <Calendar class="h-3 w-3" />
                        {{ formatPersianDate(item.birthDate) }}
                      </span>
                    </p>
                  </div>
                </div>
              </td>

              <!-- Type -->
              <td class="px-4 py-3">
                <Badge
                  :variant="subMemberTypeConfig[item.type]?.badgeVariant || 'purple'"
                  size="sm"
                >
                  {{ subMemberTypeConfig[item.type]?.label || item.type }}
                </Badge>
              </td>

              <!-- National Code -->
              <td class="px-4 py-3 font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                {{ toPersianDigits(item.nationalCode) }}
              </td>

              <!-- Sub-Member Code -->
              <td class="px-4 py-3">
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-brand-200/70 bg-brand-50/70 px-2 py-1 font-mono text-[11px] font-bold text-brand-700 transition hover:bg-brand-100 dark:border-brand-800/60 dark:bg-brand-950/40 dark:text-brand-300 cursor-pointer"
                  title="کپی کد عضویت زیرمجموعه"
                  @click="copyCode(item.subMemberCode, item._id)"
                >
                  <span dir="ltr">{{ item.subMemberCode }}</span>
                  <Check v-if="copiedId === item._id" class="h-3.5 w-3.5 text-emerald-600" />
                  <Copy v-else class="h-3 w-3 opacity-60" />
                </button>
              </td>

              <!-- Parent Member -->
              <td class="px-4 py-3">
                <button
                  v-if="getParentMember(item)"
                  type="button"
                  class="group text-right cursor-pointer"
                  @click="openParentDrawer(getParentMember(item)!._id, 'sub-members')"
                >
                  <p class="font-bold text-slate-800 group-hover:text-brand-600 dark:text-slate-200 dark:group-hover:text-brand-400">
                    {{ getParentDisplayName(getParentMember(item)) }}
                  </p>
                  <p class="text-[11px] text-slate-400 flex items-center gap-1.5">
                    <span class="font-mono tabular-nums">{{ toPersianDigits(getParentMember(item)!.memberCode) }}</span>
                    <span>&bull;</span>
                    <span>{{ lookupsStore.getMembershipTypeTitle(getParentMember(item)!.membershipTypeId) }}</span>
                  </p>
                </button>
                <span v-else class="text-slate-400">—</span>
              </td>

              <!-- Created At -->
              <td class="px-4 py-3 tabular-nums text-slate-500 dark:text-slate-400">
                {{ item.createdAt ? formatPersianDate(item.createdAt) : '—' }}
              </td>

              <!-- Actions -->
              <td class="px-4 py-3 text-left">
                <div class="inline-flex items-center gap-1">
                  <button
                    v-if="getParentMember(item)"
                    type="button"
                    class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                    title="مشاهده پرونده عضو اصلی"
                    @click="openParentDrawer(getParentMember(item)!._id, 'sub-members')"
                  >
                    <ExternalLink class="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
                    title="ویرایش"
                    @click="openEditSubMember(item)"
                  >
                    <Edit2 class="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 cursor-pointer"
                    title="حذف"
                    @click="itemToDelete = item"
                  >
                    <Trash2 class="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="totalPages > 1"
        class="border-t border-slate-100 px-4 py-3 dark:border-slate-800"
      >
        <Pagination
          :page="page"
          :limit="limit"
          :total="total"
          :total-pages="totalPages"
          @update:page="handlePageChange"
        />
      </div>
    </div>

    <!-- Parent Member Detail Drawer -->
    <MemberDetailDrawer
      v-model:open="drawerOpen"
      :member-id="selectedParentMemberId"
      :initial-tab="drawerInitialTab"
      @updated="fetchSubMembers"
    />

    <!-- Edit Sub-Member Modal -->
    <SubMemberFormModal
      v-if="editingParentMember"
      v-model:open="isEditModalOpen"
      :member-id="editingParentMember._id"
      :parent-member-code="editingParentMember.memberCode"
      :can-add-employees="canMemberAddEmployees(editingParentMember, lookupsStore.membershipTypes)"
      :sub-member="editingSubMember"
      @saved="fetchSubMembers"
    />

    <!-- Delete Confirmation -->
    <ConfirmDialog
      :open="Boolean(itemToDelete)"
      title="حذف عضو زیرمجموعه"
      :message="
        itemToDelete
          ? `آیا از حذف «${itemToDelete.firstName} ${itemToDelete.lastName}» (${itemToDelete.subMemberCode}) اطمینان دارید؟`
          : ''
      "
      confirm-text="بله، حذف شود"
      variant="danger"
      :loading="isDeleting"
      @confirm="handleConfirmDelete"
      @cancel="itemToDelete = null"
    />
  </div>
</template>
