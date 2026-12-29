<script setup lang="ts">
defineProps<{
  title: string
}>()

const emit = defineEmits<{
  (e: 'back'): void
}>()
</script>

<template>
  <div class="flex items-center gap-x-4 text-black">
    <button type="button" aria-label="Back" class="shrink-0" @click="emit('back')">
      <svg class="w-6 h-6" aria-hidden="true" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M20 12H4M4 12L10 6M4 12L10 18" stroke="currentColor" stroke-width="2" />
      </svg>
    </button>
    <h2 class="flex-1 min-w-0 text-2xl text-start break-words">{{ title }}</h2>
    <!-- actions on the right -->
    <slot></slot>
  </div>
</template>
