<script setup lang="ts">
import { ref } from 'vue'
import BaseTitle from '@/components/elements/Typography/BaseTitle.vue'
import BaseButton from '@/components/elements/BaseButton.vue'

const texts = [
  'Only few steps to split bill and share to your friends. Split the bill not the friendship!',
  'Split your bill easily without having hassle to calculate everything manually',
  "Snap the receipt, pick who ate what, and we'll do the math",
]

const activeText = ref<number>(0)
// used as the fill's key, so that every change restarts its animation
const fillKey = ref<number>(0)

const showText = (index: number) => {
  activeText.value = index
  fillKey.value++
}
</script>

<template>
  <div class="bg-fixed h-[45vh] bg-[url('/home_bg.png')]" />
  <div
    class="bg-white px-8 py-14 flex flex-col justify-center items-center text-center"
  >
    <BaseTitle
      tag="h3"
      msg="Save your time and money"
      className="max-w-64 text-[32px] leading-8 text-[#1C3155] dark:text-[#1C3155]"
    />
    <div class="mt-10 grid max-w-[318px]">
      <p
        v-for="(text, index) in texts"
        :key="index"
        class="[grid-area:1/1] text-sm leading-4 font-bold text-[#1C3155] transition-[opacity,visibility] duration-300 motion-reduce:transition-none"
        :class="{ 'invisible opacity-0': index !== activeText }"
      >
        {{ text }}
      </p>
    </div>
    <div class="mt-4 flex">
      <button
        v-for="(text, index) in texts"
        :key="index"
        type="button"
        class="px-1 py-3"
        :aria-label="`Show text ${index + 1} of ${texts.length}`"
        :aria-current="index === activeText"
        @click="showText(index)"
      >
        <span
          class="block h-2.5 rounded-full overflow-hidden bg-[#DBD6D6] transition-[width] duration-300 motion-reduce:transition-none"
          :class="index === activeText ? 'w-[60px]' : 'w-6'"
        >
          <span
            v-if="index === activeText"
            :key="fillKey"
            class="pill-fill block w-[60px] h-full rounded-full bg-gradient-to-r from-[#1C3155] via-[#3E6CBB] to-[#D6D6D6]"
            @animationend="showText((index + 1) % texts.length)"
          />
        </span>
      </button>
    </div>
    <RouterLink :to="{ name: 'get-started' }" class="mt-5">
      <BaseButton
        className="w-[178px] h-[60px] bg-primary-color rounded-2xl text-xl text-black hover:text-black"
        type="button"
      >
        Get Started
      </BaseButton>
    </RouterLink>
  </div>
</template>

<style scoped>
/* The end of this animation is what shows the next text, so without it
   (reduced motion) the texts only change when a pill is clicked. */
@media (prefers-reduced-motion: no-preference) {
  .pill-fill {
    animation: pill-fill 5s linear;
  }
}

@keyframes pill-fill {
  from {
    clip-path: inset(0 100% 0 0);
  }
  to {
    clip-path: inset(0);
  }
}
</style>
