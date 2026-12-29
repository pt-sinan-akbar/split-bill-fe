<script setup lang="ts">
import { inject, type Ref, ref } from 'vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import BaseParagraph from '@/components/elements/Typography/BaseParagraph.vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import InitialAvatar from '@/components/elements/InitialAvatar.vue'
import BaseAccordion from '@/components/elements/BaseAccordion.vue'
import type { Bill, BillMemberItem } from '@/types/Bill'
import { InternalProgress } from '@/types/BillCreatorInternalProgress'
import axios from 'axios'

const emit = defineEmits<{
  (e: 'close'): void
}>()

const bill = inject('bill') as Ref<Bill>
const internalProgress = inject('internalProgress') as Ref<InternalProgress>
const errMsg = ref<string>('')

const getMemberItem = (member_id: number | undefined, item_id: number | undefined): BillMemberItem | undefined => {
  if (member_id === undefined || item_id === undefined) {
    return undefined
  }
  return bill.value.bill_member_item.find(
    memberItem => memberItem.bill_item_id === item_id && memberItem.bill_member_id === member_id
  )
}

const isMemberHasThisItem = (member_id: number | undefined, item_id: number | undefined): boolean => {
  if (member_id === undefined || item_id === undefined) {
    return false
  }
  return getMemberItem(member_id, item_id) !== undefined
}

const getItemQtyForThisMember = (member_id: number | undefined, item_id: number | undefined): number | null => {
  if (member_id === undefined || item_id === undefined) {
    return null
  }
  const memberItem = getMemberItem(member_id, item_id)
  if (memberItem) {
    return memberItem.qty
  }
  return null
}

const handleConfirmation = async (): Promise<void> => {
  try {
    const validateBillResponse = await axios.get(`/api/v1/bills/${bill.value.id}/validate`)
    if (validateBillResponse.status !== 200) {
      throw new Error(validateBillResponse.data)
    }
    internalProgress.value = InternalProgress.CONTACT
  } catch (error : any) {
    console.error('Error validating bill:', error)
    if (error.response && error.response.data) {
      errMsg.value = error.response.data.message
    } else {
      errMsg.value = 'Failed to validate bill, please try again later'
    }
  }
}
</script>

<template>
  <SliderModal>
    <template v-slot:header>
      <BaseTitle tag="h5" msg="Review Items" />
    </template>
    <template v-slot:body>
      <div class="flex gap-y-5 pb-5 items-center flex-col h-80 overflow-y-scroll">
        <BaseAccordion
          v-for="member in bill.bill_member"
          :key="member.id"
        >
          <template v-slot:title>
            <div class="flex gap-x-5 items-center">
              <InitialAvatar :name="member.name" />
              <BaseParagraph :contenteditable="false" :msg="member.name" />
            </div>
          </template>
          <template v-slot:body>
            <ol>
              <li
                v-for="item in bill.bill_item.filter((item2) =>
                          isMemberHasThisItem(member.id, item2.id)
                        )"
                :key="item.id"
              >
                <span>{{ item.name }}</span>
                <span v-if="getItemQtyForThisMember(member.id, item.id) !== null">
                  x{{ getItemQtyForThisMember(member.id, item.id) }}
                </span>
              </li>
            </ol>
          </template>
        </BaseAccordion>
      </div>
      <BaseParagraph
        v-if="errMsg"
        class="text-red-500"
        :msg="errMsg"
      />
    </template>
    <template v-slot:fotoer>
      <div class="flex gap-x-5">
        <BaseButton
          msg="Cancel"
          type="button"
          @handleClick="emit('close')"
          color="red"
          :outline="true"
        />
        <BaseButton
          msg="Done"
          type="button"
          @handle-click="handleConfirmation"
        />
      </div>
    </template>
  </SliderModal>
</template>
