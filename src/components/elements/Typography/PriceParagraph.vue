<script setup lang="ts">
import BaseParagraph from './BaseParagraph.vue'
import { formatPrice } from '@/utils/currency'

withDefaults(
  defineProps<{
    price: number
    className?: string
  }>(),
  {
    className: '',
  },
)
</script>

<template>
  <BaseParagraph :msg="formatPrice(price)" :className="className" />
</template>
