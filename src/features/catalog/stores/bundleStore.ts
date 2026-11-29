import { defineStore } from 'pinia'
import siteConfig from '@/config'
import type { ProductBundle, ProductBundleDetail } from '@/features/catalog/types/ProductBundle'
import { callFrappeMethod } from '@/shared/api/frappe'

export const useBundleStore = defineStore('bundles', {
  state: () => ({
    list: null as ProductBundle[] | null,
    loading: false,
    failed: false,
    sort: siteConfig.catalog.defaultSort,
    selectedIncludes: [] as string[],
  }),
  actions: {
    fetchBundle(itemCode: string) {
      return callFrappeMethod<ProductBundleDetail>(
        'grupo_real_tools.ecommerce.api.product_bundle.get_product_bundle',
        { item_code: itemCode },
      )
    },
    async loadBundles() {
      if (this.loading || this.list !== null) return
      this.loading = true
      this.failed = false
      try {
        const result = await callFrappeMethod<ProductBundle[]>(
          'grupo_real_tools.ecommerce.api.product_bundle.get_product_bundles',
        )
        if (!Array.isArray(result)) throw new Error('Invalid bundle listing')
        this.list = result
      } catch {
        this.failed = true
      } finally {
        this.loading = false
      }
    },
  },
})
