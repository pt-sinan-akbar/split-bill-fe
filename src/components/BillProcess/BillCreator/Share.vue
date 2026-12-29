<script setup lang="ts">
import { computed, inject, onUnmounted, ref, type Ref } from 'vue'
import BaseButton from '@/components/elements/BaseButton.vue'
import BaseParagraph from '@/components/elements/Typography/BaseParagraph.vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import UrlButton from '@/components/elements/Button/Variants/UrlButton.vue'
import { FwbImg } from 'flowbite-vue'
import type { Bill } from '@/types/Bill'

const bill = inject('bill') as Ref<Bill>

const urlMsg = computed<string>((): string => {
  if (!bill.value.id) return ''
  return `${window.location.origin}/s/${bill.value.id}`
})

const copied = ref<boolean>(false)
let copiedTimer: number | undefined

const copyUrl = async (): Promise<void> => {
  if (!urlMsg.value) return
  try {
    await navigator.clipboard.writeText(urlMsg.value)
    copied.value = true
    window.clearTimeout(copiedTimer)
    copiedTimer = window.setTimeout(() => (copied.value = false), 3000)
  } catch (err) {
    console.error('Failed to copy text: ', err)
  }
}

onUnmounted(() => window.clearTimeout(copiedTimer))

const shareToWhatsApp = (): void => {
  if (!urlMsg.value) return
  const text = `Hey! Here's the split bill for ${bill.value.name}: ${urlMsg.value}`
  window.open(
    `https://wa.me/?text=${encodeURIComponent(text)}`,
    '_blank',
    'noopener',
  )
}
</script>

<template>
  <div class="flex flex-col items-center gap-y-16 w-full">
    <section class="flex flex-col items-center gap-y-6">
      <BaseTitle className="text-center" tag="h4" msg="Ta-da! bill splitted" />
      <BaseParagraph
        className="text-center text-[#5F5F5F] font-medium leading-[18px] max-w-[276px]"
        msg="Now share this link below to your friends so they can see how much they owe you"
      />
    </section>
    <UrlButton :msg="urlMsg" :copied="copied" @handle-click="copyUrl" />
    <div class="flex flex-col items-center gap-y-7 w-full">
      <div class="flex flex-col items-center gap-y-4">
        <BaseButton
          msg="Share via WhatsApp"
          className="w-fit h-10 bg-primary-color rounded-2xl text-black text-base whitespace-nowrap"
          type="button"
          @handle-click="shareToWhatsApp"
        >
          <template v-slot:icon>
            <svg
              class="shrink-0"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"
              />
            </svg>
          </template>
        </BaseButton>
        <RouterLink :to="{ name: 'home' }">
          <BaseButton
            msg="Back to Home"
            className="w-[180px] h-10 bg-primary-color rounded-2xl text-black text-base"
            type="button"
          />
        </RouterLink>
      </div>
      <fwb-img alt="logo" src="/foto-bersama.png" />
    </div>
  </div>
</template>
