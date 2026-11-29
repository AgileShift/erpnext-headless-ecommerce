<template>
  <CatalogDetailSkeleton v-if="loading" label="Cargando combo…" />
  <div v-else-if="failed" class="rounded-lg border border-neutral-200 p-6 text-center">
    <p class="mb-4 text-neutral-700" role="alert">
      No pudimos cargar este combo. Puede que ya no esté disponible.
    </p>
    <SfButton variant="secondary" @click="retryCount++">Reintentar</SfButton>
  </div>
  <CatalogDetail
    v-else-if="bundle"
    :item-code="bundle.item_code"
    :title="bundle.template_item_name || bundle.item_name"
    :images="photos"
    :local-price="price?.local"
    :usd-price="price?.usd"
    :on-sale="Boolean(bundle.price.formatted_discount_percent)"
    :original-price="bundle.price.formatted_mrp"
    :discount="bundle.price.formatted_discount_percent"
    :availability="
      bundle.actual_qty === 1
        ? 'Último combo disponible'
        : `Disponibles: ${bundle.actual_qty} combos`
    "
    :last-unit="bundle.actual_qty === 1"
    :whatsapp-message="whatsappMessage"
  >
    <template v-if="options.length" #selectors>
      <fieldset class="space-y-2">
        <legend class="text-sm font-semibold">{{ optionHeading }}</legend>
        <div class="flex flex-wrap gap-2">
          <ProductAttributeChip
            v-for="option in options"
            :key="option.item_code"
            :attribute-name="optionHeading"
            :value="option.value"
            :label="option.label"
            :model-value="option.item_code === bundle.item_code"
            @update:model-value="$event && selectVariant(option.item_code)"
          />
        </div>
      </fieldset>
    </template>
    <template #addons>
      <h2 class="mb-2 font-semibold text-neutral-950">Incluye</h2>
      <ul class="divide-y divide-neutral-200">
        <li
          v-for="piece in pieces"
          :key="piece.item_code"
          class="flex flex-wrap items-center gap-2 py-3"
        >
          <component
            :is="piece.has_product_page ? RouterLink : 'div'"
            :to="
              piece.has_product_page
                ? {
                    name: 'Product',
                    params: { id: piece.item_code },
                    query: { variant: piece.item_code },
                  }
                : undefined
            "
            class="flex min-w-0 flex-1 basis-48 items-center gap-3 text-sm text-neutral-900"
            :class="
              piece.has_product_page &&
              'rounded-md font-medium no-underline hover:text-(--site-accent-strong) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700'
            "
          >
            <ProductImage
              :src="piece.thumbnail"
              alt=""
              width="48"
              height="48"
              class="size-12 shrink-0 rounded object-cover"
            />
            <span> {{ piece.qty > 1 ? `${piece.qty} × ` : '' }}{{ piece.item_name }} </span>
            <SfIconChevronRight
              v-if="piece.has_product_page"
              size="sm"
              class="shrink-0"
              aria-hidden="true"
            />
          </component>
          <div v-if="piece.displayPrice" class="ml-15 text-sm sm:ml-0">
            <span class="block text-xs text-neutral-600"
              >Por separado{{ piece.qty > 1 ? ' · c/u' : '' }}</span
            >
            <span class="font-semibold text-neutral-950">{{ piece.displayPrice }}</span>
          </div>
        </li>
      </ul>
    </template>
    <template #cart>
      <AddBundleButton :key="bundle.item_code" :bundle="bundle">
        <template #prefix><SfIconShoppingCart size="sm" aria-hidden="true" /></template>
      </AddBundleButton>
    </template>
  </CatalogDetail>

  <BackToListing bundles />
</template>

<script setup lang="ts">
import CatalogDetailSkeleton from '@/features/catalog/components/skeletons/CatalogDetailSkeleton.vue'
import CatalogDetail from '@/features/catalog/components/detail/CatalogDetail.vue'
import { computed, ref, watch } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { SfButton, SfIconChevronRight, SfIconShoppingCart } from '@storefront-ui/vue'
import siteConfig from '@/config'
import type { ProductBundle } from '@/features/catalog/types/ProductBundle'
import {
  formatCatalogPrice,
  formatNio,
  formatUsd,
} from '@/features/catalog/utils/productPriceFormatting'
import BackToListing from '@/features/catalog/components/detail/BackToListing.vue'
import ProductImage from '@/shared/components/ProductImage.vue'
import { resolveProductImageUrl } from '@/shared/utils/productImages'
import ProductAttributeChip from '@/features/catalog/components/ProductAttributeChip.vue'
import { compareSizeValues } from '@/features/catalog/utils/sizeOrdering'
import { formatAttributeDisplayValue } from '@/features/catalog/utils/attributeFormatting'
import AddBundleButton from '@/features/catalog/components/AddBundleButton.vue'
import { callFrappeMethod } from '@/shared/api/frappe'

const props = defineProps<{ itemCode: string }>()
const router = useRouter()
const bundle = ref<ProductBundle | null>(null)
const loading = ref(true)
const failed = ref(false)
const retryCount = ref(0)
const price = computed(() => {
  const rate = bundle.value?.price.price_list_rate
  return typeof rate === 'number'
    ? { local: formatNio(rate * siteConfig.catalog.exchangeRate), usd: formatUsd(rate) }
    : null
})

const optionHeading = computed(() => {
  const names = new Set(
    bundle.value?.variants?.flatMap((variant) => Object.keys(variant.attributes)),
  )
  return names.size === 1 ? [...names][0]! : 'Variante'
})
const options = computed(() =>
  (bundle.value?.variants ?? [])
    .map((variant) => ({
      item_code: variant.item_code,
      value: variant.attributes[optionHeading.value]?.value ?? variant.item_code,
      label:
        Object.entries(variant.attributes)
          .map(([name, attribute]) => {
            const label = formatAttributeDisplayValue(name, attribute.value, attribute.abbr)
            return optionHeading.value === 'Variante' ? `${name}: ${label}` : label
          })
          .join(' · ') || variant.item_name,
    }))
    .sort((first, second) =>
      optionHeading.value === 'Talla'
        ? compareSizeValues(first.label, second.label)
        : first.label.localeCompare(second.label, 'es', { numeric: true }),
    ),
)

const whatsappMessage = computed(
  () =>
    (bundle.value &&
      [
        `Hola, quiero consultar por este combo: ${bundle.value.item_name}`,
        '',
        'Incluye:',
        ...bundle.value.components.map((piece) => `${piece.qty} × ${piece.item_name}`),
      ].join('\n')) ||
    undefined,
)

const selectVariant = (itemCode: string) => {
  if (itemCode !== props.itemCode)
    void router.replace({ name: 'BundleDetail', params: { itemCode } })
}

const pieces = computed(
  () =>
    bundle.value?.components.map((piece) => ({
      ...piece,
      thumbnail: resolveProductImageUrl(piece.image, siteConfig.apiBaseUrl),
      displayPrice: formatCatalogPrice(piece.unit_price ?? undefined),
    })) ?? [],
)

const photos = computed(() => {
  if (!bundle.value) return []
  const urls = [bundle.value, ...bundle.value.components]
    .map((entry) => resolveProductImageUrl(entry.image, siteConfig.apiBaseUrl))
    .filter((url): url is string => Boolean(url))
  return [...new Set(urls)]
})

watch(
  [() => props.itemCode, retryCount],
  async ([itemCode], _, onCleanup) => {
    let current = true
    onCleanup(() => {
      current = false
    })
    bundle.value = null
    loading.value = true
    failed.value = false
    try {
      const result = await callFrappeMethod<ProductBundle>(
        'grupo_real_tools.ecommerce.api.product_bundle.get_bundle',
        { item_code: itemCode },
      )
      if (current) bundle.value = result
    } catch {
      if (current) failed.value = true
    } finally {
      if (current) loading.value = false
    }
  },
  { immediate: true },
)
</script>
