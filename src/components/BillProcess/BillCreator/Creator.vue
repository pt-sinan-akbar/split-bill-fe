<script setup lang="ts">
import { computed, inject, type Ref, ref, shallowRef, watch } from 'vue'
import AddItemModal from '@/components/BillProcess/BillCreator/AddItemModal.vue'
import AssignPeopleModal from '@/components/BillProcess/BillCreator/AssignPeopleModal.vue'
import ChargeBaseModal from '@/components/BillProcess/BillCreator/ChargeBaseModal.vue'
import EditableBillName from '@/components/BillProcess/BillCreator/EditableBillName.vue'
import EditablePriceRow from '@/components/BillProcess/BillCreator/EditablePriceRow.vue'
import EditItemModal from '@/components/BillProcess/BillCreator/EditItemModal.vue'
import ReviewItemsModal from '@/components/BillProcess/BillCreator/ReviewItemsModal.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import BaseParagraph from '@/components/elements/Typography/BaseParagraph.vue'
import BaseModal from '@/components/elements/Modal/BaseModal.vue'
import BaseSpinner from '@/components/elements/BaseSpinner.vue'
import type { Bill, BillItem } from '@/types/Bill'
import router from '@/router'
import { formatPercentage, formatPrice } from '@/utils/currency'
import { sortByIds, useLongPressSort } from '@/utils/longPressSort'
import { useNavbarBack } from '@/utils/navbarBack'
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

const isScanned = computed<boolean>(() => bill.value.raw_image !== null)

type Charge = 'tax' | 'service' | 'rounding'
const getCharges = (): Record<Charge, number> => ({
  tax: bill.value.bill_data.tax,
  service: bill.value.bill_data.service,
  rounding: bill.value.bill_data.rounding ?? 0,
})
// what's shown on the page, ahead of the bill while a change is being saved
const charges = ref<Record<Charge, number>>(getCharges())
const billName = ref<string>(bill.value.name)
// how the receipt counts tax and service, this never changes an amount
type ChargeOrder = { service_first: boolean; compound_charge: boolean }
const getChargeOrder = (): ChargeOrder => ({
  service_first: bill.value.bill_data.service_first ?? false,
  compound_charge: bill.value.bill_data.compound_charge ?? false,
})
const chargeOrder = ref<ChargeOrder>(getChargeOrder())
// null when it's the same as the bill's
const itemOrder = shallowRef<number[] | null>(null)
const items = computed<BillItem[]>(() => sortByIds(bill.value.bill_item, itemOrder.value))
const resetToBill = (): void => {
  charges.value = getCharges()
  chargeOrder.value = getChargeOrder()
  billName.value = bill.value.name
  itemOrder.value = null
}
watch(bill, resetToBill)

// only one save of the main page runs at a time, its inputs are read-only meanwhile
type SaveField = 'name' | 'items' | 'charges'
const saving = ref<SaveField | null>(null)
const saveError = ref<{ field: SaveField; message: string } | null>(null)
let currentSave: Promise<boolean> = Promise.resolve(true)

const runSave = async (field: SaveField, request: () => Promise<void>): Promise<boolean> => {
  saving.value = field
  saveError.value = null
  try {
    await request()
    return true
  } catch (error) {
    console.error('Error saving bill:', error)
    saveError.value = { field, message: 'Failed to save, please try again' }
    return false
  } finally {
    // back to what the server has, which is the old value if the save failed
    resetToBill()
    saving.value = null
  }
}

// starting a drag can save the input that was being edited, so a drop may have to wait for that.
// If that fails the drop is not saved either, so its error stays visible
const runSaveAfterCurrent = (field: SaveField, request: () => Promise<void>): void => {
  currentSave = saving.value
    ? currentSave.then(isSaved => isSaved && runSave(field, request))
    : runSave(field, request)
}

// false if the change that was just made could not be saved
const waitForSave = async (): Promise<boolean> => saving.value === null || (await currentSave)

const isLeaving = ref<boolean>(false)
useNavbarBack(() => (isLeaving.value = true))
const handleLeave = async (): Promise<void> => {
  if (await waitForSave()) {
    await router.push({ name: 'get-started' })
  } else {
    isLeaving.value = false
  }
}

const isReviewing = ref<boolean>(false)
const showAssignModal = ref<boolean>(false)
const showEditItemModal = ref<boolean>(false)
const showAddItemModal = ref<boolean>(false)
const showChargeBaseModal = ref<boolean>(false)

const handleContinue = async (): Promise<void> => {
  if (await waitForSave()) {
    isReviewing.value = true
  }
}
const toogleShowModal = () => (showAssignModal.value = !showAssignModal.value)
const toogleShowEditItemModal = () =>
  (showEditItemModal.value = !showEditItemModal.value)

const toggleShowAddItemModal = () =>
  (showAddItemModal.value = !showAddItemModal.value)

const toogleBetweenAssignAndEdit = (): void => {
  toogleShowModal()
  toogleShowEditItemModal()
}

const handleClickBillItem = (billItem: BillItem): void => {
  // deep copy to prevent edit auto-change props value, may be removed if we can figure out how to revert if request fail
  currentSelectedItem.value = { ...billItem }
  currentSelectedItem.value.bill_member_item = bill.value.bill_member_item.filter(
    memberItem => memberItem.bill_item_id === billItem.id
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

const handleSaveName = (name: string): void => {
  if (saving.value) return
  billName.value = name
  currentSave = runSave('name', async () => {
    // this endpoint overwrites the owner and image too, so send the current ones along
    const response = await axios.put(`/api/v1/bills/${bill.value.id}`, {
      name,
      bill_owner_id: bill.value.bill_owner?.id ?? bill.value.bill_owner_id,
      raw_image: bill.value.raw_image,
    })
    if (response.status !== 200) {
      throw new Error('Failed to update bill name')
    }
    bill.value.name = name
  })
}

const handleReorderItems = (ids: number[]): void => {
  itemOrder.value = ids
  runSaveAfterCurrent('items', async () => {
    itemOrder.value = ids
    const response = await axios.put(`/api/v1/bills/${bill.value.id}/dynamic/order`, { item_ids: ids })
    if (response.status !== 200) {
      throw new Error('Failed to reorder items')
    }
    bill.value = response.data as Bill
  })
}
const itemList = ref<HTMLElement | null>(null)
useLongPressSort(itemList, ids => handleReorderItems(ids.map(Number)), () => saving.value === null)

const orderedCharges = computed<Array<{ field: 'tax' | 'service'; label: string; note: string }>>(() => {
  const tax = { field: 'tax' as const, label: 'Tax' }
  const service = { field: 'service' as const, label: 'Service' }
  const ordered = chargeOrder.value.service_first ? [service, tax] : [tax, service]
  return ordered.map((row, index) => {
    const first = ordered[0].field
    const isCompound = index === 1 && chargeOrder.value.compound_charge
    const amount = charges.value[row.field]
    const base = bill.value.bill_data.sub_total + (isCompound ? charges.value[first] : 0)
    const note = amount && base
      ? `${formatPercentage(amount, base)} of subtotal${isCompound ? ` + ${first}` : ''}`
      : ''
    return { ...row, note }
  })
})

const saveChargeData = async (data: Record<Charge, number> & Partial<ChargeOrder>): Promise<void> => {
  const response = await axios.put(`/api/v1/bills/${bill.value.id}/dynamic/data`, data)
  if (response.status === 200) {
    bill.value = response.data as Bill
  } else if (response.status !== 202) {
    throw new Error('Failed to update bill data')
  }
}

const handleSaveChargeOrder = (order: ChargeOrder): void => {
  chargeOrder.value = order
  runSaveAfterCurrent('charges', async () => {
    chargeOrder.value = order
    await saveChargeData({ ...getCharges(), ...order })
  })
}
const chargeList = ref<HTMLElement | null>(null)
useLongPressSort(
  chargeList,
  ([first]) => handleSaveChargeOrder({ service_first: first === 'service', compound_charge: false }),
  () => saving.value === null,
)

const handleSaveChargeBase = (compound: boolean): void => {
  showChargeBaseModal.value = false
  if (compound !== chargeOrder.value.compound_charge) {
    handleSaveChargeOrder({ ...chargeOrder.value, compound_charge: compound })
  }
}

const handleSaveCharge = (field: Charge, value: number): void => {
  if (saving.value) return
  if (value < 0 && field !== 'rounding') {
    saveError.value = { field: 'charges', message: `${field === 'tax' ? 'Tax' : 'Service'} can't be negative` }
    return
  }
  charges.value[field] = value
  currentSave = runSave('charges', () => saveChargeData(charges.value))
}
</script>

<template>
  <div class="w-full flex flex-col justify-between">
    <div class="flex flex-col gap-y-10">
      <section class="flex flex-col gap-y-3">
        <BaseTitle className="text-center" tag="h5" :msg="isScanned ? 'Assign items' : 'Create bill'" />
        <BaseParagraph
          className="text-center text-sm font-medium text-[#5F5F5F]"
          :msg="
            isScanned
              ? 'Select an item and assign to someone, you may edit if something wrong'
              : 'Welcome to bill creator, add item, bill participant, and adjust all value'
          "
        />
        <EditableBillName
          :name="billName"
          :saving="saving === 'name'"
          :disabled="saving !== null"
          @save="handleSaveName"
        />
        <p v-if="saveError?.field === 'name'" role="alert" class="text-sm text-center text-red-500">
          {{ saveError.message }}
        </p>
      </section>
      <section class="flex flex-col gap-y-6">
        <div class="flex flex-col">
          <div ref="itemList" class="flex flex-col">
            <button
              v-for="item in items"
              :key="item.id"
              :data-id="item.id"
              type="button"
              class="flex justify-between items-center gap-x-5 w-full py-3 text-black border-b border-black select-none [-webkit-touch-callout:none]"
              @click="handleClickBillItem(item)"
            >
              <span class="min-w-0 text-lg text-start break-words">{{ item.name }}</span>
              <span class="shrink-0 text-base">{{ formatPrice(item.subtotal) }}</span>
            </button>
          </div>
          <button
            type="button"
            class="flex items-center gap-x-4 w-full py-3 text-lg text-[#5F5F5F]"
            @click="toggleShowAddItemModal"
          >
            <svg
              class="w-[25px] h-[25px] shrink-0"
              aria-hidden="true"
              viewBox="0 0 25 25"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12.5 21C7.8 21 4 17.2 4 12.5C4 7.8 7.8 4 12.5 4C17.2 4 21 7.8 21 12.5C21 17.2 17.2 21 12.5 21ZM12.5 5C8.35 5 5 8.35 5 12.5C5 16.65 8.35 20 12.5 20C16.65 20 20 16.65 20 12.5C20 8.35 16.65 5 12.5 5Z"
                fill="black"
              />
              <path d="M8 12H17V13H8V12Z" fill="black" />
              <path d="M12 8H13V17H12V8Z" fill="black" />
            </svg>
            Add new item
          </button>
          <p v-if="saveError?.field === 'items'" role="alert" class="text-sm text-red-500">
            {{ saveError.message }}
          </p>
        </div>
        <div class="flex flex-col gap-y-3">
          <div ref="chargeList" class="flex flex-col gap-y-3">
            <EditablePriceRow
              v-for="(row, index) in orderedCharges"
              :key="row.field"
              :data-id="row.field"
              :label="row.label"
              :value="charges[row.field]"
              :show-pencil="isScanned"
              :readonly="saving !== null"
              sortable
              :note="row.note"
              :is-note-editable="index === 1"
              @save="value => handleSaveCharge(row.field, value)"
              @edit-note="showChargeBaseModal = true"
            />
          </div>
          <EditablePriceRow
            label="Rounding"
            :value="charges.rounding"
            :show-pencil="isScanned"
            :readonly="saving !== null"
            allow-negative
            @save="value => handleSaveCharge('rounding', value)"
          />
          <div v-if="bill.bill_data.discount" class="flex justify-between items-center gap-x-5 text-black">
            <span class="text-lg">Discount</span>
            <span class="text-base">{{ formatPrice(-Math.abs(bill.bill_data.discount)) }}</span>
          </div>
        </div>
        <div class="flex justify-between items-center gap-x-5 text-lg text-black">
          <span>Total</span>
          <span :class="{ 'text-[#5F5F5F]': bill.bill_data.total === 0 }">
            {{ formatPrice(bill.bill_data.total) }}
          </span>
        </div>
        <!-- fixed height, so nothing moves under the finger when a save starts -->
        <div class="flex justify-end items-center h-5 text-sm" aria-live="polite">
          <BaseSpinner v-if="saving === 'items' || saving === 'charges'" size="4" />
          <p v-else-if="saveError?.field === 'charges'" class="text-red-500">{{ saveError.message }}</p>
        </div>
      </section>
    </div>
    <ReviewItemsModal v-if="isReviewing" @close="isReviewing = false" />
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
    <ChargeBaseModal
      v-if="showChargeBaseModal"
      :charge="orderedCharges[1].field"
      :first-charge="orderedCharges[0].field"
      :amount="charges[orderedCharges[1].field]"
      :first-amount="charges[orderedCharges[0].field]"
      :subtotal="bill.bill_data.sub_total"
      :compound="chargeOrder.compound_charge"
      @close="showChargeBaseModal = false"
      @save="handleSaveChargeBase"
    />
    <AddItemModal :show="showAddItemModal" @close="toggleShowAddItemModal" />
  </div>
  <div class="w-full flex flex-col items-center gap-y-4 mt-auto">
    <p class="w-full text-start text-[#5F5F5F]">
      Tip:<br />
      Long-press to drag and re-order items, tax or service
    </p>
    <BaseButton
      msg="Continue"
      type="button"
      className="max-w-[180px] h-[60px] rounded-2xl bg-primary-color text-lg text-black hover:text-black"
      @handleClick="handleContinue"
    />
  </div>
  <BaseModal v-model:isShowModal="isLeaving">
    <template #header>
      <BaseTitle tag="h5" msg="Leave this bill?" />
    </template>
    <template #body>
      <BaseParagraph msg="Your changes are saved. You can continue anytime from the Get Started page." />
    </template>
    <template #footer>
      <div class="flex gap-x-3">
        <BaseButton msg="Stay" type="button" :outline="true" @handleClick="isLeaving = false" />
        <BaseButton msg="Leave" type="button" @handleClick="handleLeave" />
      </div>
    </template>
  </BaseModal>
</template>
