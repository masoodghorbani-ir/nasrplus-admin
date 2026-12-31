<script setup lang="ts">
import { ref, computed, watch, onUnmounted } from 'vue';
import { Modal, Button } from '@/components/ui';
import {
  FileText,
  Download,
  ExternalLink,
  Award,
  ZoomIn,
  ZoomOut,
  RotateCw,
  RotateCcw,
  Maximize2,
  Image as ImageIcon,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  Move,
} from 'lucide-vue-next';
import {
  base64ToBlob,
  isPdfDocument,
  isImageDocument,
  resolveCertificateUrl,
} from '@/utils/skills';
import { getServerUrl } from '@/config';

interface Props {
  open: boolean;
  fileUrl?: string;
  title?: string;
  specializationTitle?: string;
  memberName?: string;
  zIndex?: string;
}

const props = withDefaults(defineProps<Props>(), {
  open: false,
  fileUrl: '',
  title: 'مشاهده گواهینامه',
  specializationTitle: '',
  memberName: '',
  zIndex: 'z-[80]',
});

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void;
}>();

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

// Document state
type DocKind = 'loading' | 'pdf' | 'image' | 'error' | 'empty';
const docKind = ref<DocKind>('loading');
const errorMessage = ref('');
const displayUrl = ref<string>('');
const activeBlobUrl = ref<string>('');

// Image viewer refs & state
const viewportRef = ref<HTMLDivElement | null>(null);
const imageRef = ref<HTMLImageElement | null>(null);
const imageZoom = ref(1);
const imageRotation = ref(0);
const panX = ref(0);
const panY = ref(0);
const isImageLoading = ref(true);
const isDragging = ref(false);
let dragStartX = 0;
let dragStartY = 0;
let panStartX = 0;
let panStartY = 0;
let activePointerId: number | null = null;
let didFallbackImage = false;

const isTransformed = computed(
  () => imageZoom.value !== 1 || imageRotation.value !== 0 || panX.value !== 0 || panY.value !== 0
);

const canPan = computed(() => {
  if (imageZoom.value > 1) return true;
  if (!viewportRef.value || !imageRef.value) return false;
  const { visualW, visualH } = getVisualDimensions();
  return visualW > viewportRef.value.clientWidth || visualH > viewportRef.value.clientHeight;
});

function cleanupBlobUrl() {
  if (activeBlobUrl.value && activeBlobUrl.value.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(activeBlobUrl.value);
    } catch {
      // Ignore revoke errors
    }
    activeBlobUrl.value = '';
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (!props.open || docKind.value !== 'image') return;
  if (e.key === '+' || e.key === '=') {
    e.preventDefault();
    zoomIn();
  } else if (e.key === '-') {
    e.preventDefault();
    zoomOut();
  } else if (e.key === '0') {
    e.preventDefault();
    resetView();
  } else if (e.key === 'r' || e.key === 'R') {
    e.preventDefault();
    rotateRight();
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      window.addEventListener('keydown', handleKeydown);
    } else {
      window.removeEventListener('keydown', handleKeydown);
    }
  },
  { immediate: true }
);

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown);
  cleanupBlobUrl();
});

watch(
  [() => props.open, () => props.fileUrl],
  ([isOpen, url]) => {
    if (!isOpen) {
      cleanupBlobUrl();
      resetImageControls();
      return;
    }
    resolveDocument(url);
  },
  { immediate: true }
);

function resetImageControls() {
  imageZoom.value = 1;
  imageRotation.value = 0;
  panX.value = 0;
  panY.value = 0;
  isDragging.value = false;
  activePointerId = null;
  isImageLoading.value = true;
  didFallbackImage = false;
}

function resetView() {
  imageZoom.value = 1;
  imageRotation.value = 0;
  panX.value = 0;
  panY.value = 0;
}

function getVisualDimensions(): { visualW: number; visualH: number } {
  const img = imageRef.value;
  if (!img) return { visualW: 0, visualH: 0 };
  const baseW = img.offsetWidth || img.naturalWidth || 0;
  const baseH = img.offsetHeight || img.naturalHeight || 0;
  const isQuarterTurn = Math.abs(imageRotation.value) % 180 !== 0;
  const visualW = (isQuarterTurn ? baseH : baseW) * imageZoom.value;
  const visualH = (isQuarterTurn ? baseW : baseH) * imageZoom.value;
  return { visualW, visualH };
}

function clampPan(nextX = panX.value, nextY = panY.value) {
  const vp = viewportRef.value;
  if (!vp) {
    panX.value = 0;
    panY.value = 0;
    return;
  }

  const { visualW, visualH } = getVisualDimensions();
  const vpW = vp.clientWidth;
  const vpH = vp.clientHeight;
  const padding = 48;

  const maxX = visualW > vpW ? (visualW - vpW) / 2 + padding : 0;
  const maxY = visualH > vpH ? (visualH - vpH) / 2 + padding : 0;

  panX.value = Math.max(-maxX, Math.min(maxX, nextX));
  panY.value = Math.max(-maxY, Math.min(maxY, nextY));
}

function setZoom(nextZoom: number) {
  const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, +nextZoom.toFixed(2)));
  const prevZoom = imageZoom.value;
  imageZoom.value = clamped;

  if (clamped <= 1) {
    panX.value = 0;
    panY.value = 0;
  } else if (prevZoom > 0) {
    const ratio = clamped / prevZoom;
    clampPan(panX.value * ratio, panY.value * ratio);
  }
}

function zoomIn() {
  setZoom(imageZoom.value + ZOOM_STEP);
}

function zoomOut() {
  setZoom(imageZoom.value - ZOOM_STEP);
}

function rotateRight() {
  imageRotation.value = (imageRotation.value + 90) % 360;
  clampPan();
}

function rotateLeft() {
  imageRotation.value = (imageRotation.value - 90 + 360) % 360;
  clampPan();
}

function handleWheel(e: WheelEvent) {
  if (docKind.value !== 'image' || isImageLoading.value) return;
  const delta = e.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP;
  setZoom(imageZoom.value + delta);
}

function handleDoubleClick() {
  if (docKind.value !== 'image' || isImageLoading.value) return;
  if (imageZoom.value > 1) {
    setZoom(1);
  } else {
    setZoom(2);
  }
}

function handlePointerDown(e: PointerEvent) {
  if (docKind.value !== 'image' || isImageLoading.value || !canPan.value) return;
  if (e.button !== 0) return;

  isDragging.value = true;
  activePointerId = e.pointerId;
  dragStartX = e.clientX;
  dragStartY = e.clientY;
  panStartX = panX.value;
  panStartY = panY.value;

  (e.currentTarget as HTMLElement)?.setPointerCapture?.(e.pointerId);
}

function handlePointerMove(e: PointerEvent) {
  if (!isDragging.value || activePointerId !== e.pointerId) return;
  const dx = e.clientX - dragStartX;
  const dy = e.clientY - dragStartY;
  clampPan(panStartX + dx, panStartY + dy);
}

function handlePointerUp(e: PointerEvent) {
  if (activePointerId !== e.pointerId) return;
  isDragging.value = false;
  activePointerId = null;
  (e.currentTarget as HTMLElement)?.releasePointerCapture?.(e.pointerId);
}

async function resolveDocument(url?: string) {
  cleanupBlobUrl();
  resetImageControls();
  errorMessage.value = '';

  if (!url || !url.trim()) {
    docKind.value = 'empty';
    displayUrl.value = '';
    return;
  }

  const rawUrl = url.trim();
  const fullUrl = resolveCertificateUrl(rawUrl);
  displayUrl.value = fullUrl;
  docKind.value = 'loading';

  try {
    // 1. Base64 PDF
    if (
      rawUrl.startsWith('data:application/pdf') ||
      rawUrl.startsWith('data:pdf/') ||
      rawUrl.startsWith('JVBERi0')
    ) {
      const blob = base64ToBlob(rawUrl, 'application/pdf');
      activeBlobUrl.value = URL.createObjectURL(blob);
      docKind.value = 'pdf';
      return;
    }

    // 2. Base64 Image
    if (rawUrl.startsWith('data:image/')) {
      docKind.value = 'image';
      return;
    }

    // 3. Blob URLs
    if (rawUrl.startsWith('blob:')) {
      try {
        const response = await fetch(rawUrl);
        if (!response.ok) {
          throw new Error('Blob expired');
        }
        const blob = await response.blob();
        if (blob.type === 'application/pdf') {
          activeBlobUrl.value = rawUrl;
          docKind.value = 'pdf';
          return;
        }
        if (blob.type.startsWith('image/')) {
          docKind.value = 'image';
          return;
        }

        const buffer = await blob.slice(0, 8).arrayBuffer();
        const bytes = new Uint8Array(buffer);
        if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
          activeBlobUrl.value = rawUrl;
          docKind.value = 'pdf';
          return;
        }
        docKind.value = 'image';
        return;
      } catch {
        docKind.value = 'error';
        errorMessage.value = 'پیوند موقت این مدرک منقضی شده است. لطفاً فایل را مجدداً بارگذاری فرمایید.';
        return;
      }
    }

    // 4. PDF by extension or heuristic
    if (isPdfDocument(fullUrl) || isPdfDocument(rawUrl)) {
      docKind.value = 'pdf';
      try {
        const res = await fetch(fullUrl);
        if (res.ok) {
          const blob = await res.blob();
          activeBlobUrl.value = URL.createObjectURL(blob);
        } else {
          activeBlobUrl.value = fullUrl;
        }
      } catch {
        activeBlobUrl.value = fullUrl;
      }
      return;
    }

    // 5. Image by extension or heuristic
    if (isImageDocument(fullUrl) || isImageDocument(rawUrl)) {
      docKind.value = 'image';
      return;
    }

    // 6. Unknown extension: detect via fetch content-type
    try {
      const checkRes = await fetch(fullUrl, { method: 'GET' });
      const ct = checkRes.headers.get('content-type') || '';
      if (ct.includes('application/pdf')) {
        docKind.value = 'pdf';
        const blob = await checkRes.blob();
        activeBlobUrl.value = URL.createObjectURL(blob);
        return;
      }
      if (ct.includes('image/')) {
        docKind.value = 'image';
        return;
      }
    } catch {
      // Default to image
    }

    docKind.value = 'image';
  } catch (err: any) {
    console.error('Failed to resolve document preview:', err);
    docKind.value = 'error';
    errorMessage.value = 'بارگذاری پیش‌نمایش سند با خطا مواجه شد.';
  }
}

function handleImageError() {
  if (!didFallbackImage) {
    didFallbackImage = true;
    const serverOrigin = getServerUrl();
    if (displayUrl.value.startsWith(serverOrigin)) {
      displayUrl.value = displayUrl.value.slice(serverOrigin.length) || '/';
      return;
    } else if (displayUrl.value.startsWith('/uploads/')) {
      displayUrl.value = `${serverOrigin}${displayUrl.value}`;
      return;
    }
  }

  isImageLoading.value = false;
  docKind.value = 'error';
  errorMessage.value = 'تصویر گواهینامه در دسترس نیست یا بارگذاری نشد.';
}

async function handleDownload() {
  const targetUrl = docKind.value === 'pdf' ? (activeBlobUrl.value || displayUrl.value) : displayUrl.value;
  if (!targetUrl) return;

  const isPdf = docKind.value === 'pdf';
  const ext = isPdf ? 'pdf' : detectImageExtension(displayUrl.value || props.fileUrl);

  const rawTitle = (props.title || 'certificate').replace(/[\\/:*?"<>|]/g, '_').trim();
  const filename = rawTitle.toLowerCase().endsWith(`.${ext}`) ? rawTitle : `${rawTitle}.${ext}`;

  // Fetch as blob when possible so browser triggers a clean download
  let downloadHref = targetUrl;
  let shouldRevoke = false;
  if (!targetUrl.startsWith('blob:') && !targetUrl.startsWith('data:')) {
    try {
      const res = await fetch(targetUrl);
      if (res.ok) {
        const blob = await res.blob();
        downloadHref = URL.createObjectURL(blob);
        shouldRevoke = true;
      }
    } catch {
      // Fallback to direct link
    }
  }

  const link = document.createElement('a');
  link.href = downloadHref;
  link.download = filename;
  if (!shouldRevoke && !downloadHref.startsWith('blob:') && !downloadHref.startsWith('data:')) {
    link.target = '_blank';
  }
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  if (shouldRevoke) {
    setTimeout(() => URL.revokeObjectURL(downloadHref), 1000);
  }
}

function detectImageExtension(url: string): string {
  if (url.includes('.png') || url.startsWith('data:image/png')) return 'png';
  if (url.includes('.webp') || url.startsWith('data:image/webp')) return 'webp';
  if (url.includes('.gif') || url.startsWith('data:image/gif')) return 'gif';
  if (url.includes('.svg') || url.startsWith('data:image/svg')) return 'svg';
  return 'jpg';
}

const externalUrl = computed(() => {
  if (docKind.value === 'pdf') {
    return activeBlobUrl.value || displayUrl.value;
  }
  return displayUrl.value;
});
</script>

<template>
  <Modal
    :open="open"
    size="xl"
    :z-index="zIndex"
    @close="emit('update:open', false)"
  >
    <template #header>
      <div class="w-full flex items-center justify-between text-right gap-3" dir="rtl">
        <!-- Title and Metadata -->
        <div class="flex items-center gap-3 min-w-0">
          <div
            :class="[
              'w-10 h-10 rounded-xl flex items-center justify-center font-bold shrink-0 transition-colors',
              docKind === 'pdf'
                ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                : 'bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400'
            ]"
          >
            <component :is="docKind === 'pdf' ? FileText : Award" class="w-5 h-5" />
          </div>

          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h3 class="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {{ title || 'مشاهده گواهینامه معتبر مهارت' }}
              </h3>

              <span
                v-if="docKind === 'pdf'"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-black tracking-wide bg-rose-50 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800"
              >
                <FileText class="w-3 h-3" />
                <span>سند PDF</span>
              </span>

              <span
                v-else-if="docKind === 'image'"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800"
              >
                <ImageIcon class="w-3 h-3" />
                <span>تصویر مدرک</span>
              </span>
            </div>

            <p v-if="specializationTitle || memberName" class="text-xs text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-2 truncate">
              <span v-if="specializationTitle" class="truncate">رسته: {{ specializationTitle }}</span>
              <span v-if="specializationTitle && memberName">•</span>
              <span v-if="memberName" class="truncate">عضو: {{ memberName }}</span>
            </p>
          </div>
        </div>

        <!-- Document Actions -->
        <div class="flex items-center gap-1.5 shrink-0">
          <a
            v-if="externalUrl"
            :href="externalUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            title="باز کردن در برگه جدید"
          >
            <ExternalLink class="w-4 h-4" />
            <span class="hidden md:inline">برگه جدید</span>
          </a>

          <Button
            v-if="displayUrl || fileUrl"
            variant="outline"
            size="sm"
            class="h-8 text-xs"
            @click="handleDownload"
          >
            <Download class="w-4 h-4 ml-1" />
            <span class="hidden sm:inline">دانلود فایل</span>
          </Button>
        </div>
      </div>
    </template>

    <!-- Preview Container -->
    <div
      class="flex flex-col bg-slate-100 dark:bg-slate-950/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 overflow-hidden"
    >
      <!-- Image Toolbar (Clean, always accessible on all screen sizes) -->
      <div
        v-if="docKind === 'image'"
        class="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-white/90 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-slate-800"
        dir="rtl"
      >
        <div class="flex items-center gap-1">
          <button
            type="button"
            class="p-1.5 text-slate-600 dark:text-slate-300 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
            title="کوچک‌نمایی (-)"
            :disabled="imageZoom <= MIN_ZOOM"
            @click="zoomOut"
          >
            <ZoomOut class="w-4 h-4" />
          </button>

          <button
            type="button"
            class="min-w-[52px] px-2 py-1 text-xs font-bold font-mono tabular-nums text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="بازگشت به اندازه ۱۰۰٪"
            dir="ltr"
            @click="resetView"
          >
            {{ Math.round(imageZoom * 100) }}%
          </button>

          <button
            type="button"
            class="p-1.5 text-slate-600 dark:text-slate-300 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
            title="بزرگ‌نمایی (+)"
            :disabled="imageZoom >= MAX_ZOOM"
            @click="zoomIn"
          >
            <ZoomIn class="w-4 h-4" />
          </button>

          <span class="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

          <button
            type="button"
            class="p-1.5 text-slate-600 dark:text-slate-300 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="چرخش به چپ"
            @click="rotateLeft"
          >
            <RotateCcw class="w-4 h-4" />
          </button>

          <button
            type="button"
            class="p-1.5 text-slate-600 dark:text-slate-300 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
            title="چرخش به راست (R)"
            @click="rotateRight"
          >
            <RotateCw class="w-4 h-4" />
          </button>

          <template v-if="isTransformed">
            <span class="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />
            <button
              type="button"
              class="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-brand-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition cursor-pointer"
              title="تناسب با صفحه (0)"
              @click="resetView"
            >
              <Maximize2 class="w-3.5 h-3.5" />
              <span>بازنشانی</span>
            </button>
          </template>
        </div>

        <div class="hidden sm:flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
          <Move class="w-3.5 h-3.5" />
          <span>{{ canPan ? 'برای جابه‌جایی بکشید • اسکرول برای زوم' : 'دوبار کلیک یا اسکرول برای بزرگ‌نمایی' }}</span>
        </div>
      </div>

      <!-- Canvas Area -->
      <div
        class="min-h-[440px] h-[64vh] max-h-[70vh] relative flex items-center justify-center overflow-hidden"
        dir="ltr"
      >
        <!-- 1. Loading State -->
        <div
          v-if="docKind === 'loading'"
          class="flex flex-col items-center justify-center gap-3 py-16 text-center select-none"
          dir="rtl"
        >
          <Loader2 class="w-9 h-9 text-brand-600 animate-spin" />
          <p class="text-xs font-bold text-slate-700 dark:text-slate-300">در حال آماده‌سازی و بارگذاری مدرک...</p>
        </div>

        <!-- 2. PDF Document Viewer -->
        <div v-else-if="docKind === 'pdf'" class="w-full h-full flex flex-col bg-slate-900/5 dark:bg-slate-950">
          <iframe
            v-if="activeBlobUrl"
            :src="activeBlobUrl"
            class="w-full h-full border-0 bg-white"
            title="نمایش سند گواهینامه PDF"
          ></iframe>

          <div v-else class="flex flex-col items-center justify-center h-full p-8 text-center space-y-3" dir="rtl">
            <FileText class="w-12 h-12 text-rose-500 mx-auto" />
            <p class="text-xs font-bold text-slate-700 dark:text-slate-200">
              سند گواهینامه در قالب PDF آماده شده است.
            </p>
            <a
              :href="activeBlobUrl || displayUrl || fileUrl"
              target="_blank"
              class="text-xs text-brand-600 underline font-bold"
            >
              برای مشاهده مستقیم یا چاپ، اینجا کلیک کنید
            </a>
          </div>
        </div>

        <!-- 3. Image Viewer (Pan & Zoom Viewport) -->
        <div
          v-else-if="docKind === 'image'"
          ref="viewportRef"
          :class="[
            'w-full h-full overflow-hidden flex items-center justify-center p-4 select-none relative touch-none',
            canPan ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in',
          ]"
          @wheel.prevent="handleWheel"
          @dblclick="handleDoubleClick"
          @pointerdown="handlePointerDown"
          @pointermove="handlePointerMove"
          @pointerup="handlePointerUp"
          @pointercancel="handlePointerUp"
        >
          <div
            v-if="isImageLoading"
            class="absolute inset-0 flex items-center justify-center bg-slate-100/80 dark:bg-slate-950/80 z-10"
          >
            <Loader2 class="w-8 h-8 text-brand-600 animate-spin" />
          </div>

          <img
            v-if="displayUrl"
            ref="imageRef"
            :src="displayUrl"
            :alt="title || 'Certificate Image'"
            draggable="false"
            :style="{
              transform: `translate3d(${panX}px, ${panY}px, 0) scale(${imageZoom}) rotate(${imageRotation}deg)`,
              transformOrigin: 'center center',
              transition: isDragging ? 'none' : 'transform 0.18s cubic-bezier(0.22, 1, 0.36, 1)',
            }"
            class="max-w-full max-h-full object-contain rounded-lg shadow-md border border-slate-200/80 dark:border-slate-800 pointer-events-none"
            @load="isImageLoading = false"
            @error="handleImageError"
          />
        </div>

        <!-- 4. Error State -->
        <div v-else-if="docKind === 'error'" class="p-8 text-center space-y-3 max-w-md mx-auto" dir="rtl">
          <div class="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400 flex items-center justify-center mx-auto">
            <AlertTriangle class="w-6 h-6" />
          </div>
          <h4 class="text-sm font-bold text-slate-800 dark:text-slate-100">
            عدم امکان نمایش مستقیم مدرک
          </h4>
          <p class="text-xs text-slate-500 leading-relaxed">
            {{ errorMessage || 'فایل ارسالی دارای پیوند نامعتبر است یا بارگذاری نشد.' }}
          </p>
          <div class="pt-2 flex items-center justify-center gap-2">
            <Button variant="primary" size="sm" @click="resolveDocument(fileUrl)">
              تلاش مجدد
            </Button>
            <Button v-if="displayUrl || fileUrl" variant="outline" size="sm" @click="handleDownload">
              <Download class="w-4 h-4 ml-1" />
              دانلود فایل
            </Button>
          </div>
        </div>

        <!-- 5. Empty State -->
        <div v-else class="p-8 text-center space-y-3" dir="rtl">
          <FileText class="w-12 h-12 text-slate-300 mx-auto" />
          <p class="text-xs font-bold text-slate-600 dark:text-slate-400">
            فایل یا مدرکی برای این مهارت الصاق نشده است.
          </p>
        </div>
      </div>
    </div>

    <!-- Modal Footer -->
    <template #footer>
      <div class="w-full flex items-center justify-between" dir="rtl">
        <div class="flex items-center gap-2 text-2xs text-slate-500 dark:text-slate-400">
          <CheckCircle2 class="w-3.5 h-3.5 text-emerald-500" />
          <span>گواهینامه تائیدیه مهارت تخصصی عضو صنف رایانه‌ای</span>
        </div>

        <Button variant="secondary" size="sm" @click="emit('update:open', false)">
          بستن
        </Button>
      </div>
    </template>
  </Modal>
</template>
