<template>
  <div class="flex min-h-screen flex-col">
    <header v-if="isCheckout" class="bg-primary-700 text-(--site-on-accent)">
      <div class="mx-auto flex max-w-5xl items-center gap-3 px-4 py-2">
        <img
          :src="'/' + siteConfig.siteLogo"
          alt=""
          width="48"
          height="48"
          class="size-12 object-contain"
        />
        <span class="font-semibold">{{ siteConfig.siteName }}</span>
      </div>
    </header>
    <TheNavbar v-else />
    <main
      class="mx-auto flex-1"
      :class="isCheckout ? 'w-full px-4 py-5 sm:px-6 sm:py-8' : 'w-10/12 py-8'"
    >
      <RouterView />
    </main>
    <TheFooter />
    <FloatingHelpButton v-if="!isCheckout" />
    <CookieConsentBanner />
  </div>
</template>

<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import siteConfig from '@/config'
import CookieConsentBanner from '@/shared/components/CookieConsentBanner.vue'
import FloatingHelpButton from '@/shared/components/FloatingHelpButton.vue'
import TheNavbar from '@/shared/components/TheNavbar.vue'
import TheFooter from '@/shared/components/TheFooter.vue'
import { DEFAULT_META_DESCRIPTION, setPageMeta } from '@/shared/utils/pageMeta'

const route = useRoute()
const router = useRouter()
const isCheckout = computed(() => route.name === 'Checkout')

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
