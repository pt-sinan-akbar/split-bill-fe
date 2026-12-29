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
  // has a drag handle, and can be long-pressed anywhere
  sortable?: boolean
  // small line under the label, a button if it can be changed
  note?: string
  isNoteEditable?: boolean
}>()

const emit = defineEmits<{
  (e: 'save', value: number): void
  (e: 'editNote'): void
}>()

const id = useId()
const isFocused = ref<boolean>(false)
const text = ref<string>('')
const input = ref<HTMLInputElement | null>(null)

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
  <div class="text-black" :class="{ 'select-none [-webkit-touch-callout:none]': sortable }">
    <div class="flex justify-between items-center gap-x-5">
      <div class="flex items-center gap-x-2.5">
        <!-- the padding makes it easier to grab -->
        <span v-if="sortable" data-drag-handle class="p-2.5 -m-2.5 cursor-grab touch-none">
          <svg
            class="w-2.5 h-4 shrink-0"
            aria-hidden="true"
            viewBox="0 0 10 16"
            fill="#8F8F8F"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="2" cy="2" r="1.6" />
            <circle cx="8" cy="2" r="1.6" />
            <circle cx="2" cy="8" r="1.6" />
            <circle cx="8" cy="8" r="1.6" />
            <circle cx="2" cy="14" r="1.6" />
            <circle cx="8" cy="14" r="1.6" />
          </svg>
        </span>
        <label :for="id" class="text-lg">{{ label }}</label>
      </div>
      <!-- a long-press on an input selects its text, so a sortable row only lets it have the pointer while it's edited -->
      <div class="flex flex-1 items-center gap-x-2 min-w-0" @click="sortable && input?.focus()">
        <input
          :id="id"
          ref="input"
          v-model="inputValue"
          data-no-drag
          type="text"
          :inputmode="allowNegative ? 'text' : 'decimal'"
          autocomplete="off"
          :placeholder="`Add ${label.toLowerCase()}`"
          :readonly="readonly"
          class="w-full p-0 text-base text-right text-black placeholder:text-[#5F5F5F] bg-transparent border-0 select-text focus:ring-0"
          :class="{ 'pointer-events-none': sortable && !isFocused }"
          @focus="startEdit"
          @blur="commit"
          @keydown.enter="($event.target as HTMLInputElement).blur()"
          @keydown.esc="cancel"
        />
        <label v-if="showPencil" :for="id" aria-hidden="true"><PencilIcon /></label>
      </div>
    </div>
    <template v-if="note">
      <button
        v-if="isNoteEditable"
        type="button"
        class="flex items-center gap-x-1 ml-5 text-[13px] leading-4 text-start text-[#5F5F5F] underline"
        aria-haspopup="dialog"
        :aria-label="`${label}, ${note}, change`"
        @click="emit('editNote')"
      >
        {{ note }}
        <svg class="w-1.5 h-1.5 shrink-0" aria-hidden="true" viewBox="0 0 6 6" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M0 1H6L3 5L0 1Z" />
        </svg>
      </button>
      <p v-else class="ml-5 text-[13px] leading-4 text-start text-[#5F5F5F]">{{ note }}</p>
    </template>
  </div>
</template>
