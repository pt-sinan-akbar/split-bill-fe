<script setup lang="ts">
import { FwbImg } from 'flowbite-vue'

defineProps<{
  // replaces the default of going back in the browser history
  onBack?: () => void
}>()
</script>

<template>
  <nav class="flex justify-between items-center my-3 mx-5">
    <button type="button" aria-label="Back" @click="onBack ? onBack() : $router.back()">
      <svg width="32px" height="32px" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d="M8.84182 3.13514C9.04327 3.32401 9.05348 3.64042 8.86462 3.84188L5.43521 7.49991L8.86462 11.1579C9.05348 11.3594 9.04327 11.6758 8.84182 11.8647C8.64036 12.0535 8.32394 12.0433 8.13508 11.8419L4.38508 7.84188C4.20477 7.64955 4.20477 7.35027 4.38508 7.15794L8.13508 3.15794C8.32394 2.95648 8.64036 2.94628 8.84182 3.13514Z"
          fill="#000000"
        />
      </svg>
    </button>
    <RouterLink to="/">
      <fwb-img alt="logo" src="/ujang.png" />
    </RouterLink>
    <div/>
  </nav>
</template>

<style scoped></style>
