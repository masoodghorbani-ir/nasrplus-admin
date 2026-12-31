<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { membersApi } from '@/api';
import { useNotificationStore } from '@/stores';
import {
  type SubMember,
  type SubMemberType,
} from '@/types';
import { Modal, Button, Input, DatePicker } from '@/components/ui';
import { resolvePhotoUrl } from '@/services/member-photo.service';
import { toLatinDigits, toPersianDigits } from '@/utils/formatters';
import { extractErrorMessage } from '@/utils/errors';
import {
  Users,
  Briefcase,
  Camera,
  Trash2,
  Upload,
} from 'lucide-vue-next';

interface Props {
  open: boolean;
  memberId: string;
  parentMemberCode: string;
  canAddEmployees: boolean;
  subMember?: SubMember | null;
}

const props = withDefaults(defineProps<Props>(), {
  open: false,
  subMember: null,
});

const emit = defineEmits<{
  (e: 'update:open', value: boolean): void;
  (e: 'saved', item: SubMember): void;
}>();

const notificationStore = useNotificationStore();

const isEditMode = computed(() => Boolean(props.subMember?._id));

// Form state
const type = ref<SubMemberType>('FAMILY');
const firstName = ref('');
const lastName = ref('');
const fatherName = ref('');
const nationalCode = ref('');
const birthDate = ref('');
const selectedPhotoFile = ref<File | null>(null);
const photoPreviewUrl = ref<string>('');
const removeExistingPhoto = ref(false);

const fileInputRef = ref<HTMLInputElement | null>(null);
const isSaving = ref(false);
const fieldErrors = ref<Record<string, string>>({});

const cleanNationalCode = computed(() =>
  toLatinDigits(nationalCode.value).replace(/[^0-9]/g, '')
);

function resetForm() {
  fieldErrors.value = {};
  selectedPhotoFile.value = null;
  removeExistingPhoto.value = false;

  if (props.subMember) {
    type.value = props.subMember.type;
    firstName.value = props.subMember.firstName || '';
    lastName.value = props.subMember.lastName || '';
    fatherName.value = props.subMember.fatherName || '';
    nationalCode.value = props.subMember.nationalCode || '';
    birthDate.value = props.subMember.birthDate
      ? String(props.subMember.birthDate).slice(0, 10)
      : '';
    photoPreviewUrl.value = props.subMember.profileImage
      ? resolvePhotoUrl(props.subMember.profileImage)
      : '';
  } else {
    type.value = 'FAMILY';
    firstName.value = '';
    lastName.value = '';
    fatherName.value = '';
    nationalCode.value = '';
    birthDate.value = '';
    photoPreviewUrl.value = '';
  }

  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
}

watch(
  () => [props.open, props.subMember],
  ([isOpen]) => {
    if (isOpen) {
      resetForm();
    }
  },
  { immediate: true }
);

function triggerPhotoSelect() {
  fileInputRef.value?.click();
}

function handlePhotoChange(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    notificationStore.warning('فقط تصاویر با فرمت JPG، PNG یا WebP مجاز هستند.');
    input.value = '';
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    notificationStore.warning('حجم تصویر نباید بیشتر از ۵ مگابایت باشد.');
    input.value = '';
    return;
  }

  selectedPhotoFile.value = file;
  removeExistingPhoto.value = false;
  photoPreviewUrl.value = URL.createObjectURL(file);
}

function handleRemovePhoto() {
  selectedPhotoFile.value = null;
  photoPreviewUrl.value = '';
  removeExistingPhoto.value = true;
  if (fileInputRef.value) {
    fileInputRef.value.value = '';
  }
}

function validate(): boolean {
  const errors: Record<string, string> = {};

  if (!firstName.value.trim()) {
    errors.firstName = 'وارد کردن نام الزامی است.';
  }
  if (!lastName.value.trim()) {
    errors.lastName = 'وارد کردن نام خانوادگی الزامی است.';
  }
  if (!cleanNationalCode.value) {
    errors.nationalCode = 'وارد کردن کد ملی الزامی است.';
  } else if (cleanNationalCode.value.length !== 10) {
    errors.nationalCode = 'کد ملی باید دقیقاً ۱۰ رقم باشد.';
  }

  if (type.value === 'EMPLOYEE' && !props.canAddEmployees) {
    errors.type = 'فقط اعضای فروشگاه و شرکت مجاز به ثبت کارکنان هستند.';
  }

  fieldErrors.value = errors;
  return Object.keys(errors).length === 0;
}

async function handleSubmit() {
  if (!validate()) return;

  isSaving.value = true;
  try {
    if (isEditMode.value && props.subMember) {
      const res = await membersApi.updateMemberSubMember(
        props.memberId,
        props.subMember._id,
        {
          type: props.canAddEmployees ? type.value : 'FAMILY',
          firstName: firstName.value.trim(),
          lastName: lastName.value.trim(),
          fatherName: fatherName.value.trim(),
          nationalCode: cleanNationalCode.value,
          birthDate: birthDate.value || '',
          photo: selectedPhotoFile.value,
          removePhoto: removeExistingPhoto.value && !selectedPhotoFile.value,
        }
      );
      if (res.success && res.data) {
        notificationStore.success('اطلاعات عضو زیرمجموعه با موفقیت ویرایش شد.');
        emit('saved', res.data);
        emit('update:open', false);
      }
    } else {
      const res = await membersApi.addMemberSubMember(props.memberId, {
        type: props.canAddEmployees ? type.value : 'FAMILY',
        firstName: firstName.value.trim(),
        lastName: lastName.value.trim(),
        fatherName: fatherName.value.trim() || undefined,
        nationalCode: cleanNationalCode.value,
        birthDate: birthDate.value || undefined,
        photo: selectedPhotoFile.value,
      });
      if (res.success && res.data) {
        notificationStore.success('عضو زیرمجموعه با موفقیت ثبت شد.');
        emit('saved', res.data);
        emit('update:open', false);
      }
    }
  } catch (err) {
    notificationStore.error(extractErrorMessage(err, 'خطا در ذخیره‌سازی عضو زیرمجموعه'));
  } finally {
    isSaving.value = false;
  }
}

function handleClose() {
  if (isSaving.value) return;
  emit('update:open', false);
}
</script>

<template>
  <Modal
    :open="open"
    :title="isEditMode ? 'ویرایش عضو زیرمجموعه' : (canAddEmployees ? 'ثبت عضو زیرمجموعه جدید' : 'ثبت عضو خانواده جدید')"
    size="lg"
    @close="handleClose"
  >
    <form class="space-y-5 text-right" dir="rtl" @submit.prevent="handleSubmit">
      <!-- 1. Sub-member Type Selector -->
      <div v-if="canAddEmployees" class="space-y-2">
        <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300">
          نوع زیرمجموعه <span class="text-rose-500">*</span>
        </label>
        <div class="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            :class="[
              'flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition cursor-pointer',
              type === 'FAMILY'
                ? 'border-purple-500 bg-purple-50 text-purple-700 dark:border-purple-500 dark:bg-purple-950/40 dark:text-purple-300 ring-2 ring-purple-500/15'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
            ]"
            @click="type = 'FAMILY'"
          >
            <Users class="h-4 w-4 shrink-0" />
            <span>خانواده</span>
          </button>

          <button
            type="button"
            :class="[
              'flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-semibold transition cursor-pointer',
              type === 'EMPLOYEE'
                ? 'border-brand-500 bg-brand-50 text-brand-700 dark:border-brand-500 dark:bg-brand-950/40 dark:text-brand-300 ring-2 ring-brand-500/15'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
            ]"
            @click="type = 'EMPLOYEE'"
          >
            <Briefcase class="h-4 w-4 shrink-0" />
            <span>کارکنان</span>
          </button>
        </div>
        <p v-if="fieldErrors.type" class="text-xs text-rose-500">
          {{ fieldErrors.type }}
        </p>
      </div>

      <div
        v-else
        class="flex items-center gap-2 rounded-xl border border-purple-200/80 bg-purple-50/70 px-3.5 py-2.5 text-xs text-purple-800 dark:border-purple-800/60 dark:bg-purple-950/30 dark:text-purple-200"
      >
        <Users class="h-4 w-4 shrink-0 text-purple-600 dark:text-purple-400" />
        <span>نوع زیرمجموعه به صورت خودکار <strong>«خانواده»</strong> ثبت می‌شود.</span>
      </div>

      <!-- 2. Essential Fields -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          v-model="firstName"
          label="نام"
          placeholder="مثال: علی"
          required
          :error="fieldErrors.firstName"
        />

        <Input
          v-model="lastName"
          label="نام خانوادگی"
          placeholder="مثال: رضایی"
          required
          :error="fieldErrors.lastName"
        />

        <div class="sm:col-span-2">
          <Input
            v-model="nationalCode"
            label="کد ملی (۱۰ رقمی)"
            placeholder="مثال: 0012345678"
            dir="ltr"
            maxlength="10"
            required
            :error="fieldErrors.nationalCode"
            :hint="`تعداد ارقام وارد شده: ${toPersianDigits(cleanNationalCode.length)} از ۱۰`"
          />
        </div>
      </div>

      <!-- 3. Optional Details -->
      <div class="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
        <p class="text-xs font-medium text-slate-500 dark:text-slate-400">
          اطلاعات تکمیلی (اختیاری)
        </p>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            v-model="fatherName"
            label="نام پدر (اختیاری)"
            placeholder="مثال: حسین"
          />

          <DatePicker
            v-model="birthDate"
            label="تاریخ تولد (اختیاری)"
            placeholder="انتخاب تاریخ تولد"
            output-format="gregorian"
          />
        </div>

        <!-- Optional Personal Photo Upload -->
        <div class="space-y-1.5">
          <label class="block text-xs font-medium text-slate-600 dark:text-slate-300">
            تصویر پرسنلی (اختیاری)
          </label>

          <input
            ref="fileInputRef"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            class="hidden"
            @change="handlePhotoChange"
          />

          <div class="flex items-center gap-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/40">
            <div class="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900 flex items-center justify-center">
              <img
                v-if="photoPreviewUrl"
                :src="photoPreviewUrl"
                alt="پیش‌نمایش تصویر پرسنلی"
                class="h-full w-full object-cover"
              />
              <Camera v-else class="h-5 w-5 text-slate-400" />
            </div>

            <div class="flex-1 min-w-0 space-y-1">
              <p class="text-xs font-medium text-slate-700 dark:text-slate-200">
                {{ photoPreviewUrl ? 'تصویر پرسنلی انتخاب شده است' : 'انتخاب تصویر پرسنلی ۳×۴ (اختیاری)' }}
              </p>
              <p class="text-[11px] text-slate-500 dark:text-slate-400">
                فرمت‌های مجاز: JPG، PNG، WebP — حداکثر ۵ مگابایت
              </p>
              <div class="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  @click="triggerPhotoSelect"
                >
                  <Upload class="h-3.5 w-3.5" />
                  <span>{{ photoPreviewUrl ? 'تغییر تصویر' : 'انتخاب فایل' }}</span>
                </button>

                <button
                  v-if="photoPreviewUrl"
                  type="button"
                  class="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40 cursor-pointer"
                  @click="handleRemovePhoto"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                  <span>حذف تصویر</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Actions -->
      <div class="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
        <Button type="button" variant="outline" :disabled="isSaving" @click="handleClose">
          انصراف
        </Button>
        <Button type="submit" variant="primary" :loading="isSaving">
          {{ isEditMode ? 'ذخیره تغییرات' : 'ثبت زیرمجموعه' }}
        </Button>
      </div>
    </form>
  </Modal>
</template>
