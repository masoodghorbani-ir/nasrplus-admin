<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { membersApi } from '@/api';
import { useLookupsStore, useNotificationStore } from '@/stores';
import {
  type Member,
  type SubMember,
  type SubMemberType,
  subMemberTypeConfig,
  canMemberAddEmployees,
} from '@/types';
import { Button, Badge, ConfirmDialog, EmptyState } from '@/components/ui';
import { resolvePhotoUrl } from '@/services/member-photo.service';
import { toPersianDigits, formatPersianDate } from '@/utils/formatters';
import { extractErrorMessage } from '@/utils/errors';
import SubMemberFormModal from './SubMemberFormModal.vue';
import {
  Users,
  Briefcase,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Check,
  User,
  Calendar,
  Hash,
  CreditCard,
} from 'lucide-vue-next';

interface Props {
  memberId: string;
  member: Member;
}

const props = defineProps<Props>();

const emit = defineEmits<{
  (e: 'updated', count: number): void;
}>();

const lookupsStore = useLookupsStore();
const notificationStore = useNotificationStore();

const items = ref<SubMember[]>([]);
const isLoading = ref(false);
const activeFilter = ref<'ALL' | SubMemberType>('ALL');
const serverCanAddEmployees = ref<boolean | null>(null);

const isFormOpen = ref(false);
const editingItem = ref<SubMember | null>(null);
const itemToDelete = ref<SubMember | null>(null);
const isDeleting = ref(false);
const copiedId = ref<string | null>(null);

const canAddEmployees = computed(() => {
  if (serverCanAddEmployees.value !== null) {
    return serverCanAddEmployees.value;
  }
  return canMemberAddEmployees(props.member, lookupsStore.membershipTypes);
});

const employeeCount = computed(() => items.value.filter((i) => i.type === 'EMPLOYEE').length);
const familyCount = computed(() => items.value.filter((i) => i.type === 'FAMILY').length);

const filteredItems = computed(() => {
  if (activeFilter.value === 'ALL') return items.value;
  return items.value.filter((i) => i.type === activeFilter.value);
});

async function fetchSubMembers() {
  if (!props.memberId) return;
  isLoading.value = true;
  try {
    const res = await membersApi.getMemberSubMembers(props.memberId);
    if (res.success) {
      items.value = res.data || [];
      if (typeof res.meta?.canAddEmployees === 'boolean') {
        serverCanAddEmployees.value = res.meta.canAddEmployees;
      }
      emit('updated', items.value.length);
    }
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در دریافت لیست اعضای زیرمجموعه'));
  } finally {
    isLoading.value = false;
  }
}

function openCreateModal() {
  editingItem.value = null;
  isFormOpen.value = true;
}

function openEditModal(item: SubMember) {
  editingItem.value = item;
  isFormOpen.value = true;
}

function handleSaved() {
  fetchSubMembers();
}

async function handleConfirmDelete() {
  if (!itemToDelete.value) return;
  isDeleting.value = true;
  try {
    const res = await membersApi.deleteMemberSubMember(props.memberId, itemToDelete.value._id);
    if (res.success) {
      notificationStore.success('عضو زیرمجموعه با موفقیت حذف شد.');
      items.value = items.value.filter((i) => i._id !== itemToDelete.value?._id);
      emit('updated', items.value.length);
    }
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در حذف عضو زیرمجموعه'));
  } finally {
    isDeleting.value = false;
    itemToDelete.value = null;
  }
}

function copyCode(item: SubMember) {
  if (!item.subMemberCode) return;
  navigator.clipboard.writeText(item.subMemberCode);
  copiedId.value = item._id;
  notificationStore.success('کد عضویت زیرمجموعه کپی شد.');
  setTimeout(() => {
    if (copiedId.value === item._id) copiedId.value = null;
  }, 1800);
}

watch(
  () => props.memberId,
  () => {
    activeFilter.value = 'ALL';
    serverCanAddEmployees.value = null;
    fetchSubMembers();
  }
);

onMounted(() => {
  fetchSubMembers();
});
</script>

<template>
  <div class="space-y-4 text-right" dir="rtl">
    <!-- Top Toolbar -->
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <!-- Filter Pills (for Company/Store) or Simple Info (for other members) -->
      <div v-if="canAddEmployees" class="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
            activeFilter === 'ALL'
              ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700',
          ]"
          @click="activeFilter = 'ALL'"
        >
          <span>همه</span>
          <span class="tabular-nums opacity-80">({{ toPersianDigits(items.length) }})</span>
        </button>

        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
            activeFilter === 'EMPLOYEE'
              ? 'bg-brand-600 text-white'
              : 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-brand-950/40 dark:text-brand-300 dark:hover:bg-brand-900/50',
          ]"
          @click="activeFilter = 'EMPLOYEE'"
        >
          <Briefcase class="h-3.5 w-3.5" />
          <span>کارکنان</span>
          <span class="tabular-nums opacity-85">({{ toPersianDigits(employeeCount) }})</span>
        </button>

        <button
          type="button"
          :class="[
            'inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
            activeFilter === 'FAMILY'
              ? 'bg-purple-600 text-white'
              : 'bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-950/40 dark:text-purple-300 dark:hover:bg-purple-900/50',
          ]"
          @click="activeFilter = 'FAMILY'"
        >
          <Users class="h-3.5 w-3.5" />
          <span>خانواده</span>
          <span class="tabular-nums opacity-85">({{ toPersianDigits(familyCount) }})</span>
        </button>
      </div>

      <div v-else class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span class="inline-flex items-center gap-1.5 rounded-lg bg-purple-50 px-2.5 py-1 font-medium text-purple-700 dark:bg-purple-950/40 dark:text-purple-300">
          <Users class="h-3.5 w-3.5" />
          اعضای خانواده ({{ toPersianDigits(items.length) }})
        </span>
      </div>

      <Button variant="primary" size="sm" @click="openCreateModal">
        <Plus class="ml-1.5 h-4 w-4" />
        <span>{{ canAddEmployees ? 'ثبت زیرمجموعه جدید' : 'افزودن عضو خانواده' }}</span>
      </Button>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="isLoading" class="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div
        v-for="n in 2"
        :key="n"
        class="h-32 animate-pulse rounded-2xl border border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-800/50"
      />
    </div>

    <!-- Empty State -->
    <EmptyState
      v-else-if="filteredItems.length === 0"
      :title="items.length === 0 ? 'هنوز عضو زیرمجموعه‌ای ثبت نشده است' : 'موردی در این دسته‌بندی یافت نشد'"
      :description="
        canAddEmployees
          ? 'می‌توانید کارکنان و اعضای خانواده خود را با چند کلیک ثبت کرده و کد عضویت اختصاصی دریافت کنید.'
          : 'می‌توانید اعضای خانواده خود را با چند کلیک ثبت کرده و کد عضویت اختصاصی دریافت کنید.'
      "
    >
      <template #icon>
        <Users class="h-7 w-7 text-slate-400" />
      </template>
      <template v-if="items.length === 0" #action>
        <Button variant="primary" size="sm" @click="openCreateModal">
          <Plus class="ml-1.5 h-4 w-4" />
          <span>{{ canAddEmployees ? 'ثبت اولین زیرمجموعه' : 'ثبت اولین عضو خانواده' }}</span>
        </Button>
      </template>
    </EmptyState>

    <!-- Sub-Members Cards Grid -->
    <div v-else class="grid grid-cols-1 gap-3 md:grid-cols-2">
      <div
        v-for="item in filteredItems"
        :key="item._id"
        class="group relative flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 transition hover:border-brand-300 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900/80 dark:hover:border-brand-700"
      >
        <div class="flex items-start gap-3.5">
          <!-- Photo / Avatar -->
          <div class="h-14 w-12 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800 flex items-center justify-center">
            <img
              v-if="item.profileImage"
              :src="resolvePhotoUrl(item.profileImage)"
              :alt="`${item.firstName} ${item.lastName}`"
              class="h-full w-full object-cover"
            />
            <User v-else class="h-6 w-6 text-slate-400" />
          </div>

          <!-- Main Info -->
          <div class="min-w-0 flex-1 space-y-1.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h4 class="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                {{ item.firstName }} {{ item.lastName }}
              </h4>
              <Badge
                :variant="subMemberTypeConfig[item.type]?.badgeVariant || 'purple'"
                size="sm"
              >
                {{ subMemberTypeConfig[item.type]?.label || item.type }}
              </Badge>
            </div>

            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
              <span class="inline-flex items-center gap-1 tabular-nums">
                <CreditCard class="h-3.5 w-3.5 text-slate-400" />
                کد ملی: <strong class="font-semibold text-slate-700 dark:text-slate-200">{{ toPersianDigits(item.nationalCode) }}</strong>
              </span>

              <span v-if="item.fatherName" class="inline-flex items-center gap-1">
                نام پدر: {{ item.fatherName }}
              </span>

              <span v-if="item.birthDate" class="inline-flex items-center gap-1 tabular-nums">
                <Calendar class="h-3.5 w-3.5 text-slate-400" />
                {{ formatPersianDate(item.birthDate) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Footer: Sub-Member Code + Actions -->
        <div class="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-brand-200/70 bg-brand-50/70 px-2.5 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 dark:border-brand-800/60 dark:bg-brand-950/40 dark:text-brand-300 dark:hover:bg-brand-900/50 cursor-pointer"
            title="کپی کد عضویت زیرمجموعه"
            @click="copyCode(item)"
          >
            <Hash class="h-3.5 w-3.5 opacity-75" />
            <span class="font-mono font-bold" dir="ltr">{{ item.subMemberCode }}</span>
            <Check v-if="copiedId === item._id" class="h-3.5 w-3.5 text-emerald-600" />
            <Copy v-else class="h-3.5 w-3.5 opacity-60" />
          </button>

          <div class="flex items-center gap-1">
            <button
              type="button"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-brand-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-brand-400 cursor-pointer"
              title="ویرایش"
              @click="openEditModal(item)"
            >
              <Edit2 class="h-4 w-4" />
            </button>

            <button
              type="button"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
              title="حذف"
              @click="itemToDelete = item"
            >
              <Trash2 class="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Create / Edit Modal -->
    <SubMemberFormModal
      v-model:open="isFormOpen"
      :member-id="memberId"
      :parent-member-code="member.memberCode"
      :can-add-employees="canAddEmployees"
      :sub-member="editingItem"
      @saved="handleSaved"
    />

    <!-- Delete Confirmation -->
    <ConfirmDialog
      :open="Boolean(itemToDelete)"
      title="حذف عضو زیرمجموعه"
      :message="
        itemToDelete
          ? `آیا از حذف «${itemToDelete.firstName} ${itemToDelete.lastName}» با کد عضویت ${itemToDelete.subMemberCode} اطمینان دارید؟`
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
