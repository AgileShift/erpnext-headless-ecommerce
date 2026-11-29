<template>
  <article
    class="flex h-full max-w-[300px] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-shadow hover:shadow-lg"
  >
    <div class="relative aspect-square overflow-hidden">
      <SfLink tag="router-link" :to="to" class="block h-full" :aria-label="title">
        <ProductImage
          :src="image ?? undefined"
          sizes="(min-width: 1280px) 280px, (min-width: 768px) 33vw, 50vw"
          alt=""
          responsive
          width="300"
          height="300"
          :loading="eager ? 'eager' : 'lazy'"
          decoding="async"
          :fetchpriority="eager ? 'high' : 'low'"
          class="block h-full w-full object-cover"
        />
      </SfLink>
      <SaleBadge v-if="onSale" class="pointer-events-none absolute top-2 left-2" />
    </div>
    <div class="flex flex-1 flex-col border-t border-neutral-200 p-3 pb-2 sm:p-4 sm:pb-2">
      <h2 class="text-sm leading-snug font-semibold md:text-base">
        <SfLink tag="router-link" :to="to" variant="secondary" class="no-underline">{{
          title
        }}</SfLink>
      </h2>
      <slot name="category" />
      <div v-if="price || showUnavailablePrice" class="mt-2">
        <p v-if="price" class="text-sm leading-tight font-bold md:text-base">
          <span>{{ price.local }}</span>
          <span class="font-thin"> | </span>
          <span>{{ price.usd }}</span>
        </p>
        <p v-else class="text-xs text-neutral-700">Precio no disponible</p>
        <p v-if="discount" class="flex flex-wrap gap-x-1 text-sm font-bold md:text-base">
          <s v-if="originalPrice" class="text-neutral-400">{{ originalPrice }}</s>
          <span class="text-(--site-sale-text)">{{ discount }} OFF</span>
        </p>
      </div>
      <slot name="details" />
      <div class="mt-auto space-y-2 pt-3"><slot name="actions" /></div>
    </div>
    <slot />
  </article>
</template>

<script setup lang="ts">
import { SfLink } from '@storefront-ui/vue'
import type { RouteLocationRaw } from 'vue-router'
import ProductImage from '@/shared/components/ProductImage.vue'
import SaleBadge from '@/shared/components/SaleBadge.vue'

defineProps<{
  title: string
  to: RouteLocationRaw
  image?: string | null
  eager?: boolean
  onSale?: boolean
  price?: { local: string; usd: string } | null
  originalPrice?: string | null
  discount?: string | null
  showUnavailablePrice?: boolean
}>()
</script>
