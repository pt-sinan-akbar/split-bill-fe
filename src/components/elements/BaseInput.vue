<script lang="ts" setup>
import { computed, ref, useId } from 'vue'
import { formatPrice, parsePrice, toPriceInput } from '@/utils/currency'

const props = withDefaults(
  defineProps<{
    label: string
    type?: 'text' | 'number' | 'price'
  }>(),
  {
    type: 'text',
  },
)

const myModel = defineModel<string | number>({
  required: true,
})

const id = useId()

// An emptied number field gives 0 to the parent, but stays visually empty until blur
const isEmptied = ref<boolean>(false)

// A price is formatted (Rp30.000) until it's focused, then it's a plain number to type in
const isFocused = ref<boolean>(false)
const priceText = ref<string>('')

const handleFocus = (): void => {
  if (props.type === 'price') {
    priceText.value = toPriceInput(Number(myModel.value))
  }
  isFocused.value = true
}

const handleBlur = (): void => {
  isEmptied.value = false
  isFocused.value = false
}

const inputValue = computed<string | number>({
  get: () => {
    if (props.type === 'price') {
      return isFocused.value ? priceText.value : formatPrice(Number(myModel.value))
    }
    return isEmptied.value ? '' : myModel.value
  },
  set: value => {
    if (props.type === 'price') {
      priceText.value = String(value)
      myModel.value = parsePrice(priceText.value)
      return
    }
    isEmptied.value = props.type === 'number' && value === ''
    myModel.value = isEmptied.value ? 0 : value
  },
})
</script>

<template>
  <div class="relative w-full text-start">
    <!-- the blank placeholder lets peer-placeholder-shown tell if the field is empty -->
    <input
      :id="id"
      v-model="inputValue"
      :type="type === 'price' ? 'text' : type"
      :inputmode="type === 'price' ? 'decimal' : undefined"
      required
      autocomplete="off"
      placeholder=" "
      class="peer block w-full px-[5px] pt-6 pb-1 text-lg text-black bg-transparent border-0 border-b-2 border-black focus:border-black focus:ring-0"
      @focus="handleFocus"
      @blur="handleBlur"
    />
    <label
      :for="id"
      class="absolute inset-x-[5px] top-0 truncate text-sm text-[#5F5F5F] pointer-events-none transition-all peer-placeholder-shown:top-6 peer-placeholder-shown:text-lg peer-focus:top-0 peer-focus:text-sm"
    >
      {{ label }}
    </label>
  </div>
</template>
