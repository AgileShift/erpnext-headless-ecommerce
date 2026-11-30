<template>
  <CatalogDetailSkeleton v-if="loading" label="Cargando combo…" />
  <div v-else-if="failed" class="rounded-lg border border-neutral-200 p-6 text-center">
    <p class="mb-4 text-neutral-700" role="alert">
      No pudimos cargar este combo. Puede que ya no esté disponible.
    </p>
    <SfButton variant="secondary" @click="retryCount++">Reintentar</SfButton>
  </div>
  <CatalogDetail
    v-else-if="detail"
    :item-code="itemCode"
    :title="detail.template_item_name || bundle?.item_name || ''"
    :images="photos"
    :local-price="price?.local"
    :usd-price="price?.usd"
    :on-sale="Boolean(bundle?.price.formatted_discount_percent)"
    :original-price="bundle?.price.formatted_mrp"
    :discount="bundle?.price.formatted_discount_percent"
    :availability="
      bundle
        ? bundle.actual_qty === 1
          ? 'Último combo disponible'
          : `Disponibles: ${bundle.actual_qty} combos`
        : undefined
    "
    :last-unit="bundle?.actual_qty === 1"
    :selection-pending="!bundle"
    :whatsapp-message="whatsappMessage"
  >
    <template v-if="attributeGroups.length" #selectors>
      <div class="space-y-4">
        <fieldset v-for="group in attributeGroups" :key="group.name" class="space-y-2">
          <legend class="text-sm font-semibold">{{ group.name }}</legend>
          <div class="flex flex-wrap gap-2">
            <ProductAttributeChip
              v-for="option in group.options"
              :key="option.value"
              :attribute-name="group.name"
              :value="option.value"
              :label="option.label"
              :available="option.available"
              :model-value="selection[group.name] === option.value"
              @update:model-value="$event && selectAttribute(group.name, option.value)"
            />
          </div>
        </fieldset>
      </div>
    </template>
    <template v-if="bundle" #addons>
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
                    params: { id: piece.variant_of || piece.item_code },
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
      <AddBundleButton v-if="bundle" :key="bundle.item_code" :bundle="bundle">
        <template #prefix><SfIconShoppingCart size="sm" aria-hidden="true" /></template>
      </AddBundleButton>
      <SfButton v-else disabled class="w-full justify-center">
        Seleccioná las opciones para agregar
      </SfButton>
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
import type {
  ProductBundleDetail,
  ProductBundleVariant,
} from '@/features/catalog/types/ProductBundle'
import {
  formatCatalogPrice,
  formatCatalogAmounts,
} from '@/features/catalog/utils/productPriceFormatting'
import BackToListing from '@/features/catalog/components/detail/BackToListing.vue'
import ProductImage from '@/shared/components/ProductImage.vue'
import { resolveProductImageUrl } from '@/shared/utils/productImages'
import ProductAttributeChip from '@/features/catalog/components/ProductAttributeChip.vue'
import { formatAttributeDisplayValue } from '@/features/catalog/utils/attributeFormatting'
import { compareSizeValues } from '@/features/catalog/utils/sizeOrdering'
import { getAttributeGroups } from '@/features/catalog/utils/variantSelection'
import AddBundleButton from '@/features/catalog/components/AddBundleButton.vue'
import { useBundleStore } from '@/features/catalog/stores/bundleStore'

const props = defineProps<{ itemCode: string }>()
const router = useRouter()
const bundleStore = useBundleStore()
const detail = ref<ProductBundleDetail | null>(null)
const selection = ref<Record<string, string>>({})
const loading = ref(true)
const failed = ref(false)
const retryCount = ref(0)
const variants = computed(() =>
  detail.value && 'variants' in detail.value ? detail.value.variants : [],
)
const groups = computed(() => {
  const availableAttributes: Record<string, string[]> = {}
  for (const variant of variants.value) {
    for (const [name, { value }] of Object.entries(variant.attributes)) {
      const values = (availableAttributes[name] ??= [])
      if (!values.includes(value)) values.push(value)
    }
  }
  return getAttributeGroups({ available_attributes: availableAttributes })
})

const matches = (variant: ProductBundleVariant, attributes: Record<string, string>) =>
  Object.entries(attributes).every(([name, value]) => variant.attributes[name]?.value === value)

const attributeGroups = computed(() =>
  groups.value.map(({ name, values }, index) => {
    const preceding = Object.fromEntries(
      groups.value
        .slice(0, index)
        .flatMap(({ name: earlier }) =>
          selection.value[earlier] ? [[earlier, selection.value[earlier]]] : [],
        ),
    )
    const options = values.map((value) => ({
      value,
      label: formatAttributeDisplayValue(
        name,
        value,
        variants.value.find((variant) => variant.attributes[name]?.value === value)?.attributes[
          name
        ]?.abbr,
      ),
      available: variants.value.some((variant) =>
        matches(variant, { ...preceding, [name]: value }),
      ),
    }))
    if (name === 'Talla')
      options.sort((first, second) => compareSizeValues(first.label, second.label))
    return { name, options }
  }),
)

const bundle = computed(() => {
  if (!detail.value || !('variants' in detail.value)) return detail.value
  if (!groups.value.every(({ name }) => selection.value[name])) return null
  return variants.value.find((variant) => matches(variant, selection.value)) ?? null
})

const price = computed(() => {
  const rate = bundle.value?.price.price_list_rate
  return typeof rate === 'number' ? formatCatalogAmounts(rate) : null
})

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

const selectAttribute = (name: string, value: string) => {
  const nextSelection: Record<string, string> = { [name]: value }
  for (const [attribute, selectedValue] of Object.entries(selection.value)) {
    if (attribute === name) continue
    if (
      variants.value.some((variant) =>
        matches(variant, { ...nextSelection, [attribute]: selectedValue }),
      )
    ) {
      nextSelection[attribute] = selectedValue
    }
  }
  selection.value = nextSelection
  const itemCode = bundle.value?.item_code
  if (itemCode && itemCode !== props.itemCode) {
    void router.replace({ name: 'BundleDetail', params: { itemCode } })
  }
}

const selectSku = (sku: ProductBundleVariant) => {
  selection.value = Object.fromEntries(
    Object.entries(sku.attributes ?? {}).map(([name, { value }]) => [name, value]),
  )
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
  const imageBundle =
    bundle.value ?? variants.value.find((variant) => matches(variant, selection.value))
  if (!imageBundle) return []
  const urls = [imageBundle, ...imageBundle.components]
    .map((entry) => resolveProductImageUrl(entry.image, siteConfig.apiBaseUrl))
    .filter((url): url is string => Boolean(url))
  return [...new Set(urls)]
})

watch(
  [() => props.itemCode, retryCount],
  async ([itemCode], _, onCleanup) => {
    const loadedVariant = variants.value.find((variant) => variant.item_code === itemCode)
    if (loadedVariant) {
      selectSku(loadedVariant)
      return
    }

    let current = true
    onCleanup(() => {
      current = false
    })
    detail.value = null
    selection.value = {}
    loading.value = true
    failed.value = false
    try {
      const result = await bundleStore.fetchBundle(itemCode)
      if (current) {
        const selected =
          'variants' in result
            ? result.variants.find((variant) => variant.item_code === result.selected_item_code)
            : result
        if (!selected) throw new Error('Bundle detail is missing the selected SKU')
        detail.value = result
        selectSku(selected)
      }
    } catch {
      if (current) failed.value = true
    } finally {
      if (current) loading.value = false
    }
  },
  { immediate: true },
)
</script>
