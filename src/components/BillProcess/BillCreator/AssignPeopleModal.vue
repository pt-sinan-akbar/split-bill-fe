<script setup lang="ts">
import { computed, inject, nextTick, type Ref, ref, shallowRef, watch } from 'vue'
import MemberRow from '@/components/BillProcess/BillCreator/MemberRow.vue'
import PencilIcon from '@/components/BillProcess/BillCreator/PencilIcon.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseSpinner from '@/components/elements/BaseSpinner.vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import type { Bill, BillItem, BillMemberItem, BillMember } from '@/types/Bill'
import { formatPrice } from '@/utils/currency'
import { sortByIds, useLongPressSort } from '@/utils/longPressSort'
import axios from 'axios'

// stays mounted while hidden, so split mode, tip and messages survive a trip to the edit modal
defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  (e: 'edit'): void
  (e: 'done'): void
}>()

// the item being assigned, shared with the edit modal. id 0 means no item is selected
const item = defineModel<BillItem>('item', { required: true })

const bill = inject('bill') as Ref<Bill>
const splitMode = ref<'person' | 'equal'>('person')
const errMsg = ref<string>('')
// set once Done is pressed with an incomplete split, pressing it again saves anyway
const warning = ref<string>('')
const isSaving = ref<boolean>(false)
const openMemberId = ref<number | null>(null)

const modeTips = {
  person: 'Assign to each person by clicking on them, you may adjust quantity of each person',
  equal: 'Choose which person will split these equally by clicking on them',
}
const generalTips = [
  'Swipe left to edit person name or delete',
  'You may delete this item by going to edit page then click delete button',
  'Long-press to drag and re-order people',
]
const tip = ref<string>('')

const isAdding = ref<boolean>(false)
const isCreating = ref<boolean>(false)
const newMemberName = ref<string>('')
const newMemberInput = ref<HTMLInputElement | null>(null)
const listEnd = ref<HTMLElement | null>(null)

// only changes when another item is opened or this one is done, not on a trip to the edit modal
watch(() => item.value.id, id => {
  // item is split equally if there's BillMemberItem with null qty
  splitMode.value = item.value.bill_member_item?.some(memberItem => memberItem.qty === null) ? 'equal' : 'person'
  if (id) {
    tip.value = generalTips[Math.floor(Math.random() * generalTips.length)]
  } else {
    errMsg.value = ''
    isAdding.value = false
    newMemberName.value = ''
    openMemberId.value = null
  }
})

const getActiveMemberItems = (): BillMemberItem[] =>
  (item.value.bill_member_item ?? []).filter(
    memberItem => memberItem.deleted_at === undefined || memberItem.deleted_at === null
  )

// everything the warning is about, so any change needs a new confirmation
const assignment = computed<string>(() =>
  JSON.stringify([
    item.value.id,
    item.value.qty,
    splitMode.value,
    getActiveMemberItems().map(memberItem => [memberItem.bill_member_id, memberItem.qty]),
  ])
)
watch(assignment, () => (warning.value = ''))

// member changes run one after another, and Done waits for them
let pendingChanges = 0
let memberChanges: Promise<void> = Promise.resolve()
const changeMember = (request: () => Promise<void>, failMessage: string): void => {
  if (pendingChanges === 0) {
    errMsg.value = ''
  }
  pendingChanges++
  memberChanges = memberChanges.then(async () => {
    try {
      await request()
    } catch (error) {
      console.error('Error changing member:', error)
      errMsg.value = failMessage
    } finally {
      pendingChanges--
    }
  })
}

// the order that is being saved, null when it's the same as the bill's
const memberOrder = shallowRef<number[] | null>(null)
const members = computed<BillMember[]>(() => sortByIds(bill.value.bill_member, memberOrder.value))

const handleReorderMembers = (ids: number[]): void => {
  memberOrder.value = ids
  changeMember(async () => {
    try {
      const response = await axios.put(`/api/v1/bills/${bill.value.id}/dynamic/order`, {
        // people may have been added or deleted by an earlier change
        member_ids: sortByIds(bill.value.bill_member, ids).map(member => member.id),
      })
      if (response.status !== 200) {
        throw new Error('Failed to reorder members')
      }
      // the open item keeps its own list, so an unsaved assignment is not lost
      bill.value = response.data as Bill
    } finally {
      // a newer order may be waiting for its turn already
      if (memberOrder.value === ids) {
        memberOrder.value = null
      }
    }
  }, 'Failed to save the order, please try again')
}
const memberList = ref<HTMLElement | null>(null)
const liftedMemberId = useLongPressSort(memberList, ids => handleReorderMembers(ids.map(Number)))

const startAdding = async (): Promise<void> => {
  isAdding.value = true
  await nextTick()
  newMemberInput.value?.focus()
}

const addNewMember = (): void => {
  // Enter is followed by a blur, which must not create the member again
  if (!isAdding.value || isCreating.value) return
  const name = newMemberName.value.trim()
  if (name === '') {
    cancelAdding()
    return
  }
  isCreating.value = true
  changeMember(async () => {
    try {
      const response = await axios.post(`/api/v1/billmembers`, {
        name,
        bill_id: bill.value.id
      })
      if (response.status !== 200) {
        throw new Error('Failed to create new member')
      }
      bill.value.bill_member.push(response.data as BillMember)
      cancelAdding()
    } finally {
      isCreating.value = false
    }
    await nextTick()
    listEnd.value?.scrollIntoView?.({ block: 'nearest' })
  }, 'Failed to add person, please try again')
}

const cancelAdding = (): void => {
  isAdding.value = false
  newMemberName.value = ''
}

const toggleOpenMember = (memberId: number | undefined, isOpen: boolean): void => {
  if (isOpen) {
    openMemberId.value = memberId ?? null
  } else if (openMemberId.value === memberId) {
    openMemberId.value = null
  }
}

const changeQuantity = (member: BillMember, operation: 'add' | 'sub'): void => {
  const memberItem: BillMemberItem | undefined = getMemberItemInternal(member.id)
  if (memberItem && memberItem.qty !== null) {
    if (operation === 'add') {
      memberItem.qty++
    } else if (operation === 'sub') {
      if (memberItem.qty === 1) {
        memberItem.deleted_at = new Date().toISOString()
      } else {
        memberItem.qty--
      }
    }
  }
}

const handleSelectUser = (user: BillMember): void => {
  // TODO: user bakal banyak edit disini, kayaknya terlalu banyak network call kalo satu per satu,
  //       harusnya bisa di batch update pake temporary ref
  if (splitMode.value === 'person' && !isMemberHasThisItemInternal(user.id)) {
    const memberItem = getMemberItemInternal(user.id)
    if(memberItem && memberItem.deleted_at !== undefined) {
      // if member item exists but deleted, restore it
      memberItem.deleted_at = null
      memberItem.qty = 1
    } else {
      const newMemberItem: BillMemberItem = {
        bill_id: bill.value.id,
        bill_item_id: item.value.id ?? 0,
        bill_member_id: user.id ?? 0,
        qty: 1,
        deleted_at: null,
      }
      item.value.bill_member_item?.push(newMemberItem)
    }
  } else if (splitMode.value === 'equal') {
    const memberItems: BillMemberItem | undefined = getMemberItemInternal(user.id)
    if (memberItems) {
      if (memberItems.deleted_at === undefined || memberItems.deleted_at === null) {
        memberItems.deleted_at = new Date().toISOString()
      } else {
        memberItems.deleted_at = null
        memberItems.qty = null
      }
    } else {
      const newMemberItem: BillMemberItem = {
        bill_id: bill.value.id,
        bill_item_id: item.value.id ?? 0,
        bill_member_id: user.id ?? 0,
        qty: null,
        deleted_at: null,
      }
      item.value.bill_member_item?.push(newMemberItem)
    }
  }
}

// what's incomplete about the split, empty if nothing
const getSplitProblem = (): string => {
  const activeMemberItems = getActiveMemberItems()
  if (splitMode.value === 'person') {
    const qtySum = activeMemberItems.reduce((sum, memberItem) => sum + (memberItem.qty ?? 0), 0)
    if (qtySum === 0) {
      return 'Nobody is selected for this item.'
    } else if (item.value.qty < qtySum) {
      return 'Assigned quantity is more than the item has.'
    } else if (item.value.qty > qtySum) {
      return "There's unallocated quantity for this item."
    }
  } else if (!activeMemberItems.some(memberItem => memberItem.qty === null)) {
    return 'Nobody is selected for this item.'
  }
  return ''
}

const handleDone = async (): Promise<void> => {
  if (isSaving.value) return
  isSaving.value = true
  try {
    // some phones keep the focus in the input when a button is tapped, so save what was typed first
    if (document.activeElement instanceof HTMLInputElement) {
      document.activeElement.blur()
    }
    addNewMember()
    if (pendingChanges > 0) {
      await memberChanges
      if (errMsg.value) return
    }
    errMsg.value = ''
    const problem = getSplitProblem()
    if (problem && !warning.value) {
      warning.value = `${problem} Press Done again to save anyway`
      return
    }
    // TODO: check if no changes, idk how
    if (item.value.bill_member_item?.length) {
      const response = await axios.post(`/api/v1/bills/${bill.value.id}/dynamic/member-items`, item.value.bill_member_item)
      if (response.status !== 200) {
        throw new Error('Failed to upsert members for this item')
      }
      bill.value = response.data as Bill
    }
    emit('done')
  } catch (error) {
    console.error('Error upserting members for this item:', error)
    errMsg.value = 'Failed to save, please try again'
  } finally {
    isSaving.value = false
  }
}

const getMemberItemInternal = (member_id: number | undefined): BillMemberItem | undefined => {
  if (member_id === undefined) {
    return undefined
  }
  return item.value.bill_member_item?.find(
    memberItem => memberItem.bill_member_id === member_id
  )
}

const isMemberHasThisItemInternal = (member_id: number | undefined): boolean => {
  if (member_id === undefined) {
    return false
  }
  const memberItem = getMemberItemInternal(member_id)
  return !!(memberItem && (memberItem.deleted_at === undefined || memberItem.deleted_at === null));
}

const getItemQtyForThisMemberInternal = (member_id: number | undefined): number | null => {
  if (member_id === undefined) {
    return null
  }
  const memberItem = getMemberItemInternal(member_id)
  if (memberItem && (memberItem.deleted_at === undefined || memberItem.deleted_at === null)) {
    return memberItem.qty
  }
  return null
}

const handleSplitModeChanges = (mode: 'person' | 'equal'): void => {
  if (mode === splitMode.value) {
    return
  }
  splitMode.value = mode
  tip.value = modeTips[mode]
  if (mode === 'equal') {
    // set all item member qty to null
    item.value.bill_member_item?.forEach(memberItem => {
      if (memberItem.deleted_at === undefined || memberItem.deleted_at === null) {
        memberItem.qty = null
      }
    })
  } else {
    // set all item member qty to 1
    item.value.bill_member_item?.forEach(memberItem => {
      if (memberItem.deleted_at === undefined || memberItem.deleted_at === null) {
        memberItem.qty = 1
      }
    })
  }
}

const handleRenameMember = (memberId: number | undefined, name: string): void => {
  changeMember(async () => {
    const findMember = () => bill.value.bill_member.find(member => member.id === memberId)
    const oldName = findMember()?.name
    // shown right away, back to the old name if it can't be saved
    Object.assign(findMember() ?? {}, { name })
    try {
      const response = await axios.put(`/api/v1/billmembers/${memberId}`, { name })
      if (response.status !== 200) {
        throw new Error('Failed to edit member name')
      }
      // keeps the fields that the response leaves out
      Object.assign(findMember() ?? {}, response.data)
    } catch (error) {
      Object.assign(findMember() ?? {}, { name: oldName })
      throw error
    }
  }, 'Failed to rename person, please try again')
}

const handleDeleteMember = (memberId: number | undefined): void => {
  changeMember(async () => {
    // already deleted by an earlier click
    if (!bill.value.bill_member.some(member => member.id === memberId)) return
    const response = await axios.delete(`/api/v1/bills/${bill.value.id}/dynamic/member/${memberId}`)
    if (response.status !== 200) {
      throw new Error('Failed to delete member')
    }
    bill.value.bill_member = bill.value.bill_member.filter(user => user.id !== memberId)
    bill.value.bill_member_item = bill.value.bill_member_item.filter(
      item => item.bill_member_id !== memberId
    )
    // the open item has its own list, a deleted person must not count or be sent on Done
    item.value.bill_member_item = item.value.bill_member_item?.filter(
      memberItem => memberItem.bill_member_id !== memberId
    )
  }, 'Failed to delete person, please try again')
}
</script>

<template>
  <SliderModal v-if="show">
    <template v-slot:header>
      <div class="flex justify-between items-center gap-x-4 text-black" :inert="isSaving">
        <div class="min-w-0 text-start">
          <h2 class="text-2xl break-words">
            {{ item.name }}
            <span v-if="splitMode === 'equal'" class="text-base">x{{ item.qty }}</span>
          </h2>
          <p v-if="splitMode === 'person'" class="text-xs">{{ formatPrice(item.price) }} x{{ item.qty }}</p>
        </div>
        <div class="flex items-center gap-x-3 shrink-0">
          <span v-if="splitMode === 'person'" class="text-lg">{{ formatPrice(item.subtotal) }}</span>
          <div v-else class="flex flex-col items-end">
            <span class="text-base">{{ formatPrice(item.price) }}</span>
            <span class="text-[10px] leading-none text-[#5F5F5F]">{{ formatPrice(item.subtotal) }}</span>
          </div>
          <button type="button" aria-label="Edit item" @click="emit('edit')">
            <PencilIcon class="w-5 h-5" />
          </button>
        </div>
      </div>
    </template>
    <template v-slot:body>
      <div class="text-black" :inert="isSaving">
        <div class="flex justify-between items-center mb-2.5 text-nowrap">
          <button
            type="button"
            class="h-9 px-3 min-[380px]:px-4 text-lg rounded-full"
            :class="{ 'bg-primary-color/50': splitMode === 'person' }"
            :aria-pressed="splitMode === 'person'"
            @click="handleSplitModeChanges('person')"
          >
            Split per person
          </button>
          <span class="text-base">or</span>
          <button
            type="button"
            class="h-9 px-3 min-[380px]:px-4 text-lg rounded-full"
            :class="{ 'bg-primary-color/50': splitMode === 'equal' }"
            :aria-pressed="splitMode === 'equal'"
            @click="handleSplitModeChanges('equal')"
          >
            Split equally
          </button>
        </div>
        <div ref="memberList">
          <MemberRow
            v-for="member in members"
            :key="member.id"
            :data-id="member.id"
            :member="member"
            :selected="isMemberHasThisItemInternal(member.id)"
            :show-qty="isMemberHasThisItemInternal(member.id) && splitMode === 'person'"
            :qty="getItemQtyForThisMemberInternal(member.id)"
            :open="openMemberId === member.id"
            :lifted="liftedMemberId === String(member.id)"
            @select="handleSelectUser(member)"
            @change-quantity="operation => changeQuantity(member, operation)"
            @toggle-open="isOpen => toggleOpenMember(member.id, isOpen)"
            @rename="name => handleRenameMember(member.id, name)"
            @delete="handleDeleteMember(member.id)"
          />
        </div>
        <div v-if="isAdding" class="flex items-center gap-x-[18px] px-2 py-3">
          <div class="w-12 h-12 shrink-0 rounded-full bg-[#D9D9D9]" />
          <input
            ref="newMemberInput"
            v-model="newMemberName"
            type="text"
            maxlength="50"
            aria-label="New person name"
            class="flex-1 min-w-0 p-0 text-lg text-black bg-transparent border-0 border-b border-black focus:border-black focus:ring-0"
            :readonly="isCreating"
            @blur="addNewMember"
            @keydown.enter="addNewMember"
            @keydown.esc="!isCreating && cancelAdding()"
          />
          <BaseSpinner v-if="isCreating" size="4" />
        </div>
        <button
          v-else
          type="button"
          class="flex items-center gap-x-[18px] w-full px-2 py-3 text-lg text-[#5F5F5F]"
          @click="startAdding"
        >
          <span class="w-12 h-12 shrink-0 rounded-full bg-[#D9D9D9]" />
          Add new...
        </button>
        <div ref="listEnd" />
      </div>
    </template>
    <template v-slot:fotoer>
      <div class="flex flex-col items-center gap-y-3">
        <!-- fixed height, so Done doesn't move under the finger when a message comes or goes -->
        <div class="w-full min-h-10 text-sm text-start">
          <p v-if="errMsg" role="alert" class="text-red-500">{{ errMsg }}</p>
          <p v-else-if="warning" role="alert" class="text-yellow-600">{{ warning }}</p>
        </div>
        <p class="w-full text-start text-[#5F5F5F]">
          Tip:<br />
          {{ tip }}
        </p>
        <BaseButton
          type="button"
          className="max-w-[150px] h-[60px] rounded-2xl bg-primary-color text-lg text-black hover:text-black"
          :is-disabled="isSaving"
          @handle-click="handleDone"
        >
          <BaseSpinner v-if="isSaving" size="6" color="white" />
          <template v-else>Done</template>
        </BaseButton>
      </div>
    </template>
  </SliderModal>
</template>
