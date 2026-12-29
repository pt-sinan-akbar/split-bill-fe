<script setup lang="ts">
import { inject, type Ref } from 'vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import BaseParagraph from '@/components/elements/Typography/BaseParagraph.vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import PrevButton from '@/components/elements/Button/Variants/PrevButton.vue'
import BaseInput from '@/components/elements/BaseInput.vue'
import type { Bill, BillItem } from '@/types/Bill'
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

const handleDeleteItem = async (): Promise<void> => {
  const billId = bill.value.id
  const itemId = item.value.id
  try {
    const updatedBillResponse = await axios.delete(`/api/v1/bills/${billId}/dynamic/item/${itemId}`)
    if (updatedBillResponse.status !== 200) {
      throw new Error('Failed to update item')
    }
    bill.value = updatedBillResponse.data as Bill
    emit('deleted')
  } catch (error) {
    console.error('Error update item:', error)
    // TODO: tambahin loading sama error indicator
  }
}

const editItemBill = async (): Promise<void> => {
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
    } else if (updatedBillResponse.status !== 202) {
      throw new Error('Failed to update item')
    }
    emit('back')
  } catch (error) {
    console.error('Error update item:', error)
    // TODO: tambahin loading sama error indicator
  }
}
</script>

<template>
  <SliderModal v-if="show">
    <template v-slot:header>
      <div class="flex">
        <BaseTitle tag="h5" msg="Edit Item" class="w-full text-start" />
        <div class="p-4 bg-red-500" @click="handleDeleteItem" />
      </div>
    </template>
    <template v-slot:body>
      <div class="flex flex-col gap-y-5">
        <BaseInput
          v-model:model-value="item.name"
          placeholder="Item Name"
          label="Item Name"
          type="text"
        />
        <div class="flex justify-between gap-x-5">
          <BaseInput
            v-model:model-value="item.price"
            placeholder="Price"
            label="Price"
            type="number"
          />
          <BaseInput
            v-model:model-value="item.qty"
            placeholder="Quantity"
            label="Quantity"
            type="number"
          />
        </div>
        <div class="flex justify-between gap-x-5 *:*:text-gray-500">
          <div class="flex flex-col gap-y-2 w-full" v-if="item.tax > 0">
            <BaseParagraph msg="Tax" />
            <BaseParagraph :msg="item.tax.toString()" />
          </div>
          <div class="flex flex-col gap-y-2 w-full" v-if="item.service > 0">
            <BaseParagraph msg="Service" />
            <BaseParagraph :msg="item.service.toString()" />
          </div>
        </div>
      </div>
    </template>
    <template v-slot:fotoer>
      <div class="flex justify-between gap-x-3 mt-5 sticky top-0">
        <PrevButton @handleClick="emit('back')" />
        <BaseButton msg="Done" type="button" @handle-click="editItemBill" />
      </div>
    </template>
  </SliderModal>
</template>
