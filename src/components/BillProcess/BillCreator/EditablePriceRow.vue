<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import PencilIcon from '@/components/BillProcess/BillCreator/PencilIcon.vue'
import { formatPrice, parsePrice, toPriceInput } from '@/utils/currency'

const props = defineProps<{
  label: string
  value: number
  showPencil: boolean
  readonly: boolean
  // use a full keyboard, the decimal keypad on iOS has no minus sign
  allowNegative?: boolean
}>()

const emit = defineEmits<{
  (e: 'save', value: number): void
}>()

const id = useId()
const isFocused = ref<boolean>(false)
const text = ref<string>('')

const inputValue = computed<string>({
  get: () => {
    if (isFocused.value) return text.value
    return props.value === 0 ? '' : formatPrice(props.value)
  },
  set: value => (text.value = value),
})

const startEdit = (): void => {
  text.value = toPriceInput(props.value)
  isFocused.value = true
}

const commit = (): void => {
  isFocused.value = false
  if (props.readonly) return
  const newValue = parsePrice(text.value)
  if (newValue !== parsePrice(toPriceInput(props.value))) {
    emit('save', newValue)
  }
}

const cancel = (event: KeyboardEvent): void => {
  text.value = toPriceInput(props.value)
  ;(event.target as HTMLInputElement).blur()
}
</script>

<template>
  <div class="flex justify-between items-center gap-x-5 text-black">
    <label :for="id" class="text-lg">{{ label }}</label>
    <div class="flex flex-1 items-center gap-x-2 min-w-0">
      <input
        :id="id"
        v-model="inputValue"
        type="text"
        :inputmode="allowNegative ? 'text' : 'decimal'"
        autocomplete="off"
        :placeholder="`Add ${label.toLowerCase()}`"
        :readonly="readonly"
        class="w-full p-0 text-base text-right text-black placeholder:text-[#5F5F5F] bg-transparent border-0 focus:ring-0"
        @focus="startEdit"
        @blur="commit"
        @keydown.enter="($event.target as HTMLInputElement).blur()"
        @keydown.esc="cancel"
      />
      <label v-if="showPencil" :for="id" aria-hidden="true"><PencilIcon /></label>
    </div>
  </div>
</template>
