import type { Bill } from '@/types/Bill'

export interface DraftBill {
  id: string
  name: string
}

const STORAGE_KEY = 'draft-bills'

// localStorage may be blocked or hold anything, so reading and writing never throw
export const getDrafts = (): DraftBill[] => {
  try {
    const drafts = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(drafts)) return []
    return drafts
      .filter(
        draft =>
          draft?.id &&
          typeof draft.id === 'string' &&
          typeof draft.name === 'string',
      )
      .map(({ id, name }) => ({ id, name }))
  } catch {
    return []
  }
}

const setDrafts = (drafts: DraftBill[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts))
  } catch (error) {
    console.error('Error saving draft bills:', error)
  }
}

// New drafts go first, a known draft keeps its place and only gets the new name
export const saveDraft = (id: string, name: string): void => {
  const drafts = getDrafts()
  const existing = drafts.find(draft => draft.id === id)
  if (existing) {
    existing.name = name
  } else {
    drafts.unshift({ id, name })
  }
  setDrafts(drafts)
}

export const removeDraft = (id: string): void =>
  setDrafts(getDrafts().filter(draft => draft.id !== id))

export const isUnfinishedBill = (bill: Bill): boolean =>
  bill.bill_member.every(member => member.price_owe === null)
