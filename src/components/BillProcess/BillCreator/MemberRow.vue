<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import InitialAvatar from '@/components/elements/InitialAvatar.vue'
import type { BillMember } from '@/types/Bill'

const props = defineProps<{
  member: BillMember
  selected: boolean
  showQty: boolean
  qty: number | null
  // whether the edit and delete buttons are revealed, the parent keeps only one row open
  open: boolean
  // held by a long-press, moving it now changes the order instead of swiping
  lifted: boolean
}>()

const emit = defineEmits<{
  (e: 'select'): void
  (e: 'changeQuantity', operation: 'add' | 'sub'): void
  (e: 'toggleOpen', isOpen: boolean): void
  (e: 'rename', name: string): void
  (e: 'delete'): void
}>()

// both buttons together, w-20 each
const ACTIONS_WIDTH = 160
// smaller moves are taps
const DRAG_THRESHOLD = 10
const SWIPE_THRESHOLD = 40

const row = ref<HTMLElement | null>(null)

const restingOffset = computed<number>(() => (props.open ? -ACTIONS_WIDTH : 0))
// null when the row is not being dragged
const dragOffset = ref<number | null>(null)
let dragStart: { x: number; y: number; offset: number } | null = null
let hasSwiped = false

const handlePointerDown = (event: PointerEvent): void => {
  hasSwiped = false
  if (isEditing.value || !event.isPrimary || event.button !== 0) return
  dragStart = { x: event.clientX, y: event.clientY, offset: restingOffset.value }
}

const cancelDrag = (): void => {
  dragStart = null
  dragOffset.value = null
}

watch(
  () => props.lifted,
  isLifted => {
    if (isLifted) cancelDrag()
  },
)

const handlePointerMove = (event: PointerEvent): void => {
  if (!dragStart) return
  // the mouse button was released outside of the row
  if (event.buttons === 0) {
    cancelDrag()
    return
  }
  const moveX = event.clientX - dragStart.x
  const moveY = event.clientY - dragStart.y
  if (dragOffset.value === null) {
    if (Math.max(Math.abs(moveX), Math.abs(moveY)) < DRAG_THRESHOLD) return
    if (Math.abs(moveY) >= Math.abs(moveX)) {
      dragStart = null
      return
    }
    hasSwiped = true
    ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
  }
  dragOffset.value = Math.min(0, Math.max(-ACTIONS_WIDTH, dragStart.offset + moveX))
}

const handlePointerUp = (): void => {
  if (dragStart && dragOffset.value !== null) {
    const moved = dragOffset.value - dragStart.offset
    if (Math.abs(moved) > SWIPE_THRESHOLD) {
      emit('toggleOpen', moved < 0)
    }
  }
  cancelDrag()
}

// runs before the click reaches the row or its quantity buttons
const handleClickCapture = (event: MouseEvent): void => {
  // a mouse swipe ends with a click too. detail is 0 for clicks made with the keyboard
  if (hasSwiped && event.detail > 0) {
    event.stopPropagation()
  } else if (props.open) {
    event.stopPropagation()
    emit('toggleOpen', false)
  }
}

const closeFromOutside = (event: PointerEvent): void => {
  if (!row.value?.contains(event.target as Node)) {
    emit('toggleOpen', false)
  }
}
watch(
  () => props.open,
  isOpen => {
    if (isOpen) {
      document.addEventListener('pointerdown', closeFromOutside, true)
    } else {
      document.removeEventListener('pointerdown', closeFromOutside, true)
    }
  },
  { immediate: true },
)
onBeforeUnmount(() => document.removeEventListener('pointerdown', closeFromOutside, true))

const handleActionsFocusOut = (event: FocusEvent): void => {
  if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) {
    emit('toggleOpen', false)
  }
}

const isEditing = ref<boolean>(false)
const text = ref<string>('')
const nameInput = ref<HTMLInputElement | null>(null)

const startEdit = async (): Promise<void> => {
  text.value = props.member.name
  isEditing.value = true
  emit('toggleOpen', false)
  await nextTick()
  nameInput.value?.focus()
}

const commitEdit = (): void => {
  // removing the input after Enter or Escape also blurs it
  if (!isEditing.value) return
  isEditing.value = false
  const newName = text.value.trim()
  if (newName !== '' && newName !== props.member.name) {
    emit('rename', newName)
  }
}
</script>

<template>
  <div
    ref="row"
    class="relative overflow-hidden border-b-2 border-black [-webkit-touch-callout:none]"
    :data-no-drag="open || isEditing || undefined"
  >
    <div
      class="flex relative z-10 items-center gap-x-[18px] px-2 py-3 text-lg text-black select-none touch-pan-y"
      :class="[
        selected ? 'bg-[#FFE18D]' : 'bg-white',
        { 'transition-transform duration-300': dragOffset === null },
      ]"
      :style="{ transform: `translateX(${dragOffset ?? restingOffset}px)` }"
      @click.capture="handleClickCapture"
      @click="emit('select')"
      @pointerdown="handlePointerDown"
      @pointermove="handlePointerMove"
      @pointerup="handlePointerUp"
      @pointercancel="cancelDrag"
    >
      <InitialAvatar :name="member.name" class="w-12 h-12 shrink-0" />
      <input
        v-if="isEditing"
        ref="nameInput"
        v-model="text"
        type="text"
        maxlength="50"
        aria-label="Person name"
        class="flex-1 min-w-0 p-0 text-lg text-black bg-transparent border-0 border-b border-black select-text focus:border-black focus:ring-0"
        @click.stop
        @blur="commitEdit"
        @keydown.enter="commitEdit"
        @keydown.esc="isEditing = false"
      />
      <!-- its click is handled by the whole row -->
      <button v-else type="button" class="flex-1 min-w-0 text-start break-words" :aria-pressed="selected">
        {{ member.name }}
      </button>
      <div v-if="showQty" class="flex items-center gap-x-2 shrink-0">
        <button
          type="button"
          class="flex justify-center items-center w-6 h-6 leading-none border border-yellow-400 rounded-full hover:text-white hover:bg-yellow-400"
          :aria-label="`Decrease quantity of ${member.name}`"
          @click.stop="emit('changeQuantity', 'sub')"
        >
          -
        </button>
        <span class="min-w-3 text-center">{{ qty ?? 0 }}</span>
        <button
          type="button"
          class="flex justify-center items-center w-6 h-6 leading-none border border-yellow-400 rounded-full hover:text-white hover:bg-yellow-400"
          :aria-label="`Increase quantity of ${member.name}`"
          @click.stop="emit('changeQuantity', 'add')"
        >
          +
        </button>
      </div>
    </div>
    <!-- behind the row until it's swiped or one of the buttons gets focus -->
    <div
      class="flex absolute inset-y-0 right-0 text-white *:w-20"
      @focusin="emit('toggleOpen', true)"
      @focusout="handleActionsFocusOut"
    >
      <button type="button" class="bg-[#5F5F5F]" :aria-label="`Edit ${member.name}`" @click="startEdit">
        Edit
      </button>
      <button type="button" class="bg-red-500" :aria-label="`Delete ${member.name}`" @click="emit('delete')">
        Delete
      </button>
    </div>
  </div>
</template>
