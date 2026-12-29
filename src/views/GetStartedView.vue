<script setup lang="ts">

import NavbarBack from '@/components/elements/NavbarBack.vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import BaseParagraph from '@/components/elements/Typography/BaseParagraph.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import { ref } from 'vue'
import type { Ref } from 'vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import BaseInput from '@/components/elements/BaseInput.vue'
import router from '@/router'
import type { Bill } from '@/types/Bill'
import axios from 'axios'
import BaseSpinner from '@/components/elements/BaseSpinner.vue'
import { useHead } from '@unhead/vue'

interface DraftBill {
  id: string
  name: string
  total: string
}

const showManualCreationModal: Ref<boolean, boolean> = ref<boolean>(false)
const toggleManualModal = () => (showManualCreationModal.value = !showManualCreationModal.value)

// this should've been saved in local storage
const draftBills = ref<DraftBill[]>([
  {
    id: '1',
    name: 'Rocky Anggrek',
    total: 'Rp30.000',
  },
  {
    id: '2',
    name: 'Cove at Batavia PIK',
    total: 'Rp500.000',
  },
])
const manualBillName = ref<string>('')
const createManualLoading = ref<boolean>(false)
const createManualError = ref<string | null>(null)

// TODO: move this to a separate file for API calls
const createBill = async (name: string): Promise<Bill> => {
  try {
    const response = await axios.post(`/api/v1/bills/`, { name })
    if(response.status !== 201){
      throw new Error("Status Code: " + response.status)
    }
    return response.data as Bill
  } catch (error) {
    console.error('Error fetching bill:', error)
    throw new Error('API Call Failed: ' + (error instanceof Error ? error.message : 'Unknown Error'))
  }
}

const createManualBill = async () => {
  console.log('create manual bill with name: ', manualBillName.value)
  try {
    createManualLoading.value = true
    const responseData : Bill = await createBill(manualBillName.value)
    const billId : string = responseData.id
    await router.push({ name: 'bill-creator-id', params: { id: billId } })
  } catch (err) {
    console.error('Error creating bill:', err)
    createManualError.value = 'Failed to create bill, please try again or wait for a moment'
  } finally {
    createManualLoading.value = false
  }
}

useHead({
  title: 'Start',
  meta: [
    {
      property: 'og:title',
      content: 'Start | Split Bill',
    },
  ],
})

</script>

<template>
  <NavbarBack/>
  <section
    class="flex flex-col justify-between gap-y-12 text-center w-full h-full px-8"
  >
    <div class="flex flex-col">
      <BaseTitle tag="h4" msg="How do you want" />
      <BaseTitle tag="h4" msg="to split your bill?" />
    </div>
    <div class="flex flex-col gap-y-6">
      <div class="flex flex-col justify-center gap-y-2 px-4">
        <div class="flex justify-center">
          <RouterLink :to="{ name: 'scan-bill' }">
            <BaseButton
              msg="Scan receipt"
              className="h-12 w-60 px-6 bg-primary-color rounded-2xl text-black text-lg"
              type="button"
            >
              <template v-slot:icon>
                <svg class="mr-6 shrink-0" aria-hidden="true" width="31" height="29" viewBox="0 0 31 29" fill="currentColor" stroke="currentColor" xmlns="http://www.w3.org/2000/svg">
                  <path d="M0.5 15.1519H30.5M2.64286 0.5C1.45759 0.5 0.5 1.39375 0.5 2.5V8.5C0.5 9.60625 1.45759 10.5 2.64286 10.5C3.82813 10.5 4.78571 9.60625 4.78571 8.5V4.5H9.07143C10.2567 4.5 11.2143 3.60625 11.2143 2.5C11.2143 1.39375 10.2567 0.5 9.07143 0.5H2.64286ZM4.78571 20.5C4.78571 19.3937 3.82813 18.5 2.64286 18.5C1.45759 18.5 0.5 19.3937 0.5 20.5V26.5C0.5 27.6062 1.45759 28.5 2.64286 28.5H9.07143C10.2567 28.5 11.2143 27.6062 11.2143 26.5C11.2143 25.3937 10.2567 24.5 9.07143 24.5H4.78571V20.5ZM21.9286 0.5C20.7433 0.5 19.7857 1.39375 19.7857 2.5C19.7857 3.60625 20.7433 4.5 21.9286 4.5H26.2143V8.5C26.2143 9.60625 27.1719 10.5 28.3571 10.5C29.5424 10.5 30.5 9.60625 30.5 8.5V2.5C30.5 1.39375 29.5424 0.5 28.3571 0.5H21.9286ZM30.5 20.5C30.5 19.3937 29.5424 18.5 28.3571 18.5C27.1719 18.5 26.2143 19.3937 26.2143 20.5V24.5H21.9286C20.7433 24.5 19.7857 25.3937 19.7857 26.5C19.7857 27.6062 20.7433 28.5 21.9286 28.5H28.3571C29.5424 28.5 30.5 27.6062 30.5 26.5V20.5Z"/>
                </svg>
              </template>
            </BaseButton>
          </RouterLink>
        </div>
        <BaseParagraph className="text-sm text-gray-700" msg="Our system will process your receipt automatically
                            using cutting-edge machine learning technology,
                            after that you may add people that will join this
                            split bill and you’ll know how much each person owe
                            to you" />
      </div>
      <BaseTitle tag="h5" msg="or" />
      <div class="flex flex-col justify-center gap-y-2 px-4">
        <div class="flex justify-center">
          <BaseButton
            msg="Create bill manually"
            className="h-12 w-60 px-3.5 bg-primary-color rounded-2xl text-black text-lg"
            type="button"
            @handleClick="toggleManualModal"
          >
            <template v-slot:icon>
              <svg class="mr-1.5 shrink-0" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                <path d="M19 12.998H13V18.998H11V12.998H5V10.998H11V4.99805H13V10.998H19V12.998Z"/>
              </svg>
            </template>
          </BaseButton>
        </div>
        <BaseParagraph className="text-sm text-gray-700" msg="Using our bill creator, you can add items on your
                                                      bill, add people that will join your split bill, and
                                                      adjust all price, tax, and service, we will count
                                                      how much each person owe to you" />
      </div>
    </div>
    <div class="flex flex-col gap-y-2 mt-12">
      <BaseTitle tag="h6" msg="Continue unfinished split bill" />
      <div class="flex flex-col divide-y-2" v-if="draftBills.length > 0">
        <RouterLink :to="{ name: 'bill-creator-id', params: { id: draftBill.id } }"
                    class="flex justify-between py-4" v-for="draftBill in draftBills" :key="draftBill.id">
          <div class="flex gap-x-4">
            <BaseParagraph :msg="draftBill.name" />
            <BaseParagraph :msg="draftBill.total" />
          </div>
          <div class="pr-4">
            <svg width="24px" height="24px" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M5 12H19M19 12L13 6M19 12L13 18" stroke="#000000"
                    stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </div>
        </RouterLink>
      </div>
      <BaseParagraph v-else msg="Nothing here yet" />
    </div>
  </section>
  <SliderModal :close-from-background="toggleManualModal" v-if="showManualCreationModal">
    <template v-slot:header>
      <BaseTitle tag="h5" msg="What will this bill called?" />
    </template>
    <template v-slot:body>
      <div v-if="createManualLoading" class="absolute top-0 left-0 bg-gray-500/50 w-full h-full z-10 flex flex-col place-content-center">
        <BaseSpinner class="place-self-center"/>
      </div>
      <div class="relative flex gap-y-5 pb-5 items-center flex-col">
        <div class="flex-col w-full">
          <BaseInput
            v-model:model-value="manualBillName"
            placeholder=""
            label="Name"
            type="text"
          />
          <BaseParagraph :msg="`Error: ${createManualError}`" v-if="createManualError" className="text-red-700"/>
        </div>
        <div class="flex flex-col text-sm">
          <BaseParagraph className="text-gray-700" msg="Tip:"/>
          <BaseParagraph className="text-gray-700" msg="Perhaps restaurant name alongside with memorable
                              memories that you made along the way?"/>
        </div>
      </div>
    </template>
    <template v-slot:fotoer>
      <BaseButton
        msg="Continue"
        type="button"
        :is-disabled="createManualLoading"
        @handleClick="createManualBill"
      />
    </template>
  </SliderModal>
</template>

<style scoped>

</style>
