<script setup lang="ts">
import { inject, type Ref, ref, watch } from 'vue'
import MemberRow from '@/components/BillProcess/BillCreator/MemberRow.vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import BaseParagraph from '@/components/elements/Typography/BaseParagraph.vue'
import SliderModal from '@/components/elements/Modal/SliderModal.vue'
import type { Bill, BillItem, BillMemberItem, BillMember } from '@/types/Bill'
import axios from 'axios'

// stays mounted while hidden, so split mode and error survive a trip to the edit modal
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
const isNewMember = ref<boolean>(false)
const newMemberInput = ref<HTMLInputElement | null>(null)
const editableMemberIds = ref<Set<number>>(new Set())

watch(() => item.value.id, id => {
  // item is split equally if there's BillMemberItem with null qty
  splitMode.value = item.value.bill_member_item?.some(memberItem => memberItem.qty === null) ? 'equal' : 'person'
  if (!id) {
    errMsg.value = ''
  }
})

const addNewUser = async ($event: Event): Promise<void> => {
  const newMemberName = ($event.target as HTMLInputElement).value.trim()
  if (newMemberName === '') {
    errMsg.value = 'Please enter a name for the new member'
    isNewMember.value = false
    return
  }
  try {
    const newUserResponse = await axios.post(`/api/v1/billmembers`, {
      name: newMemberName,
      bill_id: bill.value.id
    })
    if (newUserResponse.status !== 200) {
      throw new Error('Failed to create new member')
    }
    bill.value.bill_member.push(newUserResponse.data as BillMember)
    isNewMember.value = false
  } catch (error) {
    console.error('Error creating new member:', error)
    // TODO: tambahin loading sama error indicator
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

const handleSubmitAssignItem = async (): Promise<void> => {
  if (item.value.bill_member_item) {
    const activeMemberItems = item.value.bill_member_item.filter(
      memberItem => memberItem.deleted_at === undefined || memberItem.deleted_at === null
    )
    if (splitMode.value === 'person'){
      const qtySum = activeMemberItems.reduce((sum, memberItem) => {
        return sum + (memberItem.qty ?? 0)
      }, 0)
      if (qtySum === 0) {
        errMsg.value = 'Please select at least one member for this item'
        return
      } else if (item.value.qty < qtySum) {
        errMsg.value = "Too many members selected for this item, please check again"
        return
      } else if (item.value.qty > qtySum) {
        errMsg.value = "There's unallocated quantity for this item, please check again"
        return
      }
    } else {
      const atleastOneMemberSelected = activeMemberItems.some(
        memberItem => memberItem.qty === null
      )
      if (!atleastOneMemberSelected) {
        errMsg.value = 'Please select at least one member for this item'
        return
      }
    }
    try {
      // TODO: check if no changes, idk how
      if (item.value.bill_member_item.length > 0) {
        const upsertMemberItemResponse = await axios.post(`/api/v1/bills/${bill.value.id}/dynamic/member-items`, item.value.bill_member_item)
        if (upsertMemberItemResponse.status !== 200) {
          throw new Error('Failed to upsert members for this item')
        }
        bill.value = upsertMemberItemResponse.data as Bill
      }
      emit('done')
    } catch (error) {
      console.error('Error upserting members for this item:', error)
      // TODO: tambahin loading sama error indicator
    }
  } else {
    errMsg.value = 'Please select at least one member for this item'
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

const handleAddUserClick = (): void => {
  isNewMember.value = true
  setTimeout(() => {
    if (newMemberInput.value) {
      newMemberInput.value.focus()
    }
  }, 0)
}

const handleMemberNameChange = async (member_id: number | undefined, newName: string): Promise<void> => {
  // TODO: hold to edit member masih ngebug
  // stupid typescript
  if (member_id) {
    const selectedMember = bill.value.bill_member.find(member => member.id === member_id)
    // idk why on click it tries to edit too, this is the hack
    if (selectedMember && (newName.trim() !== selectedMember.name)) {
      try {
        const editUserResponse = await axios.put(`/api/v1/billmembers/${member_id}`, {
          name: newName
        })
        if (editUserResponse.status !== 200) {
          throw new Error('Failed to edit member name')
        }
        const index = bill.value.bill_member.findIndex(member => member.id === member_id)
        if (index !== -1) {
          bill.value.bill_member[index] = editUserResponse.data as BillMember
        }
        editableMemberIds.value.delete(member_id)
      } catch (error) {
        console.error('Error updating member name:', error)
        // TODO: tambahin loading sama error indicator
      }
    }
  }
}

const handleDeleteMember = (memberId: number | undefined): void => {
  if (memberId === undefined) return
  // delete once the row has finished sliding out
  setTimeout(() => deleteMember(memberId), 300)
}

const deleteMember = async (memberId: number): Promise<void> => {
  try {
    const response = await axios.delete(`/api/v1/bills/${bill.value.id}/dynamic/member/${memberId}`)
    if (response.status !== 200) {
      throw new Error('Failed to delete member')
    }
    bill.value.bill_member = bill.value.bill_member.filter(user => user.id !== memberId)
    bill.value.bill_member_item = bill.value.bill_member_item.filter(
      item => item.bill_member_id !== memberId
    )
  } catch (error) {
    console.error('Error deleting member:', error)
  }
}
</script>

<template>
  <SliderModal v-if="show">
    <template v-slot:header>
      <div class="flex">
        <BaseTitle tag="h6" :msg="item.name" />
        <div class="p-4 bg-yellow-300" @click="emit('edit')" />
      </div>
    </template>
    <template v-slot:body>
      <div class="w-full flex space-x-5 items-center justify-around my-5 text-nowrap">
        <BaseButton
          :outline="!(splitMode === 'person')"
          msg="Split per person"
          @handle-click="handleSplitModeChanges('person')"
          :class="!(splitMode === 'person') ? '!text-black hover:!text-white' : '!text-white hover:!text-white'"
        />
        <BaseParagraph msg="or" />
        <BaseButton
          :outline="!(splitMode === 'equal')"
          msg="Split equally"
          @handle-click="handleSplitModeChanges('equal')"
          :class="!(splitMode === 'equal') ? '!text-black hover:!text-white' : '!text-white hover:!text-white'"
        />
      </div>
      <MemberRow
        v-for="member in bill.bill_member"
        :key="member.id"
        :member="member"
        :selected="isMemberHasThisItemInternal(member.id)"
        :show-qty="isMemberHasThisItemInternal(member.id) && splitMode === 'person'"
        :qty="getItemQtyForThisMemberInternal(member.id)"
        :editable="editableMemberIds.has(member.id ?? 0)"
        @select="handleSelectUser(member)"
        @change-quantity="operation => changeQuantity(member, operation)"
        @start-edit="editableMemberIds.add(member.id ?? 0)"
        @rename="name => handleMemberNameChange(member.id, name)"
        @delete="handleDeleteMember(member.id)"
      />
      <div class="flex gap-x-5 border-b-2 p-3 items-center bg-white" v-if="isNewMember">
        <div class="w-fit">
          <div class="rounded-full bg-gray-400 w-10 h-10" />
        </div>
        <input ref="newMemberInput" type="text"
               class="w-full text-lg bg-transparent outline-none border-0"
               @blur="addNewUser($event)" />
      </div>
      <div class="flex gap-x-5 my-3 justify-end">
        <BaseButton
          @handle-click="handleAddUserClick"
          :outline="true"
          size="sm"
          msg="Add user ..."
        />
      </div>
      <BaseParagraph
        :msg="errMsg"
        class-name="text-red-500 mb-2 mt-3"
      />
      <div>
        <BaseParagraph msg="Tips" />
        <BaseParagraph msg="Swipe left to delete" />
      </div>
    </template>
    <template v-slot:fotoer>
      <div class="flex place-content-center gap-x-3 sticky top-0">
        <BaseButton
          msg="Done"
          type="button"
          @handleClick="handleSubmitAssignItem"
        />
      </div>
    </template>
  </SliderModal>
</template>
