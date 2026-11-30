import type { ProductPrice } from './Product'

interface BundleVariant {
  item_code: string
  item_name: string
  attributes: Record<string, { value: string; abbr?: string | null }>
}

export interface ProductBundle {
  item_code: string
  item_name: string
  variant_of?: string | null
  template_item_name?: string | null
  image?: string | null
  actual_qty: number
  price: Partial<
    Pick<ProductPrice, 'price_list_rate' | 'formatted_mrp' | 'formatted_discount_percent'>
  >
  components: {
    item_code: string
    item_name: string
    item_group: string
    variant_of?: string | null
    qty: number
    has_product_page?: boolean
    unit_price?: number | null
    image?: string | null
  }[]
}

export interface ProductBundleVariant extends ProductBundle, BundleVariant {}

interface ProductBundleFamily {
  variant_of: string
  template_item_name: string | null
  selected_item_code: string
  variants: ProductBundleVariant[]
}

export type ProductBundleDetail = ProductBundleVariant | ProductBundleFamily
