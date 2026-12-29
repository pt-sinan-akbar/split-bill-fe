import { onBeforeUnmount, type Ref, ref, watch } from 'vue'
import Sortable from 'sortablejs'

const PRESS_DELAY = 300
// moving further than this before the delay is a scroll or swipe. Must stay below the swipe threshold of MemberRow
const PRESS_TOLERANCE = 8
// smaller moves after the delay are still a slow click
const DRAG_TOLERANCE = 5
// the click that follows a drop comes right after it
const CLICK_WINDOW = 100

const swallowClick = (event: Event): void => {
  event.preventDefault()
  event.stopImmediatePropagation()
}

// Long-press to lift a row of the list, then drag it to its new place.
// Rows need a data-id, anything inside data-no-drag can't start a drag and data-drag-handle needs no long-press.
// Returns the data-id of the lifted row
export const useLongPressSort = (
  list: Ref<HTMLElement | null>,
  onReorder: (ids: string[]) => void,
  canDrag: () => boolean = () => true,
): Ref<string | null> => {
  const liftedId = ref<string | null>(null)
  let sortable: Sortable | null = null
  let idsBefore: string[] = []
  let nodesAfter: Node[] = []
  let clickTimer: ReturnType<typeof setTimeout> | undefined
  let isSwallowing = false

  const getIds = (el: HTMLElement): string[] =>
    [...el.querySelectorAll<HTMLElement>(':scope > [data-id]')].map(row => row.dataset.id ?? '')

  const startSwallowing = (): void => {
    clearTimeout(clickTimer)
    isSwallowing = true
    document.addEventListener('click', swallowClick, true)
  }
  const stopSwallowing = (): void => {
    clearTimeout(clickTimer)
    if (!isSwallowing) return
    isSwallowing = false
    // SortableJS waits for a click to ignore too, but there's none after a touch and it would eat the next real tap
    document.dispatchEvent(new MouseEvent('click', { cancelable: true }))
    document.removeEventListener('click', swallowClick, true)
  }

  // the browser must not scroll or open its long-press menu once a row is lifted
  const preventWhileLifted = (event: Event): void => {
    if (liftedId.value !== null && event.cancelable) {
      event.preventDefault()
    }
  }

  // runs before SortableJS handles the same press
  const setDelay = (event: Event): void => {
    const isHandle = !!(event.target as Element).closest('[data-drag-handle]')
    sortable?.option('delay', isHandle ? 0 : PRESS_DELAY)
  }

  const create = (el: HTMLElement): void => {
    el.addEventListener('pointerdown', setDelay, true)
    el.addEventListener('touchmove', preventWhileLifted, { passive: false })
    el.addEventListener('contextmenu', preventWhileLifted)
    sortable = Sortable.create(el, {
      draggable: '[data-id]',
      direction: 'vertical',
      // native drag and drop can't be used with touch, so use the same for both
      forceFallback: true,
      // the modal's panel is transformed and would offset the dragged row
      fallbackOnBody: true,
      fallbackTolerance: DRAG_TOLERANCE,
      delay: PRESS_DELAY,
      touchStartThreshold: PRESS_TOLERANCE,
      animation: 150,
      scrollSensitivity: 50,
      bubbleScroll: false,
      filter: event => !canDrag() || !!(event.target as Element).closest('[data-no-drag]'),
      // filtered inputs and buttons must keep working
      preventOnFilter: false,
      onChoose: event => (liftedId.value = event.item.dataset.id ?? null),
      onUnchoose: () => (liftedId.value = null),
      onStart: event => {
        idsBefore = getIds(el)
        nodesAfter = []
        for (let node = event.item.nextSibling; node; node = node.nextSibling) {
          nodesAfter.push(node)
        }
        startSwallowing()
        // same as tapping outside of it, so what was typed is saved first
        if (document.activeElement instanceof HTMLInputElement) {
          document.activeElement.blur()
        }
      },
      onEnd: event => {
        clickTimer = setTimeout(stopSwallowing, CLICK_WINDOW)
        const ids = getIds(el)
        // put the row back where Vue left it, then let Vue move it by changing the data
        if (event.item.parentNode === el) {
          el.insertBefore(event.item, nodesAfter.find(node => node.parentNode === el) ?? null)
        }
        nodesAfter = []
        if (ids.join() !== idsBefore.join()) {
          onReorder(ids)
        }
      },
    })
  }

  const destroy = (): void => {
    if (!sortable) return
    // SortableJS leaves the dragged copy behind when it's destroyed during a drag
    if (liftedId.value !== null) {
      Sortable.ghost?.remove()
    }
    sortable.el.removeEventListener('pointerdown', setDelay, true)
    sortable.el.removeEventListener('touchmove', preventWhileLifted)
    sortable.el.removeEventListener('contextmenu', preventWhileLifted)
    sortable.destroy()
    sortable = null
    liftedId.value = null
    nodesAfter = []
    stopSwallowing()
  }

  watch(
    list,
    el => {
      destroy()
      if (el) create(el)
    },
    { immediate: true, flush: 'post' },
  )
  onBeforeUnmount(destroy)

  return liftedId
}

// items that are not in ids go last
export const sortByIds = <T extends { id?: number }>(items: T[], ids: number[] | null): T[] => {
  if (!ids) return items
  const getPosition = (item: T): number => {
    const index = ids.indexOf(item.id ?? 0)
    return index === -1 ? ids.length : index
  }
  return [...items].sort((a, b) => getPosition(a) - getPosition(b))
}
