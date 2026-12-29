<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

const TOOLTIP_DURATION = 5000

const props = withDefaults(
  defineProps<{
    totalSteps: number
    activeStep: number
  }>(),
  {
    activeStep: 1,
  },
)

const showTooltip = ref<boolean>(false)
let tooltipTimer: ReturnType<typeof setTimeout> | undefined

const isActiveStep = (index: number): boolean => props.activeStep === index
const isDoneStep = (index: number): boolean => props.activeStep > index
const isLastStep = (index: number): boolean => props.totalSteps === index

const handleClassSteps = (index: number): string => {
  if (isLastStep(index)) return 'flex items-center'
  return `flex flex-1 items-center after:content-[''] after:flex-1 after:h-1 ${isDoneStep(index) ? 'after:bg-primary-color' : 'after:bg-line-color'}`
}

watch(
  () => props.activeStep,
  () => {
    clearTimeout(tooltipTimer)
    showTooltip.value = true
    tooltipTimer = setTimeout(() => {
      showTooltip.value = false
    }, TOOLTIP_DURATION)
  },
  { immediate: true },
)

onBeforeUnmount(() => clearTimeout(tooltipTimer))
</script>

<template>
  <ol class="flex items-center w-full max-w-60" aria-label="Progress">
    <li
      v-for="step in totalSteps"
      :key="step"
      :class="handleClassSteps(step)"
      :aria-current="isActiveStep(step) ? 'step' : undefined"
    >
      <span
        :class="[
          'relative flex items-center justify-center w-[26px] h-[26px] rounded-full shrink-0',
          isDoneStep(step) ? 'bg-primary-color' : 'bg-line-color',
        ]"
      >
        <span class="sr-only">
          Step {{ step }}{{ isDoneStep(step) ? ' (done)' : '' }}
        </span>
        <svg
          v-if="isDoneStep(step)"
          class="w-3.5 h-3.5 text-white"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 16 12"
        >
          <path
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M1 5.917 5.724 10.5 15 1.5"
          />
        </svg>
        <span v-else class="rounded-full w-2.5 h-2.5 bg-primary-color"></span>
        <span
          v-if="isActiveStep(step) && showTooltip"
          class="absolute bottom-full -left-[7px] z-10 mb-2 min-w-[59px] px-4 py-[5px] rounded-md bg-black text-white text-xs leading-[15px] text-center whitespace-nowrap after:content-[''] after:absolute after:top-full after:left-4 after:border-x-4 after:border-x-transparent after:border-t-8 after:border-t-black"
          aria-hidden="true"
        >
          Step {{ step }}
        </span>
      </span>
    </li>
  </ol>
</template>
