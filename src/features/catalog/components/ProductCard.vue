<template>
  <div
    class="flex h-full max-w-[300px] flex-col overflow-hidden rounded-xl border border-neutral-200 bg-white transition-shadow hover:shadow-lg"
  >
    <div class="relative aspect-square overflow-hidden">
      <SaleBadge v-if="product.price.discount_percent" class="absolute top-2 left-2" />
      <SfLink tag="router-link" :to="productUrl" class="block h-full">
        <ProductImage
          :src="product.image"
          sizes="(min-width: 1280px) 280px, (min-width: 768px) 33vw, 50vw"
          :alt="product.item_name"
          responsive
          width="300"
          height="300"
          :loading="eager ? 'eager' : 'lazy'"
          decoding="async"
          :fetchpriority="eager ? 'high' : 'low'"
          class="block h-full w-full object-cover"
        />
      </SfLink>
    </div>
    <div class="flex flex-1 flex-col border-t border-neutral-200 p-3 pb-2 sm:p-4 sm:pb-2">
      <SfLink
        tag="router-link"
        :to="productUrl"
        variant="secondary"
        class="text-sm leading-snug font-semibold no-underline md:text-base"
        >{{ product.item_name }}</SfLink
      >
      <SfLink
        tag="router-link"
        :to="{ name: 'Category', params: { category: product.item_group } }"
        variant="secondary"
        class="pt-1 pb-1 text-xs leading-4 text-neutral-500 no-underline"
      >
        {{ product.item_group }}
      </SfLink>

      <div class="mt-2">
        <span class="block text-sm leading-tight font-bold md:text-base">
          <span>{{ product.price_summary.local_formatted_price }}</span>
          <span class="font-thin"> | </span>
          <span>{{ product.price_summary.formatted_price }}</span>
        </span>

        <span v-if="product.price.discount_percent" class="block font-bold">
          <s class="text-sm text-neutral-400 md:text-base">{{ product.price.formatted_mrp }}</s>
          <span class="pl-1 text-sm text-(--site-sale-text) md:text-base"
            >{{ product.price.formatted_discount_percent }} OFF</span
          >
        </span>
      </div>

      <div
        v-if="cardColor || visibleAttributes.length"
        class="mt-auto space-y-0.5 pt-3 text-xs leading-5 text-neutral-700"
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

      <div class="space-y-2 pt-3" :class="{ 'mt-auto': !cardColor && !visibleAttributes.length }">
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
      </div>
      <p v-if="added" role="status" class="mt-2 text-center text-xs text-neutral-700">
        Agregado al carrito
      </p>
    </div>
    <QuickAddModal
      v-model="showQuickAdd"
      :card="product"
      :color="cardColor"
      :product-url="productUrl"
      @added="added = true"
    />
  </div>
</template>

<script lang="ts" setup>
import { computed, ref } from 'vue'
import { SfButton, SfLink } from '@storefront-ui/vue'
import { useRoute, useRouter } from 'vue-router'
import type { Product } from '@/features/catalog/types/Product'
import ContactButton from '@/shared/components/ContactButton.vue'
import ProductImage from '@/shared/components/ProductImage.vue'
import SaleBadge from '@/shared/components/SaleBadge.vue'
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
