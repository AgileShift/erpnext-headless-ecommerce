<template>
  <CatalogDetailSkeleton v-if="loading" label="Cargando producto…" />
  <CatalogDetail
    v-else-if="product"
    :item-code="selectedVariant?.item_code || product.item_code"
    :title="displayedItemName"
    :item-group="product.item_group"
    :images="galleryImages"
    :local-price="displayedLocalPrice"
    :usd-price="displayedUsdPrice"
    :on-sale="Boolean(displayedPrice?.discount_percent)"
    :original-price="displayedPrice?.formatted_mrp"
    :discount="displayedPrice?.formatted_discount_percent"
    :availability="displayedQty ? stockBadgeLabel : undefined"
    :last-unit="displayedQty === 1"
    :whatsapp-message="whatsappMessage"
  >
    <template v-if="attributeGroups.length" #selectors>
      <div class="space-y-4">
        <div v-for="group in attributeGroups" :key="group.name" class="min-w-0">
          <div class="mb-2 flex items-center gap-2 text-sm">
            <span class="font-semibold text-neutral-900">{{ group.name }}</span>
          </div>

          <div class="flex min-w-0 flex-wrap gap-2">
            <ProductAttributeChip
              v-for="option in group.options"
              :key="option.value"
              :attribute-name="group.name"
              :value="option.value"
              :label="option.label"
              :model-value="option.selected"
              :available="option.available"
              @update:model-value="$event === true && selectAttribute(group.name, option.value)"
            />
          </div>
        </div>
      </div>
    </template>
    <template #cart>
      <SfButton
        class="site-primary-label w-full justify-center"
        :disabled="!canAddSelection"
        @click="addSelectedVariant"
      >
        <template #prefix>
          <SfIconShoppingCart size="sm" />
        </template>
        <template #suffix>{{ selectionButtonLabel }}</template>
      </SfButton>
    </template>
    <template #footer>
      <div
        v-if="!displayedPrice?.discount_percent"
        class="flex rounded-md bg-neutral-50 p-3 text-neutral-700"
      >
        <SfIconPackage size="sm" class="mr-2 flex-shrink-0 text-neutral-500" />
        <p class="text-sm">Envio Gratis en Managua Centro</p>
      </div>
      <div v-if="displayedPrice?.discount_percent" class="grid gap-3 rounded-md bg-neutral-50 p-3">
        <div class="flex text-neutral-700">
          <SfIconSafetyCheck size="sm" class="mr-2 flex-shrink-0 text-neutral-500" />
          <p class="text-sm">
            Prendas en descuento <strong>no aplican</strong> a Cambios o Devoluciones.
          </p>
        </div>
        <div class="flex text-neutral-700">
          <SfIconPackage size="sm" class="mr-2 flex-shrink-0 text-neutral-500" />
          <p class="text-sm">Prendas en descuento <strong>no se envian a tallar</strong>.</p>
        </div>
      </div>
    </template>
  </CatalogDetail>

  <div v-else class="text-center">
    <h1 class="font-headings text-black">Producto no encontrado</h1>
  </div>

  <BackToListing />
</template>

<script setup lang="ts">
import CatalogDetailSkeleton from '@/features/catalog/components/skeletons/CatalogDetailSkeleton.vue'
import CatalogDetail from '@/features/catalog/components/detail/CatalogDetail.vue'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useProductStore } from '@/features/catalog/stores/productStore'
import { SfButton, SfIconPackage, SfIconSafetyCheck, SfIconShoppingCart } from '@storefront-ui/vue'
import BackToListing from '@/features/catalog/components/detail/BackToListing.vue'
import ProductAttributeChip from '@/features/catalog/components/ProductAttributeChip.vue'
import {
  getAttributeGroups,
  variantMatchesSelection,
} from '@/features/catalog/utils/variantSelection'
import { useSelectionStore } from '@/features/cart/stores/selectionStore'
import { formatVariantAttributeLabel } from '@/features/catalog/utils/attributeFormatting'
import { getProductMetaDescription, setPageMeta } from '@/shared/utils/pageMeta'

const route = useRoute()
const router = useRouter()
const productStore = useProductStore()
const selectionStore = useSelectionStore()

const product = computed(() => productStore.currentProduct)
const loading = computed(() => productStore.loadingProduct)
const selectedAttributes = ref<Record<string, string>>({})

const isColorAttribute = (attributeName: string) => attributeName === 'Color'
const isSizeAttribute = (attributeName: string) => attributeName === 'Talla'

const getQueryValue = (value: unknown) => {
  if (Array.isArray(value)) {
    return typeof value[0] === 'string' ? value[0] : null
  }

  return typeof value === 'string' ? value : null
}

const baseAttributeGroups = computed(() => {
  if (!product.value) {
    return []
  }

  return getAttributeGroups(product.value)
})

const getVariantsForSelection = (selection: Record<string, string>) =>
  product.value?.variants.filter((variant) => variantMatchesSelection(variant, selection)) || []

const getAttributeOptions = (
  attributeName: string,
  values: string[],
  selection: Record<string, string> = selectedAttributes.value,
) =>
  values.map((value) => {
    const optionSelection = isColorAttribute(attributeName)
      ? { [attributeName]: value }
      : { ...selection, [attributeName]: value }
    const variants = getVariantsForSelection(optionSelection)
    const stock = variants.reduce((total, variant) => total + variant.actual_qty, 0)

    return {
      value,
      label: formatVariantAttributeLabel(product.value?.variants ?? [], attributeName, value),
      available: stock > 0,
      selected: selectedAttributes.value[attributeName] === value,
    }
  })

const getAvailableOptions = (
  attributeName: string,
  values: string[],
  selection: Record<string, string>,
) => getAttributeOptions(attributeName, values, selection).filter((option) => option.available)

const attributeGroups = computed(() =>
  baseAttributeGroups.value.map((group) => ({
    ...group,
    options: getAttributeOptions(group.name, group.values),
  })),
)

const activeVariants = computed(() => getVariantsForSelection(selectedAttributes.value))

const selectedVariant = computed(() =>
  activeVariants.value.length === 1 ? activeVariants.value[0] : null,
)

const selectionIsComplete = computed(() =>
  baseAttributeGroups.value.every((group) => selectedAttributes.value[group.name]),
)

const activeVariantsSharePrice = computed(() => {
  if (activeVariants.value.length === 0) {
    return false
  }

  return new Set(activeVariants.value.map((variant) => variant.price.price_list_rate)).size === 1
})

const displayedPrice = computed(
  () =>
    selectedVariant.value?.price ||
    (activeVariantsSharePrice.value ? activeVariants.value[0]?.price : null) ||
    product.value?.price,
)

const displayedLocalPrice = computed(() => {
  if (selectedVariant.value || activeVariantsSharePrice.value) {
    return displayedPrice.value?.local_formatted_price
  }

  return (
    product.value?.price_summary.local_formatted_price ||
    displayedPrice.value?.local_formatted_price
  )
})

const displayedUsdPrice = computed(() => {
  if (selectedVariant.value || activeVariantsSharePrice.value) {
    return displayedPrice.value?.formatted_price
  }

  return product.value?.price_summary.formatted_price || displayedPrice.value?.formatted_price
})

const displayedImage = computed(
  () => selectedVariant.value?.image || activeVariants.value[0]?.image || product.value?.image,
)
const galleryImages = computed(() => {
  const attachments = selectedVariant.value ? selectedVariant.value.images : product.value?.images
  return [
    ...new Set(
      [displayedImage.value, ...(attachments || [])].filter((image): image is string => !!image),
    ),
  ]
})
const displayedItemName = computed(
  () =>
    (selectionIsComplete.value && selectedVariant.value?.item_name) ||
    product.value?.item_name ||
    '',
)

const displayedQty = computed(() => {
  if (selectionIsComplete.value && selectedVariant.value) {
    return selectedVariant.value.actual_qty
  }

  if (baseAttributeGroups.value.length === 0) {
    return product.value?.actual_qty || 0
  }

  return 0
})

const stockBadgeLabel = computed(() =>
  displayedQty.value === 1
    ? 'Última unidad disponible'
    : `Disponible: ${displayedQty.value} unidades`,
)

const selectionItemQty = computed(() => {
  if (!selectedVariant.value) {
    return 0
  }

  return (
    selectionStore.items.find((item) => item.item_code === selectedVariant.value?.item_code)?.qty ||
    0
  )
})

const selectedVariantStock = computed(() => selectedVariant.value?.actual_qty || 0)

const selectionReachedStock = computed(
  () =>
    selectionIsComplete.value &&
    Boolean(selectedVariant.value) &&
    selectionItemQty.value >= selectedVariantStock.value,
)

const canAddSelection = computed(
  () => selectionIsComplete.value && Boolean(selectedVariant.value) && !selectionReachedStock.value,
)

const selectionButtonLabel = computed(() => {
  if (!selectionIsComplete.value || !selectedVariant.value) {
    return 'Seleccioná las opciones para agregar'
  }

  if (selectionReachedStock.value) {
    return selectedVariantStock.value === 1
      ? 'Ya agregaste la unidad disponible'
      : `Ya agregaste ${selectedVariantStock.value} unidades disponibles`
  }

  return selectionItemQty.value
    ? `Agregar otra (${selectionItemQty.value} en el carrito)`
    : 'Agregar al carrito'
})

const addSelectedVariant = () => {
  if (!canAddSelection.value || !selectedVariant.value) {
    return
  }

  selectionStore.addItem(
    {
      item_code: selectedVariant.value.item_code,
      product_item_code: product.value?.item_code,
      product_name: product.value?.item_name,
      item_name: selectedVariant.value.item_name,
      image: selectedVariant.value.image,
      attributes: selectedVariant.value.attributes,
      attributeAbbreviations: selectedVariant.value.attributeAbbreviations,
      price: selectedVariant.value.price,
    },
    selectedVariant.value.actual_qty,
  )
}

const findAttributeValue = (attributeName: string, value: string | null) => {
  if (!value) {
    return null
  }

  const group = baseAttributeGroups.value.find((entry) => entry.name === attributeName)
  return group?.values.includes(value) ? value : null
}

const selectOnlyAvailableOptions = (selection: Record<string, string>) => {
  const nextSelections = { ...selection }
  const colorGroup = baseAttributeGroups.value.find((group) => isColorAttribute(group.name))
  let changed = true

  while (changed) {
    changed = false

    for (const group of baseAttributeGroups.value) {
      if (nextSelections[group.name]) {
        continue
      }

      if (colorGroup && !nextSelections[colorGroup.name] && !isColorAttribute(group.name)) {
        continue
      }

      const availableOptions = getAvailableOptions(group.name, group.values, nextSelections)

      if (availableOptions.length === 1) {
        nextSelections[group.name] = availableOptions[0].value
        changed = true
      }
    }
  }

  return nextSelections
}

const initializeSelections = () => {
  if (!product.value) {
    selectedAttributes.value = {}
    return
  }

  const linkedVariant = product.value.variants.find(
    (variant) => variant.item_code === route.query.variant,
  )
  if (linkedVariant) {
    selectedAttributes.value = { ...linkedVariant.attributes }
    return
  }

  const nextSelections: Record<string, string> = {}
  const colorGroup = baseAttributeGroups.value.find((group) => isColorAttribute(group.name))
  const sizeGroup = baseAttributeGroups.value.find((group) => isSizeAttribute(group.name))
  const queryColor = getQueryValue(route.query.color)
  const querySize = getQueryValue(route.query.size)

  if (colorGroup) {
    const selectedColor = findAttributeValue(colorGroup.name, queryColor)
    const selectedColorIsAvailable =
      selectedColor &&
      getAvailableOptions(colorGroup.name, colorGroup.values, nextSelections).some(
        (option) => option.value === selectedColor,
      )

    if (selectedColorIsAvailable) {
      nextSelections[colorGroup.name] = selectedColor
    }
  }

  if (sizeGroup && querySize) {
    const selectedSize = findAttributeValue(sizeGroup.name, querySize)

    if (selectedSize) {
      const sizeIsAvailable = getAttributeOptions(
        sizeGroup.name,
        sizeGroup.values,
        nextSelections,
      ).some((option) => option.value === selectedSize && option.available)

      if (sizeIsAvailable) {
        nextSelections[sizeGroup.name] = selectedSize
      }
    }
  }

  selectedAttributes.value = selectOnlyAvailableOptions(nextSelections)
}

const selectAttribute = (attributeName: string, value: string) => {
  const nextSelections = {
    ...selectedAttributes.value,
    [attributeName]: value,
  }

  for (const group of baseAttributeGroups.value) {
    const selectedValue = nextSelections[group.name]

    if (!selectedValue || group.name === attributeName) {
      continue
    }

    const isStillAvailable = getAttributeOptions(group.name, group.values, nextSelections).some(
      (option) => option.value === selectedValue && option.available,
    )

    if (!isStillAvailable) {
      delete nextSelections[group.name]
    }
  }

  selectedAttributes.value = selectOnlyAvailableOptions(nextSelections)
}

const selectedAttributesMessage = computed(() =>
  Object.entries(selectedAttributes.value)
    .filter(([, value]) => value)
    .map(
      ([name, value]) =>
        `${name}: ${formatVariantAttributeLabel(activeVariants.value, name, value)}`,
    )
    .join(' | '),
)

const availableSizesMessage = computed(() => {
  const sizeGroup = baseAttributeGroups.value.find((group) => isSizeAttribute(group.name))

  if (!sizeGroup || selectedAttributes.value[sizeGroup.name]) {
    return ''
  }

  const availableSizes = getAttributeOptions(sizeGroup.name, sizeGroup.values)
    .filter((option) => option.available)
    .map((option) => option.label)
    .join(', ')

  return availableSizes ? ` Tallas disponibles: ${availableSizes}.` : ''
})

const whatsappMessage = computed(() => {
  if (!product.value) {
    return ''
  }

  const selectedMessage = selectedAttributesMessage.value
    ? ` Selección: ${selectedAttributesMessage.value}.`
    : ''
  const variantMessage = selectedVariant.value ? ` Código: ${selectedVariant.value.item_code}.` : ''

  return `Tengo interés en el producto: ${displayedItemName.value}.${selectedMessage}${variantMessage}${availableSizesMessage.value}`
})

const productMetaDescription = computed(() => {
  const price = [displayedLocalPrice.value, displayedUsdPrice.value].filter(Boolean).join(' | ')

  const name = product.value?.item_name || displayedItemName.value
  return name ? getProductMetaDescription(name, price) : ''
})

watch(
  () => route.params.id,
  async (itemCode) => {
    if (typeof itemCode === 'string') {
      await productStore.loadProduct(itemCode)
    }
  },
  { immediate: true },
)

watch(() => [product.value?.item_code, route.fullPath], initializeSelections, {
  immediate: true,
})

watch(
  () => [
    displayedItemName.value,
    displayedImage.value,
    productMetaDescription.value,
    route.fullPath,
  ],
  () => {
    if (
      product.value?.item_code !== route.params.id ||
      !product.value ||
      !displayedItemName.value
    ) {
      return
    }

    setPageMeta({
      title: product.value.item_name || displayedItemName.value,
      description: productMetaDescription.value,
      canonicalPath: router.resolve({ name: 'Product', params: { id: product.value.item_code } })
        .href,
      imagePath: displayedImage.value,
    })
  },
  { immediate: true, flush: 'post' },
)
</script>
