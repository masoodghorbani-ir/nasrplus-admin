<script setup lang="ts">
import { AlertTriangle } from 'lucide-vue-next';
import Modal from './Modal.vue';
import Button from './Button.vue';

interface Props {
  open: boolean;
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
}

withDefaults(defineProps<Props>(), {
  title: 'آیا اطمینان دارید؟',
  description: 'این عملیات غیرقابل بازگشت خواهد بود.',
  confirmText: 'تایید و ادامه',
  cancelText: 'انصراف',
  variant: 'danger',
  loading: false,
});

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void;
  (e: 'confirm'): void;
  (e: 'cancel'): void;
}>();

function onCancel() {
  emit('update:open', false);
  emit('cancel');
}

function onConfirm() {
  emit('confirm');
}
</script>

<template>
  <Modal
    :open="open"
    size="sm"
    :closable="!loading"
    @close="onCancel"
  >
    <div class="flex items-start gap-4">
      <div
        :class="[
          'h-11 w-11 rounded-2xl flex items-center justify-center shrink-0',
          variant === 'danger'
            ? 'bg-error-container text-on-error-container'
            : 'bg-primary-container text-on-primary-container',
        ]"
      >
        <AlertTriangle class="w-5 h-5" />
      </div>

      <div class="flex-1 text-right">
        <h4 class="text-base font-semibold text-on-surface">
          {{ title }}
        </h4>
        <p class="mt-1.5 text-sm text-on-surface-variant leading-relaxed">
          {{ description }}
        </p>
      </div>
    </div>

    <template #footer>
      <Button
        variant="outline"
        size="md"
        :disabled="loading"
        @click="onCancel"
      >
        {{ cancelText }}
      </Button>
      <Button
        :variant="variant === 'danger' ? 'danger' : 'primary'"
        size="md"
        :loading="loading"
        @click="onConfirm"
      >
        {{ confirmText }}
      </Button>
    </template>
  </Modal>
</template>
