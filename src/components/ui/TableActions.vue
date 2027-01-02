<script setup lang="ts">
import {
  ref,
  computed,
  onMounted,
  onUnmounted,
  nextTick,
  type Component,
} from 'vue';
import { MoreVertical } from 'lucide-vue-next';

export interface ActionItem {
  label: string;
  icon?: Component;
  onClick: () => void;
  danger?: boolean;
  disabled?: boolean;
  divider?: boolean;
}

interface Props {
  primaryLabel?: string;
  primaryIcon?: Component;
  primaryTitle?: string;
  primaryVariant?: 'brand' | 'outline' | 'default' | 'primary' | 'danger';
  primaryDisabled?: boolean;
  items?: ActionItem[];
  menuTitle?: string;
  size?: 'xs' | 'sm' | 'default';
}

const props = withDefaults(defineProps<Props>(), {
  primaryVariant: 'brand',
  items: () => [],
  menuTitle: 'سایر عملیات',
  size: 'default',
});

const emit = defineEmits<{
  (e: 'primary'): void;
}>();

const isOpen = ref(false);
const triggerRef = ref<HTMLButtonElement | null>(null);
const menuRef = ref<HTMLElement | null>(null);
const coords = ref({ top: 0, left: 0 });

const primaryVariantClasses = computed(() => {
  switch (props.primaryVariant) {
    case 'primary':
      return 'bg-primary text-on-primary hover:bg-primary-hover border border-primary';
    case 'outline':
      return 'bg-surface-container-lowest dark:bg-surface-container text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high border border-outline-variant hover:border-outline';
    case 'default':
      return 'bg-surface-container text-on-surface hover:bg-surface-container-high border border-outline-variant';
    case 'danger':
      return 'bg-error-container text-on-error-container hover:opacity-90 border border-error/20';
    case 'brand':
    default:
      return 'bg-secondary-container text-on-secondary-container hover:brightness-95 dark:hover:brightness-110 border border-transparent';
  }
});

const sizeButtonClasses = computed(() => {
  switch (props.size) {
    case 'xs':
      return 'h-8 sm:h-7 px-2.5 sm:px-2 text-2xs';
    case 'sm':
      return 'h-10 sm:h-9 px-3.5 text-xs';
    case 'default':
    default:
      return 'h-9 sm:h-7.5 px-3 sm:px-2.5 text-xs';
  }
});

const sizeTriggerClasses = computed(() => {
  switch (props.size) {
    case 'xs':
      return 'h-8 w-8 sm:h-7 sm:w-7';
    case 'sm':
      return 'h-10 w-10 sm:h-9 sm:w-9';
    case 'default':
    default:
      return 'h-9 w-9 sm:h-7.5 sm:w-7.5';
  }
});

const sizeIconClasses = computed(() => {
  switch (props.size) {
    case 'xs':
      return 'w-3 h-3';
    case 'sm':
      return 'w-4 h-4';
    case 'default':
    default:
      return 'w-3.5 h-3.5';
  }
});

function updateCoords() {
  if (!triggerRef.value) return;
  const rect = triggerRef.value.getBoundingClientRect();
  const menuWidth = menuRef.value?.offsetWidth || 208;
  const approxItemHeight = 36;
  const menuHeight = menuRef.value?.offsetHeight || (props.items.length || 2) * approxItemHeight + 16;
  const spaceBelow = window.innerHeight - rect.bottom;

  let top = rect.bottom + 4;
  if (spaceBelow < menuHeight + 8 && rect.top > menuHeight + 8) {
    top = rect.top - menuHeight - 4;
  }

  // Align inward relative to viewport half so RTL left-side triggers open inside the card/modal
  let left = rect.left < window.innerWidth / 2 ? rect.left : rect.right - menuWidth;
  if (left + menuWidth > window.innerWidth - 8) {
    left = window.innerWidth - menuWidth - 8;
  }
  if (left < 8) {
    left = 8;
  }

  coords.value = { top, left };
}

function openMenu() {
  updateCoords();
  isOpen.value = true;
  nextTick(() => {
    updateCoords();
  });
}

function closeMenu() {
  isOpen.value = false;
}

function toggleMenu() {
  if (isOpen.value) {
    closeMenu();
  } else {
    openMenu();
  }
}

function handlePrimaryClick() {
  if (props.primaryDisabled) return;
  emit('primary');
}

function handleItemClick(item: ActionItem) {
  if (item.disabled) return;
  closeMenu();
  nextTick(() => {
    item.onClick();
  });
}

function handleOutsideClick(e: MouseEvent) {
  if (!isOpen.value) return;
  const target = e.target as Node;
  if (triggerRef.value?.contains(target) || menuRef.value?.contains(target)) {
    return;
  }
  closeMenu();
}

function handleScroll() {
  if (isOpen.value) {
    closeMenu();
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && isOpen.value) {
    closeMenu();
  }
}

onMounted(() => {
  document.addEventListener('pointerdown', handleOutsideClick);
  window.addEventListener('scroll', handleScroll, true);
  window.addEventListener('keydown', handleKeydown);
  window.addEventListener('resize', handleScroll);
});

onUnmounted(() => {
  document.removeEventListener('pointerdown', handleOutsideClick);
  window.removeEventListener('scroll', handleScroll, true);
  window.removeEventListener('keydown', handleKeydown);
  window.removeEventListener('resize', handleScroll);
});
</script>

<template>
  <div class="inline-flex items-center justify-end gap-1.5" dir="rtl">
    <!-- Primary Action with Icon and Label -->
    <slot name="primary">
      <button
        v-if="primaryLabel"
        type="button"
        :disabled="primaryDisabled"
        :class="[
          'inline-flex items-center gap-1.5 rounded-lg font-medium m3-transition active:scale-[0.98] select-none',
          primaryDisabled ? 'opacity-40 cursor-not-allowed pointer-events-none' : 'cursor-pointer',
          sizeButtonClasses,
          primaryVariantClasses
        ]"
        :title="primaryTitle || primaryLabel"
        @click="handlePrimaryClick"
      >
        <component
          :is="primaryIcon"
          v-if="primaryIcon"
          :class="['shrink-0', sizeIconClasses]"
        />
        <span class="whitespace-nowrap">{{ primaryLabel }}</span>
      </button>
    </slot>

    <!-- More Actions Dropdown Trigger -->
    <div v-if="items && items.length > 0" class="relative">
      <button
        ref="triggerRef"
        type="button"
        :class="[
          'inline-flex items-center justify-center rounded-lg m3-transition cursor-pointer select-none',
          sizeTriggerClasses,
          'border border-outline-variant',
          isOpen
            ? 'bg-surface-container-high text-on-surface ring-2 ring-primary/20 border-primary'
            : 'bg-surface-container-lowest dark:bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low dark:hover:bg-surface-container-high'
        ]"
        :title="menuTitle"
        aria-haspopup="menu"
        :aria-expanded="isOpen"
        @click.stop="toggleMenu"
      >
        <MoreVertical :class="sizeIconClasses" />
      </button>

      <!-- Dropdown Menu Teleported to Body -->
      <Teleport to="body">
        <Transition
          enter-active-class="transition duration-150 ease-out"
          enter-from-class="transform opacity-0 scale-95"
          enter-to-class="transform opacity-100 scale-100"
          leave-active-class="transition duration-100 ease-in"
          leave-from-class="transform opacity-100 scale-100"
          leave-to-class="transform opacity-0 scale-95"
        >
          <div
            v-if="isOpen"
            ref="menuRef"
            class="fixed z-[120] min-w-48 bg-surface-container-lowest dark:bg-surface-container-high rounded-xl m3-elevation-2 border border-outline-variant py-1 text-xs text-right overflow-hidden select-none"
            :style="{ top: `${coords.top}px`, left: `${coords.left}px` }"
            dir="rtl"
            role="menu"
          >
            <template v-for="(item, idx) in items" :key="idx">
              <div
                v-if="item.divider"
                class="my-1 border-t border-outline-variant/60"
              />
              <button
                type="button"
                role="menuitem"
                :disabled="item.disabled"
                :class="[
                  'w-full flex items-center gap-2.5 px-3 py-2.5 sm:py-2 text-start m3-transition cursor-pointer',
                  item.disabled ? 'opacity-40 cursor-not-allowed' : '',
                  item.danger
                    ? 'text-error hover:bg-error-container hover:text-on-error-container'
                    : 'text-on-surface hover:bg-surface-container dark:hover:bg-surface-container-highest'
                ]"
                @click.stop="handleItemClick(item)"
              >
                <component
                  :is="item.icon"
                  v-if="item.icon"
                  :class="[
                    'w-3.5 h-3.5 shrink-0',
                    item.danger ? 'text-error' : 'text-on-surface-variant'
                  ]"
                />
                <span class="font-medium flex-1">{{ item.label }}</span>
              </button>
            </template>
          </div>
        </Transition>
      </Teleport>
    </div>
  </div>
</template>
