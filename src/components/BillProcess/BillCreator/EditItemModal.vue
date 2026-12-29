<script setup lang="ts">
import { inject, type Ref, ref } from 'vue'
import ModalHeader from '@/components/BillProcess/BillCreator/ModalHeader.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseSpinner from '@/components/elements/BaseSpinner.vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import BaseInput from '@/components/elements/BaseInput.vue'
import type { Bill, BillItem } from '@/types/Bill'
import { formatPrice } from '@/utils/currency'
import axios from 'axios'

defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'back'): void
  (e: 'deleted'): void
}>()

// the item being edited, shared with the assign modal
const item = defineModel<BillItem>('item', { required: true })

const bill = inject('bill') as Ref<Bill>

const isSaving = ref<boolean>(false)
const errMsg = ref<string>('')

// only the fields edited here, bill_member_item may have unsaved changes from the assign modal
const discardEdits = (): void => {
  const savedItem = bill.value.bill_item.find(billItem => billItem.id === item.value.id)
  if (savedItem) {
    item.value.name = savedItem.name
    item.value.price = savedItem.price
    item.value.qty = savedItem.qty
  }
}

const handleBack = (): void => {
  // the running save closes this modal by itself
  if (isSaving.value) return
  errMsg.value = ''
  discardEdits()
  emit('back')
}

const handleDeleteItem = async (): Promise<void> => {
  if (isSaving.value) return
  errMsg.value = ''
  isSaving.value = true
  const billId = bill.value.id
  const itemId = item.value.id
  try {
    const updatedBillResponse = await axios.delete(`/api/v1/bills/${billId}/dynamic/item/${itemId}`)
    if (updatedBillResponse.status !== 200) {
      throw new Error('Failed to delete item')
    }
    bill.value = updatedBillResponse.data as Bill
    emit('deleted')
  } catch (error) {
    console.error('Error deleting item:', error)
    errMsg.value = 'Failed to delete item, please try again'
  } finally {
    isSaving.value = false
  }
}

const editItemBill = async (): Promise<void> => {
  if (isSaving.value) return
  if (item.value.name.trim() === '') {
    errMsg.value = 'Name is required'
    return
  }
  // free items are fine, a scan can have them
  if (item.value.price < 0 || item.value.qty <= 0) {
    errMsg.value = "Price can't be negative and quantity must be more than 0"
    return
  }
  errMsg.value = ''
  isSaving.value = true
  const billId = bill.value.id
  const itemId = item.value.id
  try {
    const updatedBillResponse = await axios.put(`/api/v1/bills/${billId}/dynamic/item/${itemId}`, {
      name: item.value.name,
      price: item.value.price,
      quantity: item.value.qty
    })
    if (updatedBillResponse.status === 200) {
      bill.value = updatedBillResponse.data as Bill
      const updatedData = bill.value.bill_item.find(billItem => billItem.id === itemId)
      if(updatedData){
        item.value = {
          ...updatedData,
          bill_member_item: bill.value.bill_member_item.filter(
            memberItem => memberItem.bill_item_id === itemId
          )
        }
      }
    } else if (updatedBillResponse.status === 202) {
      // nothing changed
      discardEdits()
    } else {
      throw new Error('Failed to update item')
    }
    emit('back')
  } catch (error) {
    console.error('Error update item:', error)
    errMsg.value = 'Failed to update item, please try again'
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <SliderModal v-if="show">
    <template v-slot:header>
      <ModalHeader title="Edit Item" @back="handleBack">
        <button
          type="button"
          aria-label="Delete item"
          class="shrink-0"
          :disabled="isSaving"
          @click="handleDeleteItem"
        >
          <svg
            class="w-[30px] h-[30px]"
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5 7H19M10 10V18M14 10V18M10 3H14C14.55 3 15 3.45 15 4V7H9V4C9 3.45 9.45 3 10 3ZM6 7H18V20C18 20.55 17.55 21 17 21H7C6.45 21 6 20.55 6 20V7Z"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </ModalHeader>
    </template>
    <template v-slot:body>
      <div class="flex flex-col gap-y-5">
        <BaseInput
          v-model:model-value="item.name"
          label="Name"
          type="text"
        />
        <div class="flex gap-x-4">
          <div class="flex-[2]">
            <BaseInput
              v-model:model-value="item.price"
              label="Price"
              type="price"
            />
          </div>
          <div class="flex-1">
            <BaseInput
              v-model:model-value="item.qty"
              label="Quantity"
              type="number"
            />
          </div>
        </div>
        <div
          v-if="item.tax || item.service || item.discount"
          class="grid grid-cols-2 gap-x-4 gap-y-5 px-[5px] text-start text-lg text-[#5F5F5F]"
        >
          <div v-if="item.tax">
            <p class="text-sm">Tax</p>
            <p>{{ formatPrice(item.tax) }}</p>
          </div>
          <div v-if="item.service">
            <p class="text-sm">Service</p>
            <p>{{ formatPrice(item.service) }}</p>
          </div>
          <div v-if="item.discount">
            <p class="text-sm">Discount</p>
            <p>{{ formatPrice(-Math.abs(item.discount)) }}</p>
          </div>
        </div>
        <p v-if="errMsg" role="alert" class="text-red-500">{{ errMsg }}</p>
      </div>
    </template>
    <template v-slot:fotoer>
      <div class="flex flex-col items-center gap-y-3 mt-10">
        <p class="w-full text-start text-[#5F5F5F]">
          Tip:<br />
          We will automatically count tax and service upon price or quantity changes
        </p>
        <BaseButton
          type="button"
          className="max-w-[150px] h-[60px] rounded-2xl bg-primary-color text-lg text-black hover:text-black"
          :is-disabled="isSaving"
          @handle-click="editItemBill"
        >
          <BaseSpinner v-if="isSaving" size="6" color="white" />
          <template v-else>Done</template>
        </BaseButton>
      </div>
    </template>
  </SliderModal>
</template>
