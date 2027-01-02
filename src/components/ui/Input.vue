<script setup lang="ts">
import { computed } from 'vue';

interface Props {
  modelValue?: string | number | null;
  label?: string;
  id?: string;
  placeholder?: string;
  type?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  required?: boolean;
  readonly?: boolean;
  dir?: 'rtl' | 'ltr' | 'auto';
  autocomplete?: string;
  inputmode?: 'none' | 'text' | 'tel' | 'url' | 'email' | 'numeric' | 'decimal' | 'search';
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  type: 'text',
  disabled: false,
  required: false,
  readonly: false,
  dir: 'auto',
});

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
  (e: 'blur', event: FocusEvent): void;
  (e: 'focus', event: FocusEvent): void;
}>();

const inputId = computed(() => props.id || `input_${Math.random().toString(36).substring(2, 9)}`);

function handleInput(event: Event) {
  const target = event.target as HTMLInputElement;
  emit('update:modelValue', target.value);
}
</script>

<template>
  <div class="w-full text-start">
    <label
      v-if="label"
      :for="inputId"
      class="block text-xs font-medium text-on-surface-variant mb-1.5"
    >
      {{ label }}
      <span v-if="required" class="text-error font-bold ms-0.5">*</span>
    </label>

    <div class="relative flex items-center">
      <div
        v-if="$slots.prefix"
        class="absolute start-3 text-on-surface-variant flex items-center pointer-events-none"
      >
        <slot name="prefix" />
      </div>

      <input
        :id="inputId"
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :required="required"
        :readonly="readonly"
        :dir="dir"
        :autocomplete="autocomplete"
        :inputmode="inputmode"
        :class="[
          'w-full h-11 sm:h-10 px-3.5 text-base sm:text-sm rounded-xl m3-transition',
          'bg-surface-container-lowest dark:bg-surface-container-low text-on-surface placeholder:text-on-surface-variant/60',
          'border',
          error
            ? 'border-error focus:border-error focus:ring-2 focus:ring-error/20'
            : 'border-outline-variant hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/20',
          'focus:outline-none disabled:bg-surface-container disabled:opacity-60 disabled:cursor-not-allowed',
          $slots.prefix ? 'ps-10' : '',
          $slots.suffix ? 'pe-10' : '',
        ]"
        @input="handleInput"
        @blur="emit('blur', $event)"
        @focus="emit('focus', $event)"
      />

      <div
        v-if="$slots.suffix"
        class="absolute end-3 text-on-surface-variant flex items-center"
      >
        <slot name="suffix" />
      </div>
    </div>

    <p v-if="error" class="mt-1 text-xs text-error font-medium">
      {{ error }}
    </p>
    <p v-else-if="hint" class="mt-1 text-xs text-on-surface-variant">
      {{ hint }}
    </p>
  </div>
</template>
