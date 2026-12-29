<script setup lang="ts">
import { computed, ref } from 'vue'
import ModalHeader from '@/components/BillProcess/BillCreator/ModalHeader.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import { formatPercentage, formatPrice } from '@/utils/currency'

// what the second charge is counted from, for display only
const props = defineProps<{
  // names in lowercase, "service" and "tax"
  charge: string
  firstCharge: string
  amount: number
  firstAmount: number
  subtotal: number
  compound: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'save', compound: boolean): void
}>()

const selected = ref<boolean>(props.compound)

const options = computed(() => [
  { compound: false, label: 'Subtotal', base: props.subtotal },
  { compound: true, label: `Subtotal + ${props.firstCharge}`, base: props.subtotal + props.firstAmount },
])
</script>

<template>
  <SliderModal>
    <template v-slot:header>
      <ModalHeader :title="`Count ${charge} from`" @back="emit('close')" />
    </template>
    <template v-slot:body>
      <button
        v-for="option in options"
        :key="option.label"
        type="button"
        class="flex justify-between items-center gap-x-4 w-full px-2 py-2.5 text-start text-black border-b-2 border-black"
        :class="{ 'bg-[#FFE18D]': selected === option.compound }"
        :aria-pressed="selected === option.compound"
        @click="selected = option.compound"
      >
        <span class="min-w-0">
          <span class="block text-lg leading-tight">{{ option.label }}</span>
          <span class="block text-sm text-[#5F5F5F]">
            {{ formatPercentage(amount, option.base) }} of {{ formatPrice(option.base) }}
          </span>
        </span>
        <svg
          v-if="selected === option.compound"
          class="w-[18px] h-4 mr-1 shrink-0"
          aria-hidden="true"
          viewBox="0 0 18 16"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path d="M2 8L7 13L16 3" stroke="currentColor" stroke-width="2" />
        </svg>
      </button>
    </template>
    <template v-slot:fotoer>
      <div class="flex flex-col items-center gap-y-3">
        <p class="w-full text-start text-[#5F5F5F]">
          Tip:<br />
          Pick the one that matches the {{ charge }} percentage on your receipt
        </p>
        <BaseButton
          msg="Done"
          type="button"
          className="max-w-[150px] h-[60px] rounded-2xl bg-primary-color text-lg text-black hover:text-black"
          @handle-click="emit('save', selected)"
        />
      </div>
    </template>
  </SliderModal>
</template>
