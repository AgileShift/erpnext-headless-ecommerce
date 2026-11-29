<template>
  <SfButton
    type="button"
    :size="size"
    class="site-primary-label w-full justify-center"
    :disabled="!canAdd"
    @click="add"
  >
    <template v-if="$slots.prefix" #prefix><slot name="prefix" /></template>
    Agregar al carrito
  </SfButton>
  <p v-if="notice" role="status" class="text-sm text-neutral-700">{{ notice }}</p>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { SfButton } from '@storefront-ui/vue'
import siteConfig from '@/config'
import { useSelectionStore } from '@/features/cart/stores/selectionStore'
import type { ProductBundle } from '@/features/catalog/types/ProductBundle'
import { formatCatalogAmounts } from '@/features/catalog/utils/productPriceFormatting'
import { resolveProductImageUrl } from '@/shared/utils/productImages'

const props = defineProps<{ bundle: ProductBundle; size?: 'sm' }>()
const selection = useSelectionStore()
const added = ref(false)
const rate = computed(() => props.bundle.price.price_list_rate)
const count = computed(
  () => selection.items.find((item) => item.product_code === props.bundle.item_code)?.qty ?? 0,
)
const canAdd = computed(
  () =>
    typeof rate.value === 'number' &&
    Number.isFinite(rate.value) &&
    rate.value >= 0 &&
    count.value < Math.floor(props.bundle.actual_qty),
)
const notice = computed(() => {
  if (rate.value === undefined) return ''
  if (count.value >= Math.floor(props.bundle.actual_qty))
    return 'Alcanzaste la cantidad disponible.'
  return added.value && count.value ? 'Agregado al carrito.' : ''
})

const add = () => {
  const amount = rate.value
  if (!canAdd.value || typeof amount !== 'number') return
  const bundle = props.bundle
  const amounts = formatCatalogAmounts(amount)
  selection.addItem(
    {
      product_code: bundle.item_code,
      ...(bundle.variant_of && { product_template_code: bundle.variant_of }),
      item_name: bundle.item_name,
      image: resolveProductImageUrl(bundle.image, siteConfig.apiBaseUrl),
      attributes: {},
      bundleComponents: bundle.components.map(({ item_code, item_name, qty }) => ({
        item_code,
        item_name,
        qty,
      })),
      price: {
        price_list_rate: amount,
        formatted_price: amounts.usd,
        local_price_list_rate: amounts.localAmount,
        local_formatted_price: amounts.local,
      },
    },
    bundle.actual_qty,
  )
  added.value = true
}
</script>
