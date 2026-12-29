<script setup lang="ts">
import { inject, type Ref, ref } from 'vue'
import BaseInput from '@/components/elements/BaseInput.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import BaseParagraph from '@/components/elements/Typography/BaseParagraph.vue'
import type { Bill, BillOwner } from '@/types/Bill'
import { InternalProgress } from '@/types/BillCreatorInternalProgress'
import { useNavbarBack } from '@/utils/navbarBack'
import axios from 'axios'

const bill = inject('bill') as Ref<Bill>
const billOwner = ref<BillOwner>({
  name: '',
  contact: '',
  bank_account: '',
})
if (bill.value.bill_owner !== null) {
  billOwner.value = { ...bill.value.bill_owner }
}
const internalProgress = inject('internalProgress') as Ref<InternalProgress>
const errMsg = ref<string | null>(null)

const validateInput = (): boolean => {
  if (billOwner.value.name === ''){
    errMsg.value = 'Name is required'
    return false
  }
  errMsg.value = null
  return true
}

const isNoChanges = (): boolean => {
  if (!bill.value.bill_owner) {
    return false
  }
  return (
    bill.value.bill_owner &&
    bill.value.bill_owner.name === billOwner.value.name &&
    bill.value.bill_owner.contact === billOwner.value.contact &&
    bill.value.bill_owner.bank_account === billOwner.value.bank_account
  )
}

const handleSubmit = async (): Promise<void> => {
  if (validateInput()) {
    if (!isNoChanges()){
      bill.value.bill_owner = await upsertContact()
    }
    await finalizeBill()
    internalProgress.value = InternalProgress.SHARE
  }
}

const finalizeBill = async (): Promise<void> => {
  try {
    const response = await axios.post(`/api/v1/bills/${bill.value.id}/finalize`)
    if (response.status !== 200) {
      throw new Error('Failed to finalize bill')
    }
    bill.value = response.data as Bill
  } catch (error) {
    console.error('Error finalizing bill:', error)
    errMsg.value = 'Failed to finalize bill, please try again later'
    throw new Error('Failed to finalize bill')
  }
}

const handleBack = async (): Promise<void> => {
  // without a name there's no contact to save yet, just go back
  if (billOwner.value.name !== '' && !isNoChanges()) {
    bill.value.bill_owner = await upsertContact()
  }
  internalProgress.value = InternalProgress.CREATOR
}
useNavbarBack(handleBack)

const upsertContact = async (): Promise<BillOwner> => {
  const data : BillOwner = {
    name: billOwner.value.name,
    contact: billOwner.value.contact,
    bank_account: billOwner.value.bank_account,
  }
  if (bill.value.bill_owner){
    data.id = bill.value.bill_owner.id
  }
  try {
    const response = await axios.post(
      `/api/v1/bills/${bill.value.id}/dynamic/owner`, data
    )
    return response.data as BillOwner
  } catch (error) {
    console.error('Error saving contact:', error)
    errMsg.value = 'Failed to save contact, please try again later'
    throw new Error('Failed to save contact')
  }
}
</script>

<template>
  <form class="w-full flex flex-col gap-y-5">
    <div class="flex flex-col gap-y-10">
      <section class="flex flex-col gap-y-3">
        <BaseTitle className="text-center" tag="h5" msg="Insert your detail" />
        <BaseParagraph
          className="text-center text-sm font-medium text-[#5F5F5F]"
          msg="Just one more step, this to let your friends knows where to pay"
        />
      </section>
      <div class="flex flex-col gap-y-10">
        <BaseInput
          v-model:model-value="billOwner.name"
          label="Name"
          type="text"
        />
        <BaseInput
          v-model:model-value="billOwner.contact"
          label="Contact"
          type="text"
        />
        <BaseInput
          v-model:model-value="billOwner.bank_account"
          label="Pay to (i.e. BCA - 0083322761)"
          type="text"
        />
      </div>
      <BaseParagraph
        v-if="errMsg"
        class="text-red-500"
        :msg="errMsg"
      />
    </div>
  </form>
  <div class="w-full flex flex-col items-center gap-y-3 mt-auto">
    <BaseButton
      msg="Continue"
      type="submit"
      className="max-w-[240px] h-[60px] rounded-2xl bg-primary-color text-lg text-black hover:text-black"
      @handleClick="handleSubmit"
    />
  </div>
</template>
