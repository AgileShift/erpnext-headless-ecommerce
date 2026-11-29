<template>
  <CatalogCard
    :title="bundle.template_item_name || bundle.item_name"
    :to="destination"
    :image="image"
    :on-sale="onSale"
    :price="price"
    :original-price="bundle.variant_of ? undefined : bundle.price.formatted_mrp"
    :discount="bundle.variant_of ? undefined : bundle.price.formatted_discount_percent"
    :show-unavailable-price="!bundle.variant_of"
  >
    <template #details>
      <div v-if="!bundle.variant_of" class="space-y-0.5 pt-3 text-xs leading-5 text-neutral-700">
        <p class="font-medium text-neutral-500">Incluye</p>
        <ul>
          <li v-for="piece in bundle.components" :key="piece.item_code">
            {{ piece.qty }} × {{ piece.item_name }}
          </li>
        </ul>
      </div>
    </template>
    <template #actions>
      <SfButton
        v-if="bundle.variant_of"
        tag="router-link"
        :to="destination"
        size="sm"
        class="site-primary-label w-full justify-center"
      >
        Ver opciones
      </SfButton>
      <template v-else>
        <AddBundleButton :bundle="bundle" size="sm" />
        <ContactButton
          class="w-full justify-center !px-1 !text-xs"
          size="sm"
          suffix="WhatsApp"
          aria-label="Consultar por WhatsApp"
          tertiary
          :item_name="bundle.item_name"
          :message="whatsappMessage"
        />
      </template>
    </template>
  </CatalogCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { SfButton } from '@storefront-ui/vue'
import siteConfig from '@/config'
import type { ProductBundle } from '@/features/catalog/types/ProductBundle'
import { formatNio, formatUsd } from '@/features/catalog/utils/productPriceFormatting'
import CatalogCard from './cards/CatalogCard.vue'
import ContactButton from '@/shared/components/ContactButton.vue'
import { resolveProductImageUrl } from '@/shared/utils/productImages'
import AddBundleButton from '@/features/catalog/components/AddBundleButton.vue'

const props = defineProps<{ bundle: ProductBundle; onSale: boolean }>()
const image = computed(() => resolveProductImageUrl(props.bundle.image, siteConfig.apiBaseUrl))
const destination = computed(() => ({
  name: 'BundleDetail',
  params: { itemCode: props.bundle.item_code },
}))
const price = computed(() => {
  const rate = props.bundle.price.price_list_rate
  if (props.bundle.variant_of || typeof rate !== 'number') return null
  return { local: formatNio(rate * siteConfig.catalog.exchangeRate), usd: formatUsd(rate) }
})
const whatsappMessage = computed(() =>
  [
    `Hola, quiero consultar por este combo: ${props.bundle.item_name}`,
    '',
    'Incluye:',
    ...props.bundle.components.map((piece) => `${piece.qty} × ${piece.item_name}`),
  ].join('\n'),
)
</script>
