<template>
  <CatalogCard
    :title="product.item_name"
    :to="productUrl"
    :image="product.image"
    :eager="eager"
    :on-sale="Boolean(product.price.discount_percent)"
    :price="{
      local: product.price_summary.local_formatted_price,
      usd: product.price_summary.formatted_price,
    }"
    :original-price="product.price.formatted_mrp"
    :discount="
      product.price.discount_percent ? product.price.formatted_discount_percent : undefined
    "
  >
    <template #category>
      <SfLink
        tag="router-link"
        :to="{ name: 'Category', params: { category: product.item_group } }"
        variant="secondary"
        class="pt-1 pb-1 text-xs leading-4 text-neutral-500 no-underline"
      >
        {{ product.item_group }}
      </SfLink>
    </template>
    <template #details>
      <div
        v-if="cardColor || visibleAttributes.length"
        class="space-y-0.5 pt-3 text-xs leading-5 text-neutral-700"
      >
        <div v-if="cardColor">
          <span class="font-medium text-neutral-500">Color:</span>
          {{ formatVariantAttributeLabel(product.variants, 'Color', cardColor) }}
        </div>
        <div v-for="attribute in visibleAttributes" :key="attribute.name" class="min-w-0">
          <span class="font-medium text-neutral-500">{{ attribute.name }}:</span>
          {{ attribute.values.join(' · ') }}
        </div>
      </div>
    </template>
    <template #actions>
      <SfButton size="sm" class="site-primary-label w-full justify-center" @click="openQuickAdd">
        Agregar al carrito
      </SfButton>
      <ContactButton
        class="w-full justify-center !px-1 !text-xs"
        size="sm"
        suffix="WhatsApp"
        aria-label="Consultar por WhatsApp"
        tertiary
        :item_name="product.item_name"
        :message="whatsappMessage"
      />
      <p v-if="added" role="status" class="mt-2 text-center text-xs text-neutral-700">
        Agregado al carrito
      </p>
    </template>
    <QuickAddModal
      v-model="showQuickAdd"
      :card="product"
      :color="cardColor"
      :product-url="productUrl"
      @added="added = true"
    />
  </CatalogCard>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { SfButton, SfLink } from '@storefront-ui/vue'
import { useRoute, useRouter } from 'vue-router'
import type { Product } from '@/features/catalog/types/Product'
import ContactButton from '@/shared/components/ContactButton.vue'
import CatalogCard from './cards/CatalogCard.vue'
import QuickAddModal from './QuickAddModal.vue'
import siteConfig from '@/config'
import { formatVariantAttributeLabel } from '@/features/catalog/utils/attributeFormatting'

const props = defineProps<{
  product: Product
  eager?: boolean
}>()

const route = useRoute()
const router = useRouter()

const visibleAttributeNames = siteConfig.catalog.productCardVisibleAttributes

const attributes = computed(() =>
  Object.entries(props.product.available_attributes)
    .filter(
      ([name, values]) =>
        values.length > 0 &&
        visibleAttributeNames.includes(name) &&
        !(name === 'Color' && values.length === 1),
    )
    .map(([name, values]) => ({
      name,
      values: values.map((value) =>
        formatVariantAttributeLabel(props.product.variants, name, value),
      ),
    })),
)

const visibleAttributes = computed(() => attributes.value)
const showQuickAdd = ref(false)
const added = ref(false)
const openQuickAdd = () => {
  added.value = false
  showQuickAdd.value = true
}

const cardColor = computed(() => {
  const colorAttribute = Object.entries(props.product.available_attributes).find(
    ([name, values]) => name === 'Color' && values.length === 1,
  )

  return colorAttribute?.[1][0] || null
})

const productUrl = computed(() => {
  const params = { id: props.product.item_code }
  const destination =
    route.name === 'Sale'
      ? { name: 'SaleProduct', params }
      : route.name === 'Category' && typeof route.params.category === 'string'
        ? { name: 'CategoryProduct', params: { ...params, category: route.params.category } }
        : { name: 'Product', params }

  return {
    path: router.resolve(destination).path,
    query: cardColor.value ? { color: cardColor.value } : {},
  }
})

const availableOptionsMessage = computed(() =>
  Object.entries(props.product.available_attributes)
    .filter(([, values]) => values.length > 0)
    .map(
      ([name, values]) =>
        `${name}: ${values.map((value) => formatVariantAttributeLabel(props.product.variants, name, value)).join(', ')}`,
    )
    .join(' | '),
)

const whatsappMessage = computed(() => {
  const optionsMessage = availableOptionsMessage.value
    ? ` Opciones disponibles: ${availableOptionsMessage.value}.`
    : ''

  return `Tengo interés en el producto: ${props.product.item_name}.${optionsMessage}`
})
</script>
