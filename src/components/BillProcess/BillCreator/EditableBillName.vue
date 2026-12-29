<script setup lang="ts">
import { nextTick, ref } from 'vue'
import PencilIcon from '@/components/BillProcess/BillCreator/PencilIcon.vue'
import BaseSpinner from '@/components/elements/BaseSpinner.vue'

const props = defineProps<{
  name: string
  saving: boolean
  disabled: boolean
}>()

const emit = defineEmits<{
  (e: 'save', name: string): void
}>()

const isEditing = ref<boolean>(false)
const text = ref<string>('')
const input = ref<HTMLInputElement | null>(null)

const startEdit = async (): Promise<void> => {
  text.value = props.name
  isEditing.value = true
  await nextTick()
  input.value?.focus()
}

const commit = (): void => {
  // removing the input after Escape also blurs it
  if (!isEditing.value) return
  isEditing.value = false
  const newName = text.value.trim()
  if (newName !== '' && newName !== props.name) {
    emit('save', newName)
  }
}
</script>

<template>
  <input
    v-if="isEditing"
    ref="input"
    v-model="text"
    type="text"
    maxlength="50"
    aria-label="Bill name"
    class="w-full p-0 text-2xl font-bold text-center text-black bg-transparent border-0 border-b-2 border-black focus:border-black focus:ring-0"
    @blur="commit"
    @keydown.enter="commit"
    @keydown.esc="isEditing = false"
  />
  <button
    v-else
    type="button"
    class="flex justify-center items-center gap-x-3 w-full text-2xl font-bold text-black border-b-2 border-transparent"
    :aria-label="`Edit bill name: ${name}`"
    :disabled="disabled"
    @click="startEdit"
  >
    <span class="truncate">{{ name }}</span>
    <BaseSpinner v-if="saving" size="4" />
    <PencilIcon v-else />
  </button>
</template>
