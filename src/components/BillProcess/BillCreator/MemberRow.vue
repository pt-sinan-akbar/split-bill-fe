<script setup lang="ts">
import { ref } from 'vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseParagraph from '@/components/elements/Typography/BaseParagraph.vue'
import InitialAvatar from '@/components/elements/InitialAvatar.vue'
import type { BillMember } from '@/types/Bill'

defineProps<{
  member: BillMember
  selected: boolean
  showQty: boolean
  qty: number | null
  editable: boolean
}>()

const emit = defineEmits<{
  (e: 'select'): void
  (e: 'changeQuantity', operation: 'add' | 'sub'): void
  (e: 'startEdit'): void
  (e: 'rename', name: string): void
  (e: 'delete'): void
}>()

const nameInput = ref<HTMLInputElement | null>(null)
const touchStartX = ref<number>(0)
const longPressTimer = ref<number | null>(null)
const isLongPressing = ref<boolean>(false)
const isUserSwiping = ref<boolean>(false)
const swipeOffset = ref<number>(0)
const showDeleteBackground = ref<boolean>(false)

const resetSwipe = (): void => {
  swipeOffset.value = 0
  showDeleteBackground.value = false
}

// FIX: Swipe event still has bug (dan yap, masih)
// functions below is vibe coded, idk bout these logics
const handleTouchStart = (event: TouchEvent): void => {
  isUserSwiping.value = false
  isLongPressing.value = false
  touchStartX.value = event.changedTouches[0].screenX
  longPressTimer.value = setTimeout(() => {
    isLongPressing.value = true
  }, 500) as unknown as number // 500ms for long press detection
}

const handleTouchEnd = (event: TouchEvent): void => {
  if (longPressTimer.value) {
    clearTimeout(longPressTimer.value)
    longPressTimer.value = null

    // Only focus for editing if it was a long press AND not a swipe
    if (isLongPressing.value && !isUserSwiping.value) {
      emit('startEdit')
      const input = nameInput.value
      if (input) {
        setTimeout(() => {
          input.readOnly = false
          input.focus()
          input.click()
        }, 10)
      }
    }
  }

  // Animate back or complete delete based on swipe distance
  const swipeDist = touchStartX.value - event.changedTouches[0].screenX
  if (swipeDist > 100) { // Delete threshold
    // Animate fully off-screen
    swipeOffset.value = window.innerWidth
    emit('delete')
    setTimeout(resetSwipe, 300) // Match transition duration
  } else {
    // Reset the animation
    resetSwipe()
  }

  isUserSwiping.value = false
}

const handleTouchMove = (event: TouchEvent): void => {
  // Cancel long press if finger moves
  if (longPressTimer.value) {
    clearTimeout(longPressTimer.value)
    longPressTimer.value = null
  }

  // Mark that the user is swiping
  const moveDistance = touchStartX.value - event.touches[0].screenX

  // Only leftward swipes, with a small threshold to detect intentional movement
  if (moveDistance > 10) {
    isUserSwiping.value = true
    // Update the swipe offset (capped at 100px max)
    swipeOffset.value = Math.min(moveDistance, 100)
    showDeleteBackground.value = true
  }
}
</script>

<template>
  <div class="relative overflow-hidden">
    <!-- Delete indicator background -->
    <div
      class="absolute inset-0 flex items-center justify-end bg-red-500 text-white pr-4"
      :class="{ 'opacity-100': showDeleteBackground, 'opacity-0': !showDeleteBackground }"
    >
      <span>Delete</span>
    </div>

    <!-- Main content with swipe animation -->
    <div
      :class="[
        'flex gap-x-5 border-b-2 p-3 items-center relative',
        selected ? 'bg-yellow-100' : 'bg-white'
      ]"
      :style="{
        transform: `translateX(-${swipeOffset}px)`,
        transition: isUserSwiping ? 'none' : 'transform 0.3s ease'
      }"
      @click="emit('select')"
      @touchstart="handleTouchStart"
      @touchend="handleTouchEnd"
      @touchmove="handleTouchMove"
    >
      <div class="w-fit">
        <InitialAvatar :name="member.name" />
      </div>
      <div
        class="flex justify-between items-center w-full"
      >
        <input type="text"
               class="w-full text-lg bg-transparent outline-none border-0 focus:outline-none focus:ring-0"
               :value="member.name"
               @blur="emit('rename', ($event.target as HTMLInputElement).value)"
               ref="nameInput"
               :readonly="!editable"
        />
        <div class="flex gap-x-3 items-center"
             v-if="showQty">
          <BaseButton
            :outline="true"
            msg="-"
            @handle-click="emit('changeQuantity', 'sub')"
          />
          <BaseParagraph
            :msg="qty?.toString() || '0'"
          />
          <BaseButton
            :outline="true"
            msg="+"
            @handle-click="emit('changeQuantity', 'add')"
          />
        </div>
      </div>
    </div>
  </div>
</template>
