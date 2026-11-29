<template>
  <nav aria-label="Ruta de navegación" class="text-sm text-neutral-600">
    <ol class="flex flex-wrap items-center gap-x-1 gap-y-1">
      <li>
        <SfLink
          tag="router-link"
          :to="{ name: 'Home' }"
          variant="secondary"
          class="!no-underline hover:!text-(--site-accent-strong)"
        >
          Inicio
        </SfLink>
      </li>
      <li
        v-for="(section, index) in sections"
        :key="`${index}-${section.label}`"
        class="inline-flex min-w-0 items-center gap-1"
      >
        <SfIconChevronRight size="sm" class="shrink-0" aria-hidden="true" />
        <SfLink
          tag="router-link"
          :to="section.to"
          variant="secondary"
          class="min-w-0 wrap-break-word !no-underline hover:!text-(--site-accent-strong)"
        >
          {{ section.label }}
        </SfLink>
      </li>
      <li
        aria-current="page"
        class="inline-flex min-w-0 items-start gap-1 font-medium text-neutral-900"
      >
        <SfIconChevronRight size="sm" class="mt-0.5 shrink-0" aria-hidden="true" />
        <span class="min-w-0 wrap-break-word">{{ title }}</span>
      </li>
    </ol>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, type RouteLocationRaw } from 'vue-router'
import { SfIconChevronRight, SfLink } from '@storefront-ui/vue'
import { useCategoryStore } from '@/features/catalog/stores/categoryStore'

const props = defineProps<{ title: string; itemGroup?: string }>()
const route = useRoute()

const categoryStore = useCategoryStore()

const sections = computed<{ label: string; to: RouteLocationRaw }[]>(() => {
  if (route.name === 'BundleDetail') return [{ label: 'Combos', to: { name: 'Bundles' } }]
  const origin = route.name === 'SaleProduct' ? [{ label: 'SALE', to: { name: 'Sale' } }] : []

  const isCategoryListing = route.name === 'Category'
  const category =
    isCategoryListing || route.name === 'CategoryProduct' ? route.params.category : props.itemGroup
  if (typeof category !== 'string' || !category) return origin

  const path = categoryStore.categoryPath(category)
  const links = isCategoryListing ? path.slice(0, -1) : path.length ? path : [category]
  return [
    ...origin,
    ...links.map((name) => ({
      label: name,
      to: { name: 'Category', params: { category: name } },
    })),
  ]
})
</script>
