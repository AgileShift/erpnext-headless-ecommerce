<template>
  <div role="status">
    <span class="sr-only">{{ label }}</span>
    <div
      aria-hidden="true"
      class="mx-auto grid w-full max-w-7xl grid-cols-1 gap-y-4 px-4 motion-safe:animate-pulse md:grid-cols-2 md:items-start md:gap-x-[60px] md:px-8"
    >
      <div class="h-5 w-48 max-w-full rounded bg-neutral-100 md:col-span-2" />
      <div class="aspect-square w-full rounded-md bg-neutral-100" />
      <div class="w-full min-w-0 md:max-w-xl">
        <div class="mb-2 h-7 w-4/5 rounded bg-neutral-100" />
        <div class="h-7 w-2/5 rounded bg-neutral-100" />
        <div class="mt-2 h-6 w-36 rounded-full bg-neutral-100" />
        <div class="mt-5 h-4 w-14 rounded bg-neutral-100" />
        <div class="mt-2 flex gap-2">
          <div v-for="option in 3" :key="option" class="size-10 rounded-full bg-neutral-100" />
        </div>
        <div class="mt-5 h-10 rounded-full bg-neutral-100" />
        <div class="mt-4 border-y border-neutral-200 py-4">
          <div class="h-12 rounded-full bg-neutral-100" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ label: string }>()
</script>
