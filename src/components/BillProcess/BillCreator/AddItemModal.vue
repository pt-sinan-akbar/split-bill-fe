<script setup lang="ts">
import { inject, type Ref, ref } from 'vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import PrevButton from '@/components/elements/Button/Variants/PrevButton.vue'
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

const handleAddItem = async (): Promise<void> => {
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
    // TODO: tambahin loading sama error indicator
  }
}
</script>

<template>
  <SliderModal v-if="show">
    <template v-slot:header>
      <div class="flex">
        <BaseTitle tag="h5" msg="Add Item" class="w-full text-start" />
      </div>
    </template>
    <template v-slot:body>
      <div class="flex flex-col gap-y-5">
        <BaseInput
          v-model:model-value="newItem.name"
          placeholder="Item Name"
          label="Item Name"
          type="text"
        />
        <div class="flex justify-between gap-x-5">
          <BaseInput
            v-model:model-value="newItem.price"
            placeholder="Price"
            label="Price"
            type="number"
          />
          <BaseInput
            v-model:model-value="newItem.qty"
            placeholder="Quantity"
            label="Quantity"
            type="number"
          />
        </div>
      </div>
    </template>
    <template v-slot:fotoer>
      <div class="flex justify-between gap-x-3 mt-5 sticky top-0">
        <PrevButton @handleClick="emit('close')" />
        <BaseButton msg="Done" type="button" @handle-click="handleAddItem" />
      </div>
    </template>
  </SliderModal>
</template>
