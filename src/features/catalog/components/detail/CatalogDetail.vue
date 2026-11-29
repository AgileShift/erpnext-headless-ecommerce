<template>
  <div
    class="mx-auto grid w-full max-w-7xl grid-cols-1 gap-y-4 px-4 md:grid-cols-2 md:items-start md:gap-x-[60px] md:px-8"
  >
    <ProductBreadcrumb class="md:col-span-2" :title="title" :item-group="itemGroup" />

    <CatalogGallery
      :item-code="itemCode"
      :item-name="title"
      :gallery-images="images"
      :on-sale="onSale"
    />

    <section class="w-full min-w-0 md:max-w-xl">
      <div class="mb-2 flex items-start justify-between gap-3">
        <h1 class="min-w-0 text-lg leading-snug font-bold text-neutral-950 md:text-xl">
          {{ title }}
        </h1>
        <SfButton
          type="button"
          variant="tertiary"
          square
          class="shrink-0"
          :aria-label="shareLabel"
          :title="shareLabel"
          @click="share"
        >
          <SfIconShare aria-hidden="true" />
        </SfButton>
      </div>
      <p v-if="shareStatus" role="status" class="mb-2 text-sm text-neutral-700">
        {{ shareStatus }}
      </p>
      <input
        v-if="showShareUrl"
        :value="shareUrl"
        aria-label="Enlace para copiar"
        class="mb-2 w-full rounded-md border border-neutral-300 px-2 py-1 text-sm"
        readonly
        @focus="($event.target as HTMLInputElement).select()"
      />

      <p v-if="localPrice || usdPrice" class="text-xl font-bold text-neutral-950">
        <span>{{ localPrice }}</span>
        <span v-if="localPrice && usdPrice" class="font-thin"> | </span>
        <span>{{ usdPrice }}</span>
      </p>
      <p v-else class="text-neutral-700">
        {{
          selectionPending ? 'Seleccioná las opciones para ver el precio' : 'Precio no disponible'
        }}
      </p>
      <p v-if="onSale && discount" class="flex flex-wrap gap-x-2 text-sm font-bold md:text-base">
        <s v-if="originalPrice" class="text-neutral-400">{{ originalPrice }}</s>
        <span class="text-(--site-sale-text)">{{ discount }} OFF</span>
      </p>

      <p
        v-if="availability"
        class="mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-medium"
        :class="
          lastUnit
            ? 'border-(--site-border) bg-(--site-surface-soft) text-(--site-ink)'
            : 'border-neutral-200 bg-neutral-50 text-neutral-700'
        "
      >
        {{ availability }}
      </p>
      <div v-if="$slots.selectors" class="mt-5">
        <slot name="selectors" />
      </div>
      <div v-if="$slots.addons" class="mt-5 border-t border-neutral-200 pt-4">
        <slot name="addons" />
      </div>
      <div class="mt-5">
        <slot name="cart" />
        <div v-if="!selectionPending" class="mt-4 border-y border-neutral-200 py-4">
          <ContactButton
            class="w-full"
            size="lg"
            suffix="Consultar por WhatsApp"
            secondary
            :item_name="title"
            :message="whatsappMessage"
          />
        </div>
      </div>
      <footer v-if="$slots.footer" class="mt-4">
        <slot name="footer" />
      </footer>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { SfButton, SfIconShare } from '@storefront-ui/vue'
import ContactButton from '@/shared/components/ContactButton.vue'
import ProductBreadcrumb from './ProductBreadcrumb.vue'
import CatalogGallery from './CatalogGallery.vue'

const props = defineProps<{
  itemCode: string
  title: string
  itemGroup?: string
  images: string[]
  localPrice?: string
  usdPrice?: string
  onSale: boolean
  originalPrice?: string | null
  discount?: string | null
  availability?: string
  lastUnit?: boolean
  selectionPending?: boolean
  whatsappMessage?: string
}>()

const route = useRoute()
const router = useRouter()
const shareStatus = ref('')
const showShareUrl = ref(false)

const shareUrl = computed(() => {
  const destination =
    route.name === 'BundleDetail'
      ? { name: 'BundleDetail', params: { itemCode: props.itemCode } }
      : { name: 'Product', params: { id: route.params.id } }
  return new URL(router.resolve(destination).href, window.location.origin).href
})
const canShare = computed(
  () =>
    typeof navigator.share === 'function' &&
    (navigator.canShare?.({ url: shareUrl.value }) ?? true),
)
const shareLabel = computed(() => (canShare.value ? 'Compartir' : 'Copiar enlace'))

watch(shareUrl, () => {
  shareStatus.value = ''
  showShareUrl.value = false
})

const share = async () => {
  const url = shareUrl.value
  shareStatus.value = ''
  showShareUrl.value = false

  if (canShare.value) {
    try {
      await navigator.share({ title: props.title, url })
      return
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
  }

  try {
    if (!navigator.clipboard) throw new Error('Clipboard unavailable')
    await navigator.clipboard.writeText(url)
    if (url === shareUrl.value) shareStatus.value = 'Enlace copiado.'
  } catch {
    if (url === shareUrl.value) {
      shareStatus.value = 'Copiá el enlace manualmente.'
      showShareUrl.value = true
    }
  }
}
</script>
