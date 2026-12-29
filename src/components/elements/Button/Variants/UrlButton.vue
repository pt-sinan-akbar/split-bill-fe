<script setup lang="ts">
defineProps<{
  msg?: string
  copied?: boolean
}>()

const emit = defineEmits<{
  (e: 'handleClick'): void
}>()
</script>

<template>
  <div class="flex flex-col items-center gap-y-2.5 w-full max-w-[252px]">
    <!-- keeps its height while hidden so the page does not jump -->
    <div role="status" class="h-[30px]">
      <span
        v-if="copied"
        class="flex items-center h-full px-[7px] rounded-[11px] bg-black text-white text-sm font-bold"
      >
        Link copied!
      </span>
    </div>
    <button
      type="button"
      title="Copy link"
      class="flex w-full h-[34px] rounded-lg overflow-hidden bg-primary-color/95 text-black text-[11px]"
      @click="emit('handleClick')"
    >
      <span
        class="flex items-center justify-center shrink-0 w-8 h-full bg-[#98FF93] border-r border-black/30"
      >
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          width="29"
          height="29"
          fill="none"
          viewBox="0 0 29 29"
        >
          <path
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            d="M14.1507 20.4568C13.7265 20.8767 13.1828 21.1608 12.5763 21.2794C11.9699 21.3981 11.3229 21.347 10.703 21.1314C10.0667 20.9154 9.47663 20.5472 8.98783 20.0613C8.49904 19.5753 8.12746 18.9875 7.90777 18.3526C7.68888 17.7341 7.63428 17.0877 7.74966 16.4809C7.86505 15.874 8.14619 15.329 8.56375 14.9026L11.0995 12.3241M14.0354 20.5904L16.5092 18.1553M14.8245 8.50531C15.2488 8.08546 15.7925 7.80139 16.3989 7.68273C17.0053 7.56408 17.6523 7.61518 18.2722 7.83073C18.9085 8.04679 19.4986 8.41496 19.9874 8.90089C20.4762 9.38682 20.8478 9.97467 21.0675 10.6096C21.2863 11.2281 21.3409 11.8745 21.2256 12.4813C21.1102 13.0881 20.829 13.6332 20.4115 14.0595L17.9374 16.4949M14.8539 8.49371L12.3184 11.072M12.0166 16.8369L16.7521 12.0647L16.8106 12.1227L12.0751 16.8949L12.0166 16.8369Z"
          />
        </svg>
      </span>
      <span class="self-center px-2 truncate">{{ msg }}</span>
    </button>
  </div>
</template>
