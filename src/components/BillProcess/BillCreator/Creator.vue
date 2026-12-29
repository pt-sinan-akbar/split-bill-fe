<script setup lang="ts">
import { computed, inject, type Ref, ref, watch } from 'vue'
import AddItemModal from '@/components/BillProcess/BillCreator/AddItemModal.vue'
import AssignPeopleModal from '@/components/BillProcess/BillCreator/AssignPeopleModal.vue'
import EditItemModal from '@/components/BillProcess/BillCreator/EditItemModal.vue'
import ReviewItemsModal from '@/components/BillProcess/BillCreator/ReviewItemsModal.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import BaseParagraph from '@/components/elements/Typography/BaseParagraph.vue'
import BaseTable from '@/components/elements/BaseTable.vue'
import PrevButton from '@/components/elements/Button/Variants/PrevButton.vue'
import type { Bill, BillItem } from '@/types/Bill'
import router from '@/router'
import axios from 'axios'

const bill = inject('bill') as Ref<Bill>

// id 0 means no item is selected
const emptyItem = (): BillItem => ({
  id: 0,
  bill_id: '',
  name: '',
  discount: 0,
  price: 0,
  qty: 0,
  tax: 0,
  service: 0,
  subtotal: 0,
  created_at: '',
  updated_at: '',
  bill_member: null,
  bill_member_item: [] // internal use, for managing member items, not returned from API
})
// TODO: bill_member_item untested properly, expect edge cases
const currentSelectedItem = ref<BillItem>(emptyItem())

const body = computed<Array<Array<string>>>(() => {
  return bill.value.bill_item.map(item => [
    (item.id ?? 0).toString(),
    item.name,
    item.subtotal.toString()
  ])
})

const changedTax = ref<number>(bill.value.bill_data.tax)
const changedService = ref<number>(bill.value.bill_data.service)
watch(bill, () => {
  changedTax.value = bill.value.bill_data.tax
  changedService.value = bill.value.bill_data.service
})

const isReviewing = ref<boolean>(false)
const showAssignModal = ref<boolean>(false)
const showEditItemModal = ref<boolean>(false)
const showAddItemModal = ref<boolean>(false)

const toogleReviewing = () => (isReviewing.value = !isReviewing.value)
const toogleShowModal = () => (showAssignModal.value = !showAssignModal.value)
const toogleShowEditItemModal = () =>
  (showEditItemModal.value = !showEditItemModal.value)

const toggleShowAddItemModal = () =>
  (showAddItemModal.value = !showAddItemModal.value)

const toogleBetweenAssignAndEdit = (): void => {
  toogleShowModal()
  toogleShowEditItemModal()
}

const handleClickBillItem = (data: Array<string>): void => {
  const id = parseInt(data[0])
  // deep copy to prevent edit auto-change props value, may be removed if we can figure out how to revert if request fail
  currentSelectedItem.value = { ...bill.value.bill_item.find(item => item.id === id) } as BillItem
  currentSelectedItem.value.bill_member_item = bill.value.bill_member_item.filter(
    memberItem => memberItem.bill_item_id === id
  )
  toogleShowModal()
}

const handleAssignDone = (): void => {
  currentSelectedItem.value = emptyItem()
  toogleShowModal()
}

const handleItemDeleted = (): void => {
  currentSelectedItem.value = emptyItem()
  toogleShowEditItemModal()
}

const handleUpdateData = async (): Promise<void> => {
  if (changedTax.value !== bill.value.bill_data.tax || changedService.value !== bill.value.bill_data.service) {
    try {
      const updateDataResponse = await axios.put(`/api/v1/bills/${bill.value.id}/dynamic/data`, {
        tax: changedTax.value,
        service: changedService.value
      })
      if (updateDataResponse.status === 200) {
        bill.value = updateDataResponse.data as Bill
      } else if (updateDataResponse.status !== 202) {
        throw new Error('Failed to update bill data')
      }
    } catch (error) {
      console.error('Error updating bill data:', error)
      // TODO: tambahin loading sama error indicator
    }
  }
}
</script>

<template>
  <div class="flex flex-col justify-between">
    <div class="flex flex-col gap-y-10">
      <section class="flex flex-col gap-y-3">
        <BaseTitle className="text-center" tag="h5" msg="List of Items" />
        <BaseParagraph
          className="text-center"
          msg="Select an item and assign to someone, you may edit if something wrong"
        />
      </section>
      <section class="flex flex-col gap-y-5">
        <BaseTitle className="text-center" tag="h6" :msg="bill.name" />
        <div class="flex flex-col gap-y-3">
          <BaseTable
            :withNumber="false"
            :body="body"
            @handle-click="handleClickBillItem"
            :hide-row-id="true"
          />
          <BaseButton
            msg="Add Item"
            type="button"
            @handle-click="toggleShowAddItemModal"
            :outline="true"
          />
        </div>
        <!--   TODO: Tax and Service auto-change ref value or use separate handler on change    -->
        <!--   TODO TLDR: value disini belum ngubah value di bill            -->
        <div class="flex justify-between items-center mt-5">
          <BaseParagraph msg="Tax" />
          <input type="number"
                 class="bg-transparent outline-none border-0 focus:outline-none focus:ring-0 text-right px-0"
                 v-model="changedTax"
                 @blur="handleUpdateData"
          />
        </div>
        <div class="flex justify-between items-center">
          <BaseParagraph msg="Service" />
          <input type="number"
                 class="bg-transparent outline-none border-0 focus:outline-none focus:ring-0 text-right px-0"
                 v-model="changedService"
                 @blur="handleUpdateData"
          />
        </div>
        <div class="flex justify-between mt-5">
          <BaseParagraph className="font-semibold" msg="Total" />
          <BaseParagraph :msg="bill.bill_data.total.toString()" />
        </div>
      </section>
    </div>
    <ReviewItemsModal v-if="isReviewing" @close="toogleReviewing" />
    <EditItemModal
      v-model:item="currentSelectedItem"
      :show="showEditItemModal"
      @back="toogleBetweenAssignAndEdit"
      @deleted="handleItemDeleted"
    />
    <AssignPeopleModal
      v-model:item="currentSelectedItem"
      :show="showAssignModal"
      @edit="toogleBetweenAssignAndEdit"
      @done="handleAssignDone"
    />
    <AddItemModal :show="showAddItemModal" @close="toggleShowAddItemModal" />
  </div>
  <div class="w-full flex gap-x-3 mt-auto">
    <PrevButton @handleClick="router.back()" />
    <BaseButton
      msg="Review Items"
      type="button"
      @handleClick="toogleReviewing"
    />
  </div>
</template>
