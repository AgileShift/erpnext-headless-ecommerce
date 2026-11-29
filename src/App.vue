<template>
  <StoreLayout>
    <RouterView />
  </StoreLayout>
</template>

<script setup lang="ts">
import { watchEffect } from 'vue'
import StoreLayout from '@/app/layouts/StoreLayout.vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import siteConfig from '@/config'
import { DEFAULT_META_DESCRIPTION, setPageMeta } from '@/shared/utils/pageMeta'

const route = useRoute()
const router = useRouter()

watchEffect(() => {
  if (!route.meta.legalDocument) {
    setPageMeta({
      title: siteConfig.siteName,
      description: DEFAULT_META_DESCRIPTION,
      canonicalPath: route.meta.productDetail
        ? router.resolve({ name: 'Product', params: { id: route.params.id } }).href
        : route.name === 'Category'
          ? router.resolve({ name: 'Category', params: route.params }).href
          : route.path,
    })
  }
})
</script>
