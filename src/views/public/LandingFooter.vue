<script setup lang="ts">
import { Phone, ShieldCheck } from 'lucide-vue-next';
</script>

<template>
  <footer class="w-full border-t border-outline-variant bg-surface-container-low py-6 mt-12 m3-transition" dir="rtl">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant">
      <!-- Right info -->
      <div class="flex items-center gap-2">
        <ShieldCheck class="w-4 h-4 text-primary shrink-0" />
        <span class="font-semibold text-on-surface">
          سامانه رسمی ثبت‌نام سازمان نظام صنفی رایانه‌ای اردبیل
        </span>
      </div>

      <!-- Center / Left info -->
      <div class="flex items-center gap-4 text-xs tabular-nums">
        <div class="flex items-center gap-1.5 font-mono" dir="ltr">
          <Phone class="w-3.5 h-3.5 text-primary" />
          <span>۰۴۵-۳۳۲۵۰۰۰۰</span>
        </div>
        <span class="text-outline-variant">&bull;</span>
        <span>کلیه حقوق محفوظ است</span>
      </div>
    </div>
  </footer>
</template>
