<script setup lang="ts">
import { ref, onMounted, inject, watch, type Ref } from 'vue'
import BaseButton from '../elements/BaseButton.vue'
import BaseParagraph from '../elements/Typography/BaseParagraph.vue'
import BaseTitle from '../elements/Typography/BaseTitle.vue'
import CropperContainer from '../Croppper/Index.vue'
import BaseModal from '../elements/Modal/BaseModal.vue'
import axios from 'axios'
import router from '@/router'

const video = ref<HTMLVideoElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const ctx = ref<CanvasRenderingContext2D | null>(null)
const img = ref<HTMLImageElement | null>(null)
const hasCaptured = ref<boolean>(false)
const isShowModal = ref<boolean>(false)
const imgToCrop = ref<string | null>(null)
const cropperRef = ref<InstanceType<typeof CropperContainer> | null>(null)
const imgClass = ref<string>('w-full h-full object-cover border-0 ')
const isLoading = ref<boolean>(false)
const originalFileName = ref<string>('bill_image.png')
const fileInput = ref<HTMLInputElement | null>(null)
const actionBtnClass =
  'mx-auto max-w-full min-h-12 px-2 bg-primary-color rounded-2xl text-lg font-normal text-black hover:text-black'

const currStep = inject('currStep') as Ref<number>
const maxStep = inject('maxStep') as Ref<number>
currStep.value = 1
maxStep.value = 4

const constraints = ref<object>({
  audio: false,
  video: {
    facingMode: { ideal: 'environment' }, // 'environment' means back camera
  },
})

onMounted(async () => {
  if (video.value && canvas.value) {
    ctx.value = canvas.value.getContext('2d', {
      alpha: false,
      desynchronized: true,
      willReadFrequently: false,
    })
    await initCamera()
  }
})

const initCamera = async () => {
  if (!video.value || !canvas.value) return
  try {
    const stream = await navigator.mediaDevices.getUserMedia(constraints.value)
    video.value.srcObject = stream

    video.value.onloadedmetadata = () => {
      if (canvas.value && video.value) {
        canvas.value.width = video.value.videoWidth
        canvas.value.height = video.value.videoHeight
        video.value.play()
      }
      requestAnimationFrame(draw)
    }
  } catch (err) {
    console.error('Camera error:', err)
  }
}

const draw = () => {
  if (!ctx.value || !video.value || !canvas.value) return
  ctx.value.imageSmoothingEnabled = true
  ctx.value.imageSmoothingQuality = 'high'
  ctx.value.drawImage(
    video.value,
    0,
    0,
    canvas.value.width,
    canvas.value.height,
  )
  requestAnimationFrame(draw)
}

const handleCapture = () => {
  if (!canvas.value || !img.value) return
  const data = canvas.value.toDataURL('image/png')
  hasCaptured.value = true
  img.value.src = data
  originalFileName.value = 'bill_image.png'
}

const handleImgChange = (e: Event) => {
  const target = e.target as HTMLInputElement
  const files = target.files
  isShowModal.value = true
  if (files && files.length > 0) {
    const file = files[0]
    imgToCrop.value = URL.createObjectURL(file)
    originalFileName.value = file.name
  }
}

const handleCrop = async (): Promise<void> => {
  try {
    if (cropperRef.value && img.value) {
      const imgBlob: Blob = await cropperRef.value.crop()
      img.value.src = URL.createObjectURL(imgBlob)
      isShowModal.value = false
      hasCaptured.value = true
    }
  } catch (error) {
    console.log('Error cropping image:', error)
  }
}

const extractBillData = async () => {
  if (!img.value || !img.value.src) return

  isLoading.value = true
  try {
    const res = await fetch(img.value.src)
    const blob = await res.blob()

    const formData = new FormData()

    // Construct unique file name 
    const fileExtension = originalFileName.value.split('.').pop() || 'png'
    const uuid = crypto.randomUUID()
    const uniqueFileName = `${uuid}.${fileExtension}`

    // Get user name from auth (later ...)
    const userName = "Guest";

    formData.append('image', blob, uniqueFileName)
    formData.append('name', userName)

    const response =await axios.post('/api/v1/bills/extract-bill-data', formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })

    const billId = response.data?.id 

    if (billId) {
      await router.push({ 
        name: 'bill-creator-id', 
        params: { id: billId } 
      })
    } else {
      alert('Failed to extract data. Please try again.')
    }
  } catch (error) {
    console.error('Backend Extraction Error:', error)
    alert('Failed to extract data. Please try again.')
  } finally {
    isLoading.value = false
  }
}

const uploadBill = () => {
  extractBillData()
}

// Continue is at the bottom of the page, the loading page starts at the top
watch(
  isLoading,
  loading => {
    if (loading) window.scrollTo(0, 0)
  },
  { flush: 'post' },
)
</script>

<template>
  <!-- always mounted, so that screen readers announce the content added to it -->
  <div role="status" :class="{ 'sr-only': !isLoading }">
    <div
      v-if="isLoading"
      class="flex flex-col items-center text-center font-medium text-[#5F5F5F]"
    >
      <BaseTitle
        tag="h4"
        msg="Processing bill"
        className="text-black dark:text-black"
      />
      <p class="mt-[60px] max-w-60 text-lg leading-[21px]">
        Please wait, we’re currently processing your bill...
      </p>
      <img
        src="/foto-bersama.png"
        width="300"
        height="300"
        alt="Friends sitting around a table with drinks"
        class="mt-[120px] max-w-[calc(100vw-2rem)]"
      />
      <p class="mt-3 max-w-[200px] text-sm leading-4">
        While waiting, enjoy these random pics
      </p>
    </div>
  </div>
  <!-- v-show: the camera and the captured image live in these elements -->
  <section
    v-show="!isLoading"
    class="flex flex-col justify-between gap-y-3 text-center w-full h-full"
  >
    <div class="flex flex-col gap-y-2">
      <BaseTitle tag="h5" msg="Scan your bill" />
      <BaseParagraph msg="it will split to everyone" />
    </div>

    <video
      ref="video"
      autoplay
      playsinline
      webkit-playsinline
      muted
      hidden
    ></video>
    <div class="my-5">
      <div class="relative w-full pb-[150%]">
        <div class="absolute inset-0 rounded-lg overflow-hidden">
          <canvas
            v-show="!hasCaptured"
            ref="canvas"
            :width=100
            :height=100
            :class="imgClass"
          >
          </canvas>
          <img
            v-show="hasCaptured"
            src="#"
            :width=100
            :height=100
            alt="image-preview"
            ref="img"
            :class="imgClass"
          />
        </div>
      </div>
    </div>
    <div class="flex flex-col gap-y-3 text-center">
      <div class="flex flex-col gap-y-7" v-show="hasCaptured">
        <BaseButton
          type="button"
          :className="`w-[180px] ${actionBtnClass}`"
          @handleClick="hasCaptured = false"
        >
          <span class="flex items-center justify-center gap-x-3">
            <svg
              class="shrink-0"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                fill="currentColor"
                d="M12 2.25C17.385 2.25 21.75 6.615 21.75 12C21.75 17.385 17.385 21.75 12 21.75C10.7194 21.7516 9.45111 21.5001 8.26801 21.0099C7.08491 20.5198 6.01033 19.8007 5.106 18.894C4.97352 18.7518 4.9014 18.5638 4.90483 18.3695C4.90825 18.1752 4.98697 17.9898 5.12438 17.8524C5.26179 17.715 5.44718 17.6363 5.64148 17.6328C5.83578 17.6294 6.02382 17.7015 6.166 17.834C7.12537 18.7932 8.3065 19.5011 9.60476 19.8949C10.903 20.2886 12.2784 20.3561 13.609 20.0914C14.9396 19.8267 16.1843 19.238 17.233 18.3773C18.2818 17.5166 19.102 16.4106 19.6212 15.1572C20.1404 13.9038 20.3425 12.5418 20.2096 11.1916C20.0766 9.84148 19.6128 8.54496 18.8591 7.4169C18.1055 6.28883 17.0852 5.36404 15.8888 4.72442C14.6924 4.08481 13.3567 3.75012 12 3.75C9.444 3.75 7.578 4.918 5.833 6.583L7.75 8.5C7.75 8.69891 7.67098 8.88968 7.53033 9.03033C7.38968 9.17098 7.19891 9.25 7 9.25H3C2.80109 9.25 2.61032 9.17098 2.46967 9.03033C2.32902 8.88968 2.25 8.69891 2.25 8.5V4.5C2.25 4.30109 2.32902 4.11032 2.46967 3.96967C2.61032 3.82902 2.80109 3.75 3 3.75L4.77 5.52C6.67 3.705 8.905 2.25 12 2.25Z"
              />
            </svg>
            Recapture
          </span>
        </BaseButton>
        <p class="text-2xl font-bold text-black">or</p>
        <BaseButton
          type="button"
          :className="`w-[180px] ${actionBtnClass}`"
          :isDisabled="isLoading"
          @handleClick="uploadBill"
        >
          <span class="flex items-center justify-center gap-x-3">
            Continue
            <svg
              class="shrink-0"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="32"
              height="18"
              fill="none"
              viewBox="0 0 32 18"
            >
              <path
                fill="currentColor"
                d="M25 10H7C6.44 10 6 9.56 6 9C6 8.44 6.44 8 7 8H25C25.56 8 26 8.44 26 9C26 9.56 25.56 10 25 10Z"
              />
              <path
                fill="currentColor"
                d="M20 17C19.8688 17.0016 19.7388 16.9757 19.6183 16.924C19.4977 16.8724 19.3893 16.796 19.3 16.7C18.9 16.3 18.9 15.68 19.3 15.28L25.6 8.97996L19.3 2.67996C18.9 2.27996 18.9 1.65996 19.3 1.25996C19.7 0.859961 20.32 0.859961 20.72 1.25996L27.72 8.25996C28.12 8.65996 28.12 9.27996 27.72 9.67996L20.72 16.68C20.52 16.88 20.26 16.98 20.02 16.98L20 17Z"
              />
            </svg>
          </span>
        </BaseButton>
      </div>
      <div class="flex flex-col gap-y-7" v-show="!hasCaptured">
        <BaseButton
          type="button"
          :className="`w-[180px] ${actionBtnClass}`"
          @handleClick="handleCapture"
        >
          <span class="flex items-center justify-center gap-x-3">
            <svg
              class="shrink-0"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="28"
              height="26"
              fill="none"
              viewBox="0 0 28 26"
            >
              <path
                fill="currentColor"
                d="M2 0C0.89375 0 0 0.828354 0 1.85366V7.41463C0 8.43994 0.89375 9.26829 2 9.26829C3.10625 9.26829 4 8.43994 4 7.41463V3.70732H8C9.10625 3.70732 10 2.87896 10 1.85366C10 0.828354 9.10625 0 8 0H2ZM4 18.5366C4 17.5113 3.10625 16.6829 2 16.6829C0.89375 16.6829 0 17.5113 0 18.5366V24.0976C0 25.1229 0.89375 25.9512 2 25.9512H8C9.10625 25.9512 10 25.1229 10 24.0976C10 23.0723 9.10625 22.2439 8 22.2439H4V18.5366ZM20 0C18.8937 0 18 0.828354 18 1.85366C18 2.87896 18.8937 3.70732 20 3.70732H24V7.41463C24 8.43994 24.8937 9.26829 26 9.26829C27.1063 9.26829 28 8.43994 28 7.41463V1.85366C28 0.828354 27.1063 0 26 0H20ZM28 18.5366C28 17.5113 27.1063 16.6829 26 16.6829C24.8937 16.6829 24 17.5113 24 18.5366V22.2439H20C18.8937 22.2439 18 23.0723 18 24.0976C18 25.1229 18.8937 25.9512 20 25.9512H26C27.1063 25.9512 28 25.1229 28 24.0976V18.5366Z"
              />
              <path stroke="currentColor" d="M0 13.4214H28" />
            </svg>
            Capture
          </span>
        </BaseButton>
        <p class="text-2xl font-bold text-black">or</p>
        <BaseButton
          type="button"
          :className="`w-60 ${actionBtnClass}`"
          @handleClick="fileInput?.click()"
        >
          <span class="flex items-center justify-center gap-x-3">
            <svg
              class="shrink-0"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                fill="currentColor"
                d="M11 16V7.85L8.4 10.45L7 9L12 4L17 9L15.6 10.45L13 7.85V16H11ZM6 20C5.45 20 4.97933 19.8043 4.588 19.413C4.19667 19.0217 4.00067 18.5507 4 18V15H6V18H18V15H20V18C20 18.55 19.8043 19.021 19.413 19.413C19.0217 19.805 18.5507 20.0007 18 20H6Z"
              />
            </svg>
            Upload from Gallery
          </span>
        </BaseButton>
        <input
          ref="fileInput"
          class="hidden"
          @change="handleImgChange($event)"
          type="file"
        />
      </div>
    </div>
  </section>
  <BaseModal v-model:isShowModal="isShowModal" v-if="video">
    <template #body>
      <CropperContainer
        ref="cropperRef"
        :img="imgToCrop"
        :imgWidth="video.videoWidth"
        :imgHeight="video.videoHeight"
      />
    </template>
    <template #footer>
      <BaseButton msg="Crop" @handleClick="handleCrop" />
    </template>
  </BaseModal>
</template>
