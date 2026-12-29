<script setup lang="ts">
import { inject, type Ref, ref } from 'vue'
import ModalHeader from '@/components/BillProcess/BillCreator/ModalHeader.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseSpinner from '@/components/elements/BaseSpinner.vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import BaseInput from '@/components/elements/BaseInput.vue'
import type { Bill } from '@/types/Bill'
import axios from 'axios'

// stays mounted while hidden, so an unfinished item is still there when the modal is reopened
defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const bill = inject('bill') as Ref<Bill>

const newItem = ref({
  name: '',
  price: 0,
  qty: 0
})

const isSaving = ref<boolean>(false)
const errMsg = ref<string>('')

const handleBack = (): void => {
  // a save that finishes after closing would toggle the modal open again
  if (isSaving.value) return
  errMsg.value = ''
  emit('close')
}

const handleAddItem = async (): Promise<void> => {
  if (isSaving.value) return
  if (newItem.value.name.trim() === '') {
    errMsg.value = 'Name is required'
    return
  }
  if (newItem.value.price <= 0 || newItem.value.qty <= 0) {
    errMsg.value = 'Price and quantity must be more than 0'
    return
  }
  errMsg.value = ''
  isSaving.value = true
  try {
    const updatedBillResponse = await axios.post(`/api/v1/bills/${bill.value.id}/dynamic/item`, {
      name: newItem.value.name,
      price: newItem.value.price,
      quantity: newItem.value.qty
    })
    if (updatedBillResponse.status !== 201) {
      throw new Error('Failed to add item')
    }
    bill.value = updatedBillResponse.data as Bill
    emit('close')
    // clear new item data
    newItem.value = {
      name: '',
      price: 0,
      qty: 0
    }
  } catch (error) {
    console.error('Error adding item:', error)
    errMsg.value = 'Failed to add item, please try again'
  } finally {
    isSaving.value = false
  }
}
</script>

<template>
  <SliderModal v-if="show">
    <template v-slot:header>
      <ModalHeader title="Add Item" @back="handleBack" />
    </template>
    <template v-slot:body>
      <div class="flex flex-col gap-y-5">
        <BaseInput
          v-model:model-value="newItem.name"
          label="Name"
          type="text"
        />
        <div class="flex gap-x-4">
          <div class="flex-[2]">
            <BaseInput
              v-model:model-value="newItem.price"
              label="Price"
              type="price"
            />
          </div>
          <div class="flex-1">
            <BaseInput
              v-model:model-value="newItem.qty"
              label="Quantity"
              type="number"
            />
          </div>
        </div>
        <p v-if="errMsg" role="alert" class="text-red-500">{{ errMsg }}</p>
      </div>
    </template>
    <template v-slot:fotoer>
      <div class="flex flex-col items-center gap-y-3 mt-10">
        <p class="w-full text-start text-[#5F5F5F]">
          Tip:<br />
          Give name to each item wisely so that you won’t be confused afterwards
        </p>
        <BaseButton
          type="button"
          className="max-w-[150px] h-[60px] rounded-2xl bg-primary-color text-lg text-black hover:text-black"
          :is-disabled="isSaving"
          @handle-click="handleAddItem"
        >
          <BaseSpinner v-if="isSaving" size="6" color="white" />
          <template v-else>Done</template>
        </BaseButton>
      </div>
    </template>
  </SliderModal>
</template>
