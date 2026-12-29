<script setup lang="ts">
import { computed, inject, nextTick, type Ref, ref } from 'vue'
import ModalHeader from '@/components/BillProcess/BillCreator/ModalHeader.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseSpinner from '@/components/elements/BaseSpinner.vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import InitialAvatar from '@/components/elements/InitialAvatar.vue'
import type { Bill, BillItem, BillMemberItem } from '@/types/Bill'
import { InternalProgress } from '@/types/BillCreatorInternalProgress'
import axios, { type AxiosError } from 'axios'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const bill = inject('bill') as Ref<Bill>
const internalProgress = inject('internalProgress') as Ref<InternalProgress>

const isSaving = ref<boolean>(false)
const errMsg = ref<string>('')
const errElement = ref<HTMLElement | null>(null)

// removed assignments can still be in the bill, marked with deleted_at
const activeMemberItems = computed<BillMemberItem[]>(() =>
  bill.value.bill_member_item.filter(memberItem => !memberItem.deleted_at)
)

const members = computed(() =>
  bill.value.bill_member.map(member => ({
    ...member,
    items: bill.value.bill_item.flatMap(item => {
      const memberItem = activeMemberItems.value.find(
        ({ bill_item_id, bill_member_id }) => bill_item_id === item.id && bill_member_id === member.id
      )
      // qty is null when the item is split equally
      return memberItem ? [{ id: item.id, name: item.name, qty: memberItem.qty }] : []
    })
  }))
)

const unassignedItems = computed<BillItem[]>(() =>
  bill.value.bill_item.filter(
    item => !activeMemberItems.value.some(memberItem => memberItem.bill_item_id === item.id)
  )
)

const showError = async (message: string): Promise<void> => {
  errMsg.value = message
  // it's at the end of the list, which may be scrolled up
  await nextTick()
  errElement.value?.scrollIntoView({ block: 'nearest' })
}

const handleBack = (): void => {
  // a passed validation moves on to the next step by itself
  if (isSaving.value) return
  emit('close')
}

const handleConfirmation = async (): Promise<void> => {
  if (isSaving.value) return
  errMsg.value = ''
  isSaving.value = true
  try {
    const validateBillResponse = await axios.get(`/api/v1/bills/${bill.value.id}/validate`)
    if (validateBillResponse.status !== 200) {
      throw new Error('Failed to validate bill')
    }
    internalProgress.value = InternalProgress.CONTACT
  } catch (error) {
    console.error('Error validating bill:', error)
    const message = (error as AxiosError<{ message?: string }>).response?.data?.message
    await showError(
      message?.replace(/^(item allocation issues|data issues):\s*/, '') ||
        'Failed to validate bill, please try again later'
    )
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <SliderModal>
    <template v-slot:header>
      <ModalHeader title="Final check" @back="handleBack" />
      <p class="mt-1 max-w-[250px] text-start text-[#5F5F5F]">
        Please re-check all member items before you move to next step
      </p>
    </template>
    <template v-slot:body>
      <!-- the modal is at most 80% of the screen, 270px is everything in it but this list -->
      <div
        class="flex flex-col gap-y-4 max-h-[max(6rem,calc(80vh-270px))] overflow-y-auto text-start text-lg text-black"
      >
        <details v-for="member in members" :key="member.id" open class="group">
          <summary
            class="flex items-center gap-x-6 pb-4 px-[3px] border-b border-[#8F8F8F] cursor-pointer list-none [&::-webkit-details-marker]:hidden"
          >
            <InitialAvatar class="shrink-0" :name="member.name" />
            <span class="flex-1 min-w-0 break-words">{{ member.name }}</span>
            <svg
              class="w-5 h-5 shrink-0 rotate-180 group-open:rotate-0"
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M3 13L10 6L17 13" stroke="currentColor" stroke-width="2" />
            </svg>
          </summary>
          <ul class="flex flex-col gap-y-1 pt-3 px-[3px]">
            <li v-for="item in member.items" :key="item.id" class="flex gap-x-2">
              <span class="min-w-0 break-words">{{ item.name }}</span>
              <span v-if="item.qty !== null" class="shrink-0">x{{ item.qty }}</span>
            </li>
          </ul>
        </details>
        <section v-if="unassignedItems.length > 0" class="px-[3px]">
          <h3 class="text-base text-[#5F5F5F]">Not assigned yet</h3>
          <ul class="flex flex-col gap-y-1 pt-1">
            <li v-for="item in unassignedItems" :key="item.id" class="break-words">{{ item.name }}</li>
          </ul>
        </section>
        <p v-if="errMsg" ref="errElement" role="alert" class="px-[3px] text-base text-red-500 break-words">
          {{ errMsg }}
        </p>
      </div>
    </template>
    <template v-slot:fotoer>
      <div class="flex justify-center mt-5">
        <BaseButton
          type="button"
          className="max-w-[150px] h-[60px] rounded-2xl bg-primary-color text-lg text-black hover:text-black"
          :is-disabled="isSaving"
          @handle-click="handleConfirmation"
        >
          <BaseSpinner v-if="isSaving" size="6" color="white" />
          <template v-else>Done</template>
        </BaseButton>
      </div>
    </template>
  </SliderModal>
</template>
