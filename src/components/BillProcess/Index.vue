<script setup lang="ts">
import { ref, onMounted, provide, shallowRef } from 'vue'
import Basesteps from '../elements/BaseSteps.vue'
import Navbar from '../elements/Navbar.vue'
import NavbarBack from '../elements/NavbarBack.vue'
import type { NavbarBackHandler } from '@/utils/navbarBack'

const section = ref<HTMLElement | null>(null)
const padding = ref<number>(0)
const currStep = ref<number>(1)
const maxStep = ref<number>(4)

// set by the steps that have a back arrow, see useNavbarBack
const navbarBack = shallowRef<NavbarBackHandler | null>(null)

provide('navbarBack', navbarBack)
provide('currStep', currStep)
provide('maxStep', maxStep)

onMounted(() => {
  if (section.value) {
    padding.value = parseInt(getComputedStyle(section.value).paddingLeft)
  }
})

</script>

<template>
  <NavbarBack v-if="navbarBack" :on-back="navbarBack" />
  <Navbar v-else />
  <section
    ref="section"
    class="mx-auto my-5 flex flex-col justify-start items-center gap-y-10 w-full"
  >
    <Basesteps :total-steps="maxStep" :active-step="currStep" />
    <router-view />
  </section>
</template>

<style scoped>
section {
  padding: 0 var(--PADDING_X);
  height: 100%;
  flex-grow: 1;
}
</style>
