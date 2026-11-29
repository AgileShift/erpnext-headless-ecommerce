<template>
  <div class="mx-auto mt-8 flex w-full max-w-7xl justify-end px-4 md:mt-12 md:px-8">
    <SfButton
      :size="bundles ? 'base' : 'lg'"
      class="site-primary-label"
      type="button"
      @click="returnToListing"
    >
      <template #prefix><SfIconArrowBack size="sm" aria-hidden="true" /></template>
      Volver a la lista
    </SfButton>
  </div>
</template>

<script setup lang="ts">
import { SfButton, SfIconArrowBack } from '@storefront-ui/vue'
import { useRoute, useRouter } from 'vue-router'

const props = defineProps<{ bundles?: boolean }>()
const route = useRoute()
const router = useRouter()

const returnToListing = () => {
  const back = router.options.history.state.back
  const previous = typeof back === 'string' ? router.resolve(back) : undefined
  if (props.bundles ? previous?.name === 'Bundles' : previous?.meta.isCatalog) {
    router.back()
    return
  }

  if (props.bundles) {
    void router.push({ name: 'Bundles' })
  } else if (route.name === 'SaleProduct') {
    void router.push({ name: 'Sale' })
  } else if (route.name === 'CategoryProduct') {
    void router.push({ name: 'Category', params: { category: route.params.category } })
  } else {
    void router.push({ name: 'Home' })
  }
}
</script>
