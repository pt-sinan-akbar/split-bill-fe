<script setup lang="ts">
import { ref, onMounted } from 'vue'

const props = withDefaults(
  defineProps<{
    closeFromBackground?: () => void
  }>(),
  {
    closeFromBackground: () => {},
  },
)
const panel = ref<HTMLElement | null>(null)
const wrapper = ref<HTMLElement | null>(null)
const header = ref<HTMLElement | null>(null)
const body = ref<HTMLElement | null>(null)
const footer = ref<HTMLElement | null>(null)
const modalContainer = ref<HTMLElement | null>(null)

let isDragging = false
let startY
let startHeight

const MIN_HEIGHT = 20
const MAX_HEIGHT = 100

onMounted(() => {
  const headerHeight = header.value.offsetHeight
  const bodyHeight = body.value.offsetHeight
  const footerHeight = footer.value.offsetHeight
  const wrapperHeight = (headerHeight + bodyHeight + footerHeight) * 1.5
  // not screen.height, that includes the browser's own toolbars
  // only a minimum, the panel grows with its content
  panel.value!.style.minHeight = `${Math.min(wrapperHeight, window.innerHeight * 0.8)}px`
  panel.value.classList.add('open')
})

const startDragging = e => {
  isDragging = true
  startY = e.type === 'mousedown' ? e.clientY : e.touches[0].clientY
  startHeight = parseInt(getComputedStyle(panel.value).height)

  if (e.type === 'mousedown') {
    document.addEventListener('mousemove', onDrag)
    document.addEventListener('mouseup', stopDragging)
  } else {
    document.addEventListener('touchmove', onDrag)
    document.addEventListener('touchend', stopDragging)
  }
}

const onDrag = e => {
  if (!isDragging) return

  e.preventDefault()
  const currentY = e.type === 'mousemove' ? e.clientY : e.touches[0].clientY
  const deltaY = currentY - startY

  const newHeight = Math.max(
    Math.min(((startHeight - deltaY) / window.innerHeight) * 100, MAX_HEIGHT),
    MIN_HEIGHT,
  )

  panel.value.style.height = `${(newHeight / 100) * window.innerHeight}px`
  panel.value!.style.minHeight = '0'
  panel.value!.style.maxHeight = '100dvh'
  panel.value.style.transition = 'none'
}

const stopDragging = () => {
  isDragging = false
  panel.value.style.transition = ''

  document.removeEventListener('mousemove', onDrag)
  document.removeEventListener('mouseup', stopDragging)
  document.removeEventListener('touchmove', onDrag)
  document.removeEventListener('touchend', stopDragging)
}
</script>

<style scoped>
.modal-container {
  position: fixed;
  left: 0;
  right: 0;
  height: 100%;
  background-color: rgba(0, 0, 0, 0.5);
  width: 100%;
  z-index: 5;
}

.panel {
  position: fixed;
  left: 0;
  right: 0;
  bottom: -100vh;
  display: flex;
  flex-direction: column;
  max-height: 90vh;
  max-height: 90dvh;
  background: white;
  border-radius: 16px 16px 0 0;
  transform: translateY(100%);
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 -2px 10px rgba(0, 0, 0, 0.1);
  z-index: 10;
  max-width: 768px;
  margin-inline: auto;
}

.panel.open {
  bottom: 0;
  transform: translateY(0);
}

.modal-container.open {
  bottom: 0;
  transform: translateY(0);
}

.panel-header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 40px;
  cursor: ns-resize;
  padding: 10px;
  touch-action: none;
  user-select: none;
}

.modal-wrapper {
  flex: 1 1 auto;
  min-height: 0;
  /* room for the drag handle */
  margin-top: 30px;
  padding: 0 30px max(30px, env(safe-area-inset-bottom));
  overflow-y: auto;
  overscroll-behavior: contain;
}

.panel-handle {
  width: 40px;
  height: 4px;
  background: #ddd;
  border-radius: 2px;
  margin: 0 auto;
}

.modal-header,
.panel-content,
.panel-footer {
  width: inherit;
  height: auto;
  flex-shrink: 0;
  overflow-y: hidden;
}

/* scrolls when the panel is full, so the header and footer stay in view */
.panel-content {
  flex: 1 1 auto;
  min-height: 96px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
</style>

<template>
  <div class="modal-container open" ref="modalContainer" @click.stop="props.closeFromBackground"/>
  <div ref="panel" class="panel">
    <div
      ref="header"
      class="panel-header"
      @mousedown="startDragging"
      @touchstart="startDragging"
    >
      <div class="panel-handle"></div>
    </div>
    <div
      ref="wrapper"
      class="flex flex-col items-center gap-y-5 modal-wrapper container"
    >
      <div class="modal-header" ref="header">
        <slot name="header"></slot>
      </div>
      <div class="panel-content" ref="body">
        <slot name="body"></slot>
      </div>
      <div class="panel-footer" ref="footer">
        <slot name="fotoer"></slot>
      </div>
    </div>
  </div>
</template>
